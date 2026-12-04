// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const { selectMock, insertMock, updateMock } = vi.hoisted(() => ({
  selectMock: vi.fn(),
  insertMock: vi.fn(),
  updateMock: vi.fn(),
}));

vi.mock('../../src/db/index.ts', () => ({
  db: {
    select: selectMock,
    insert: insertMock,
    update: updateMock,
  },
}));

import { getOrCreateUser } from '../../src/db/users.ts';
import {
  getUserWorkspaceData,
  logAnalyticsEvent,
  runWeeklySkillGapCheck,
} from '../../src/server/dbHelpers.ts';
import {
  ensureCatalogSeeded,
  hydrateMissingEmbeddings,
  semanticSearch,
} from '../../src/server/seed.ts';

function chainRows(rows: unknown[]) {
  const c: Record<string, unknown> = {
    from: vi.fn(() => c),
    innerJoin: vi.fn(() => c),
    leftJoin: vi.fn(() => c),
    where: vi.fn(() => c),
    orderBy: vi.fn(() => c),
    limit: vi.fn().mockResolvedValue(rows),
    then: (resolve: (val: unknown) => unknown) => Promise.resolve(rows).then(resolve),
  };
  return c;
}

describe('seed, dbHelpers, and users repository unit tests', () => {
  const originalPostHog = process.env.POSTHOG_API_KEY;

  beforeEach(() => {
    selectMock.mockReset();
    insertMock.mockReset();
    updateMock.mockReset();
    vi.unstubAllGlobals();
  });

  afterEach(() => {
    if (originalPostHog === undefined) delete process.env.POSTHOG_API_KEY;
    else process.env.POSTHOG_API_KEY = originalPostHog;
  });

  it('getOrCreateUser updates existing user and inserts new user with default starter skills', async () => {
    selectMock.mockReturnValueOnce(
      chainRows([{ id: 5, uid: 'u5', name: '', photoUrl: null }])
    );
    updateMock.mockReturnValueOnce({
      set: vi.fn().mockReturnValue({
        where: vi.fn().mockReturnValue({
          returning: vi.fn().mockResolvedValue([{ id: 5, uid: 'u5', name: 'Taylor' }]),
        }),
      }),
    });

    const existing = await getOrCreateUser('u5', 'taylor@edu', 'Taylor', 'https://img');
    expect(existing.name).toBe('Taylor');

    selectMock.mockReturnValueOnce(chainRows([]));
    insertMock.mockReturnValueOnce({
      values: vi.fn().mockReturnValue({
        onConflictDoUpdate: vi.fn().mockReturnValue({
          returning: vi.fn().mockResolvedValue([{ id: 6, uid: 'u6', name: 'newuser' }]),
        }),
      }),
    });

    const inserted = await getOrCreateUser('u6', 'newuser@edu');
    expect(inserted.id).toBe(6);
  });

  it('logs analytics events and forwards to PostHog when configured', async () => {
    insertMock.mockReturnValue({
      values: vi.fn().mockResolvedValue([]),
    });
    const fetchMock = vi.fn().mockResolvedValue(new Response('ok', { status: 200 }));
    vi.stubGlobal('fetch', fetchMock);
    process.env.POSTHOG_API_KEY = 'phc_test';

    await logAnalyticsEvent(1, 'roadmap_generated', { role: 'AI' });
    expect(insertMock).toHaveBeenCalledTimes(1);
    expect(fetchMock).toHaveBeenCalledWith(
      expect.stringContaining('/capture/'),
      expect.objectContaining({ method: 'POST' })
    );
  });

  it('loads workspace data cleanly and runs weekly skill-gap check', async () => {
    const user = {
      id: 1,
      targetRole: 'Full-Stack AI Engineer',
      skills: [{ name: 'TypeScript', level: 'Intermediate', category: 'Languages' }],
    };

    // getUserWorkspaceData makes: 1 user select + 1 ensureDailyChallengeForUser select + 11 parallel selects
    selectMock
      .mockReturnValueOnce(chainRows([user]))
      .mockReturnValueOnce(chainRows([{ id: 99, title: 'Daily Challenge' }])) // ensureDailyChallengeForUser existing check
      .mockReturnValueOnce(chainRows([{ id: 10, targetRole: 'Full-Stack AI Engineer' }])) // roadmaps
      .mockReturnValueOnce(chainRows([{ id: 11, roadmapId: 10, title: 'Step 1', status: 'pending' }])) // milestones
      .mockReturnValueOnce(chainRows([])) // savedResources
      .mockReturnValueOnce(chainRows([])) // projects
      .mockReturnValueOnce(chainRows([])) // applications
      .mockReturnValueOnce(chainRows([])) // docs
      .mockReturnValueOnce(chainRows([])) // alerts
      .mockReturnValueOnce(chainRows([{ id: 99, title: 'Daily Challenge' }])) // challenges
      .mockReturnValueOnce(chainRows([])) // bookings
      .mockReturnValueOnce(chainRows([])) // agentMessages
      .mockReturnValueOnce(chainRows([])); // events

    const ws = await getUserWorkspaceData(1);
    expect(ws?.roadmap?.id).toBe(10);
    expect(ws?.milestones).toHaveLength(1);
    expect(ws?.dailyChallenge?.id).toBe(99);

    // runWeeklySkillGapCheck
    selectMock
      .mockReturnValueOnce(chainRows([user]))
      .mockReturnValueOnce(
        chainRows([
          {
            id: 1,
            title: 'Full-Stack AI Engineer',
            coreSkills: ['TypeScript', 'pgvector', 'PostgreSQL'],
          },
        ])
      )
      .mockReturnValueOnce(
        chainRows([
          {
            id: 20,
            phase: '01. Foundation',
            title: 'Learn pgvector',
            estimatedHours: 6,
            skillsCovered: ['pgvector'],
            status: 'pending',
          },
        ])
      );

    insertMock
      .mockReturnValueOnce({
        values: vi.fn().mockReturnValue({
          returning: vi.fn().mockResolvedValue([{ id: 1, alertType: 'skill_gap' }]),
        }),
      })
      .mockReturnValueOnce({
        values: vi.fn().mockReturnValue({
          returning: vi.fn().mockResolvedValue([{ id: 2, alertType: 'roadmap_reminder' }]),
        }),
      })
      .mockReturnValueOnce({ values: vi.fn().mockResolvedValue([]) });

    const audit = await runWeeklySkillGapCheck(1);
    expect(audit.missingSkills).toEqual(['pgvector', 'PostgreSQL']);
    expect(audit.alertsCreated).toHaveLength(2);
  });

  it('seeds catalog once and executes semanticSearch in pgvector and keyword modes', async () => {
    insertMock.mockReturnValue({
      values: vi.fn().mockReturnValue({
        onConflictDoNothing: vi.fn().mockResolvedValue([]),
      }),
    });
    selectMock
      .mockReturnValueOnce(chainRows([{ id: 1 }])) // existingResources
      .mockReturnValueOnce(chainRows([{ id: 1 }])); // existingOpps
    await ensureCatalogSeeded();

    // hydrateMissingEmbeddings: 3 selects returning empty
    selectMock
      .mockReturnValueOnce(chainRows([]))
      .mockReturnValueOnce(chainRows([]))
      .mockReturnValueOnce(chainRows([]));
    await hydrateMissingEmbeddings(async () => [0.1, 0.2]);

    // pgvector mode
    selectMock
      .mockReturnValueOnce(chainRows([]))
      .mockReturnValueOnce(chainRows([]))
      .mockReturnValueOnce(chainRows([]))
      .mockReturnValueOnce(chainRows([{ id: 1, title: 'AI Eng', similarity: 0.91 }]))
      .mockReturnValueOnce(chainRows([]))
      .mockReturnValueOnce(chainRows([]));
    const vecRes = await semanticSearch('ai', async () => [0.1, 0.2], 5);
    expect(vecRes.mode).toBe('pgvector');
    expect(vecRes.careers).toHaveLength(1);

    // keyword fallback mode
    selectMock
      .mockReturnValueOnce(chainRows([]))
      .mockReturnValueOnce(chainRows([]))
      .mockReturnValueOnce(chainRows([]))
      .mockReturnValueOnce(chainRows([{ id: 2, title: 'Backend Go' }]))
      .mockReturnValueOnce(chainRows([]))
      .mockReturnValueOnce(chainRows([]));
    const kwRes = await semanticSearch('go', async () => null, 5);
    expect(kwRes.mode).toBe('keyword');
    expect(kwRes.careers).toHaveLength(1);
  });
});
