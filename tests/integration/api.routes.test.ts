// @vitest-environment node
import request from 'supertest';
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

const hoisted = vi.hoisted(() => ({
  verifyIdToken: vi.fn(),
  getOrCreateUser: vi.fn(),
  dbSelect: vi.fn(),
  dbInsert: vi.fn(),
  dbUpdate: vi.fn(),
  dbDelete: vi.fn(),
  dbTransaction: vi.fn(),
  ensureCatalogSeeded: vi.fn().mockResolvedValue(undefined),
  semanticSearch: vi.fn(),
  getUserWorkspaceData: vi.fn(),
  logAnalyticsEvent: vi.fn().mockResolvedValue(undefined),
  runWeeklySkillGapCheck: vi.fn(),
  ensureDailyChallengeForUser: vi.fn(),
  embedText: vi.fn().mockResolvedValue([0.1, 0.2]),
  generateRoadmapWithGemini: vi.fn(),
  parseDocumentWithGemini: vi.fn(),
  analyzeOpportunityFitWithGemini: vi.fn(),
  runCareerAgentTurn: vi.fn(),
  fetchGithubReposForImport: vi.fn(),
  extractPdfTextFromBase64: vi.fn(),
}));

vi.mock('../../src/lib/firebase-admin.ts', () => ({
  adminAuth: { verifyIdToken: hoisted.verifyIdToken },
}));

vi.mock('../../src/db/users.ts', () => ({
  getOrCreateUser: hoisted.getOrCreateUser,
}));

vi.mock('../../src/db/index.ts', () => ({
  db: {
    select: hoisted.dbSelect,
    insert: hoisted.dbInsert,
    update: hoisted.dbUpdate,
    delete: hoisted.dbDelete,
    transaction: hoisted.dbTransaction,
  },
}));

vi.mock('../../src/server/seed.ts', () => ({
  ensureCatalogSeeded: hoisted.ensureCatalogSeeded,
  semanticSearch: hoisted.semanticSearch,
}));

vi.mock('../../src/server/dbHelpers.ts', () => ({
  getUserWorkspaceData: hoisted.getUserWorkspaceData,
  logAnalyticsEvent: hoisted.logAnalyticsEvent,
  runWeeklySkillGapCheck: hoisted.runWeeklySkillGapCheck,
}));

vi.mock('../../src/server/challenges.ts', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../src/server/challenges.ts')>();
  return {
    ...actual,
    ensureDailyChallengeForUser: hoisted.ensureDailyChallengeForUser,
  };
});

vi.mock('../../src/server/github.ts', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../src/server/github.ts')>();
  return {
    ...actual,
    fetchGithubReposForImport: hoisted.fetchGithubReposForImport,
  };
});

vi.mock('../../src/server/routeHelpers.ts', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../src/server/routeHelpers.ts')>();
  return {
    ...actual,
    extractPdfTextFromBase64: hoisted.extractPdfTextFromBase64,
  };
});

vi.mock('../../src/server/ai.ts', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../src/server/ai.ts')>();
  return {
    ...actual,
    embedText: hoisted.embedText,
    generateRoadmapWithGemini: hoisted.generateRoadmapWithGemini,
    parseDocumentWithGemini: hoisted.parseDocumentWithGemini,
    analyzeOpportunityFitWithGemini: hoisted.analyzeOpportunityFitWithGemini,
    runCareerAgentTurn: hoisted.runCareerAgentTurn,
  };
});

import type { Express } from 'express';
import { createApp, resetCatalogCacheForTesting } from '../../server.ts';
import { AiServiceError } from '../../src/server/ai.ts';
import {
  createMockWorkspace,
  mockCareers,
  mockDailyChallenge,
  mockOpportunities,
  mockProfile,
  mockResources,
} from '../helpers/fixtures.ts';

function selectChain(rows: unknown[]) {
  const chain: Record<string, unknown> = {
    from: vi.fn(() => chain),
    where: vi.fn(() => chain),
    orderBy: vi.fn(() => chain),
    limit: vi.fn().mockResolvedValue(rows),
    then: (resolve: (val: unknown) => unknown) => Promise.resolve(rows).then(resolve),
  };
  return chain;
}

function insertReturningChain(rows: unknown[]) {
  return {
    values: vi.fn().mockReturnValue({
      returning: vi.fn().mockResolvedValue(rows),
    }),
  };
}

function updateReturningChain(rows: unknown[]) {
  return {
    set: vi.fn().mockReturnValue({
      where: vi.fn().mockReturnValue({
        returning: vi.fn().mockResolvedValue(rows),
      }),
    }),
  };
}

function deleteReturningChain(rows: unknown[]) {
  return {
    where: vi.fn().mockReturnValue({
      returning: vi.fn().mockResolvedValue(rows),
    }),
  };
}

describe('Express API routes & auth middleware integration tests', () => {
  let app: Express;
  const AUTH = { Authorization: 'Bearer valid-firebase-token' };

  beforeAll(async () => {
    app = await createApp({ serveFrontend: false });
  });

  beforeEach(() => {
    resetCatalogCacheForTesting();
    vi.resetAllMocks();
    hoisted.ensureCatalogSeeded.mockResolvedValue(undefined);
    hoisted.logAnalyticsEvent.mockResolvedValue(undefined);
    hoisted.embedText.mockResolvedValue([0.1, 0.2]);
    hoisted.verifyIdToken.mockResolvedValue({
      uid: 'uid-test-student',
      email: 'alex.rivera@university.edu',
      name: 'Alex Rivera',
      picture: 'https://example.com/avatar.png',
    });
    hoisted.getOrCreateUser.mockResolvedValue({ ...mockProfile, id: 1 });
  });

  describe('Public endpoints & 404 JSON fallback', () => {
    it('GET /api/health and GET /favicon.svg return 200', async () => {
      const health = await request(app).get('/api/health');
      expect(health.status).toBe(200);
      expect(health.body).toEqual({ ok: true });

      const fav = await request(app).get('/favicon.svg');
      expect(fav.status).toBe(200);
    });

    it('returns JSON 404 for unknown /api routes', async () => {
      const res = await request(app).get('/api/does-not-exist');
      expect(res.status).toBe(404);
      expect(res.body.error).toBe('API endpoint not found.');
    });

    it('GET /api/catalog returns careers, resources, and opportunities with cache headers', async () => {
      hoisted.dbSelect
        .mockReturnValueOnce(selectChain(mockCareers))
        .mockReturnValueOnce(selectChain(mockResources))
        .mockReturnValueOnce(selectChain(mockOpportunities));

      const res = await request(app).get('/api/catalog');
      expect(res.status).toBe(200);
      expect(res.headers['cache-control']).toContain('max-age=300');
      expect(res.body.careers).toHaveLength(2);
      expect(res.body.resources).toHaveLength(3);
      expect(res.body.opportunities).toHaveLength(2);

      // Cached second call should not hit DB again
      const cached = await request(app).get('/api/catalog');
      expect(cached.status).toBe(200);
      expect(hoisted.dbSelect).toHaveBeenCalledTimes(3);
    });

    it('POST /api/search validates empty query and executes semanticSearch', async () => {
      const emptyRes = await request(app).post('/api/search').send({ query: '   ' });
      expect(emptyRes.status).toBe(400);
      expect(emptyRes.body.error).toContain('required');

      hoisted.semanticSearch.mockResolvedValueOnce({
        mode: 'pgvector',
        careers: [mockCareers[0]],
        resources: [],
        opportunities: [],
      });

      const okRes = await request(app).post('/api/search').send({ query: 'pgvector' });
      expect(okRes.status).toBe(200);
      expect(okRes.body.mode).toBe('pgvector');
      expect(okRes.body.careers).toHaveLength(1);
    });

    it('GET /api/challenges/public-today respects custom role query parameter', async () => {
      const res = await request(app)
        .get('/api/challenges/public-today')
        .query({ role: 'Robotics Engineer' });
      expect(res.status).toBe(200);
      expect(res.body.challenge.careerFocus).toBe('Robotics Engineer');
      expect(res.body.challenge.status).toBe('pending');
    });

    it('POST /api/roadmaps/preview validates input, previews AI roadmap, and maps AI 503', async () => {
      const bad = await request(app).post('/api/roadmaps/preview').send({ targetRole: '' });
      expect(bad.status).toBe(400);

      hoisted.generateRoadmapWithGemini.mockResolvedValueOnce({
        summary: 'Preview Robotics plan',
        estimatedWeeks: 8,
        milestones: [
          {
            phase: '01. Foundation',
            title: 'ROS2 kinematics',
            description: 'Build TF tree',
            skillsCovered: ['ROS2', 'C++'],
            estimatedHours: 10,
            dueDate: 'Week 2',
          },
        ],
      });

      const ok = await request(app).post('/api/roadmaps/preview').send({
        targetRole: 'Robotics Engineer',
        durationWeeks: 8,
      });
      expect(ok.status).toBe(200);
      expect(ok.body.roadmap.targetRole).toBe('Robotics Engineer');
      expect(ok.body.milestones).toHaveLength(1);

      hoisted.generateRoadmapWithGemini.mockRejectedValueOnce(
        new AiServiceError('Gemini overloaded', 503)
      );
      const overloaded = await request(app)
        .post('/api/roadmaps/preview')
        .send({ targetRole: 'Robotics Engineer' });
      expect(overloaded.status).toBe(503);
      expect(overloaded.body.error).toContain('Gemini overloaded');
    });
  });

  describe('Authentication guard (requireAuth)', () => {
    it('rejects missing Bearer token and invalid Firebase token with 401', async () => {
      const missing = await request(app).get('/api/workspace');
      expect(missing.status).toBe(401);
      expect(missing.body.error).toContain('Missing token');

      hoisted.verifyIdToken.mockRejectedValueOnce(new Error('Expired token'));
      const invalid = await request(app)
        .get('/api/workspace')
        .set('Authorization', 'Bearer expired-token');
      expect(invalid.status).toBe(401);
      expect(invalid.body.error).toContain('Invalid token');
    });
  });

  describe('Workspace, profile, and document intelligence routes', () => {
    it('GET /api/workspace returns user workspace', async () => {
      const ws = createMockWorkspace();
      hoisted.getUserWorkspaceData.mockResolvedValueOnce(ws);

      const res = await request(app).get('/api/workspace').set(AUTH);
      expect(res.status).toBe(200);
      expect(res.body.profile.email).toBe('alex.rivera@university.edu');
      expect(hoisted.getUserWorkspaceData).toHaveBeenCalledWith(1);
    });

    it('PATCH /api/profile sanitizes URLs, normalizes skill levels, and returns updated profile', async () => {
      hoisted.dbUpdate.mockReturnValueOnce(
        updateReturningChain([
          {
            ...mockProfile,
            targetRole: 'Staff AI Architect',
            githubUrl: '',
            portfolioUrl: 'https://alex.dev',
          },
        ])
      );

      const res = await request(app)
        .patch('/api/profile')
        .set(AUTH)
        .send({
          targetRole: 'Staff AI Architect',
          githubUrl: 'javascript:alert(1)',
          portfolioUrl: 'https://alex.dev',
          skills: [
            { name: 'Rust', level: 'InvalidLevel', category: 'Systems' },
            { name: 'Go', level: 'Advanced' },
          ],
          onboardingCompleted: true,
        });

      expect(res.status).toBe(200);
      expect(res.body.profile.targetRole).toBe('Staff AI Architect');
      expect(res.body.profile.githubUrl).toBe('');
      expect(hoisted.logAnalyticsEvent).toHaveBeenCalledWith(
        1,
        'onboarding_completed',
        expect.any(Object)
      );
    });

    it('POST /api/documents/parse rejects short text, parses PDF/text, and merges unique skills', async () => {
      const shortRes = await request(app)
        .post('/api/documents/parse')
        .set(AUTH)
        .send({ rawText: 'too short' });
      expect(shortRes.status).toBe(400);

      hoisted.extractPdfTextFromBase64.mockResolvedValueOnce(
        'Alex Rivera UC Berkeley Computer Science 2027 TypeScript pgvector Rust'
      );
      hoisted.parseDocumentWithGemini.mockResolvedValueOnce({
        university: 'UC Berkeley',
        major: 'CS',
        graduationYear: '2027',
        headline: 'AI Engineer',
        bio: 'Builder',
        skills: [
          { name: 'TypeScript', level: 'Advanced', category: 'Languages' },
          { name: 'Rust', level: 'Beginner', category: 'Systems' },
        ],
        feedback: {
          summary: 'Solid resume',
          strengths: ['Clear impact'],
          improvements: ['Add benchmarks'],
          atsKeywordsMissing: ['Docker'],
          impactRewriteExample: 'Improved latency 40%',
        },
      });
      hoisted.dbInsert.mockReturnValueOnce(
        insertReturningChain([{ id: 802, fileName: 'resume.pdf', docType: 'resume' }])
      );
      hoisted.dbSelect.mockReturnValueOnce(selectChain([mockProfile]));
      hoisted.dbUpdate.mockReturnValueOnce(
        updateReturningChain([
          {
            ...mockProfile,
            skills: [
              ...mockProfile.skills,
              { name: 'Rust', level: 'Beginner', category: 'Systems' },
            ],
          },
        ])
      );

      const okRes = await request(app)
        .post('/api/documents/parse')
        .set(AUTH)
        .send({ fileName: 'resume.pdf', docType: 'resume', fileBase64: 'data:application/pdf;base64,ZmFrZQ==' });

      expect(okRes.status).toBe(200);
      expect(okRes.body.document.id).toBe(802);
      expect(okRes.body.profile.skills.some((s: { name: string }) => s.name === 'Rust')).toBe(true);
    });
  });

  describe('Roadmaps & milestones CRUD routes', () => {
    it('POST /api/roadmaps/generate generates & persists roadmap and milestones', async () => {
      hoisted.dbSelect.mockReturnValueOnce(selectChain([mockProfile]));
      hoisted.generateRoadmapWithGemini.mockResolvedValueOnce({
        summary: 'Generated AI Plan',
        estimatedWeeks: 10,
        milestones: [
          {
            phase: '01. Foundation',
            title: 'Master pgvector',
            description: 'Index 10k embeddings',
            skillsCovered: ['pgvector'],
            estimatedHours: 6,
            dueDate: 'Week 2',
          },
        ],
      });
      hoisted.dbTransaction.mockImplementationOnce(async (cb) => {
        const tx = {
          insert: vi
            .fn()
            .mockReturnValueOnce(
              insertReturningChain([{ id: 110, userId: 1, targetRole: 'AI Architect' }])
            )
            .mockReturnValueOnce(
              insertReturningChain([{ id: 111, roadmapId: 110, title: 'Master pgvector' }])
            ),
          update: vi.fn().mockReturnValue({
            set: vi.fn().mockReturnValue({ where: vi.fn().mockResolvedValue([]) }),
          }),
        };
        return cb(tx);
      });

      const res = await request(app)
        .post('/api/roadmaps/generate')
        .set(AUTH)
        .send({ targetRole: 'AI Architect', durationWeeks: 10 });

      expect(res.status).toBe(200);
      expect(res.body.roadmap.id).toBe(110);
      expect(res.body.milestones).toHaveLength(1);
    });

    it('POST /api/roadmaps/adopt validates body and saves blueprint', async () => {
      const bad = await request(app)
        .post('/api/roadmaps/adopt')
        .set(AUTH)
        .send({ targetRole: 'ML', milestones: [] });
      expect(bad.status).toBe(400);

      hoisted.dbTransaction.mockImplementationOnce(async (cb) => {
        const tx = {
          insert: vi
            .fn()
            .mockReturnValueOnce(
              insertReturningChain([{ id: 120, targetRole: 'ML Engineer' }])
            )
            .mockReturnValueOnce(
              insertReturningChain([{ id: 121, roadmapId: 120, title: 'Train transformer' }])
            ),
          update: vi.fn().mockReturnValue({
            set: vi.fn().mockReturnValue({ where: vi.fn().mockResolvedValue([]) }),
          }),
        };
        return cb(tx);
      });

      const ok = await request(app)
        .post('/api/roadmaps/adopt')
        .set(AUTH)
        .send({
          targetRole: 'ML Engineer',
          estimatedWeeks: 12,
          milestones: [{ title: 'Train transformer' }],
        });
      expect(ok.status).toBe(200);
      expect(ok.body.roadmap.id).toBe(120);
    });

    it('supports milestone creation, status toggle, deletion, and roadmap deletion with validation', async () => {
      const badId = await request(app)
        .post('/api/roadmaps/abc/milestones')
        .set(AUTH)
        .send({ title: 'Test' });
      expect(badId.status).toBe(400);

      hoisted.dbSelect.mockReturnValueOnce(selectChain([]));
      const missingRm = await request(app)
        .post('/api/roadmaps/999/milestones')
        .set(AUTH)
        .send({ title: 'Test' });
      expect(missingRm.status).toBe(404);

      hoisted.dbSelect
        .mockReturnValueOnce(selectChain([{ id: 100, userId: 1 }]))
        .mockReturnValueOnce(selectChain([{ id: 1 }, { id: 2 }]));
      hoisted.dbInsert.mockReturnValueOnce(
        insertReturningChain([{ id: 105, title: 'Benchmark index', status: 'pending' }])
      );
      const added = await request(app)
        .post('/api/roadmaps/100/milestones')
        .set(AUTH)
        .send({ title: 'Benchmark index', estimatedHours: 5 });
      expect(added.status).toBe(200);
      expect(added.body.milestone.id).toBe(105);

      hoisted.dbUpdate.mockReturnValueOnce(
        updateReturningChain([{ id: 105, status: 'completed' }])
      );
      const patched = await request(app)
        .patch('/api/roadmaps/milestones/105')
        .set(AUTH)
        .send({ status: 'completed' });
      expect(patched.status).toBe(200);
      expect(patched.body.milestone.status).toBe('completed');

      hoisted.dbDelete.mockReturnValueOnce(deleteReturningChain([{ id: 105 }]));
      const delMs = await request(app).delete('/api/roadmaps/milestones/105').set(AUTH);
      expect(delMs.status).toBe(200);

      hoisted.dbDelete.mockReturnValueOnce(deleteReturningChain([]));
      const delRmMissing = await request(app).delete('/api/roadmaps/999').set(AUTH);
      expect(delRmMissing.status).toBe(404);
    });
  });

  describe('Resources, Projects & GitHub Auto-Import routes', () => {
    it('POST /api/resources/save validates resourceId and upserts progress', async () => {
      const bad = await request(app)
        .post('/api/resources/save')
        .set(AUTH)
        .send({ resourceId: -1 });
      expect(bad.status).toBe(400);

      hoisted.dbSelect.mockReturnValueOnce(selectChain([]));
      hoisted.dbInsert.mockReturnValueOnce(
        insertReturningChain([{ id: 405, resourceId: 10, progressStatus: 'completed' }])
      );
      const ok = await request(app)
        .post('/api/resources/save')
        .set(AUTH)
        .send({ resourceId: 10, progressStatus: 'completed' });
      expect(ok.status).toBe(200);
      expect(ok.body.savedResource.progressStatus).toBe('completed');
    });

    it('POST /api/projects validates required fields and DELETE /api/projects/:id handles 404', async () => {
      const missingFields = await request(app)
        .post('/api/projects')
        .set(AUTH)
        .send({ title: 'Only Title', description: '' });
      expect(missingFields.status).toBe(400);

      hoisted.dbInsert.mockReturnValueOnce(
        insertReturningChain([{ id: 210, title: 'CacheEngine' }])
      );
      const created = await request(app)
        .post('/api/projects')
        .set(AUTH)
        .send({
          title: 'CacheEngine',
          description: 'LRU semantic cache',
          techStack: ['Rust', 'Redis'],
        });
      expect(created.status).toBe(200);
      expect(created.body.project.id).toBe(210);

      hoisted.dbDelete.mockReturnValueOnce(deleteReturningChain([]));
      const notFound = await request(app).delete('/api/projects/210').set(AUTH);
      expect(notFound.status).toBe(404);
    });

    it('POST /api/projects/github/fetch and /import validate inputs, map errors, and deduplicate repos', async () => {
      const emptyFetch = await request(app)
        .post('/api/projects/github/fetch')
        .set(AUTH)
        .send({ githubInput: '   ' });
      expect(emptyFetch.status).toBe(400);

      hoisted.fetchGithubReposForImport.mockRejectedValueOnce(
        new Error('GitHub user "nobody" was not found.')
      );
      const notFoundFetch = await request(app)
        .post('/api/projects/github/fetch')
        .set(AUTH)
        .send({ githubInput: 'nobody' });
      expect(notFoundFetch.status).toBe(404);

      hoisted.fetchGithubReposForImport.mockResolvedValueOnce({
        targetLabel: 'octocat',
        repos: [{ id: 1, name: 'hello-world', repoUrl: 'https://github.com/octocat/hello-world' }],
      });
      const okFetch = await request(app)
        .post('/api/projects/github/fetch')
        .set(AUTH)
        .send({ githubInput: 'octocat' });
      expect(okFetch.status).toBe(200);
      expect(okFetch.body.repos).toHaveLength(1);

      // Batch import deduplicates already-imported repo and imports new repo
      hoisted.dbSelect.mockReturnValueOnce(
        selectChain([{ repoUrl: 'https://github.com/octocat/existing' }])
      );
      hoisted.dbInsert.mockReturnValueOnce(
        insertReturningChain([
          { id: 211, title: 'new-repo', repoUrl: 'https://github.com/octocat/new-repo' },
        ])
      );

      const imported = await request(app)
        .post('/api/projects/github/import')
        .set(AUTH)
        .send({
          repos: [
            { title: 'existing', repoUrl: 'https://github.com/octocat/existing' },
            { title: 'xss', repoUrl: 'javascript:alert(1)' },
            {
              title: 'new-repo',
              repoUrl: 'https://github.com/octocat/new-repo',
              techStack: ['TypeScript'],
              featured: true,
            },
          ],
        });

      expect(imported.status).toBe(200);
      expect(imported.body.importedCount).toBe(1);
      expect(imported.body.skippedCount).toBe(1);
    });
  });

  describe('Applications, JD analysis, weekly checks, alerts, notifications, challenges & billing', () => {
    it('POST & PATCH /api/applications validate IDs/stages and run AI fit analysis', async () => {
      const badOpp = await request(app)
        .post('/api/applications')
        .set(AUTH)
        .send({ opportunityId: 'abc' });
      expect(badOpp.status).toBe(400);

      hoisted.dbSelect.mockReturnValueOnce(selectChain([]));
      hoisted.dbInsert.mockReturnValueOnce(
        insertReturningChain([{ id: 310, stage: 'applied', appliedAt: '2026-12-04' }])
      );
      const created = await request(app)
        .post('/api/applications')
        .set(AUTH)
        .send({ opportunityId: 20, stage: 'applied' });
      expect(created.status).toBe(200);
      expect(created.body.application.stage).toBe('applied');

      // Invalid stage returns 400
      hoisted.dbSelect.mockReturnValueOnce(
        selectChain([{ id: 310, userId: 1, stage: 'applied', appliedAt: '2026-12-04' }])
      );
      const invalidStage = await request(app)
        .patch('/api/applications/310')
        .set(AUTH)
        .send({ stage: 'ghost_stage' });
      expect(invalidStage.status).toBe(400);
      expect(invalidStage.body.error).toBe('Invalid application stage.');

      // AI fit analysis update
      hoisted.dbSelect
        .mockReturnValueOnce(
          selectChain([{ id: 310, userId: 1, opportunityId: 20, stage: 'applied', appliedAt: '2026-12-04' }])
        )
        .mockReturnValueOnce(selectChain([mockProfile]))
        .mockReturnValueOnce(selectChain([mockOpportunities[0]]));
      hoisted.analyzeOpportunityFitWithGemini.mockResolvedValueOnce({
        fitSummary: 'Strong match',
        matchedSkills: ['TypeScript'],
        missingSkills: ['pgvector'],
        interviewQuestions: ['Explain HNSW indexes'],
      });
      hoisted.dbUpdate.mockReturnValueOnce(
        updateReturningChain([
          { id: 310, matchAnalysis: { fitSummary: 'Strong match', matchedSkills: ['TypeScript'], missingSkills: ['pgvector'], interviewQuestions: ['Explain HNSW indexes'] } },
        ])
      );

      const analyzed = await request(app)
        .patch('/api/applications/310')
        .set(AUTH)
        .send({ analyzeFit: true });
      expect(analyzed.status).toBe(200);
      expect(analyzed.body.application.matchAnalysis.fitSummary).toBe('Strong match');
    });

    it('POST /api/opportunities/analyze-jd validates length and returns fit diagnostic', async () => {
      const shortJd = await request(app)
        .post('/api/opportunities/analyze-jd')
        .set(AUTH)
        .send({ jobText: 'short' });
      expect(shortJd.status).toBe(400);

      hoisted.dbSelect.mockReturnValueOnce(selectChain([mockProfile]));
      hoisted.analyzeOpportunityFitWithGemini.mockResolvedValueOnce({
        fitSummary: '90% fit',
        matchedSkills: ['TypeScript'],
        missingSkills: [],
        interviewQuestions: ['Q1'],
      });

      const okJd = await request(app)
        .post('/api/opportunities/analyze-jd')
        .set(AUTH)
        .send({ jobText: 'Full-Stack AI Engineer needed with TypeScript, PostgreSQL, and pgvector.' });
      expect(okJd.status).toBe(200);
      expect(okJd.body.analysis.fitSummary).toBe('90% fit');
    });

    it('handles weekly-check, alert read/404, notification prefs, challenges refresh/complete, mentor booking, billing, and agent chat', async () => {
      hoisted.runWeeklySkillGapCheck.mockResolvedValueOnce({
        matchedCareerTitle: 'Full-Stack AI Engineer',
        missingSkills: ['pgvector'],
        alertsCreated: [],
      });
      const weekly = await request(app).post('/api/jobs/weekly-check').set(AUTH);
      expect(weekly.status).toBe(200);
      expect(weekly.body.matchedCareerTitle).toBe('Full-Stack AI Engineer');

      // Missing alert -> 404
      hoisted.dbUpdate.mockReturnValueOnce(updateReturningChain([]));
      const missingAlert = await request(app).patch('/api/alerts/777/read').set(AUTH);
      expect(missingAlert.status).toBe(404);

      // Notification prefs
      hoisted.dbUpdate.mockReturnValueOnce(
        updateReturningChain([{ ...mockProfile, notificationsEnabled: true }])
      );
      hoisted.ensureDailyChallengeForUser.mockResolvedValueOnce(mockDailyChallenge);
      hoisted.dbSelect.mockReturnValueOnce(selectChain([]));
      hoisted.dbInsert.mockReturnValueOnce({ values: vi.fn().mockResolvedValue([]) });
      const prefsRes = await request(app)
        .patch('/api/notifications/preferences')
        .set(AUTH)
        .send({ notificationsEnabled: true, dailyChallengeReminderTime: '08:00' });
      expect(prefsRes.status).toBe(200);
      expect(prefsRes.body.profile.notificationsEnabled).toBe(true);

      // Challenge complete with streak transaction
      hoisted.dbSelect.mockReturnValueOnce(selectChain([mockDailyChallenge]));
      hoisted.dbTransaction.mockImplementationOnce(async (cb) => {
        const tx = {
          update: vi
            .fn()
            .mockReturnValueOnce(
              updateReturningChain([{ ...mockDailyChallenge, status: 'completed' }])
            )
            .mockReturnValueOnce({
              set: vi.fn().mockReturnValue({ where: vi.fn().mockResolvedValue([]) }),
            }),
          select: vi.fn().mockReturnValueOnce(selectChain([{ ...mockProfile, challengeStreak: 3 }])),
          insert: vi.fn().mockReturnValue({ values: vi.fn().mockResolvedValue([]) }),
        };
        return cb(tx);
      });
      const complete = await request(app)
        .post('/api/challenges/601/complete')
        .set(AUTH)
        .send({ reflectionNote: 'Done!' });
      expect(complete.status).toBe(200);
      expect(complete.body.challenge.status).toBe('completed');

      // Mentor validation & booking
      const badMentor = await request(app)
        .post('/api/mentors/book')
        .set(AUTH)
        .send({ mentorName: '' });
      expect(badMentor.status).toBe(400);

      hoisted.dbInsert.mockReturnValueOnce(
        insertReturningChain([{ id: 702, mentorName: 'Elena Vance', status: 'confirmed' }])
      );
      const booked = await request(app).post('/api/mentors/book').set(AUTH).send({
        mentorName: 'Elena Vance',
        mentorRole: 'Staff Engineer',
        topic: 'System Design',
        scheduledFor: 'Thu Dec 4 · 16:00',
      });
      expect(booked.status).toBe(200);
      expect(booked.body.booking.status).toBe('confirmed');

      // Billing upgrade
      hoisted.dbUpdate.mockReturnValueOnce(
        updateReturningChain([{ ...mockProfile, planTier: 'pro' }])
      );
      const pro = await request(app)
        .post('/api/billing/upgrade')
        .set(AUTH)
        .send({ planTier: 'pro' });
      expect(pro.status).toBe(200);
      expect(pro.body.profile.planTier).toBe('pro');

      // AI Agent chat + AI 503 failure + clear history
      const emptyMsg = await request(app)
        .post('/api/agent/chat')
        .set(AUTH)
        .send({ message: '   ' });
      expect(emptyMsg.status).toBe(400);

      hoisted.dbSelect
        .mockReturnValueOnce(selectChain([mockProfile]))
        .mockReturnValueOnce(selectChain([]));
      hoisted.dbInsert
        .mockReturnValueOnce({ values: vi.fn().mockResolvedValue([]) })
        .mockReturnValueOnce(
          insertReturningChain([
            { id: 901, role: 'assistant', content: 'Roadmap ready!', toolCalls: [] },
          ])
        );
      hoisted.runCareerAgentTurn.mockResolvedValueOnce({
        reply: 'Roadmap ready!',
        toolCalls: [{ name: 'create_roadmap', summary: 'Created' }],
        refreshSlices: ['roadmap'],
      });
      const chatOk = await request(app)
        .post('/api/agent/chat')
        .set(AUTH)
        .send({ message: 'Create a roadmap' });
      expect(chatOk.status).toBe(200);
      expect(chatOk.body.refreshSlices).toEqual(['roadmap']);

      hoisted.dbSelect
        .mockReturnValueOnce(selectChain([mockProfile]))
        .mockReturnValueOnce(selectChain([]));
      hoisted.dbInsert.mockReturnValueOnce({ values: vi.fn().mockResolvedValue([]) });
      hoisted.runCareerAgentTurn.mockRejectedValueOnce(
        new AiServiceError('Rate limited', 429)
      );
      const chat429 = await request(app)
        .post('/api/agent/chat')
        .set(AUTH)
        .send({ message: 'Hello' });
      expect(chat429.status).toBe(429);

      hoisted.dbDelete.mockReturnValueOnce({ where: vi.fn().mockResolvedValue([]) });
      const clearHist = await request(app).delete('/api/agent/history').set(AUTH);
      expect(clearHist.status).toBe(200);
      expect(clearHist.body).toEqual({ ok: true });
    });
  });
});
