import { relations } from 'drizzle-orm';
import {
  boolean,
  integer,
  jsonb,
  pgTable,
  serial,
  text,
  timestamp,
  vector,
} from 'drizzle-orm/pg-core';

export interface SkillItem {
  name: string;
  level: 'Beginner' | 'Intermediate' | 'Advanced';
  category: string;
}

export interface ResumeFeedback {
  summary: string;
  strengths: string[];
  improvements: string[];
  atsKeywordsMissing: string[];
  impactRewriteExample: string;
}

export interface MatchAnalysis {
  fitSummary: string;
  matchedSkills: string[];
  missingSkills: string[];
  interviewQuestions: string[];
}

export interface AgentToolLog {
  name: string;
  args: Record<string, unknown>;
  summary: string;
}

export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  uid: text('uid').notNull().unique(),
  email: text('email').notNull(),
  name: text('name').notNull().default('Student'),
  photoUrl: text('photo_url'),
  university: text('university').default(''),
  major: text('major').default(''),
  graduationYear: text('graduation_year').default('2027'),
  targetRole: text('target_role').default('Full-Stack AI Engineer'),
  headline: text('headline').default('Computer Science & Systems Builder'),
  bio: text('bio').default(''),
  githubUrl: text('github_url').default(''),
  linkedinUrl: text('linkedin_url').default(''),
  portfolioUrl: text('portfolio_url').default(''),
  skills: jsonb('skills').$type<SkillItem[]>().default([]),
  goals: jsonb('goals').$type<string[]>().default([]),
  resumeText: text('resume_text').default(''),
  resumeFeedback: jsonb('resume_feedback').$type<ResumeFeedback | null>().default(null),
  planTier: text('plan_tier').notNull().default('free'),
  onboardingCompleted: boolean('onboarding_completed').notNull().default(false),
  notificationsEnabled: boolean('notifications_enabled').notNull().default(false),
  dailyChallengeReminderTime: text('daily_challenge_reminder_time').notNull().default('09:00'),
  challengeStreak: integer('challenge_streak').notNull().default(0),
  lastChallengeDate: text('last_challenge_date').default(''),
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').defaultNow(),
});

export const careerPaths = pgTable('career_paths', {
  id: serial('id').primaryKey(),
  slug: text('slug').notNull().unique(),
  title: text('title').notNull(),
  domain: text('domain').notNull(),
  summary: text('summary').notNull(),
  medianSalary: text('median_salary').notNull(),
  growthOutlook: text('growth_outlook').notNull(),
  coreSkills: jsonb('core_skills').$type<string[]>().notNull(),
  dayInLife: text('day_in_life').notNull(),
  embedding: vector('embedding', { dimensions: 768 }),
});

export const roadmaps = pgTable('roadmaps', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  targetRole: text('target_role').notNull(),
  summary: text('summary').notNull(),
  estimatedWeeks: integer('estimated_weeks').notNull().default(12),
  createdAt: timestamp('created_at').defaultNow(),
});

export const roadmapMilestones = pgTable('roadmap_milestones', {
  id: serial('id').primaryKey(),
  roadmapId: integer('roadmap_id')
    .references(() => roadmaps.id, { onDelete: 'cascade' })
    .notNull(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  phase: text('phase').notNull(),
  title: text('title').notNull(),
  description: text('description').notNull(),
  skillsCovered: jsonb('skills_covered').$type<string[]>().default([]),
  estimatedHours: integer('estimated_hours').notNull().default(8),
  dueDate: text('due_date'),
  status: text('status').notNull().default('pending'),
  sortOrder: integer('sort_order').notNull().default(0),
});

export const learningResources = pgTable('learning_resources', {
  id: serial('id').primaryKey(),
  title: text('title').notNull(),
  provider: text('provider').notNull(),
  category: text('category').notNull(),
  resourceType: text('resource_type').notNull(),
  difficulty: text('difficulty').notNull(),
  duration: text('duration').notNull(),
  url: text('url').notNull(),
  description: text('description').notNull(),
  skills: jsonb('skills').$type<string[]>().notNull(),
  embedding: vector('embedding', { dimensions: 768 }),
});

export const savedResources = pgTable('saved_resources', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  resourceId: integer('resource_id')
    .references(() => learningResources.id, { onDelete: 'cascade' })
    .notNull(),
  progressStatus: text('progress_status').notNull().default('saved'),
  notes: text('notes').default(''),
  updatedAt: timestamp('updated_at').defaultNow(),
});

export const projects = pgTable('projects', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  title: text('title').notNull(),
  tagline: text('tagline').notNull(),
  description: text('description').notNull(),
  techStack: jsonb('tech_stack').$type<string[]>().default([]),
  repoUrl: text('repo_url').default(''),
  liveUrl: text('live_url').default(''),
  impactMetric: text('impact_metric').default(''),
  imageUrl: text('image_url').default(''),
  featured: boolean('featured').notNull().default(false),
  createdAt: timestamp('created_at').defaultNow(),
});

export const opportunities = pgTable('opportunities', {
  id: serial('id').primaryKey(),
  title: text('title').notNull(),
  company: text('company').notNull(),
  location: text('location').notNull(),
  workMode: text('work_mode').notNull(),
  opportunityType: text('opportunity_type').notNull(),
  compensation: text('compensation').notNull(),
  deadline: text('deadline').notNull(),
  applyUrl: text('apply_url').notNull(),
  description: text('description').notNull(),
  requiredSkills: jsonb('required_skills').$type<string[]>().notNull(),
  embedding: vector('embedding', { dimensions: 768 }),
});

export const applications = pgTable('applications', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  opportunityId: integer('opportunity_id').references(() => opportunities.id, {
    onDelete: 'set null',
  }),
  customTitle: text('custom_title'),
  customCompany: text('custom_company'),
  stage: text('stage').notNull().default('saved'),
  notes: text('notes').default(''),
  matchAnalysis: jsonb('match_analysis').$type<MatchAnalysis | null>().default(null),
  appliedAt: text('applied_at'),
  updatedAt: timestamp('updated_at').defaultNow(),
});

export const uploadedDocuments = pgTable('uploaded_documents', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  fileName: text('file_name').notNull(),
  docType: text('doc_type').notNull(),
  extractedText: text('extracted_text').notNull(),
  parsedSummary: jsonb('parsed_summary').$type<Record<string, unknown>>().default({}),
  createdAt: timestamp('created_at').defaultNow(),
});

export const careerAlerts = pgTable('career_alerts', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  alertType: text('alert_type').notNull(),
  title: text('title').notNull(),
  message: text('message').notNull(),
  missingSkills: jsonb('missing_skills').$type<string[]>().default([]),
  isRead: boolean('is_read').notNull().default(false),
  createdAt: timestamp('created_at').defaultNow(),
});

export const mentorBookings = pgTable('mentor_bookings', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  mentorName: text('mentor_name').notNull(),
  mentorRole: text('mentor_role').notNull(),
  topic: text('topic').notNull(),
  scheduledFor: text('scheduled_for').notNull(),
  status: text('status').notNull().default('confirmed'),
  createdAt: timestamp('created_at').defaultNow(),
});

export const agentMessages = pgTable('agent_messages', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  role: text('role').notNull(),
  content: text('content').notNull(),
  toolCalls: jsonb('tool_calls').$type<AgentToolLog[]>().default([]),
  createdAt: timestamp('created_at').defaultNow(),
});

export const analyticsEvents = pgTable('analytics_events', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  eventName: text('event_name').notNull(),
  properties: jsonb('properties').$type<Record<string, unknown>>().default({}),
  createdAt: timestamp('created_at').defaultNow(),
});

export const dailyChallenges = pgTable('daily_challenges', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  challengeDate: text('challenge_date').notNull(),
  careerFocus: text('career_focus').notNull(),
  title: text('title').notNull(),
  prompt: text('prompt').notNull(),
  category: text('category').notNull(),
  estimatedMinutes: integer('estimated_minutes').notNull().default(20),
  xpPoints: integer('xp_points').notNull().default(25),
  status: text('status').notNull().default('pending'),
  reflectionNote: text('reflection_note').default(''),
  completedAt: timestamp('completed_at'),
  createdAt: timestamp('created_at').defaultNow(),
});

export const usersRelations = relations(users, ({ many }) => ({
  roadmaps: many(roadmaps),
  milestones: many(roadmapMilestones),
  savedResources: many(savedResources),
  projects: many(projects),
  applications: many(applications),
  documents: many(uploadedDocuments),
  alerts: many(careerAlerts),
  mentorBookings: many(mentorBookings),
  agentMessages: many(agentMessages),
  analyticsEvents: many(analyticsEvents),
  dailyChallenges: many(dailyChallenges),
}));

export const roadmapsRelations = relations(roadmaps, ({ one, many }) => ({
  user: one(users, { fields: [roadmaps.userId], references: [users.id] }),
  milestones: many(roadmapMilestones),
}));

export const roadmapMilestonesRelations = relations(roadmapMilestones, ({ one }) => ({
  roadmap: one(roadmaps, {
    fields: [roadmapMilestones.roadmapId],
    references: [roadmaps.id],
  }),
  user: one(users, { fields: [roadmapMilestones.userId], references: [users.id] }),
}));

export const savedResourcesRelations = relations(savedResources, ({ one }) => ({
  user: one(users, { fields: [savedResources.userId], references: [users.id] }),
  resource: one(learningResources, {
    fields: [savedResources.resourceId],
    references: [learningResources.id],
  }),
}));

export const projectsRelations = relations(projects, ({ one }) => ({
  user: one(users, { fields: [projects.userId], references: [users.id] }),
}));

export const applicationsRelations = relations(applications, ({ one }) => ({
  user: one(users, { fields: [applications.userId], references: [users.id] }),
  opportunity: one(opportunities, {
    fields: [applications.opportunityId],
    references: [opportunities.id],
  }),
}));
