// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const {
  generateContentMock,
  embedContentMock,
  pdfGetTextMock,
  pdfDestroyMock,
  dbTransactionMock,
  dbUpdateMock,
  semanticSearchMock,
  runWeeklySkillGapCheckMock,
  logAnalyticsEventMock,
} = vi.hoisted(() => ({
  generateContentMock: vi.fn(),
  embedContentMock: vi.fn(),
  pdfGetTextMock: vi.fn(),
  pdfDestroyMock: vi.fn(),
  dbTransactionMock: vi.fn(),
  dbUpdateMock: vi.fn(),
  semanticSearchMock: vi.fn(),
  runWeeklySkillGapCheckMock: vi.fn(),
  logAnalyticsEventMock: vi.fn(),
}));

vi.mock('@google/genai', () => ({
  GoogleGenAI: class MockGoogleGenAI {
    models = {
      generateContent: generateContentMock,
      embedContent: embedContentMock,
    };
  },
  Type: {
    OBJECT: 'OBJECT',
    STRING: 'STRING',
    ARRAY: 'ARRAY',
    INTEGER: 'INTEGER',
  },
}));

vi.mock('pdf-parse', () => ({
  PDFParse: class MockPDFParse {
    getText = pdfGetTextMock;
    destroy = pdfDestroyMock;
  },
}));

vi.mock('../../src/db/index.ts', () => ({
  db: {
    transaction: dbTransactionMock,
    update: dbUpdateMock,
  },
}));

vi.mock('../../src/server/seed.ts', () => ({
  semanticSearch: semanticSearchMock,
}));

vi.mock('../../src/server/dbHelpers.ts', () => ({
  runWeeklySkillGapCheck: runWeeklySkillGapCheckMock,
  logAnalyticsEvent: logAnalyticsEventMock,
}));

import {
  AiServiceError,
  analyzeOpportunityFitWithGemini,
  embedText,
  generateRoadmapWithGemini,
  parseDocumentWithGemini,
  runCareerAgentTurn,
} from '../../src/server/ai.ts';
import {
  createRoadmapWithMilestones,
  extractPdfTextFromBase64,
  handleAiRouteError,
} from '../../src/server/routeHelpers.ts';

describe('AI services & routeHelpers unit tests', () => {
  const originalKey = process.env.GEMINI_API_KEY;

  beforeEach(() => {
    process.env.GEMINI_API_KEY = 'test-gemini-key';
    generateContentMock.mockReset();
    embedContentMock.mockReset();
    pdfGetTextMock.mockReset();
    pdfDestroyMock.mockReset();
    dbTransactionMock.mockReset();
    dbUpdateMock.mockReset();
    semanticSearchMock.mockReset();
    runWeeklySkillGapCheckMock.mockReset();
    logAnalyticsEventMock.mockReset();
  });

  afterEach(() => {
    if (originalKey === undefined) delete process.env.GEMINI_API_KEY;
    else process.env.GEMINI_API_KEY = originalKey;
    vi.useRealTimers();
  });

  it('throws clear error when GEMINI_API_KEY is missing', async () => {
    delete process.env.GEMINI_API_KEY;
    await expect(
      generateRoadmapWithGemini('Backend Engineer', 'CS', ['Go'])
    ).rejects.toThrow(/GEMINI_API_KEY/);
    expect(await embedText('vector search')).toBeNull();
  });

  it('retries transient 503 errors with fallback flash-lite model and maps exhausted retries to AiServiceError', async () => {
    vi.useFakeTimers();

    generateContentMock
      .mockRejectedValueOnce(new Error('{"error":{"code":503,"message":"High demand","status":"UNAVAILABLE"}}'))
      .mockResolvedValueOnce({
        text: JSON.stringify({
          summary: '12-week systems track',
          estimatedWeeks: 12,
          milestones: [
            {
              phase: '01. Foundation',
              title: 'Go Concurrency',
              description: 'Build worker pools',
              skillsCovered: ['Go'],
              estimatedHours: 8,
              dueDate: 'Week 2',
            },
          ],
        }),
      });

    const promise = generateRoadmapWithGemini('Systems Engineer', 'CS student', ['Go']);
    await vi.runAllTimersAsync();
    const res = await promise;
    expect(generateContentMock).toHaveBeenCalledTimes(2);
    expect(generateContentMock.mock.calls[1][0].model).toBe('gemini-3.1-flash-lite');
    expect(res.milestones).toHaveLength(1);

    // Exhaust all 3 retry attempts
    generateContentMock.mockRejectedValue(
      new Error('{"error":{"code":429,"message":"RESOURCE_EXHAUSTED","details":[{"retryDelay":"1s"}]}}')
    );
    const failPromise = analyzeOpportunityFitWithGemini('CS', ['React'], 'Job description');
    const assertion = expect(failPromise).rejects.toMatchObject({
      name: 'AiServiceError',
      status: 429,
    });
    await vi.runAllTimersAsync();
    await assertion;
  });

  it('normalizes unexpected AI skill levels and malformed JSON safely', async () => {
    generateContentMock.mockResolvedValueOnce({
      text: JSON.stringify({
        university: 'MIT',
        skills: [
          { name: 'Rust', level: 'ExpertMaster', category: '' },
          { name: 'SQL', level: 'Advanced', category: 'Data' },
        ],
        feedback: {
          summary: 'Solid resume',
          strengths: ['Rust CLI'],
          improvements: [],
          atsKeywordsMissing: [],
          impactRewriteExample: 'Built Rust indexer',
        },
      }),
    });

    const parsed = await parseDocumentWithGemini('Resume content...', 'resume');
    expect(parsed.skills).toEqual([
      { name: 'Rust', level: 'Intermediate', category: 'Technical' },
      { name: 'SQL', level: 'Advanced', category: 'Data' },
    ]);

    generateContentMock.mockResolvedValueOnce({ text: 'NOT_VALID_JSON{{' });
    await expect(parseDocumentWithGemini('bad', 'resume')).rejects.toThrow();
  });

  it('returns 768-d embeddings and activates cooldown on transient embedding errors', async () => {
    const vec = Array.from({ length: 768 }, (_, i) => i * 0.001);
    embedContentMock.mockResolvedValueOnce({ embeddings: [{ values: vec }] });
    expect(await embedText('distributed systems')).toEqual(vec);

    // Wrong length vector returns null
    embedContentMock.mockResolvedValueOnce({ embeddings: [{ values: [0.1, 0.2] }] });
    expect(await embedText('short')).toBeNull();

    // Transient 503 triggers cooldown and skips subsequent network call
    embedContentMock.mockRejectedValueOnce(new Error('{"error":{"code":503,"message":"unavailable"}}'));
    expect(await embedText('trigger cooldown')).toBeNull();
    expect(await embedText('cached cooldown')).toBeNull();
    expect(embedContentMock).toHaveBeenCalledTimes(3);
  });

  it('executes multi-tool AI agent loop across all 5 career tools', async () => {
    dbTransactionMock.mockImplementation(async (cb: (tx: unknown) => Promise<unknown>) => {
      const tx = {
        insert: vi.fn(() => ({
          values: vi.fn(() => ({
            returning: vi.fn().mockResolvedValue([{ id: 55, targetRole: 'AI Engineer' }]),
          })),
        })),
        update: vi.fn(() => ({
          set: vi.fn(() => ({
            where: vi.fn().mockResolvedValue([]),
          })),
        })),
      };
      return cb(tx);
    });
    dbUpdateMock.mockReturnValue({
      set: vi.fn().mockReturnValue({
        where: vi.fn().mockResolvedValue([]),
      }),
    });
    semanticSearchMock.mockResolvedValue({
      mode: 'pgvector',
      opportunities: [
        {
          id: 1,
          title: 'AI Intern',
          company: 'Linearity',
          location: 'SF',
          workMode: 'Remote',
          compensation: '$55/hr',
          requiredSkills: ['TypeScript'],
        },
      ],
      resources: [
        {
          id: 2,
          title: 'pgvector Course',
          provider: 'Stanford',
          difficulty: 'Intermediate',
          duration: '6h',
          skills: ['pgvector'],
        },
      ],
    });
    runWeeklySkillGapCheckMock.mockResolvedValue({
      matchedCareerTitle: 'AI Engineer',
      missingSkills: ['Docker'],
      alertsCreated: [],
    });

    generateContentMock
      .mockResolvedValueOnce({
        candidates: [{ content: { role: 'model', parts: [] } }],
        functionCalls: [
          {
            id: 'c1',
            name: 'create_roadmap',
            args: { targetRole: 'AI Engineer', focusNotes: 'Fast track' },
          },
          {
            id: 'c2',
            name: 'find_internships',
            args: { query: 'AI intern', workMode: 'Remote' },
          },
          {
            id: 'c3',
            name: 'recommend_resources',
            args: { query: 'pgvector' },
          },
          {
            id: 'c4',
            name: 'update_profile',
            args: { targetRole: 'AI Engineer', addSkills: ['Docker'] },
          },
          {
            id: 'c5',
            name: 'run_skill_gap_check',
            args: { targetRole: 'AI Engineer' },
          },
        ],
      })
      .mockResolvedValueOnce({
        functionCalls: [
          {
            id: 'c6',
            name: 'generate_summary_helper',
            args: {},
          },
        ],
      })
      .mockResolvedValueOnce({
        text: undefined,
      });

    // Nested generateRoadmapWithGemini call inside create_roadmap consumes one mock response
    generateContentMock.mockReset();
    generateContentMock
      .mockResolvedValueOnce({
        candidates: [{ content: { role: 'model', parts: [] } }],
        functionCalls: [
          { id: 'c1', name: 'create_roadmap', args: { targetRole: 'AI Engineer' } },
          { id: 'c2', name: 'find_internships', args: { query: 'AI', workMode: 'Remote' } },
          { id: 'c3', name: 'recommend_resources', args: { query: 'pgvector' } },
          { id: 'c4', name: 'update_profile', args: { addSkills: ['Docker'] } },
          { id: 'c5', name: 'run_skill_gap_check', args: {} },
        ],
      })
      // Call from nested generateRoadmapWithGemini inside create_roadmap
      .mockResolvedValueOnce({
        text: JSON.stringify({
          summary: 'Roadmap',
          estimatedWeeks: 12,
          milestones: [
            {
              phase: '01. Foundation',
              title: 'Setup',
              description: 'Init',
              skillsCovered: ['TS'],
              estimatedHours: 6,
              dueDate: 'Week 1',
            },
          ],
        }),
      })
      // Final turn answer after tool responses
      .mockResolvedValueOnce({
        text: '',
      });

    const userRow = {
      id: 1,
      uid: 'u1',
      email: 'a@b.com',
      name: 'Alex',
      photoUrl: null,
      university: 'Berkeley',
      major: 'CS',
      graduationYear: '2027',
      targetRole: 'Full-Stack AI Engineer',
      headline: '',
      bio: '',
      githubUrl: '',
      linkedinUrl: '',
      portfolioUrl: '',
      skills: [{ name: 'TypeScript', level: 'Intermediate' as const, category: 'Languages' }],
      goals: ['Ship apps'],
      resumeText: '',
      resumeFeedback: null,
      planTier: 'free' as const,
      onboardingCompleted: true,
      notificationsEnabled: false,
      dailyChallengeReminderTime: '09:00',
      challengeStreak: 0,
      lastChallengeDate: '',
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    const result = await runCareerAgentTurn(userRow, 'Set up everything', []);
    expect(result.toolCalls).toHaveLength(5);
    expect(result.refreshSlices).toEqual(expect.arrayContaining(['roadmap', 'profile', 'alerts']));
    expect(result.reply).toBe('Completed your request and updated your Career OS workspace.');
    expect(logAnalyticsEventMock).toHaveBeenCalledWith(1, 'agent_turn_completed', expect.any(Object));
  });

  it('extracts PDF text safely and destroys parser even when extraction throws', async () => {
    expect(await extractPdfTextFromBase64('')).toBe('');

    pdfGetTextMock.mockResolvedValueOnce({ text: '  Parsed Resume Text  ' });
    const text = await extractPdfTextFromBase64(
      `data:application/pdf;base64,${Buffer.from('PDF').toString('base64')}`
    );
    expect(text).toBe('Parsed Resume Text');
    expect(pdfDestroyMock).toHaveBeenCalledTimes(1);

    pdfGetTextMock.mockRejectedValueOnce(new Error('Corrupt PDF'));
    await expect(
      extractPdfTextFromBase64(Buffer.from('BAD').toString('base64'))
    ).rejects.toThrow('Corrupt PDF');
    expect(pdfDestroyMock).toHaveBeenCalledTimes(2);
  });

  it('maps AiServiceError statuses in handleAiRouteError and persists roadmaps in createRoadmapWithMilestones', async () => {
    const statusMock = vi.fn().mockReturnThis();
    const jsonMock = vi.fn();
    const res = { status: statusMock, json: jsonMock } as never;

    handleAiRouteError(res, 'Test', new AiServiceError('Busy', 503), 'Fallback');
    expect(statusMock).toHaveBeenCalledWith(503);
    expect(jsonMock).toHaveBeenCalledWith({ error: 'Busy' });

    handleAiRouteError(res, 'Test', 'non-error', 'Fallback msg');
    expect(statusMock).toHaveBeenCalledWith(500);
    expect(jsonMock).toHaveBeenCalledWith({ error: 'Fallback msg' });

    dbTransactionMock.mockImplementation(async (cb: (tx: unknown) => Promise<unknown>) => {
      const tx = {
        insert: vi
          .fn()
          .mockReturnValueOnce({
            values: vi.fn().mockReturnValue({
              returning: vi.fn().mockResolvedValue([{ id: 77, targetRole: 'Robotics' }]),
            }),
          })
          .mockReturnValueOnce({
            values: vi.fn().mockReturnValue({
              returning: vi.fn().mockResolvedValue([{ id: 88, title: 'ROS2 Basics' }]),
            }),
          }),
        update: vi.fn().mockReturnValue({
          set: vi.fn().mockReturnValue({
            where: vi.fn().mockResolvedValue([]),
          }),
        }),
      };
      return cb(tx);
    });

    const created = await createRoadmapWithMilestones({
      userId: 1,
      targetRole: 'Robotics',
      summary: 'Plan',
      estimatedWeeks: 12,
      milestones: [
        {
          phase: '01. Foundation',
          title: 'ROS2 Basics',
          description: 'Nodes and topics',
          skillsCovered: ['ROS2'],
          estimatedHours: 8,
          dueDate: 'Week 2',
        },
      ],
    });
    expect(created.roadmap.id).toBe(77);
    expect(created.milestones).toHaveLength(1);
  });
});
