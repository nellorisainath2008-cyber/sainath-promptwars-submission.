// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from 'vitest';

const { selectMock, insertMock } = vi.hoisted(() => ({
  selectMock: vi.fn(),
  insertMock: vi.fn(),
}));

vi.mock('../../src/db/index.ts', () => ({
  db: {
    select: selectMock,
    insert: insertMock,
  },
}));

import {
  buildDailyChallengeDraft,
  ensureDailyChallengeForUser,
  getTodayDateString,
  getYesterdayDateString,
} from '../../src/server/challenges.ts';

function createChainResult(rows: unknown[]) {
  const chain: Record<string, unknown> = {
    from: vi.fn(() => chain),
    where: vi.fn(() => chain),
    orderBy: vi.fn(() => chain),
    limit: vi.fn().mockResolvedValue(rows),
    then: (resolve: (val: unknown) => unknown) => Promise.resolve(rows).then(resolve),
  };
  return chain;
}

describe('challenges unit tests', () => {
  beforeEach(() => {
    selectMock.mockReset();
    insertMock.mockReset();
  });

  it('computes today and yesterday UTC date strings accurately across month/leap boundaries', () => {
    expect(getTodayDateString()).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(getYesterdayDateString('2026-03-01')).toBe('2026-02-28');
    expect(getYesterdayDateString('2024-03-01')).toBe('2024-02-29');
    expect(getYesterdayDateString('2026-01-01')).toBe('2025-12-31');
  });

  it('generates deterministic daily challenge drafts seeded by date, role, and variant', () => {
    const d1 = buildDailyChallengeDraft({
      targetRole: 'Full-Stack AI Engineer',
      dateStr: '2026-12-04',
      nextMilestoneTitle: 'Build HNSW index',
      nextMilestoneSkills: ['pgvector', 'PostgreSQL'],
      userSkills: ['TypeScript'],
      variant: 0,
    });
    const d1Repeat = buildDailyChallengeDraft({
      targetRole: 'Full-Stack AI Engineer',
      dateStr: '2026-12-04',
      nextMilestoneTitle: 'Build HNSW index',
      nextMilestoneSkills: ['pgvector', 'PostgreSQL'],
      userSkills: ['TypeScript'],
      variant: 0,
    });
    const dVariant = buildDailyChallengeDraft({
      targetRole: 'Full-Stack AI Engineer',
      dateStr: '2026-12-04',
      nextMilestoneTitle: 'Build HNSW index',
      nextMilestoneSkills: ['pgvector', 'PostgreSQL'],
      userSkills: ['TypeScript'],
      variant: 1,
    });

    expect(d1).toEqual(d1Repeat);
    expect(d1.challengeDate).toBe('2026-12-04');
    expect(d1.careerFocus).toBe('Full-Stack AI Engineer');
    expect(d1.estimatedMinutes).toBeGreaterThanOrEqual(15);
    expect(d1.xpPoints).toBeGreaterThanOrEqual(20);
    expect(dVariant.title).not.toBe(d1.title);
  });

  it('falls back cleanly for unknown roles with empty skill pools', () => {
    const custom = buildDailyChallengeDraft({
      targetRole: 'Quantum Acoustic Designer',
      dateStr: '2026-12-04',
    });
    expect(custom.careerFocus).toBe('Quantum Acoustic Designer');
    expect(custom.prompt).toContain('Quantum Acoustic Designer');
  });

  it('returns existing daily challenge when already created today', async () => {
    const existing = { id: 9, title: 'Existing Challenge' };
    selectMock.mockReturnValueOnce(createChainResult([existing]));

    const result = await ensureDailyChallengeForUser(1);
    expect(result).toEqual(existing);
    expect(insertMock).not.toHaveBeenCalled();
  });

  it('creates a new daily challenge and notification alert when notificationsEnabled is true', async () => {
    const createdChallenge = {
      id: 14,
      challengeDate: getTodayDateString(),
      careerFocus: 'Full-Stack AI Engineer',
      title: '20-Min Deep Drill: TypeScript',
      prompt: 'Practice TypeScript.',
      category: 'Skill Drill',
      estimatedMinutes: 20,
      xpPoints: 25,
      status: 'pending',
    };

    selectMock
      .mockReturnValueOnce(createChainResult([])) // existingToday
      .mockReturnValueOnce(
        createChainResult([{ id: 101, title: 'Learn pgvector', status: 'pending', skillsCovered: ['pgvector'] }])
      );

    insertMock
      .mockReturnValueOnce({
        values: vi.fn().mockReturnValue({
          returning: vi.fn().mockResolvedValue([createdChallenge]),
        }),
      })
      .mockReturnValueOnce({
        values: vi.fn().mockResolvedValue([]),
      });

    const res = await ensureDailyChallengeForUser(1, {
      id: 1,
      uid: 'u1',
      email: 'u1@edu',
      name: 'Student',
      photoUrl: null,
      university: 'MIT',
      major: 'CS',
      graduationYear: '2027',
      targetRole: 'Full-Stack AI Engineer',
      headline: '',
      bio: '',
      githubUrl: '',
      linkedinUrl: '',
      portfolioUrl: '',
      skills: [{ name: 'TypeScript', level: 'Intermediate', category: 'Languages' }],
      goals: [],
      resumeText: '',
      resumeFeedback: null,
      planTier: 'free',
      onboardingCompleted: true,
      notificationsEnabled: true,
      dailyChallengeReminderTime: '09:00',
      challengeStreak: 0,
      lastChallengeDate: '',
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    expect(res).toEqual(createdChallenge);
    expect(insertMock).toHaveBeenCalledTimes(2);
  });

  it('returns null if user does not exist', async () => {
    selectMock
      .mockReturnValueOnce(createChainResult([]))
      .mockReturnValueOnce(createChainResult([]));

    const res = await ensureDailyChallengeForUser(999);
    expect(res).toBeNull();
  });
});
