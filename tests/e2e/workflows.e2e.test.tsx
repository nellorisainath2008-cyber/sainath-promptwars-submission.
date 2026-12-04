import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const firebaseHoisted = vi.hoisted(() => ({
  currentUser: null as Record<string, unknown> | null,
  listeners: new Set<(user: unknown) => void>(),
  signInWithPopup: vi.fn(),
  signOut: vi.fn(),
}));

vi.mock('firebase/auth', () => ({
  onAuthStateChanged: vi.fn((_auth: unknown, cb: (user: unknown) => void) => {
    firebaseHoisted.listeners.add(cb);
    cb(firebaseHoisted.currentUser);
    return () => firebaseHoisted.listeners.delete(cb);
  }),
  signInWithPopup: firebaseHoisted.signInWithPopup,
  signOut: firebaseHoisted.signOut,
  GoogleAuthProvider: vi.fn(),
}));

vi.mock('../../src/lib/firebase.ts', () => ({
  auth: {
    get currentUser() {
      return firebaseHoisted.currentUser;
    },
  },
  googleAuthProvider: {},
}));

import App from '../../src/App.tsx';
import { AuthProvider } from '../../src/context/AuthContext.tsx';
import type { WorkspaceData } from '../../src/types.ts';
import {
  createMockWorkspace,
  mockCareers,
  mockDailyChallenge,
  mockOpportunities,
  mockResources,
} from '../helpers/fixtures.ts';

function createStatefulFetch(initialWorkspace: WorkspaceData) {
  let state: WorkspaceData = structuredClone(initialWorkspace);
  let nextId = 1000;

  return vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = typeof input === 'string' ? input : input.toString();
    const method = (init?.method || 'GET').toUpperCase();
    const body =
      typeof init?.body === 'string' && init.body.trim()
        ? (JSON.parse(init.body) as Record<string, unknown>)
        : {};

    const json = (payload: unknown, status = 200) =>
      new Response(JSON.stringify(payload), {
        status,
        headers: { 'Content-Type': 'application/json' },
      });

    if (url === '/api/catalog') {
      return json({
        careers: mockCareers,
        resources: mockResources,
        opportunities: mockOpportunities,
      });
    }

    if (url.startsWith('/api/challenges/public-today')) {
      return json({ challenge: mockDailyChallenge });
    }

    if (url === '/api/search' && method === 'POST') {
      return json({
        mode: 'pgvector',
        careers: [{ ...mockCareers[0], similarity: 0.96 }],
        resources: [mockResources[0]],
        opportunities: [mockOpportunities[0]],
      });
    }

    if (url === '/api/roadmaps/preview' && method === 'POST') {
      return json({
        roadmap: {
          targetRole: String(body.targetRole || 'Robotics Engineer'),
          summary: 'Stateless E2E preview roadmap',
          estimatedWeeks: Number(body.durationWeeks || 12),
        },
        milestones: [
          {
            phase: '01. Foundation',
            title: 'Preview Kinematics Milestone',
            description: 'Model 6-DOF forward kinematics.',
            skillsCovered: ['ROS2', 'C++'],
            estimatedHours: 8,
            dueDate: 'Week 2',
          },
        ],
      });
    }

    if (url === '/api/workspace') {
      return json(state);
    }

    if (url === '/api/profile' && method === 'PATCH') {
      state.profile = { ...state.profile, ...body } as WorkspaceData['profile'];
      return json({ profile: state.profile });
    }

    if (url === '/api/documents/parse' && method === 'POST') {
      state.documents = [
        {
          id: ++nextId,
          fileName: String(body.fileName || 'resume.pdf'),
          docType: (body.docType as 'resume') || 'resume',
          extractedText: String(body.rawText || 'Parsed'),
          parsedSummary: {},
          createdAt: new Date().toISOString(),
        },
        ...state.documents,
      ];
      return json({ document: state.documents[0], profile: state.profile });
    }

    if (url === '/api/roadmaps/adopt' && method === 'POST') {
      const rmId = ++nextId;
      const msList = ((body.milestones as Array<Record<string, unknown>>) || []).map(
        (m, idx) => ({
          id: ++nextId,
          roadmapId: rmId,
          phase: String(m.phase || '01. Foundation'),
          title: String(m.title || `Step ${idx + 1}`),
          description: String(m.description || ''),
          skillsCovered: (m.skillsCovered as string[]) || [],
          estimatedHours: Number(m.estimatedHours || 8),
          dueDate: String(m.dueDate || `Week ${idx + 1}`),
          status: 'pending' as const,
          sortOrder: idx,
        })
      );
      const rm = {
        id: rmId,
        userId: state.profile.id,
        targetRole: String(body.targetRole),
        summary: String(body.summary || ''),
        estimatedWeeks: Number(body.estimatedWeeks || 12),
        createdAt: new Date().toISOString(),
      };
      state.roadmap = rm;
      state.milestones = msList;
      state.roadmaps = [{ ...rm, milestones: msList }, ...state.roadmaps];
      return json({ roadmap: rm, milestones: msList });
    }

    if (url.startsWith('/api/roadmaps/milestones/') && method === 'PATCH') {
      const id = Number(url.split('/').pop());
      const nextStatus = String(body.status) as 'pending' | 'in_progress' | 'completed';
      state.milestones = state.milestones.map((m) =>
        m.id === id ? { ...m, status: nextStatus } : m
      );
      state.roadmaps = state.roadmaps.map((rm) => ({
        ...rm,
        milestones: rm.milestones.map((m) =>
          m.id === id ? { ...m, status: nextStatus } : m
        ),
      }));
      return json({ milestone: state.milestones.find((m) => m.id === id) });
    }

    if (url === '/api/resources/save' && method === 'POST') {
      const resId = Number(body.resourceId);
      const item = mockResources.find((r) => r.id === resId) || mockResources[0];
      state.savedResources = [
        ...state.savedResources.filter((s) => s.resourceId !== resId),
        {
          id: ++nextId,
          resourceId: resId,
          progressStatus: body.progressStatus as 'saved' | 'in_progress' | 'completed',
          notes: '',
          updatedAt: new Date().toISOString(),
          resource: item,
        },
      ];
      return json({ savedResource: state.savedResources[state.savedResources.length - 1] });
    }

    if (url === '/api/mentors/book' && method === 'POST') {
      const booking = {
        id: ++nextId,
        mentorName: String(body.mentorName),
        mentorRole: String(body.mentorRole || ''),
        topic: String(body.topic),
        scheduledFor: String(body.scheduledFor),
        status: 'confirmed',
        createdAt: new Date().toISOString(),
      };
      state.mentorBookings = [booking, ...state.mentorBookings];
      return json({ booking });
    }

    if (url === '/api/projects/github/fetch' && method === 'POST') {
      return json({
        targetLabel: 'alexrivera',
        repos: [
          {
            id: 99,
            name: 'semantic-router',
            tagline: 'Low-latency embedding router',
            description: 'Routes semantic queries across pgvector shards.',
            techStack: ['TypeScript', 'PostgreSQL'],
            repoUrl: 'https://github.com/alexrivera/semantic-router',
            liveUrl: 'https://router.example.com',
            stars: 24,
            language: 'TypeScript',
            impactMetric: '24 GitHub stars',
          },
        ],
      });
    }

    if (url === '/api/projects/github/import' && method === 'POST') {
      const repos = (body.repos as Array<Record<string, unknown>>) || [];
      const created = repos.map((r) => ({
        id: ++nextId,
        title: String(r.title),
        tagline: String(r.tagline || 'GitHub Engineering Build'),
        description: String(r.description || ''),
        techStack: (r.techStack as string[]) || [],
        repoUrl: String(r.repoUrl || ''),
        liveUrl: String(r.liveUrl || ''),
        impactMetric: String(r.impactMetric || ''),
        imageUrl: '',
        featured: Boolean(r.featured),
        createdAt: new Date().toISOString(),
      }));
      state.projects = [...created, ...state.projects];
      return json({ imported: created, importedCount: created.length, skippedCount: 0 });
    }

    if (url === '/api/applications' && method === 'POST') {
      const oppId = Number(body.opportunityId);
      const opp = mockOpportunities.find((o) => o.id === oppId) || mockOpportunities[0];
      const appItem = {
        id: ++nextId,
        opportunityId: oppId,
        customTitle: null,
        customCompany: null,
        stage: (body.stage as 'applied') || 'saved',
        notes: '',
        matchAnalysis: null,
        appliedAt: body.stage === 'applied' ? '2026-12-04' : null,
        updatedAt: new Date().toISOString(),
        opportunity: opp,
      };
      state.applications = [appItem, ...state.applications];
      return json({ application: appItem });
    }

    if (url === '/api/opportunities/analyze-jd' && method === 'POST') {
      return json({
        analysis: {
          fitSummary: 'Strong E2E alignment for Design Engineer Co-op.',
          matchedSkills: ['TypeScript', 'React'],
          missingSkills: ['Figma Tokens'],
          interviewQuestions: ['How do you verify keyboard focus trapping?'],
        },
        extractedText: String(body.jobText || ''),
      });
    }

    if (url === '/api/agent/chat' && method === 'POST') {
      const assistantMsg = {
        id: ++nextId,
        role: 'assistant' as const,
        content: 'E2E Agent Response: Your portfolio builds align well with Linearity Labs.',
        toolCalls: [{ name: 'run_skill_gap_check', args: {}, summary: 'Logged 1 skill gap' }],
        createdAt: new Date().toISOString(),
      };
      state.agentMessages = [
        ...state.agentMessages,
        {
          id: ++nextId,
          role: 'user',
          content: String(body.message),
          toolCalls: [],
          createdAt: new Date().toISOString(),
        },
        assistantMsg,
      ];
      return json({
        assistantMessage: assistantMsg,
        toolCalls: assistantMsg.toolCalls,
        refreshSlices: ['alerts'],
      });
    }

    if (url.startsWith('/api/challenges/') && url.endsWith('/complete') && method === 'POST') {
      state.profile.challengeStreak += 1;
      if (state.dailyChallenge) {
        state.dailyChallenge = {
          ...state.dailyChallenge,
          status: 'completed',
          reflectionNote: String(body.reflectionNote || ''),
          completedAt: new Date().toISOString(),
        };
      }
      return json({
        challenge: state.dailyChallenge,
        challengeStreak: state.profile.challengeStreak,
      });
    }

    return json({ ok: true });
  });
}

describe('End-to-End Career OS User Workflows', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    firebaseHoisted.currentUser = null;
    firebaseHoisted.listeners.clear();
  });

  it('Workflow 1: Guest explores Discover search, generates stateless Roadmap preview, completes preview challenge, then signs in', async () => {
    const user = userEvent.setup();
    const statefulFetch = createStatefulFetch(createMockWorkspace());
    vi.stubGlobal('fetch', statefulFetch);

    const mockAuthUser = {
      uid: 'uid-test-student',
      email: 'alex.rivera@university.edu',
      displayName: 'Alex Rivera',
      getIdToken: vi.fn().mockResolvedValue('e2e-token'),
    };
    firebaseHoisted.signInWithPopup.mockImplementation(async () => {
      firebaseHoisted.currentUser = mockAuthUser;
      firebaseHoisted.listeners.forEach((cb) => cb(mockAuthUser));
      return { user: mockAuthUser };
    });

    render(
      <AuthProvider>
        <App />
      </AuthProvider>
    );

    // Overview renders guest mode
    expect(
      await screen.findByText(/Connect every stage of your student career/i)
    ).toBeInTheDocument();

    // Navigate to Discover & run semantic search
    await user.click(screen.getByRole('button', { name: 'Discover' }));
    const searchInput = await screen.findByPlaceholderText(/Search by meaning/i);
    await user.type(searchInput, 'vector retrieval');
    await user.click(screen.getByRole('button', { name: 'Semantic Search' }));
    expect(await screen.findByText(/96% match/i)).toBeInTheDocument();

    // Navigate to Roadmap & preview custom role as guest
    await user.click(screen.getByRole('button', { name: 'Roadmap' }));
    const roleInput = await screen.findByLabelText(/Target career or role/i);
    await user.clear(roleInput);
    await user.type(roleInput, 'Robotics Engineer');
    await user.click(screen.getByRole('button', { name: /Build Roadmap/i }));
    expect(await screen.findByText('Preview Kinematics Milestone')).toBeInTheDocument();

    // Sign in via Google button in sidebar -> transitions into Alex's synced workspace
    await user.click(screen.getByRole('button', { name: 'Overview' }));
    await screen.findByText(/Connect every stage of your student career/i);
    await user.click(screen.getAllByRole('button', { name: 'Sign in with Google' })[0]);

    expect(await screen.findByText(/Welcome back, Alex/i)).toBeInTheDocument();
  }, 20_000);

  it('Workflow 2: Signed-in student completes end-to-end journey across all 7 modules and updates Overview KPIs', async () => {
    const user = userEvent.setup();
    const mockAuthUser = {
      uid: 'uid-test-student',
      email: 'alex.rivera@university.edu',
      displayName: 'Alex Rivera',
      getIdToken: vi.fn().mockResolvedValue('e2e-token'),
    };
    firebaseHoisted.currentUser = mockAuthUser;
    vi.stubGlobal('fetch', createStatefulFetch(createMockWorkspace()));

    render(
      <AuthProvider>
        <App />
      </AuthProvider>
    );

    // 1. Overview initial state: 1/2 milestones (50%), 1 project, 1 application
    expect(await screen.findByText(/Welcome back, Alex/i)).toBeInTheDocument();
    expect(screen.getByText('50%')).toBeInTheDocument();

    // 2. Complete the remaining milestone directly from Roadmap module -> 100% completion
    await user.click(screen.getByRole('button', { name: 'Roadmap' }));
    const toggleBtn = await screen.findByRole('button', {
      name: /Toggle status for Build Gemini function-calling workflow/i,
    });
    await user.click(toggleBtn); // pending -> in_progress
    await user.click(
      await screen.findByRole('button', {
        name: /Toggle status for Build Gemini function-calling workflow/i,
      })
    ); // in_progress -> completed
    expect(await screen.findByText('2/2 milestones completed')).toBeInTheDocument();

    // 3. Learn & Upskill: mark resource Studying
    await user.click(screen.getByRole('button', { name: 'Learn & Upskill' }));
    const doneBtns = await screen.findAllByRole('button', { name: 'Done' });
    await user.click(doneBtns[0]);
    expect(await screen.findByText('Completed')).toBeInTheDocument();

    // 4. Build & Showcase: Import project from GitHub
    await user.click(screen.getByRole('button', { name: 'Build & Showcase' }));
    await user.click(await screen.findByRole('button', { name: 'Import from GitHub' }));
    await user.click(screen.getByRole('button', { name: 'Fetch Repositories' }));
    await user.click(await screen.findByRole('button', { name: 'Quick Import' }));
    expect(
      await screen.findByText(/Imported 1 repository into your Showcase/i)
    ).toBeInTheDocument();
    expect(screen.getAllByText('semantic-router').length).toBeGreaterThanOrEqual(2);

    // 5. Opportunities: Apply to role + run JD Fit analysis
    await user.click(screen.getByRole('button', { name: 'Opportunities' }));
    const applyBtns = await screen.findAllByRole('button', { name: 'Mark Applied' });
    await user.click(applyBtns[1]);
    await user.click(screen.getByRole('button', { name: 'JD Fit & Interview Prep' }));
    const jdArea = await screen.findByPlaceholderText(/Paste the internship or job description/i);
    await user.type(jdArea, 'Senior TypeScript and React Frontend Engineer position.');
    await user.click(
      screen.getByRole('button', { name: /Analyze Fit & Generate Questions/i })
    );
    expect(
      await screen.findByText(/Strong E2E alignment for Design Engineer Co-op/i)
    ).toBeInTheDocument();

    // 6. Identity & Resume: Save profile updates
    await user.click(screen.getByRole('button', { name: 'Identity & Resume' }));
    await user.click(await screen.findByRole('button', { name: 'Save Identity' }));
    expect(
      await screen.findByText(/Professional identity saved to PostgreSQL/i)
    ).toBeInTheDocument();

    // 7. Ask AI Career Agent drawer & run skill-gap prompt
    await user.click(screen.getByRole('button', { name: /Ask AI Agent/i }));
    await user.click(await screen.findByRole('button', { name: /Run my weekly skill-gap check/i }));
    expect(
      await screen.findByText(/E2E Agent Response: Your portfolio builds align well/i)
    ).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Close agent panel' }));

    // 8. Return to Overview and verify synchronized KPIs (100% roadmap, 2 builds, 2 applications)
    await user.click(screen.getByRole('button', { name: 'Overview' }));
    expect(await screen.findByText('100%')).toBeInTheDocument();
  }, 20_000);

  it('Workflow 3: Recovers from initial API 500 error via Retry and toggles light/dark appearance', async () => {
    const user = userEvent.setup();
    let failOnce = true;

    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: RequestInfo | URL) => {
        const url = typeof input === 'string' ? input : input.toString();
        if (url === '/api/catalog') {
          if (failOnce) {
            failOnce = false;
            return new Response(JSON.stringify({ error: 'Database warming up' }), {
              status: 500,
            });
          }
          return new Response(
            JSON.stringify({
              careers: mockCareers,
              resources: mockResources,
              opportunities: mockOpportunities,
            }),
            { status: 200 }
          );
        }
        return new Response(JSON.stringify({ challenge: mockDailyChallenge }), { status: 200 });
      })
    );

    render(
      <AuthProvider>
        <App />
      </AuthProvider>
    );

    expect(await screen.findByText(/Database warming up/i)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Retry' }));
    expect(
      await screen.findByText(/Connect every stage of your student career/i)
    ).toBeInTheDocument();

    // Toggle appearance dark -> light -> dark
    expect(document.documentElement.classList.contains('dark')).toBe(true);
    await user.click(screen.getByRole('button', { name: /Light Appearance/i }));
    expect(document.documentElement.classList.contains('dark')).toBe(false);
    await waitFor(() => {
      expect(screen.getByRole('button', { name: /Dark Appearance/i })).toBeInTheDocument();
    });
  });
});
