import { desc, eq } from 'drizzle-orm';
import { db } from '../db/index.ts';
import {
  agentMessages,
  analyticsEvents,
  applications,
  careerAlerts,
  careerPaths,
  dailyChallenges,
  learningResources,
  mentorBookings,
  opportunities,
  projects,
  roadmapMilestones,
  roadmaps,
  savedResources,
  uploadedDocuments,
  users,
} from '../db/schema.ts';
import { ensureDailyChallengeForUser } from './challenges.ts';

export async function logAnalyticsEvent(
  userId: number,
  eventName: string,
  properties: Record<string, unknown> = {}
) {
  try {
    await db.insert(analyticsEvents).values({
      userId,
      eventName,
      properties,
    });

    const posthogKey = process.env.POSTHOG_API_KEY;
    const posthogHost = process.env.POSTHOG_HOST || 'https://us.i.posthog.com';
    if (posthogKey) {
      fetch(`${posthogHost}/capture/`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          api_key: posthogKey,
          event: eventName,
          distinct_id: `user_${userId}`,
          properties,
        }),
      }).catch(() => {});
    }
  } catch (error) {
    console.warn('Analytics event logging skipped:', error);
  }
}

export async function getUserWorkspaceData(userId: number) {
  try {
    const [user] = await db.select().from(users).where(eq(users.id, userId)).limit(1);
    if (!user) {
      throw new Error('User profile not found.');
    }

    await ensureDailyChallengeForUser(userId, user);

    const [
      userRoadmaps,
      milestones,
      userSavedResources,
      userProjects,
      userApplications,
      userDocs,
      userAlerts,
      userChallenges,
      userBookings,
      userMessages,
      userEvents,
    ] = await Promise.all([
      db
        .select()
        .from(roadmaps)
        .where(eq(roadmaps.userId, userId))
        .orderBy(desc(roadmaps.createdAt), desc(roadmaps.id))
        .limit(20),
      db
        .select()
        .from(roadmapMilestones)
        .where(eq(roadmapMilestones.userId, userId))
        .orderBy(roadmapMilestones.sortOrder, roadmapMilestones.id),
      db
        .select({
          id: savedResources.id,
          resourceId: savedResources.resourceId,
          progressStatus: savedResources.progressStatus,
          notes: savedResources.notes,
          updatedAt: savedResources.updatedAt,
          resource: {
            id: learningResources.id,
            title: learningResources.title,
            provider: learningResources.provider,
            category: learningResources.category,
            resourceType: learningResources.resourceType,
            difficulty: learningResources.difficulty,
            duration: learningResources.duration,
            url: learningResources.url,
            skills: learningResources.skills,
          },
        })
        .from(savedResources)
        .innerJoin(learningResources, eq(savedResources.resourceId, learningResources.id))
        .where(eq(savedResources.userId, userId)),
      db
        .select()
        .from(projects)
        .where(eq(projects.userId, userId))
        .orderBy(desc(projects.featured), desc(projects.createdAt)),
      db
        .select({
          id: applications.id,
          opportunityId: applications.opportunityId,
          customTitle: applications.customTitle,
          customCompany: applications.customCompany,
          stage: applications.stage,
          notes: applications.notes,
          matchAnalysis: applications.matchAnalysis,
          appliedAt: applications.appliedAt,
          updatedAt: applications.updatedAt,
          opportunity: {
            id: opportunities.id,
            title: opportunities.title,
            company: opportunities.company,
            location: opportunities.location,
            workMode: opportunities.workMode,
            opportunityType: opportunities.opportunityType,
            compensation: opportunities.compensation,
            deadline: opportunities.deadline,
            applyUrl: opportunities.applyUrl,
            requiredSkills: opportunities.requiredSkills,
          },
        })
        .from(applications)
        .leftJoin(opportunities, eq(applications.opportunityId, opportunities.id))
        .where(eq(applications.userId, userId))
        .orderBy(desc(applications.updatedAt)),
      db
        .select()
        .from(uploadedDocuments)
        .where(eq(uploadedDocuments.userId, userId))
        .orderBy(desc(uploadedDocuments.createdAt))
        .limit(10),
      db
        .select()
        .from(careerAlerts)
        .where(eq(careerAlerts.userId, userId))
        .orderBy(desc(careerAlerts.createdAt))
        .limit(20),
      db
        .select()
        .from(dailyChallenges)
        .where(eq(dailyChallenges.userId, userId))
        .orderBy(desc(dailyChallenges.challengeDate), desc(dailyChallenges.id))
        .limit(10),
      db
        .select()
        .from(mentorBookings)
        .where(eq(mentorBookings.userId, userId))
        .orderBy(desc(mentorBookings.createdAt)),
      db
        .select()
        .from(agentMessages)
        .where(eq(agentMessages.userId, userId))
        .orderBy(agentMessages.id)
        .limit(40),
      db
        .select()
        .from(analyticsEvents)
        .where(eq(analyticsEvents.userId, userId))
        .orderBy(desc(analyticsEvents.createdAt))
        .limit(20),
    ]);

    const milestonesByRoadmap = new Map<number, typeof milestones>();
    for (const m of milestones) {
      const list = milestonesByRoadmap.get(m.roadmapId) || [];
      list.push(m);
      milestonesByRoadmap.set(m.roadmapId, list);
    }

    const roadmapsWithMilestones = userRoadmaps.map((rm) => ({
      ...rm,
      milestones: milestonesByRoadmap.get(rm.id) || [],
    }));

    const activeRoadmap = userRoadmaps[0] || null;
    const activeMilestones = activeRoadmap
      ? milestonesByRoadmap.get(activeRoadmap.id) || []
      : [];

    return {
      profile: user,
      roadmap: activeRoadmap,
      milestones: activeMilestones,
      roadmaps: roadmapsWithMilestones,
      savedResources: userSavedResources,
      projects: userProjects,
      applications: userApplications,
      documents: userDocs,
      alerts: userAlerts,
      dailyChallenge: userChallenges[0] || null,
      recentChallenges: userChallenges,
      mentorBookings: userBookings,
      agentMessages: userMessages,
      recentEvents: userEvents,
    };
  } catch (error) {
    console.error('Database error in getUserWorkspaceData:', error);
    throw new Error('Unable to load workspace data.', { cause: error });
  }
}

export async function runWeeklySkillGapCheck(userId: number) {
  try {
    const [user] = await db.select().from(users).where(eq(users.id, userId)).limit(1);
    if (!user) throw new Error('User not found.');

    const allCareers = await db.select().from(careerPaths);
    const targetLower = (user.targetRole || '').toLowerCase();
    const matchedCareer =
      allCareers.find((c) => c.title.toLowerCase().includes(targetLower)) ||
      allCareers.find((c) => targetLower.includes(c.title.toLowerCase().split(' ')[0])) ||
      allCareers[0];

    const userSkillSet = new Set(
      (user.skills || []).map((s) => s.name.trim().toLowerCase())
    );

    const missingSkills = matchedCareer
      ? matchedCareer.coreSkills.filter(
          (reqSkill) => !userSkillSet.has(reqSkill.toLowerCase())
        )
      : [];

    const userMilestones = await db
      .select()
      .from(roadmapMilestones)
      .where(eq(roadmapMilestones.userId, userId));
    const pendingMilestones = userMilestones.filter((m) => m.status !== 'completed');

    const alertsCreated = [];

    const gapTitle =
      missingSkills.length > 0
        ? `Weekly Skill-Gap Check: ${missingSkills.length} gaps for ${matchedCareer?.title || user.targetRole}`
        : `Weekly Skill-Gap Check: Core requirements covered for ${matchedCareer?.title || user.targetRole}`;

    const gapMessage =
      missingSkills.length > 0
        ? `Focus this week on ${missingSkills.slice(0, 3).join(', ')}. Completing matching labs in Learn & Upskill will unlock higher opportunity alignment.`
        : `Your documented skills cover the core baseline for ${matchedCareer?.title || user.targetRole}. Focus on shipping verifiable portfolio projects.`;

    const [gapAlert] = await db
      .insert(careerAlerts)
      .values({
        userId,
        alertType: 'skill_gap',
        title: gapTitle,
        message: gapMessage,
        missingSkills,
      })
      .returning();
    alertsCreated.push(gapAlert);

    if (pendingMilestones.length > 0) {
      const nextMilestone = pendingMilestones[0];
      const [reminderAlert] = await db
        .insert(careerAlerts)
        .values({
          userId,
          alertType: 'roadmap_reminder',
          title: `Roadmap Reminder: ${nextMilestone.title}`,
          message: `Phase "${nextMilestone.phase}" has ${pendingMilestones.length} active milestones remaining (${nextMilestone.estimatedHours}h estimated for next step).`,
          missingSkills: nextMilestone.skillsCovered || [],
        })
        .returning();
      alertsCreated.push(reminderAlert);
    }

    await logAnalyticsEvent(userId, 'weekly_skill_gap_check', {
      targetRole: user.targetRole,
      missingCount: missingSkills.length,
    });

    return {
      missingSkills,
      matchedCareerTitle: matchedCareer?.title || user.targetRole,
      alertsCreated,
    };
  } catch (error) {
    console.error('Database error in runWeeklySkillGapCheck:', error);
    throw new Error('Failed to run skill-gap audit.', { cause: error });
  }
}
