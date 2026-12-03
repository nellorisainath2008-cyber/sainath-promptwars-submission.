import { and, desc, eq } from 'drizzle-orm';
import { CAREER_ROADMAP_BLUEPRINTS } from '../data/careerRoadmapBlueprints.ts';
import { db } from '../db/index.ts';
import { careerAlerts, dailyChallenges, roadmapMilestones, users } from '../db/schema.ts';

export function getTodayDateString(): string {
  return new Date().toISOString().slice(0, 10);
}

export function getYesterdayDateString(todayStr: string): string {
  const date = new Date(`${todayStr}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() - 1);
  return date.toISOString().slice(0, 10);
}

function dayHash(input: string): number {
  let hash = 0;
  for (let i = 0; i < input.length; i++) {
    hash = (hash * 31 + input.charCodeAt(i)) >>> 0;
  }
  return hash;
}

export interface DailyChallengeDraft {
  challengeDate: string;
  careerFocus: string;
  title: string;
  prompt: string;
  category: 'Technical Build' | 'Skill Drill' | 'Career Proof' | 'Interview Prep';
  estimatedMinutes: number;
  xpPoints: number;
}

export function buildDailyChallengeDraft(params: {
  targetRole: string;
  dateStr?: string;
  nextMilestoneTitle?: string | null;
  nextMilestoneSkills?: string[];
  userSkills?: string[];
  variant?: number;
}): DailyChallengeDraft {
  const dateStr = params.dateStr || getTodayDateString();
  const targetRole = params.targetRole.trim() || 'Full-Stack AI Engineer';
  const blueprint =
    CAREER_ROADMAP_BLUEPRINTS.find(
      (bp) => bp.title.toLowerCase() === targetRole.toLowerCase()
    ) ||
    CAREER_ROADMAP_BLUEPRINTS.find((bp) =>
      targetRole.toLowerCase().includes(bp.title.toLowerCase().split(' ')[0])
    );

  const skillPool = Array.from(
    new Set([
      ...(params.nextMilestoneSkills || []),
      ...(blueprint?.coreSkills || []),
      ...(params.userSkills || []),
    ])
  ).filter(Boolean);

  const seed = dayHash(`${dateStr}:${targetRole}:${params.variant || 0}`);
  const primarySkill = skillPool[seed % Math.max(skillPool.length, 1)] || targetRole;
  const secondarySkill =
    skillPool[(seed + 1) % Math.max(skillPool.length, 1)] || 'System Design';
  const milestoneTitle = params.nextMilestoneTitle?.trim();

  const templates: Array<Omit<DailyChallengeDraft, 'challengeDate' | 'careerFocus'>> = [
    {
      title: `20-Min Deep Drill: ${primarySkill}`,
      prompt: milestoneTitle
        ? `Advance "${milestoneTitle}" by writing a focused 20-minute implementation or worked example applying ${primarySkill} with ${secondarySkill}, and record one verifiable takeaway.`
        : `Complete a focused 20-minute applied drill in ${primarySkill} for ${targetRole} and capture a concrete example you can reference in interviews.`,
      category: 'Skill Drill',
      estimatedMinutes: 20,
      xpPoints: 25,
    },
    {
      title: `Micro-Build Proof: ${primarySkill} + ${secondarySkill}`,
      prompt: `Create one small, shippable artifact or prototype combining ${primarySkill} and ${secondarySkill} tailored to ${targetRole}. Document the input, output, and one measurable check.`,
      category: 'Technical Build',
      estimatedMinutes: 30,
      xpPoints: 35,
    },
    {
      title: `Interview Framing: Explain ${primarySkill}`,
      prompt: `Write a crisp 4-sentence technical answer explaining a real tradeoff when using ${primarySkill} in a ${targetRole} workflow, including how you verify correctness.`,
      category: 'Interview Prep',
      estimatedMinutes: 15,
      xpPoints: 20,
    },
    {
      title: `Portfolio Proof Audit for ${targetRole}`,
      prompt: milestoneTitle
        ? `Review your progress toward "${milestoneTitle}" and refine one bullet point, repository README section, or measurable outcome demonstrating ${primarySkill}.`
        : `Audit one recent project or case study and rewrite its summary to highlight measurable impact using ${primarySkill} and ${secondarySkill}.`,
      category: 'Career Proof',
      estimatedMinutes: 20,
      xpPoints: 25,
    },
  ];

  const chosen = templates[seed % templates.length];

  return {
    challengeDate: dateStr,
    careerFocus: targetRole,
    ...chosen,
  };
}

export async function ensureDailyChallengeForUser(
  userId: number,
  existingUser?: typeof users.$inferSelect
) {
  const todayStr = getTodayDateString();

  const [existingToday] = await db
    .select()
    .from(dailyChallenges)
    .where(
      and(
        eq(dailyChallenges.userId, userId),
        eq(dailyChallenges.challengeDate, todayStr)
      )
    )
    .orderBy(desc(dailyChallenges.id))
    .limit(1);

  if (existingToday) {
    return existingToday;
  }

  const user =
    existingUser ??
    (await db.select().from(users).where(eq(users.id, userId)).limit(1))[0];
  if (!user) return null;

  const pendingMilestones = await db
    .select()
    .from(roadmapMilestones)
    .where(eq(roadmapMilestones.userId, userId))
    .orderBy(roadmapMilestones.sortOrder, roadmapMilestones.id);

  const nextPending = pendingMilestones.find((m) => m.status !== 'completed') || null;
  const draft = buildDailyChallengeDraft({
    targetRole: user.targetRole || 'Full-Stack AI Engineer',
    dateStr: todayStr,
    nextMilestoneTitle: nextPending?.title,
    nextMilestoneSkills: nextPending?.skillsCovered || [],
    userSkills: (user.skills || []).map((s) => s.name),
  });

  const [created] = await db
    .insert(dailyChallenges)
    .values({
      userId,
      challengeDate: draft.challengeDate,
      careerFocus: draft.careerFocus,
      title: draft.title,
      prompt: draft.prompt,
      category: draft.category,
      estimatedMinutes: draft.estimatedMinutes,
      xpPoints: draft.xpPoints,
      status: 'pending',
    })
    .returning();

  if (user.notificationsEnabled) {
    await db.insert(careerAlerts).values({
      userId,
      alertType: 'daily_challenge',
      title: `Daily Challenge (${todayStr}): ${created.title}`,
      message: created.prompt,
      missingSkills: [created.careerFocus, created.category],
    });
  }

  return created;
}
