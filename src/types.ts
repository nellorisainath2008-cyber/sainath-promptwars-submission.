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

export interface UserProfile {
  id: number;
  uid: string;
  email: string;
  name: string;
  photoUrl: string | null;
  university: string;
  major: string;
  graduationYear: string;
  targetRole: string;
  headline: string;
  bio: string;
  githubUrl: string;
  linkedinUrl: string;
  portfolioUrl: string;
  skills: SkillItem[];
  goals: string[];
  resumeText: string;
  resumeFeedback: ResumeFeedback | null;
  planTier: 'free' | 'pro';
  onboardingCompleted: boolean;
  notificationsEnabled: boolean;
  dailyChallengeReminderTime: string;
  challengeStreak: number;
  lastChallengeDate: string;
}

export interface CareerPath {
  id: number;
  slug: string;
  title: string;
  domain: string;
  summary: string;
  medianSalary: string;
  growthOutlook: string;
  coreSkills: string[];
  dayInLife: string;
  similarity?: number;
}

export interface LearningResource {
  id: number;
  title: string;
  provider: string;
  category: string;
  resourceType: string;
  difficulty: string;
  duration: string;
  url: string;
  description: string;
  skills: string[];
  similarity?: number;
}

export interface SavedResourceItem {
  id: number;
  resourceId: number;
  progressStatus: 'saved' | 'in_progress' | 'completed';
  notes: string;
  updatedAt: string;
  resource: LearningResource;
}

export interface Opportunity {
  id: number;
  title: string;
  company: string;
  location: string;
  workMode: string;
  opportunityType: string;
  compensation: string;
  deadline: string;
  applyUrl: string;
  description: string;
  requiredSkills: string[];
  similarity?: number;
}

export interface MatchAnalysis {
  fitSummary: string;
  matchedSkills: string[];
  missingSkills: string[];
  interviewQuestions: string[];
}

export interface ApplicationItem {
  id: number;
  opportunityId: number | null;
  customTitle: string | null;
  customCompany: string | null;
  stage: 'saved' | 'applied' | 'interviewing' | 'offer' | 'archived';
  notes: string;
  matchAnalysis: MatchAnalysis | null;
  appliedAt: string | null;
  updatedAt: string;
  opportunity: Opportunity | null;
}

export interface Roadmap {
  id: number;
  userId: number;
  targetRole: string;
  summary: string;
  estimatedWeeks: number;
  createdAt: string;
}

export interface RoadmapMilestone {
  id: number;
  roadmapId: number;
  phase: string;
  title: string;
  description: string;
  skillsCovered: string[];
  estimatedHours: number;
  dueDate: string;
  status: 'pending' | 'in_progress' | 'completed';
  sortOrder: number;
}

export interface RoadmapWithMilestones extends Roadmap {
  milestones: RoadmapMilestone[];
}

export interface PortfolioProject {
  id: number;
  title: string;
  tagline: string;
  description: string;
  techStack: string[];
  repoUrl: string;
  liveUrl: string;
  impactMetric: string;
  imageUrl: string;
  featured: boolean;
  createdAt: string;
}

export interface GithubRepoDraft {
  id: number;
  fullName: string;
  name: string;
  owner: string;
  tagline: string;
  description: string;
  techStack: string[];
  repoUrl: string;
  liveUrl: string;
  impactMetric: string;
  stars: number;
  forks: number;
  language: string | null;
  updatedAt: string;
}

export interface UploadedDocument {
  id: number;
  fileName: string;
  docType: string;
  extractedText: string;
  parsedSummary: Record<string, unknown>;
  createdAt: string;
}

export interface CareerAlert {
  id: number;
  alertType: string;
  title: string;
  message: string;
  missingSkills: string[];
  isRead: boolean;
  createdAt: string;
}

export interface MentorBooking {
  id: number;
  mentorName: string;
  mentorRole: string;
  topic: string;
  scheduledFor: string;
  status: string;
  createdAt: string;
}

export interface AgentToolLog {
  name: string;
  args: Record<string, unknown>;
  summary: string;
}

export interface AgentMessage {
  id: number;
  role: 'user' | 'assistant';
  content: string;
  toolCalls: AgentToolLog[];
  createdAt: string;
}

export interface AnalyticsEventItem {
  id: number;
  eventName: string;
  properties: Record<string, unknown>;
  createdAt: string;
}

export interface DailyChallengeItem {
  id: number;
  challengeDate: string;
  careerFocus: string;
  title: string;
  prompt: string;
  category: string;
  estimatedMinutes: number;
  xpPoints: number;
  status: 'pending' | 'completed';
  reflectionNote: string;
  completedAt: string | null;
  createdAt: string;
}

export interface WorkspaceData {
  profile: UserProfile;
  roadmap: Roadmap | null;
  milestones: RoadmapMilestone[];
  roadmaps: RoadmapWithMilestones[];
  savedResources: SavedResourceItem[];
  projects: PortfolioProject[];
  applications: ApplicationItem[];
  documents: UploadedDocument[];
  alerts: CareerAlert[];
  dailyChallenge: DailyChallengeItem | null;
  recentChallenges: DailyChallengeItem[];
  mentorBookings: MentorBooking[];
  agentMessages: AgentMessage[];
  recentEvents: AnalyticsEventItem[];
}

export type NavSection =
  | 'overview'
  | 'discover'
  | 'roadmap'
  | 'learn'
  | 'showcase'
  | 'opportunities'
  | 'identity';

