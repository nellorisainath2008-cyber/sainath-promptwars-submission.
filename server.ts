import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { and, desc, eq } from 'drizzle-orm';
import { db } from './src/db/index.ts';
import {
  type SkillItem,
  agentMessages,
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
} from './src/db/schema.ts';
import { type AuthRequest, requireAuth } from './src/middleware/auth.ts';
import {
  analyzeOpportunityFitWithGemini,
  embedText,
  generateRoadmapWithGemini,
  parseDocumentWithGemini,
  runCareerAgentTurn,
} from './src/server/ai.ts';
import {
  buildDailyChallengeDraft,
  ensureDailyChallengeForUser,
  getTodayDateString,
  getYesterdayDateString,
} from './src/server/challenges.ts';
import {
  getUserWorkspaceData,
  logAnalyticsEvent,
  runWeeklySkillGapCheck,
} from './src/server/dbHelpers.ts';
import {
  fetchGithubReposForImport,
  sanitizeHttpUrl,
} from './src/server/github.ts';
import {
  createRoadmapWithMilestones,
  extractPdfTextFromBase64,
  handleAiRouteError,
} from './src/server/routeHelpers.ts';
import { ensureCatalogSeeded, semanticSearch } from './src/server/seed.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

type CatalogPayload = {
  careers: Array<Omit<typeof careerPaths.$inferSelect, 'embedding' | 'createdAt'>>;
  resources: Array<Omit<typeof learningResources.$inferSelect, 'embedding' | 'createdAt'>>;
  opportunities: Array<Omit<typeof opportunities.$inferSelect, 'embedding' | 'createdAt'>>;
};

let cachedCatalog: CatalogPayload | null = null;
let catalogPromise: Promise<CatalogPayload> | null = null;

export function resetCatalogCacheForTesting() {
  cachedCatalog = null;
  catalogPromise = null;
}

async function getCachedCatalog(): Promise<CatalogPayload> {
  if (cachedCatalog) return cachedCatalog;
  if (catalogPromise) return catalogPromise;

  catalogPromise = (async () => {
    await ensureCatalogSeeded();
    const [careers, resources, opps] = await Promise.all([
      db
        .select({
          id: careerPaths.id,
          slug: careerPaths.slug,
          title: careerPaths.title,
          domain: careerPaths.domain,
          summary: careerPaths.summary,
          medianSalary: careerPaths.medianSalary,
          growthOutlook: careerPaths.growthOutlook,
          coreSkills: careerPaths.coreSkills,
          dayInLife: careerPaths.dayInLife,
        })
        .from(careerPaths)
        .orderBy(careerPaths.id),
      db
        .select({
          id: learningResources.id,
          title: learningResources.title,
          provider: learningResources.provider,
          category: learningResources.category,
          resourceType: learningResources.resourceType,
          difficulty: learningResources.difficulty,
          duration: learningResources.duration,
          url: learningResources.url,
          description: learningResources.description,
          skills: learningResources.skills,
        })
        .from(learningResources)
        .orderBy(learningResources.id),
      db
        .select({
          id: opportunities.id,
          title: opportunities.title,
          company: opportunities.company,
          location: opportunities.location,
          workMode: opportunities.workMode,
          opportunityType: opportunities.opportunityType,
          compensation: opportunities.compensation,
          deadline: opportunities.deadline,
          applyUrl: opportunities.applyUrl,
          description: opportunities.description,
          requiredSkills: opportunities.requiredSkills,
        })
        .from(opportunities)
        .orderBy(opportunities.id),
    ]);

    const payload: CatalogPayload = { careers, resources, opportunities: opps };
    cachedCatalog = payload;
    return payload;
  })();

  try {
    return await catalogPromise;
  } finally {
    catalogPromise = null;
  }
}

export async function createApp(options?: { serveFrontend?: boolean }) {
  const app = express();
  const serveFrontend = options?.serveFrontend ?? true;

  app.use(express.json({ limit: '12mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  // Public read-only catalog (career paths, learning resources, opportunities)
  app.get('/api/catalog', async (_req, res) => {
    try {
      const catalog = await getCachedCatalog();
      res.setHeader('Cache-Control', 'public, max-age=300, stale-while-revalidate=600');
      res.json(catalog);
    } catch (error: unknown) {
      console.error('Failed to load catalog:', error);
      res.status(500).json({ error: 'Unable to load career catalog.' });
    }
  });

  // Semantic vector search across career paths, resources, and opportunities
  app.post('/api/search', async (req, res) => {
    try {
      const query = typeof req.body?.query === 'string' ? req.body.query.trim() : '';
      if (!query) {
        return res.status(400).json({ error: 'Search query is required.' });
      }
      const results = await semanticSearch(query, embedText, 8);
      res.json(results);
    } catch (error: unknown) {
      console.error('Semantic search failed:', error);
      res.status(500).json({ error: 'Search request failed.' });
    }
  });

  // Authenticated student workspace
  app.get('/api/workspace', requireAuth, async (req: AuthRequest, res) => {
    try {
      await ensureCatalogSeeded();
      const data = await getUserWorkspaceData(req.dbUserId!);
      res.json(data);
    } catch (error: unknown) {
      console.error('Failed to fetch workspace:', error);
      res.status(500).json({ error: 'Failed to load workspace.' });
    }
  });

  // Update student profile & skills
  app.patch('/api/profile', requireAuth, async (req: AuthRequest, res) => {
    try {
      const body = req.body || {};
      const updates: Record<string, unknown> = { updatedAt: new Date() };

      if (typeof body.name === 'string' && body.name.trim()) updates.name = body.name.trim();
      if (typeof body.university === 'string') updates.university = body.university.trim();
      if (typeof body.major === 'string') updates.major = body.major.trim();
      if (typeof body.graduationYear === 'string')
        updates.graduationYear = body.graduationYear.trim();
      if (typeof body.targetRole === 'string' && body.targetRole.trim())
        updates.targetRole = body.targetRole.trim();
      if (typeof body.headline === 'string') updates.headline = body.headline.trim();
      if (typeof body.bio === 'string') updates.bio = body.bio.trim();
      if (typeof body.githubUrl === 'string')
        updates.githubUrl = sanitizeHttpUrl(body.githubUrl);
      if (typeof body.linkedinUrl === 'string')
        updates.linkedinUrl = sanitizeHttpUrl(body.linkedinUrl);
      if (typeof body.portfolioUrl === 'string')
        updates.portfolioUrl = sanitizeHttpUrl(body.portfolioUrl);
      if (typeof body.onboardingCompleted === 'boolean')
        updates.onboardingCompleted = body.onboardingCompleted;

      if (Array.isArray(body.skills)) {
        updates.skills = body.skills
          .filter((s: unknown) => s && typeof (s as SkillItem).name === 'string')
          .map((s: SkillItem) => ({
            name: String(s.name).trim(),
            level:
              s.level === 'Beginner' || s.level === 'Advanced'
                ? s.level
                : 'Intermediate',
            category: String(s.category || 'Technical').trim(),
          }));
      }

      if (Array.isArray(body.goals)) {
        updates.goals = body.goals
          .filter((g: unknown) => typeof g === 'string' && g.trim())
          .map((g: string) => g.trim());
      }

      const [updated] = await db
        .update(users)
        .set(updates)
        .where(eq(users.id, req.dbUserId!))
        .returning();

      await logAnalyticsEvent(
        req.dbUserId!,
        body.onboardingCompleted ? 'onboarding_completed' : 'profile_updated',
        { targetRole: updated.targetRole }
      );

      res.json({ profile: updated });
    } catch (error: unknown) {
      console.error('Profile update failed:', error);
      res.status(500).json({ error: 'Unable to update profile.' });
    }
  });

  // File processing: PDF resume / transcript / certificate / JD extraction + Gemini analysis
  app.post('/api/documents/parse', requireAuth, async (req: AuthRequest, res) => {
    try {
      const fileName =
        typeof req.body?.fileName === 'string' && req.body.fileName.trim()
          ? req.body.fileName.trim()
          : 'uploaded-document.pdf';
      const docTypeRaw = String(req.body?.docType || 'resume');
      const docType =
        docTypeRaw === 'transcript' ||
        docTypeRaw === 'certificate' ||
        docTypeRaw === 'job_description'
          ? docTypeRaw
          : 'resume';

      let extractedText =
        typeof req.body?.rawText === 'string' ? req.body.rawText.trim() : '';

      if (typeof req.body?.fileBase64 === 'string' && req.body.fileBase64.trim()) {
        extractedText = await extractPdfTextFromBase64(req.body.fileBase64);
      }

      if (!extractedText || extractedText.length < 20) {
        return res.status(400).json({
          error:
            'Could not extract readable text from the file. Try a text-based PDF or paste the text directly.',
        });
      }

      const analysis = await parseDocumentWithGemini(extractedText, docType);

      const [savedDoc] = await db
        .insert(uploadedDocuments)
        .values({
          userId: req.dbUserId!,
          fileName,
          docType,
          extractedText: extractedText.slice(0, 25000),
          parsedSummary: analysis as unknown as Record<string, unknown>,
        })
        .returning();

      const [currentUser] = await db
        .select()
        .from(users)
        .where(eq(users.id, req.dbUserId!))
        .limit(1);

      const existingSkills = currentUser?.skills || [];
      const skillMap = new Map(
        existingSkills.map((s) => [s.name.toLowerCase(), s])
      );
      for (const s of analysis.skills || []) {
        if (s.name && !skillMap.has(s.name.toLowerCase())) {
          skillMap.set(s.name.toLowerCase(), s);
        }
      }

      const userUpdates: Record<string, unknown> = {
        skills: Array.from(skillMap.values()),
        updatedAt: new Date(),
      };
      if (docType === 'resume') {
        userUpdates.resumeText = extractedText.slice(0, 25000);
        userUpdates.resumeFeedback = analysis.feedback;
        if (analysis.university && !currentUser?.university)
          userUpdates.university = analysis.university;
        if (analysis.major && !currentUser?.major)
          userUpdates.major = analysis.major;
        if (analysis.graduationYear && !currentUser?.graduationYear)
          userUpdates.graduationYear = analysis.graduationYear;
        if (analysis.headline && !currentUser?.headline)
          userUpdates.headline = analysis.headline;
        if (analysis.bio && !currentUser?.bio) userUpdates.bio = analysis.bio;
      }

      const [updatedProfile] = await db
        .update(users)
        .set(userUpdates)
        .where(eq(users.id, req.dbUserId!))
        .returning();

      await logAnalyticsEvent(req.dbUserId!, 'document_parsed', {
        docType,
        skillsExtracted: analysis.skills?.length || 0,
      });

      res.json({ document: savedDoc, analysis, profile: updatedProfile });
    } catch (error: unknown) {
      handleAiRouteError(res, 'Document parsing', error, 'Failed to parse document.');
    }
  });

  // Generate personalized AI career roadmap (saved to user workspace)
  app.post('/api/roadmaps/generate', requireAuth, async (req: AuthRequest, res) => {
    try {
      const [user] = await db
        .select()
        .from(users)
        .where(eq(users.id, req.dbUserId!))
        .limit(1);
      if (!user) return res.status(404).json({ error: 'User not found.' });

      const targetRole =
        typeof req.body?.targetRole === 'string' && req.body.targetRole.trim()
          ? req.body.targetRole.trim().slice(0, 120)
          : user.targetRole || 'Full-Stack AI Engineer';
      const focusNotes =
        typeof req.body?.focusNotes === 'string'
          ? req.body.focusNotes.trim().slice(0, 400)
          : undefined;
      const durationWeeksRaw = Number(req.body?.durationWeeks);
      const durationWeeks =
        Number.isFinite(durationWeeksRaw) && durationWeeksRaw >= 2 && durationWeeksRaw <= 52
          ? Math.round(durationWeeksRaw)
          : 12;
      const experienceLevel =
        typeof req.body?.experienceLevel === 'string' && req.body.experienceLevel.trim()
          ? req.body.experienceLevel.trim().slice(0, 60)
          : undefined;

      const generated = await generateRoadmapWithGemini(
        targetRole,
        `${user.major || 'University'} learner (${user.university || 'Independent'}) targeting ${targetRole}. ${user.bio || ''}`,
        (user.skills || []).map((s) => s.name),
        focusNotes,
        { durationWeeks, experienceLevel }
      );

      const { roadmap, milestones } = await createRoadmapWithMilestones({
        userId: req.dbUserId!,
        targetRole,
        summary: generated.summary,
        estimatedWeeks: generated.estimatedWeeks || durationWeeks,
        milestones: (generated.milestones || []).map((m, idx) => ({
          phase: m.phase,
          title: m.title,
          description: m.description,
          skillsCovered: m.skillsCovered || [],
          estimatedHours: m.estimatedHours || 8,
          dueDate: m.dueDate || `Week ${idx + 1}`,
        })),
      });

      await logAnalyticsEvent(req.dbUserId!, 'roadmap_generated', {
        targetRole,
        durationWeeks,
        milestoneCount: milestones.length,
      });

      res.json({ roadmap, milestones });
    } catch (error: unknown) {
      handleAiRouteError(res, 'Roadmap generation', error, 'Failed to generate roadmap.');
    }
  });

  // Preview custom AI career roadmap for any career (stateless, no DB writes)
  app.post('/api/roadmaps/preview', async (req, res) => {
    try {
      const targetRole =
        typeof req.body?.targetRole === 'string' ? req.body.targetRole.trim().slice(0, 120) : '';
      if (!targetRole) {
        return res.status(400).json({ error: 'Please enter a career or role title.' });
      }
      const focusNotes =
        typeof req.body?.focusNotes === 'string'
          ? req.body.focusNotes.trim().slice(0, 400)
          : undefined;
      const durationWeeksRaw = Number(req.body?.durationWeeks);
      const durationWeeks =
        Number.isFinite(durationWeeksRaw) && durationWeeksRaw >= 2 && durationWeeksRaw <= 52
          ? Math.round(durationWeeksRaw)
          : 12;
      const experienceLevel =
        typeof req.body?.experienceLevel === 'string' && req.body.experienceLevel.trim()
          ? req.body.experienceLevel.trim().slice(0, 60)
          : 'Beginner / Exploring';

      const generated = await generateRoadmapWithGemini(
        targetRole,
        `Independent learner exploring ${targetRole}`,
        [],
        focusNotes,
        { durationWeeks, experienceLevel }
      );

      res.json({
        roadmap: {
          targetRole,
          summary: generated.summary,
          estimatedWeeks: generated.estimatedWeeks || durationWeeks,
        },
        milestones: (generated.milestones || []).map((m, idx) => ({
          phase: m.phase,
          title: m.title,
          description: m.description,
          skillsCovered: m.skillsCovered || [],
          estimatedHours: m.estimatedHours || 8,
          dueDate: m.dueDate || `Week ${idx + 1}`,
          status: 'pending' as const,
          sortOrder: idx,
        })),
      });
    } catch (error: unknown) {
      handleAiRouteError(
        res,
        'Roadmap preview',
        error,
        'Failed to generate career roadmap.'
      );
    }
  });

  // Adopt a curated career blueprint or previewed roadmap directly into PostgreSQL
  app.post('/api/roadmaps/adopt', requireAuth, async (req: AuthRequest, res) => {
    try {
      const targetRole =
        typeof req.body?.targetRole === 'string' ? req.body.targetRole.trim().slice(0, 120) : '';
      const summary =
        typeof req.body?.summary === 'string' ? req.body.summary.trim().slice(0, 1000) : '';
      const estimatedWeeksRaw = Number(req.body?.estimatedWeeks);
      const estimatedWeeks =
        Number.isFinite(estimatedWeeksRaw) && estimatedWeeksRaw >= 2 && estimatedWeeksRaw <= 52
          ? Math.round(estimatedWeeksRaw)
          : 12;
      const rawMilestones = Array.isArray(req.body?.milestones) ? req.body.milestones : [];

      if (!targetRole || rawMilestones.length === 0) {
        return res
          .status(400)
          .json({ error: 'Target role and at least one milestone are required.' });
      }

      const { roadmap, milestones } = await createRoadmapWithMilestones({
        userId: req.dbUserId!,
        targetRole,
        summary: summary || `Structured ${estimatedWeeks}-week roadmap for ${targetRole}.`,
        estimatedWeeks,
        milestones: rawMilestones.slice(0, 30).map((m: Record<string, unknown>, idx: number) => ({
          phase:
            typeof m.phase === 'string' && m.phase.trim() ? m.phase.trim() : '01. Foundation',
          title:
            typeof m.title === 'string' && m.title.trim()
              ? m.title.trim()
              : `Milestone ${idx + 1}`,
          description: typeof m.description === 'string' ? m.description.trim() : '',
          skillsCovered: Array.isArray(m.skillsCovered)
            ? m.skillsCovered.filter((s): s is string => typeof s === 'string')
            : [],
          estimatedHours:
            typeof m.estimatedHours === 'number' && m.estimatedHours > 0
              ? Math.round(m.estimatedHours)
              : 8,
          dueDate:
            typeof m.dueDate === 'string' && m.dueDate.trim()
              ? m.dueDate.trim()
              : `Week ${idx + 1}`,
        })),
      });

      await logAnalyticsEvent(req.dbUserId!, 'roadmap_adopted', {
        targetRole,
        milestoneCount: milestones.length,
      });

      res.json({ roadmap, milestones });
    } catch (error: unknown) {
      console.error('Roadmap adoption failed:', error);
      res.status(500).json({ error: 'Unable to save roadmap to your workspace.' });
    }
  });

  // Add a custom milestone to an existing saved roadmap
  app.post('/api/roadmaps/:id/milestones', requireAuth, async (req: AuthRequest, res) => {
    try {
      const roadmapId = Number(req.params.id);
      if (!Number.isInteger(roadmapId) || roadmapId <= 0) {
        return res.status(400).json({ error: 'Invalid roadmap ID.' });
      }

      const [existingRoadmap] = await db
        .select()
        .from(roadmaps)
        .where(and(eq(roadmaps.id, roadmapId), eq(roadmaps.userId, req.dbUserId!)))
        .limit(1);

      if (!existingRoadmap) {
        return res.status(404).json({ error: 'Roadmap not found.' });
      }

      const title = typeof req.body?.title === 'string' ? req.body.title.trim() : '';
      if (!title) {
        return res.status(400).json({ error: 'Milestone title is required.' });
      }
      const phase =
        typeof req.body?.phase === 'string' && req.body.phase.trim()
          ? req.body.phase.trim()
          : '02. Applied Practice';
      const description =
        typeof req.body?.description === 'string' ? req.body.description.trim() : '';
      const dueDate =
        typeof req.body?.dueDate === 'string' && req.body.dueDate.trim()
          ? req.body.dueDate.trim()
          : 'Custom';
      const estimatedHoursRaw = Number(req.body?.estimatedHours);
      const estimatedHours =
        Number.isFinite(estimatedHoursRaw) && estimatedHoursRaw > 0
          ? Math.round(estimatedHoursRaw)
          : 6;
      const skillsCovered = Array.isArray(req.body?.skillsCovered)
        ? req.body.skillsCovered.filter((s: unknown): s is string => typeof s === 'string' && s.trim().length > 0)
        : [];

      const existingCount = await db
        .select({ id: roadmapMilestones.id })
        .from(roadmapMilestones)
        .where(eq(roadmapMilestones.roadmapId, roadmapId));

      const [milestone] = await db
        .insert(roadmapMilestones)
        .values({
          roadmapId,
          userId: req.dbUserId!,
          phase,
          title,
          description,
          skillsCovered,
          estimatedHours,
          dueDate,
          status: 'pending',
          sortOrder: existingCount.length,
        })
        .returning();

      res.json({ milestone });
    } catch (error: unknown) {
      console.error('Add milestone failed:', error);
      res.status(500).json({ error: 'Unable to add custom milestone.' });
    }
  });

  // Delete a saved roadmap
  app.delete('/api/roadmaps/:id', requireAuth, async (req: AuthRequest, res) => {
    try {
      const roadmapId = Number(req.params.id);
      if (!Number.isInteger(roadmapId) || roadmapId <= 0) {
        return res.status(400).json({ error: 'Invalid roadmap ID.' });
      }

      const deleted = await db
        .delete(roadmaps)
        .where(and(eq(roadmaps.id, roadmapId), eq(roadmaps.userId, req.dbUserId!)))
        .returning();

      if (deleted.length === 0) {
        return res.status(404).json({ error: 'Roadmap not found.' });
      }

      res.json({ ok: true });
    } catch (error: unknown) {
      console.error('Delete roadmap failed:', error);
      res.status(500).json({ error: 'Unable to delete roadmap.' });
    }
  });

  // Toggle or update roadmap milestone status
  app.patch(
    '/api/roadmaps/milestones/:id',
    requireAuth,
    async (req: AuthRequest, res) => {
      try {
        const milestoneId = Number(req.params.id);
        if (!Number.isInteger(milestoneId) || milestoneId <= 0) {
          return res.status(400).json({ error: 'Invalid milestone ID.' });
        }
        const statusRaw = String(req.body?.status || 'pending');
        const status =
          statusRaw === 'completed' || statusRaw === 'in_progress'
            ? statusRaw
            : 'pending';

        const [updated] = await db
          .update(roadmapMilestones)
          .set({ status })
          .where(
            and(
              eq(roadmapMilestones.id, milestoneId),
              eq(roadmapMilestones.userId, req.dbUserId!)
            )
          )
          .returning();

        if (!updated) {
          return res.status(404).json({ error: 'Milestone not found.' });
        }

        await logAnalyticsEvent(req.dbUserId!, 'milestone_status_updated', {
          milestoneId,
          status,
        });

        res.json({ milestone: updated });
      } catch (error: unknown) {
        console.error('Milestone update failed:', error);
        res.status(500).json({ error: 'Unable to update milestone.' });
      }
    }
  );

  // Delete a milestone from an owned roadmap
  app.delete(
    '/api/roadmaps/milestones/:id',
    requireAuth,
    async (req: AuthRequest, res) => {
      try {
        const milestoneId = Number(req.params.id);
        if (!Number.isInteger(milestoneId) || milestoneId <= 0) {
          return res.status(400).json({ error: 'Invalid milestone ID.' });
        }

        const deleted = await db
          .delete(roadmapMilestones)
          .where(
            and(
              eq(roadmapMilestones.id, milestoneId),
              eq(roadmapMilestones.userId, req.dbUserId!)
            )
          )
          .returning();

        if (deleted.length === 0) {
          return res.status(404).json({ error: 'Milestone not found.' });
        }

        res.json({ ok: true });
      } catch (error: unknown) {
        console.error('Delete milestone failed:', error);
        res.status(500).json({ error: 'Unable to delete milestone.' });
      }
    }
  );

  // Save or update learning resource progress
  app.post('/api/resources/save', requireAuth, async (req: AuthRequest, res) => {
    try {
      const resourceId = Number(req.body?.resourceId);
      if (!Number.isInteger(resourceId) || resourceId <= 0) {
        return res.status(400).json({ error: 'Valid resourceId is required.' });
      }
      const progressRaw = String(req.body?.progressStatus || 'saved');
      const progressStatus =
        progressRaw === 'in_progress' || progressRaw === 'completed'
          ? progressRaw
          : 'saved';
      const notes = typeof req.body?.notes === 'string' ? req.body.notes : '';

      const existing = await db
        .select()
        .from(savedResources)
        .where(
          and(
            eq(savedResources.userId, req.dbUserId!),
            eq(savedResources.resourceId, resourceId)
          )
        )
        .limit(1);

      let record;
      if (existing.length > 0) {
        [record] = await db
          .update(savedResources)
          .set({ progressStatus, notes, updatedAt: new Date() })
          .where(eq(savedResources.id, existing[0].id))
          .returning();
      } else {
        [record] = await db
          .insert(savedResources)
          .values({
            userId: req.dbUserId!,
            resourceId,
            progressStatus,
            notes,
          })
          .returning();
      }

      await logAnalyticsEvent(req.dbUserId!, 'resource_progress_updated', {
        resourceId,
        progressStatus,
      });

      res.json({ savedResource: record });
    } catch (error: unknown) {
      console.error('Save resource failed:', error);
      res.status(500).json({ error: 'Unable to save learning resource.' });
    }
  });

  // Portfolio projects (Build & Showcase)
  app.post('/api/projects', requireAuth, async (req: AuthRequest, res) => {
    try {
      const title = typeof req.body?.title === 'string' ? req.body.title.trim() : '';
      const tagline =
        typeof req.body?.tagline === 'string' ? req.body.tagline.trim() : '';
      const description =
        typeof req.body?.description === 'string' ? req.body.description.trim() : '';

      if (!title || !description) {
        return res
          .status(400)
          .json({ error: 'Project title and description are required.' });
      }

      const techStack = Array.isArray(req.body?.techStack)
        ? req.body.techStack
            .filter((t: unknown) => typeof t === 'string' && t.trim())
            .map((t: string) => t.trim())
        : [];

      const [project] = await db
        .insert(projects)
        .values({
          userId: req.dbUserId!,
          title,
          tagline: tagline || 'Student Engineering Build',
          description,
          techStack,
          repoUrl: sanitizeHttpUrl(req.body?.repoUrl),
          liveUrl: sanitizeHttpUrl(req.body?.liveUrl),
          impactMetric:
            typeof req.body?.impactMetric === 'string'
              ? req.body.impactMetric.trim()
              : '',
          imageUrl:
            typeof req.body?.imageUrl === 'string' &&
            req.body.imageUrl.startsWith('/src/assets/images/')
              ? req.body.imageUrl
              : '',
          featured: Boolean(req.body?.featured),
        })
        .returning();

      await logAnalyticsEvent(req.dbUserId!, 'project_created', {
        projectId: project.id,
      });

      res.json({ project });
    } catch (error: unknown) {
      console.error('Create project failed:', error);
      res.status(500).json({ error: 'Unable to save portfolio project.' });
    }
  });

  // Fetch public GitHub repositories for Showcase auto-import
  app.post('/api/projects/github/fetch', requireAuth, async (req: AuthRequest, res) => {
    try {
      const githubInput =
        typeof req.body?.githubInput === 'string' ? req.body.githubInput.trim() : '';
      if (!githubInput) {
        return res
          .status(400)
          .json({ error: 'Enter a GitHub username or repository URL.' });
      }

      const result = await fetchGithubReposForImport(githubInput);
      res.json(result);
    } catch (error: unknown) {
      const message =
        error instanceof Error ? error.message : 'Unable to fetch GitHub repositories.';
      const status =
        message.includes('Invalid') || message.includes('Provide') || message.includes('Enter')
          ? 400
          : message.includes('not found')
            ? 404
            : message.includes('rate limit')
              ? 429
              : 502;
      res.status(status).json({ error: message });
    }
  });

  // Batch or single import GitHub repository drafts into Portfolio Showcase
  app.post('/api/projects/github/import', requireAuth, async (req: AuthRequest, res) => {
    try {
      const rawItems = Array.isArray(req.body?.repos) ? req.body.repos : [];
      if (rawItems.length === 0) {
        return res.status(400).json({ error: 'Select at least one repository to import.' });
      }

      const existing = await db
        .select({ repoUrl: projects.repoUrl })
        .from(projects)
        .where(eq(projects.userId, req.dbUserId!));

      const existingRepoUrls = new Set(
        existing
          .map((p) => (p.repoUrl || '').trim().toLowerCase())
          .filter(Boolean)
      );

      const toInsert: Array<{
        userId: number;
        title: string;
        tagline: string;
        description: string;
        techStack: string[];
        repoUrl: string;
        liveUrl: string;
        impactMetric: string;
        imageUrl: string;
        featured: boolean;
      }> = [];

      let skippedCount = 0;

      for (const item of rawItems.slice(0, 12)) {
        if (!item || typeof item !== 'object') continue;
        const r = item as Record<string, unknown>;
        const title = typeof r.title === 'string' ? r.title.trim().slice(0, 120) : '';
        const repoUrl = sanitizeHttpUrl(r.repoUrl);
        if (!title || !repoUrl) continue;

        const normalizedRepoUrl = repoUrl.toLowerCase();
        if (existingRepoUrls.has(normalizedRepoUrl)) {
          skippedCount += 1;
          continue;
        }
        existingRepoUrls.add(normalizedRepoUrl);

        const tagline =
          typeof r.tagline === 'string' && r.tagline.trim()
            ? r.tagline.trim().slice(0, 140)
            : 'GitHub Engineering Build';
        const description =
          typeof r.description === 'string' && r.description.trim()
            ? r.description.trim().slice(0, 1000)
            : `Public repository imported from ${repoUrl}`;
        const techStack = Array.isArray(r.techStack)
          ? r.techStack
              .filter((t): t is string => typeof t === 'string' && t.trim().length > 0)
              .map((t) => t.trim().slice(0, 40))
              .slice(0, 10)
          : [];
        const liveUrl = sanitizeHttpUrl(r.liveUrl);
        const impactMetric =
          typeof r.impactMetric === 'string' ? r.impactMetric.trim().slice(0, 200) : '';
        const featured = Boolean(r.featured);

        toInsert.push({
          userId: req.dbUserId!,
          title,
          tagline,
          description,
          techStack,
          repoUrl,
          liveUrl,
          impactMetric,
          imageUrl: featured ? '/src/assets/images/showcase_architecture_preview_1796215562672.jpg' : '',
          featured,
        });
      }

      if (toInsert.length === 0) {
        return res.json({
          imported: [],
          importedCount: 0,
          skippedCount,
        });
      }

      const inserted = await db.insert(projects).values(toInsert).returning();

      await logAnalyticsEvent(req.dbUserId!, 'github_projects_imported', {
        importedCount: inserted.length,
        skippedCount,
      });

      res.json({
        imported: inserted,
        importedCount: inserted.length,
        skippedCount,
      });
    } catch (error: unknown) {
      console.error('GitHub import failed:', error);
      res.status(500).json({ error: 'Unable to import GitHub repositories.' });
    }
  });

  app.delete('/api/projects/:id', requireAuth, async (req: AuthRequest, res) => {
    try {
      const projectId = Number(req.params.id);
      if (!Number.isInteger(projectId) || projectId <= 0) {
        return res.status(400).json({ error: 'Invalid project ID.' });
      }
      const deleted = await db
        .delete(projects)
        .where(and(eq(projects.id, projectId), eq(projects.userId, req.dbUserId!)))
        .returning();

      if (deleted.length === 0) {
        return res.status(404).json({ error: 'Project not found.' });
      }
      res.json({ ok: true });
    } catch (error: unknown) {
      console.error('Delete project failed:', error);
      res.status(500).json({ error: 'Unable to delete project.' });
    }
  });

  // Applications & Opportunity Fit Analysis
  app.post('/api/applications', requireAuth, async (req: AuthRequest, res) => {
    try {
      const hasOppId =
        req.body?.opportunityId !== undefined &&
        req.body?.opportunityId !== null &&
        req.body?.opportunityId !== '';
      const opportunityId = hasOppId ? Number(req.body.opportunityId) : null;
      if (hasOppId && (!Number.isInteger(opportunityId) || opportunityId! <= 0)) {
        return res.status(400).json({ error: 'Invalid opportunity ID.' });
      }
      const customTitle =
        typeof req.body?.customTitle === 'string' && req.body.customTitle.trim()
          ? req.body.customTitle.trim()
          : null;
      const customCompany =
        typeof req.body?.customCompany === 'string' && req.body.customCompany.trim()
          ? req.body.customCompany.trim()
          : null;
      if (!opportunityId && !customTitle) {
        return res
          .status(400)
          .json({ error: 'Provide an opportunityId or customTitle.' });
      }
      const stageRaw = String(req.body?.stage || 'saved');
      const stage = ['saved', 'applied', 'interviewing', 'offer', 'archived'].includes(
        stageRaw
      )
        ? stageRaw
        : 'saved';

      if (opportunityId) {
        const existing = await db
          .select()
          .from(applications)
          .where(
            and(
              eq(applications.userId, req.dbUserId!),
              eq(applications.opportunityId, opportunityId)
            )
          )
          .limit(1);
        if (existing.length > 0) {
          const [updated] = await db
            .update(applications)
            .set({
              stage,
              appliedAt:
                existing[0].appliedAt ||
                (stage === 'applied' ? new Date().toISOString().slice(0, 10) : null),
              updatedAt: new Date(),
            })
            .where(eq(applications.id, existing[0].id))
            .returning();
          return res.json({ application: updated });
        }
      }

      const [created] = await db
        .insert(applications)
        .values({
          userId: req.dbUserId!,
          opportunityId: opportunityId || null,
          customTitle,
          customCompany,
          stage,
          notes: typeof req.body?.notes === 'string' ? req.body.notes : '',
          appliedAt:
            stage === 'applied' ? new Date().toISOString().slice(0, 10) : null,
        })
        .returning();

      await logAnalyticsEvent(req.dbUserId!, 'application_saved', {
        opportunityId,
        stage,
      });

      res.json({ application: created });
    } catch (error: unknown) {
      console.error('Save application failed:', error);
      res.status(500).json({ error: 'Unable to save application.' });
    }
  });

  app.patch('/api/applications/:id', requireAuth, async (req: AuthRequest, res) => {
    try {
      const appId = Number(req.params.id);
      if (!Number.isInteger(appId) || appId <= 0) {
        return res.status(400).json({ error: 'Invalid application ID.' });
      }

      const [existing] = await db
        .select()
        .from(applications)
        .where(and(eq(applications.id, appId), eq(applications.userId, req.dbUserId!)))
        .limit(1);

      if (!existing) {
        return res.status(404).json({ error: 'Application not found.' });
      }

      const updates: Record<string, unknown> = { updatedAt: new Date() };
      if (typeof req.body?.stage === 'string') {
        const nextStage = req.body.stage.trim();
        if (!['saved', 'applied', 'interviewing', 'offer', 'archived'].includes(nextStage)) {
          return res.status(400).json({ error: 'Invalid application stage.' });
        }
        updates.stage = nextStage;
        if (nextStage === 'applied' && !existing.appliedAt) {
          updates.appliedAt = new Date().toISOString().slice(0, 10);
        }
      }
      if (typeof req.body?.notes === 'string') {
        updates.notes = req.body.notes;
      }

      if (req.body?.analyzeFit) {
        const [user] = await db
          .select()
          .from(users)
          .where(eq(users.id, req.dbUserId!))
          .limit(1);
        let jobText = `${existing.customTitle || ''} at ${existing.customCompany || ''}`;
        if (existing.opportunityId) {
          const [opp] = await db
            .select()
            .from(opportunities)
            .where(eq(opportunities.id, existing.opportunityId))
            .limit(1);
          if (opp) {
            jobText = `${opp.title} at ${opp.company} (${opp.location}, ${opp.workMode}). ${opp.description} Required Skills: ${opp.requiredSkills.join(', ')}`;
          }
        }
        const matchAnalysis = await analyzeOpportunityFitWithGemini(
          `${user?.major || ''} student targeting ${user?.targetRole || ''}. ${user?.bio || ''}`,
          (user?.skills || []).map((s) => s.name),
          jobText
        );
        updates.matchAnalysis = matchAnalysis;
      }

      const [updated] = await db
        .update(applications)
        .set(updates)
        .where(and(eq(applications.id, appId), eq(applications.userId, req.dbUserId!)))
        .returning();

      res.json({ application: updated });
    } catch (error: unknown) {
      handleAiRouteError(
        res,
        'Application fit analysis',
        error,
        'Unable to update application.'
      );
    }
  });

  // Analyze custom job description (pasted or PDF)
  app.post('/api/opportunities/analyze-jd', requireAuth, async (req: AuthRequest, res) => {
    try {
      let jobText = typeof req.body?.jobText === 'string' ? req.body.jobText.trim() : '';
      if (typeof req.body?.fileBase64 === 'string' && req.body.fileBase64.trim()) {
        jobText = await extractPdfTextFromBase64(req.body.fileBase64);
      }

      if (!jobText || jobText.length < 25) {
        return res.status(400).json({ error: 'Provide a job description to analyze.' });
      }

      const [user] = await db
        .select()
        .from(users)
        .where(eq(users.id, req.dbUserId!))
        .limit(1);

      const analysis = await analyzeOpportunityFitWithGemini(
        `${user?.major || ''} student targeting ${user?.targetRole || ''}. ${user?.bio || ''}`,
        (user?.skills || []).map((s) => s.name),
        jobText
      );

      await logAnalyticsEvent(req.dbUserId!, 'jd_analyzed', {
        matchedCount: analysis.matchedSkills.length,
        missingCount: analysis.missingSkills.length,
      });

      res.json({ analysis, extractedText: jobText.slice(0, 4000) });
    } catch (error: unknown) {
      handleAiRouteError(
        res,
        'JD analysis',
        error,
        'Unable to analyze job description.'
      );
    }
  });

  // Weekly skill-gap check & roadmap reminder job runner
  app.post('/api/jobs/weekly-check', requireAuth, async (req: AuthRequest, res) => {
    try {
      const result = await runWeeklySkillGapCheck(req.dbUserId!);
      res.json(result);
    } catch (error: unknown) {
      console.error('Weekly check failed:', error);
      res.status(500).json({ error: 'Unable to run skill-gap audit.' });
    }
  });

  app.patch('/api/alerts/:id/read', requireAuth, async (req: AuthRequest, res) => {
    try {
      const alertId = Number(req.params.id);
      if (!Number.isInteger(alertId) || alertId <= 0) {
        return res.status(400).json({ error: 'Invalid alert ID.' });
      }
      const [updated] = await db
        .update(careerAlerts)
        .set({ isRead: true })
        .where(
          and(eq(careerAlerts.id, alertId), eq(careerAlerts.userId, req.dbUserId!))
        )
        .returning();
      if (!updated) {
        return res.status(404).json({ error: 'Alert not found.' });
      }
      res.json({ alert: updated });
    } catch (error: unknown) {
      console.error('Mark alert read failed:', error);
      res.status(500).json({ error: 'Unable to update alert.' });
    }
  });

  app.post('/api/alerts/mark-all-read', requireAuth, async (req: AuthRequest, res) => {
    try {
      await db
        .update(careerAlerts)
        .set({ isRead: true })
        .where(eq(careerAlerts.userId, req.dbUserId!));
      res.json({ ok: true });
    } catch (error: unknown) {
      console.error('Mark all alerts read failed:', error);
      res.status(500).json({ error: 'Unable to update notifications.' });
    }
  });

  // Update browser/daily challenge notification preferences
  app.patch('/api/notifications/preferences', requireAuth, async (req: AuthRequest, res) => {
    try {
      const notificationsEnabled = Boolean(req.body?.notificationsEnabled);
      const rawTime =
        typeof req.body?.dailyChallengeReminderTime === 'string'
          ? req.body.dailyChallengeReminderTime.trim()
          : '';
      const dailyChallengeReminderTime = /^\d{2}:\d{2}$/.test(rawTime)
        ? rawTime
        : undefined;

      const updates: Record<string, unknown> = {
        notificationsEnabled,
        updatedAt: new Date(),
      };
      if (dailyChallengeReminderTime) {
        updates.dailyChallengeReminderTime = dailyChallengeReminderTime;
      }

      const [updatedUser] = await db
        .update(users)
        .set(updates)
        .where(eq(users.id, req.dbUserId!))
        .returning();

      const todayChallenge = await ensureDailyChallengeForUser(req.dbUserId!);

      if (notificationsEnabled && todayChallenge) {
        const todayStr = getTodayDateString();
        const existingAlerts = await db
          .select()
          .from(careerAlerts)
          .where(
            and(
              eq(careerAlerts.userId, req.dbUserId!),
              eq(careerAlerts.alertType, 'daily_challenge')
            )
          )
          .orderBy(desc(careerAlerts.createdAt))
          .limit(3);

        const alreadyNotifiedToday = existingAlerts.some((a) =>
          a.title.includes(todayStr)
        );

        if (!alreadyNotifiedToday) {
          await db.insert(careerAlerts).values({
            userId: req.dbUserId!,
            alertType: 'daily_challenge',
            title: `Daily Challenge (${todayStr}): ${todayChallenge.title}`,
            message: todayChallenge.prompt,
            missingSkills: [todayChallenge.careerFocus, todayChallenge.category],
          });
        }
      }

      await logAnalyticsEvent(req.dbUserId!, 'notifications_preferences_updated', {
        notificationsEnabled,
        dailyChallengeReminderTime: updatedUser.dailyChallengeReminderTime,
      });

      res.json({ profile: updatedUser, dailyChallenge: todayChallenge });
    } catch (error: unknown) {
      console.error('Update notification preferences failed:', error);
      res.status(500).json({ error: 'Unable to update notification preferences.' });
    }
  });

  // Public daily challenge preview for signed-out guests
  app.get('/api/challenges/public-today', (req, res) => {
    const role =
      typeof req.query?.role === 'string' && req.query.role.trim()
        ? req.query.role.trim().slice(0, 120)
        : 'Full-Stack AI Engineer';
    const draft = buildDailyChallengeDraft({ targetRole: role });
    res.json({
      challenge: {
        id: 0,
        ...draft,
        status: 'pending' as const,
        reflectionNote: '',
        completedAt: null,
        createdAt: new Date().toISOString(),
      },
    });
  });

  // Generate another daily challenge variant for today
  app.post('/api/challenges/refresh', requireAuth, async (req: AuthRequest, res) => {
    try {
      const [user] = await db
        .select()
        .from(users)
        .where(eq(users.id, req.dbUserId!))
        .limit(1);
      if (!user) return res.status(404).json({ error: 'User not found.' });

      const todayStr = getTodayDateString();
      const existingToday = await db
        .select({ id: dailyChallenges.id })
        .from(dailyChallenges)
        .where(
          and(
            eq(dailyChallenges.userId, req.dbUserId!),
            eq(dailyChallenges.challengeDate, todayStr)
          )
        );

      const pendingMilestones = await db
        .select()
        .from(roadmapMilestones)
        .where(eq(roadmapMilestones.userId, req.dbUserId!))
        .orderBy(roadmapMilestones.sortOrder, roadmapMilestones.id);
      const nextPending = pendingMilestones.find((m) => m.status !== 'completed') || null;

      const draft = buildDailyChallengeDraft({
        targetRole: user.targetRole || 'Full-Stack AI Engineer',
        dateStr: todayStr,
        nextMilestoneTitle: nextPending?.title,
        nextMilestoneSkills: nextPending?.skillsCovered || [],
        userSkills: (user.skills || []).map((s) => s.name),
        variant: existingToday.length + 1,
      });

      const [created] = await db
        .insert(dailyChallenges)
        .values({
          userId: req.dbUserId!,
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
          userId: req.dbUserId!,
          alertType: 'daily_challenge',
          title: `New Bonus Challenge: ${created.title}`,
          message: created.prompt,
          missingSkills: [created.careerFocus, created.category],
        });
      }

      res.json({ challenge: created });
    } catch (error: unknown) {
      console.error('Refresh daily challenge failed:', error);
      res.status(500).json({ error: 'Unable to generate a new challenge.' });
    }
  });

  // Complete a daily challenge and update streak
  app.post('/api/challenges/:id/complete', requireAuth, async (req: AuthRequest, res) => {
    try {
      const challengeId = Number(req.params.id);
      if (!Number.isInteger(challengeId) || challengeId <= 0) {
        return res.status(400).json({ error: 'Invalid challenge ID.' });
      }

      const [existing] = await db
        .select()
        .from(dailyChallenges)
        .where(
          and(
            eq(dailyChallenges.id, challengeId),
            eq(dailyChallenges.userId, req.dbUserId!)
          )
        )
        .limit(1);

      if (!existing) {
        return res.status(404).json({ error: 'Challenge not found.' });
      }

      const reflectionNote =
        typeof req.body?.reflectionNote === 'string'
          ? req.body.reflectionNote.trim().slice(0, 1000)
          : existing.reflectionNote || '';

      const { updatedChallenge, newStreak } = await db.transaction(async (tx) => {
        const [challengeRow] = await tx
          .update(dailyChallenges)
          .set({
            status: 'completed',
            reflectionNote,
            completedAt: existing.completedAt || new Date(),
          })
          .where(eq(dailyChallenges.id, challengeId))
          .returning();

        const [user] = await tx
          .select()
          .from(users)
          .where(eq(users.id, req.dbUserId!))
          .limit(1);

        let streak = user?.challengeStreak || 0;
        const todayStr = getTodayDateString();
        const yesterdayStr = getYesterdayDateString(todayStr);

        if (user && user.lastChallengeDate !== todayStr) {
          streak = user.lastChallengeDate === yesterdayStr ? streak + 1 : 1;
          await tx
            .update(users)
            .set({
              challengeStreak: streak,
              lastChallengeDate: todayStr,
              updatedAt: new Date(),
            })
            .where(eq(users.id, req.dbUserId!));

          if (user.notificationsEnabled) {
            await tx.insert(careerAlerts).values({
              userId: req.dbUserId!,
              alertType: 'challenge_completed',
              title: `Challenge Completed · ${streak}-Day Streak`,
              message: `Completed "${challengeRow.title}" (+${challengeRow.xpPoints} XP). Stay consistent to build interview readiness.`,
              missingSkills: [challengeRow.careerFocus],
            });
          }
        }

        return { updatedChallenge: challengeRow, newStreak: streak };
      });

      await logAnalyticsEvent(req.dbUserId!, 'daily_challenge_completed', {
        challengeId,
        category: updatedChallenge.category,
        streak: newStreak,
      });

      res.json({ challenge: updatedChallenge, challengeStreak: newStreak });
    } catch (error: unknown) {
      console.error('Complete daily challenge failed:', error);
      res.status(500).json({ error: 'Unable to complete challenge.' });
    }
  });

  // Mentor bookings & Pro plan management (supports optional Stripe Checkout when STRIPE_SECRET_KEY is configured)
  app.post('/api/mentors/book', requireAuth, async (req: AuthRequest, res) => {
    try {
      const mentorName =
        typeof req.body?.mentorName === 'string' ? req.body.mentorName.trim() : '';
      const mentorRole =
        typeof req.body?.mentorRole === 'string' ? req.body.mentorRole.trim() : '';
      const topic = typeof req.body?.topic === 'string' ? req.body.topic.trim() : '';
      const scheduledFor =
        typeof req.body?.scheduledFor === 'string' ? req.body.scheduledFor.trim() : '';

      if (!mentorName || !topic || !scheduledFor) {
        return res
          .status(400)
          .json({ error: 'Mentor, topic, and session time are required.' });
      }

      const [booking] = await db
        .insert(mentorBookings)
        .values({
          userId: req.dbUserId!,
          mentorName,
          mentorRole: mentorRole || 'Industry Mentor',
          topic,
          scheduledFor,
          status: 'confirmed',
        })
        .returning();

      await logAnalyticsEvent(req.dbUserId!, 'mentor_session_booked', {
        mentorName,
        topic,
      });

      res.json({ booking });
    } catch (error: unknown) {
      console.error('Mentor booking failed:', error);
      res.status(500).json({ error: 'Unable to confirm mentor session.' });
    }
  });

  app.post('/api/billing/upgrade', requireAuth, async (req: AuthRequest, res) => {
    try {
      const planTier = req.body?.planTier === 'pro' ? 'pro' : 'free';
      const [updated] = await db
        .update(users)
        .set({ planTier, updatedAt: new Date() })
        .where(eq(users.id, req.dbUserId!))
        .returning();

      await logAnalyticsEvent(req.dbUserId!, 'plan_updated', { planTier });
      res.json({
        profile: updated,
        stripeConfigured: Boolean(process.env.STRIPE_SECRET_KEY),
      });
    } catch (error: unknown) {
      console.error('Plan update failed:', error);
      res.status(500).json({ error: 'Unable to update plan.' });
    }
  });

  // AI Career Agent chat with real Gemini function calling
  app.post('/api/agent/chat', requireAuth, async (req: AuthRequest, res) => {
    try {
      const message =
        typeof req.body?.message === 'string' ? req.body.message.trim() : '';
      if (!message) {
        return res.status(400).json({ error: 'Message cannot be empty.' });
      }

      const [user] = await db
        .select()
        .from(users)
        .where(eq(users.id, req.dbUserId!))
        .limit(1);
      if (!user) return res.status(404).json({ error: 'User not found.' });

      const recentHistory = await db
        .select()
        .from(agentMessages)
        .where(eq(agentMessages.userId, req.dbUserId!))
        .orderBy(desc(agentMessages.id))
        .limit(10);

      await db.insert(agentMessages).values({
        userId: req.dbUserId!,
        role: 'user',
        content: message,
        toolCalls: [],
      });

      const historyChronological = recentHistory
        .reverse()
        .map((m) => ({
          role: (m.role === 'assistant' ? 'assistant' : 'user') as 'user' | 'assistant',
          content: m.content,
        }));

      const agentResult = await runCareerAgentTurn(
        user,
        message,
        historyChronological
      );

      const [savedAssistantMsg] = await db
        .insert(agentMessages)
        .values({
          userId: req.dbUserId!,
          role: 'assistant',
          content: agentResult.reply,
          toolCalls: agentResult.toolCalls,
        })
        .returning();

      res.json({
        assistantMessage: savedAssistantMsg,
        toolCalls: agentResult.toolCalls,
        refreshSlices: agentResult.refreshSlices,
      });
    } catch (error: unknown) {
      handleAiRouteError(
        res,
        'AI Agent turn',
        error,
        'AI Career Agent encountered an error.'
      );
    }
  });

  app.delete('/api/agent/history', requireAuth, async (req: AuthRequest, res) => {
    try {
      await db
        .delete(agentMessages)
        .where(eq(agentMessages.userId, req.dbUserId!));
      res.json({ ok: true });
    } catch (error: unknown) {
      console.error('Failed to clear agent history:', error);
      res.status(500).json({ error: 'Unable to clear chat history.' });
    }
  });

  // Return JSON 404 for unmatched API endpoints before SPA/static fallbacks
  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'API endpoint not found.' });
  });

  // Serve public/assets directly so media files (MP4/images) always support byte-range requests
  app.use('/assets', express.static(path.resolve(__dirname, 'public/assets')));
  app.get('/favicon.svg', (_req, res) => {
    res.sendFile(path.resolve(__dirname, 'public/favicon.svg'));
  });

  // Vite middleware in development, static dist in production
  if (serveFrontend) {
    if (process.env.NODE_ENV !== 'production') {
      const { createServer: createViteServer } = await import('vite');
      const vite = await createViteServer({
        server: { middlewareMode: true },
        appType: 'spa',
      });
      app.use(vite.middlewares);
    } else {
      const distPath = path.resolve(__dirname, 'dist');
      app.use(express.static(distPath));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distPath, 'index.html'));
      });
    }
  }

  return app;
}

async function startServer() {
  const app = await createApp({ serveFrontend: true });
  const PORT = Number(process.env.PORT) || 3000;

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Meridian Career OS server listening on http://0.0.0.0:${PORT}`);
  });
}

if (process.env.VITEST !== 'true') {
  startServer().catch((err) => {
    console.error('Fatal server startup error:', err);
    process.exit(1);
  });
}
