import type {
  ApplicationItem,
  CareerAlert,
  CareerPath,
  DailyChallengeItem,
  LearningResource,
  MentorBooking,
  Opportunity,
  PortfolioProject,
  Roadmap,
  RoadmapMilestone,
  SavedResourceItem,
  UploadedDocument,
  UserProfile,
  WorkspaceData,
} from '../../src/types.ts';

export const mockCareers: CareerPath[] = [
  {
    id: 1,
    slug: 'full-stack-ai-engineer',
    title: 'Full-Stack AI Engineer',
    domain: 'AI & Machine Learning',
    summary:
      'Build intelligent web products combining React interfaces, relational APIs, vector search, and Gemini function calling.',
    medianSalary: '$148,000',
    growthOutlook: '+28% through 2032',
    coreSkills: ['TypeScript', 'React', 'PostgreSQL', 'pgvector', 'LLM Evaluation'],
    dayInLife:
      'Design evaluation harnesses, optimize pgvector queries, and ship responsive TypeScript UIs.',
  },
  {
    id: 2,
    slug: 'product-designer',
    title: 'Product Designer (UX/UI)',
    domain: 'Product & Design',
    summary: 'Craft accessible design systems, user flows, and developer-grade interfaces.',
    medianSalary: '$132,000',
    growthOutlook: '+16% through 2032',
    coreSkills: ['Design Systems', 'Accessibility (WCAG)', 'User Interviews', 'Figma'],
    dayInLife: 'Lead usability interviews, iterate Figma tokens, and partner with frontend engineers.',
  },
];

export const mockResources: LearningResource[] = [
  {
    id: 10,
    title: 'Designing Retrieval-Augmented & Vector Systems with PostgreSQL',
    provider: 'Stanford CS Systems Seminar',
    category: 'AI Engineering',
    resourceType: 'Course',
    difficulty: 'Intermediate',
    duration: '6 hours',
    url: 'https://supabase.com/docs/guides/ai',
    description: 'Hands-on guide to HNSW indexing and cosine similarity in PostgreSQL.',
    skills: ['PostgreSQL', 'pgvector', 'Python'],
  },
  {
    id: 11,
    title: 'Accessible Design Systems & UI Engineering',
    provider: 'W3C & Radix Labs',
    category: 'Design Engineering',
    resourceType: 'Guide',
    difficulty: 'Beginner',
    duration: '5 hours',
    url: 'https://www.w3.org/WAI/ARIA/apg/',
    description: 'Craft keyboard-accessible dialogs and contrast-verified typography.',
    skills: ['Design Systems', 'Accessibility (WCAG)', 'React'],
  },
  {
    id: 12,
    title: 'SQL Query Optimization & Indexing Deep Dive',
    provider: 'CMU Database Group',
    category: 'Data & Infrastructure',
    resourceType: 'Lecture Series',
    difficulty: 'Advanced',
    duration: '10 hours',
    url: 'https://15445.courses.cs.cmu.edu/',
    description: 'Understand B-trees, query planners, and EXPLAIN ANALYZE diagnostics.',
    skills: ['SQL', 'PostgreSQL'],
  },
];

export const mockOpportunities: Opportunity[] = [
  {
    id: 20,
    title: 'AI Engineering Intern (Summer 2027)',
    company: 'Linearity Labs',
    location: 'San Francisco, CA',
    workMode: 'Hybrid',
    opportunityType: 'Internship',
    compensation: '$56 / hr',
    deadline: '2027-01-31',
    applyUrl: 'https://jobs.example.com/linearity-ai-intern',
    description: 'Build semantic search over developer docs with pgvector and Gemini.',
    requiredSkills: ['TypeScript', 'PostgreSQL', 'pgvector'],
  },
  {
    id: 21,
    title: 'Design Engineer Co-op',
    company: 'CanvasWorks',
    location: 'Remote (US)',
    workMode: 'Remote',
    opportunityType: 'Co-op',
    compensation: '$48 / hr',
    deadline: '2027-01-20',
    applyUrl: 'https://jobs.example.com/canvasworks-design-eng',
    description: 'Ship accessible UI primitives and fluid micro-interactions in React.',
    requiredSkills: ['React', 'TypeScript', 'Design Systems'],
  },
];

export const mockProfile: UserProfile = {
  id: 1,
  uid: 'uid-test-student',
  email: 'alex.rivera@university.edu',
  name: 'Alex Rivera',
  photoUrl: null,
  university: 'UC Berkeley',
  major: 'Computer Science',
  graduationYear: '2027',
  targetRole: 'Full-Stack AI Engineer',
  headline: 'CS Junior building pgvector & TypeScript systems',
  bio: 'Passionate about developer tooling and applied AI.',
  githubUrl: 'https://github.com/alexrivera',
  linkedinUrl: 'https://linkedin.com/in/alexrivera',
  portfolioUrl: 'https://alexrivera.dev',
  skills: [
    { name: 'TypeScript', level: 'Advanced', category: 'Languages' },
    { name: 'PostgreSQL', level: 'Intermediate', category: 'Data' },
    { name: 'React', level: 'Intermediate', category: 'Frontend' },
  ],
  goals: ['Land a Summer 2027 AI engineering internship'],
  resumeText: 'Alex Rivera — UC Berkeley CS 2027. Skills: TypeScript, PostgreSQL, React.',
  resumeFeedback: {
    summary: 'Strong full-stack foundation with measurable backend performance work.',
    strengths: ['Quantified PostgreSQL indexing latency improvements'],
    improvements: ['Add LLM evaluation benchmark metrics'],
    atsKeywordsMissing: ['pgvector', 'Docker'],
    impactRewriteExample: 'Reduced semantic retrieval p95 latency by 44% across 50k documents.',
  },
  planTier: 'free',
  onboardingCompleted: true,
  notificationsEnabled: false,
  dailyChallengeReminderTime: '09:00',
  challengeStreak: 3,
  lastChallengeDate: '2026-12-03',
};

export const mockRoadmap: Roadmap = {
  id: 100,
  userId: 1,
  targetRole: 'Full-Stack AI Engineer',
  summary: '12-week roadmap focusing on pgvector retrieval and AI agent reliability.',
  estimatedWeeks: 12,
  createdAt: '2026-12-01T10:00:00.000Z',
};

export const mockMilestones: RoadmapMilestone[] = [
  {
    id: 101,
    roadmapId: 100,
    phase: '01. Foundation',
    title: 'Design relational + pgvector schema',
    description: 'Model normalized entities and HNSW vector indexes.',
    skillsCovered: ['PostgreSQL', 'pgvector'],
    estimatedHours: 8,
    dueDate: 'Week 2',
    status: 'completed',
    sortOrder: 0,
  },
  {
    id: 102,
    roadmapId: 100,
    phase: '02. Applied Practice',
    title: 'Build Gemini function-calling workflow',
    description: 'Wire typed tool calls with deterministic DB mutations.',
    skillsCovered: ['TypeScript', 'LLM Evaluation'],
    estimatedHours: 10,
    dueDate: 'Week 5',
    status: 'pending',
    sortOrder: 1,
  },
];

export const mockProjects: PortfolioProject[] = [
  {
    id: 201,
    title: 'VectorQuery Cache',
    tagline: 'Sub-15ms semantic retrieval over 100k docs',
    description: 'Built an HNSW query router and PostgreSQL hybrid ranker.',
    techStack: ['TypeScript', 'PostgreSQL', 'pgvector'],
    repoUrl: 'https://github.com/alexrivera/vector-cache',
    liveUrl: 'https://vector-cache.example.com',
    impactMetric: 'Reduced p95 latency by 42%',
    imageUrl: '/src/assets/images/showcase_architecture_preview_1796215562672.jpg',
    featured: true,
    createdAt: '2026-12-01T12:00:00.000Z',
  },
];

export const mockApplications: ApplicationItem[] = [
  {
    id: 301,
    opportunityId: 20,
    customTitle: null,
    customCompany: null,
    stage: 'saved',
    notes: '',
    matchAnalysis: null,
    appliedAt: null,
    updatedAt: '2026-12-02T10:00:00.000Z',
    opportunity: mockOpportunities[0],
  },
];

export const mockSavedResources: SavedResourceItem[] = [
  {
    id: 401,
    resourceId: 10,
    progressStatus: 'in_progress',
    notes: 'Finished module 2',
    updatedAt: '2026-12-02T10:00:00.000Z',
    resource: mockResources[0],
  },
];

export const mockAlerts: CareerAlert[] = [
  {
    id: 501,
    alertType: 'skill_gap',
    title: 'Weekly Skill-Gap Check: 2 gaps for Full-Stack AI Engineer',
    message: 'Focus this week on pgvector and LLM Evaluation.',
    missingSkills: ['pgvector', 'LLM Evaluation'],
    isRead: false,
    createdAt: '2026-12-03T09:00:00.000Z',
  },
];

export const mockDailyChallenge: DailyChallengeItem = {
  id: 601,
  challengeDate: '2026-12-04',
  careerFocus: 'Full-Stack AI Engineer',
  title: '20-Min Deep Drill: pgvector',
  prompt: 'Implement a cosine similarity query with threshold filtering.',
  category: 'Skill Drill',
  estimatedMinutes: 20,
  xpPoints: 25,
  status: 'pending',
  reflectionNote: '',
  completedAt: null,
  createdAt: '2026-12-04T08:00:00.000Z',
};

export const mockMentorBookings: MentorBooking[] = [
  {
    id: 701,
    mentorName: 'Elena Vance',
    mentorRole: 'Staff Systems Engineer',
    topic: 'Distributed systems interview prep',
    scheduledFor: 'Thu Dec 4 · 16:00',
    status: 'confirmed',
    createdAt: '2026-12-01T14:00:00.000Z',
  },
];

export const mockDocuments: UploadedDocument[] = [
  {
    id: 801,
    fileName: 'alex-rivera-resume.pdf',
    docType: 'resume',
    extractedText: 'Alex Rivera CS 2027 TypeScript PostgreSQL React',
    parsedSummary: {},
    createdAt: '2026-12-01T09:00:00.000Z',
  },
];

export function createMockWorkspace(
  overrides: Partial<WorkspaceData> = {}
): WorkspaceData {
  return {
    profile: mockProfile,
    roadmap: mockRoadmap,
    milestones: mockMilestones,
    roadmaps: [{ ...mockRoadmap, milestones: mockMilestones }],
    savedResources: mockSavedResources,
    projects: mockProjects,
    applications: mockApplications,
    documents: mockDocuments,
    alerts: mockAlerts,
    dailyChallenge: mockDailyChallenge,
    recentChallenges: [mockDailyChallenge],
    mentorBookings: mockMentorBookings,
    agentMessages: [],
    recentEvents: [
      {
        id: 901,
        eventName: 'roadmap_adopted',
        properties: { targetRole: 'Full-Stack AI Engineer' },
        createdAt: '2026-12-02T15:00:00.000Z',
      },
    ],
    ...overrides,
  };
}
