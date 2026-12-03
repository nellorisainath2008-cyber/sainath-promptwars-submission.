import React, { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowRight,
  Bell,
  BellRing,
  Briefcase,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Circle,
  Clock,
  Compass,
  ExternalLink,
  FileText,
  Film,
  Flame,
  FolderGit2,
  GraduationCap,
  Map,
  RefreshCw,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.tsx';
import { formatApiError } from '../lib/errors.ts';
import {
  FAST_TRANSITION,
  cardContainerVariants,
  cardItemVariants,
  panelRevealVariants,
} from '../lib/motionPresets.ts';
import {
  ApplicationItem,
  CareerPath,
  DailyChallengeItem,
  NavSection,
  Opportunity,
  RoadmapMilestone,
  WorkspaceData,
} from '../types.ts';

type KpiKey = 'roadmap' | 'skills' | 'projects' | 'applications';

interface OverviewSectionProps {
  workspace: WorkspaceData | null;
  catalogCareers: CareerPath[];
  catalogOpportunities: Opportunity[];
  dailyChallenge: DailyChallengeItem | null;
  notificationsEnabled: boolean;
  onNavigate: (section: NavSection, opportunitiesTab?: 'discover' | 'pipeline' | 'jd') => void;
  onOpenAgent: () => void;
  onOpenVideo: () => void;
  onOpenNotifications: () => void;
  onEnableNotifications: () => Promise<void>;
  onCompleteChallenge: (
    challengeId: number,
    reflectionNote: string
  ) => Promise<boolean | void>;
  onRefreshWorkspace: () => Promise<void>;
}

export function OverviewSection({
  workspace,
  catalogCareers,
  catalogOpportunities,
  dailyChallenge,
  notificationsEnabled,
  onNavigate,
  onOpenAgent,
  onOpenVideo,
  onOpenNotifications,
  onEnableNotifications,
  onCompleteChallenge,
  onRefreshWorkspace,
}: OverviewSectionProps) {
  const { firebaseUser, signInWithGoogle, apiFetch } = useAuth();
  const [runningAudit, setRunningAudit] = useState(false);
  const [auditNote, setAuditNote] = useState<string | null>(null);
  const [selectedKpi, setSelectedKpi] = useState<KpiKey | null>(null);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [challengeNote, setChallengeNote] = useState('');
  const [completingChallenge, setCompletingChallenge] = useState(false);
  const [enablingNotif, setEnablingNotif] = useState(false);

  const profile = workspace?.profile;
  const milestones = workspace?.milestones || [];
  const completedMilestones = useMemo(
    () => milestones.filter((m) => m.status === 'completed').length,
    [milestones]
  );
  const roadmapPct = useMemo(
    () =>
      milestones.length > 0
        ? Math.round((completedMilestones / milestones.length) * 100)
        : 0,
    [completedMilestones, milestones.length]
  );
  const projects = workspace?.projects || [];
  const applications = workspace?.applications || [];
  const projectsCount = projects.length;
  const applicationsCount = applications.length;
  const unreadAlerts = useMemo(
    () => (workspace?.alerts || []).filter((a) => !a.isRead),
    [workspace?.alerts]
  );

  const toggleKpi = (key: KpiKey) => {
    setSelectedKpi((prev) => (prev === key ? null : key));
  };

  const handleToggleMilestone = async (milestone: RoadmapMilestone) => {
    if (!firebaseUser) return;
    const nextStatus =
      milestone.status === 'pending'
        ? 'in_progress'
        : milestone.status === 'in_progress'
          ? 'completed'
          : 'pending';
    setUpdatingId(`milestone-${milestone.id}`);
    try {
      await apiFetch(`/api/roadmaps/milestones/${milestone.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ status: nextStatus }),
      });
      await onRefreshWorkspace();
    } catch (err: unknown) {
      setAuditNote(formatApiError(err, 'Unable to update milestone status.'));
    } finally {
      setUpdatingId(null);
    }
  };

  const handleApplicationStageChange = async (
    appId: number,
    stage: ApplicationItem['stage']
  ) => {
    if (!firebaseUser) return;
    setUpdatingId(`app-${appId}`);
    try {
      await apiFetch(`/api/applications/${appId}`, {
        method: 'PATCH',
        body: JSON.stringify({ stage }),
      });
      await onRefreshWorkspace();
    } catch (err: unknown) {
      setAuditNote(formatApiError(err, 'Unable to update application stage.'));
    } finally {
      setUpdatingId(null);
    }
  };

  const handleRunWeeklyCheck = async () => {
    if (!firebaseUser) {
      await signInWithGoogle();
      return;
    }
    setRunningAudit(true);
    setAuditNote(null);
    try {
      const res = await apiFetch<{
        missingSkills: string[];
        matchedCareerTitle: string;
      }>('/api/jobs/weekly-check', { method: 'POST' });
      setAuditNote(
        `Checked against ${res.matchedCareerTitle}: ${res.missingSkills.length} skill gaps logged.`
      );
      await onRefreshWorkspace();
    } catch (err: unknown) {
      setAuditNote(formatApiError(err, 'Skill-gap check failed.'));
    } finally {
      setRunningAudit(false);
    }
  };

  const markAlertRead = async (id: number) => {
    try {
      await apiFetch(`/api/alerts/${id}/read`, { method: 'PATCH' });
      await onRefreshWorkspace();
    } catch (err: unknown) {
      setAuditNote(formatApiError(err, 'Unable to dismiss alert.'));
    }
  };

  const journeyStages = useMemo<
    Array<{
      key: NavSection;
      step: string;
      title: string;
      detail: string;
      icon: React.ComponentType<{ className?: string }>;
    }>
  >(
    () => [
      {
        key: 'discover',
        step: '01',
        title: 'Discover',
        detail: `${catalogCareers.length} career tracks indexed with pgvector`,
        icon: Compass,
      },
      {
        key: 'roadmap',
        step: '02',
        title: 'Roadmap',
        detail:
          milestones.length > 0
            ? `${completedMilestones}/${milestones.length} milestones complete`
            : 'Generate a tailored 12-week plan',
        icon: Map,
      },
      {
        key: 'learn',
        step: '03',
        title: 'Learn & Upskill',
        detail: `${workspace?.savedResources?.length || 0} saved courses & mentor prep`,
        icon: GraduationCap,
      },
      {
        key: 'showcase',
        step: '04',
        title: 'Build & Showcase',
        detail: `${projectsCount} shipped portfolio builds`,
        icon: FolderGit2,
      },
      {
        key: 'opportunities',
        step: '05',
        title: 'Opportunities',
        detail: `${applicationsCount} tracked · ${catalogOpportunities.length} live roles`,
        icon: Briefcase,
      },
      {
        key: 'identity',
        step: '06',
        title: 'Professional Identity',
        detail: profile?.resumeText
          ? 'Resume parsed & feedback active'
          : 'Upload PDF resume or transcript',
        icon: FileText,
      },
    ],
    [
      catalogCareers.length,
      milestones.length,
      completedMilestones,
      workspace?.savedResources?.length,
      projectsCount,
      applicationsCount,
      catalogOpportunities.length,
      profile?.resumeText,
    ]
  );

  const kpiCards: Array<{
    key: KpiKey;
    label: string;
    value: string | number;
    subtext: string;
  }> = [
    {
      key: 'roadmap',
      label: 'Roadmap Completion',
      value: firebaseUser ? `${roadmapPct}%` : '12 wks',
      subtext: firebaseUser
        ? `${completedMilestones} of ${milestones.length} milestones`
        : 'AI-tailored pacing',
    },
    {
      key: 'skills',
      label: 'Verified Skills',
      value: firebaseUser ? profile?.skills?.length || 0 : catalogCareers.length,
      subtext: firebaseUser ? 'Synced from resume & profile' : 'Career tracks indexed',
    },
    {
      key: 'projects',
      label: 'Portfolio Builds',
      value: projectsCount,
      subtext: 'Public proof of work',
    },
    {
      key: 'applications',
      label: 'Active Applications',
      value: firebaseUser ? applicationsCount : catalogOpportunities.length,
      subtext: firebaseUser ? 'Tracked in pipeline' : 'Open internships & roles',
    },
  ];

  return (
    <div className="space-y-8">
      {/* Editorial Workspace Header */}
      <div className="flex flex-col justify-between gap-6 border-b border-slate-200 pb-6 lg:flex-row lg:items-end dark:border-slate-800">
        <div className="max-w-2xl space-y-2">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            {firebaseUser
              ? `${profile?.university || 'Student Workspace'} · ${profile?.targetRole || 'Target Role'}`
              : 'Student Career Operating System'}
          </p>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl dark:text-slate-100">
            {firebaseUser
              ? `Welcome back, ${profile?.name?.split(' ')[0] || 'Builder'}`
              : 'Connect every stage of your student career'}
          </h1>
          <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-400">
            {firebaseUser
              ? 'Your discovery insights, 12-week roadmap, upskilling progress, portfolio builds, and internship pipeline stay synchronized in one workspace.'
              : 'Explore career paths with semantic vector search, generate an AI-backed 12-week roadmap, parse your PDF resume, and track internship applications.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={onOpenVideo}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white/86 px-4 py-2 text-sm font-medium text-slate-700 backdrop-blur-md transition-colors hover:bg-slate-50 whitespace-nowrap dark:border-slate-800/80 dark:bg-slate-900/74 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            <Film className="h-4 w-4 text-blue-600 dark:text-blue-400" />
            Watch App Video
          </button>
          {!firebaseUser ? (
            <button
              type="button"
              onClick={signInWithGoogle}
              className="rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-blue-700 whitespace-nowrap"
            >
              Sign in with Google
            </button>
          ) : (
            <button
              type="button"
              onClick={handleRunWeeklyCheck}
              disabled={runningAudit}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 disabled:opacity-50 whitespace-nowrap dark:border-slate-800/80 dark:bg-slate-900/74 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              <RefreshCw className={`h-4 w-4 ${runningAudit ? 'animate-spin' : ''}`} />
              Run Skill-Gap Check
            </button>
          )}
          <button
            type="button"
            onClick={onOpenAgent}
            className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-blue-700 whitespace-nowrap"
          >
            Ask AI Career Agent
          </button>
        </div>
      </div>

      {/* 4-Column Interactive KPI Strip */}
      <div className="space-y-4">
        <motion.div
          variants={cardContainerVariants}
          initial="hidden"
          animate="visible"
          className="grid grid-cols-2 gap-4 lg:grid-cols-4"
        >
          {kpiCards.map((card) => {
            const isSelected = selectedKpi === card.key;
            return (
              <motion.button
                key={card.key}
                type="button"
                variants={cardItemVariants}
                whileHover={{ y: -2 }}
                whileTap={{ scale: 0.985 }}
                transition={FAST_TRANSITION}
                aria-expanded={isSelected}
                onClick={() => toggleKpi(card.key)}
                className={`group flex flex-col justify-between rounded-xl border p-5 text-left backdrop-blur-md transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${
                  isSelected
                    ? 'border-blue-500 bg-white/95 dark:border-blue-500 dark:bg-slate-900/90'
                    : 'border-slate-200/80 bg-white/86 hover:border-blue-300 dark:border-slate-800/80 dark:bg-slate-900/74 dark:hover:border-blue-700'
                }`}
              >
                <div className="flex w-full items-center justify-between gap-2">
                  <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                    {card.label}
                  </p>
                  {isSelected ? (
                    <ChevronUp className="h-3.5 w-3.5 shrink-0 text-blue-600 dark:text-blue-400" />
                  ) : (
                    <ChevronDown className="h-3.5 w-3.5 shrink-0 text-slate-400 transition-colors group-hover:text-blue-600 dark:group-hover:text-blue-400" />
                  )}
                </div>
                <p className="mt-2 font-mono text-2xl font-semibold text-slate-900 tabular-nums dark:text-slate-100">
                  {card.value}
                </p>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  {card.subtext}
                </p>
              </motion.button>
            );
          })}
        </motion.div>

        {/* Expanded KPI Detail Inspector */}
        <AnimatePresence mode="wait">
          {selectedKpi === 'roadmap' && (
            <motion.section
              key="kpi-roadmap"
              variants={panelRevealVariants}
              initial="initial"
              animate="animate"
              exit="exit"
              className="rounded-xl border border-slate-200/80 bg-white/88 p-6 backdrop-blur-md dark:border-slate-800/80 dark:bg-slate-900/80"
            >
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4 dark:border-slate-800">
              <div>
                <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  {workspace?.roadmap
                    ? `Roadmap Completion · ${workspace.roadmap.targetRole}`
                    : 'Roadmap Completion'}
                </h2>
                <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                  {firebaseUser
                    ? `${completedMilestones} of ${milestones.length} milestones completed (${roadmapPct}%)${(workspace?.roadmaps?.length || 0) > 1 ? ` · ${workspace?.roadmaps.length} saved roadmaps` : ''}`
                    : `Explore ${catalogCareers.length} complete career roadmaps or build a custom plan for any role.`}
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('roadmap')}
                className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 py-1.5 text-xs font-medium text-white hover:bg-blue-700 whitespace-nowrap"
              >
                {firebaseUser ? 'Open Full Roadmap' : 'Explore All Roadmaps'}
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>

            <div className="mt-4 space-y-2.5">
              {!firebaseUser ? (
                <div className="flex flex-wrap items-center justify-between gap-3 py-2 text-xs text-slate-600 dark:text-slate-300">
                  <span>
                    Browse multi-phase roadmaps across AI, software, design, finance, biotech, law, and more — or generate one for any career.
                  </span>
                  <button
                    type="button"
                    onClick={() => onNavigate('roadmap')}
                    className="font-medium text-blue-600 hover:underline dark:text-blue-400"
                  >
                    Browse Roadmaps
                  </button>
                </div>
              ) : milestones.length === 0 ? (
                <div className="flex flex-wrap items-center justify-between gap-3 py-2 text-xs text-slate-600 dark:text-slate-300">
                  <span>No roadmap generated yet for your target role.</span>
                  <button
                    type="button"
                    onClick={() => onNavigate('roadmap')}
                    className="font-medium text-blue-600 hover:underline dark:text-blue-400"
                  >
                    Generate or Adopt Roadmap
                  </button>
                </div>
              ) : (
                milestones.map((m) => {
                  const isDone = m.status === 'completed';
                  const isActive = m.status === 'in_progress';
                  return (
                    <div
                      key={m.id}
                      className="flex items-center justify-between gap-4 border-b border-slate-100 pb-2.5 text-xs last:border-0 last:pb-0 dark:border-slate-800/70"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <button
                          type="button"
                          disabled={updatingId === `milestone-${m.id}`}
                          onClick={() => handleToggleMilestone(m)}
                          className={`flex h-5 w-5 shrink-0 items-center justify-center rounded border transition-colors ${
                            isDone
                              ? 'border-emerald-600 bg-emerald-600 text-white'
                              : isActive
                                ? 'border-blue-600 bg-blue-50 text-blue-600 dark:bg-blue-950/60 dark:text-blue-400'
                                : 'border-slate-300 text-transparent hover:border-slate-400 dark:border-slate-700'
                          }`}
                          aria-label={`Toggle milestone ${m.title}`}
                        >
                          {isDone ? (
                            <Check className="h-3 w-3" />
                          ) : isActive ? (
                            <Clock className="h-3 w-3" />
                          ) : (
                            <Circle className="h-3 w-3" />
                          )}
                        </button>
                        <div className="min-w-0">
                          <p
                            className={`truncate font-medium ${
                              isDone
                                ? 'text-slate-400 line-through dark:text-slate-500'
                                : 'text-slate-900 dark:text-slate-100'
                            }`}
                          >
                            {m.title}
                          </p>
                          <p className="text-slate-500 dark:text-slate-400">
                            {m.phase} · {m.dueDate}
                          </p>
                        </div>
                      </div>
                      <span className="shrink-0 font-mono text-slate-500 tabular-nums dark:text-slate-400">
                        {isDone ? 'Completed' : isActive ? 'In Progress' : 'Pending'} · {m.estimatedHours}h
                      </span>
                    </div>
                  );
                })
              )}
            </div>
            </motion.section>
          )}

          {selectedKpi === 'skills' && (
            <motion.section
              key="kpi-skills"
              variants={panelRevealVariants}
              initial="initial"
              animate="animate"
              exit="exit"
              className="rounded-xl border border-slate-200/80 bg-white/88 p-6 backdrop-blur-md dark:border-slate-800/80 dark:bg-slate-900/80"
            >
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4 dark:border-slate-800">
              <div>
                <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  {firebaseUser ? 'Verified Skills Inventory' : 'Indexed Career Tracks & Core Skills'}
                </h2>
                <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                  {firebaseUser
                    ? `${profile?.skills?.length || 0} skills synced from your profile and parsed PDF documents`
                    : 'Sign in or upload a PDF resume to sync your verified skills.'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate(firebaseUser ? 'identity' : 'discover')}
                className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 py-1.5 text-xs font-medium text-white hover:bg-blue-700 whitespace-nowrap"
              >
                {firebaseUser ? 'Manage Skills & Resume' : 'Explore Career Tracks'}
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>

            <div className="mt-4">
              {!firebaseUser ? (
                <div className="grid gap-3 sm:grid-cols-2">
                  {catalogCareers.slice(0, 4).map((career) => (
                    <div
                      key={career.id}
                      className="rounded-lg border border-slate-200/70 p-3 text-xs dark:border-slate-800"
                    >
                      <p className="font-semibold text-slate-900 dark:text-slate-100">
                        {career.title}
                      </p>
                      <p className="mt-1 text-slate-500 dark:text-slate-400">
                        {career.coreSkills.join(' · ')}
                      </p>
                    </div>
                  ))}
                </div>
              ) : (profile?.skills || []).length === 0 ? (
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  No skills added yet. Upload a PDF resume or add skills manually in Identity & Resume.
                </p>
              ) : (
                <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                  {profile!.skills.map((s) => (
                    <div
                      key={s.name}
                      className="flex items-center justify-between rounded-lg border border-slate-200/70 px-3.5 py-2.5 text-xs dark:border-slate-800"
                    >
                      <div>
                        <p className="font-medium text-slate-900 dark:text-slate-100">
                          {s.name}
                        </p>
                        <p className="text-slate-500 dark:text-slate-400">{s.category}</p>
                      </div>
                      <span className="font-mono text-slate-600 dark:text-slate-300">
                        {s.level}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
            </motion.section>
          )}

          {selectedKpi === 'projects' && (
            <motion.section
              key="kpi-projects"
              variants={panelRevealVariants}
              initial="initial"
              animate="animate"
              exit="exit"
              className="rounded-xl border border-slate-200/80 bg-white/88 p-6 backdrop-blur-md dark:border-slate-800/80 dark:bg-slate-900/80"
            >
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4 dark:border-slate-800">
              <div>
                <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  Portfolio Builds
                </h2>
                <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                  {projectsCount} published builds showcasing architecture, live demos, and measurable outcomes
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('showcase')}
                className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 py-1.5 text-xs font-medium text-white hover:bg-blue-700 whitespace-nowrap"
              >
                Open Build & Showcase
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>

            <div className="mt-4 space-y-3">
              {projects.length === 0 ? (
                <div className="flex flex-wrap items-center justify-between gap-3 py-2 text-xs text-slate-600 dark:text-slate-300">
                  <span>
                    {firebaseUser
                      ? 'No portfolio projects published yet. Add your first engineering or design build.'
                      : 'Sign in with Google to publish and showcase your portfolio projects.'}
                  </span>
                  <button
                    type="button"
                    onClick={() => (firebaseUser ? onNavigate('showcase') : signInWithGoogle())}
                    className="font-medium text-blue-600 hover:underline dark:text-blue-400"
                  >
                    {firebaseUser ? 'Add Project Build' : 'Sign in with Google'}
                  </button>
                </div>
              ) : (
                projects.map((proj) => (
                  <div
                    key={proj.id}
                    className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-3 text-xs last:border-0 last:pb-0 dark:border-slate-800/70"
                  >
                    <div className="space-y-1">
                      <p className="font-semibold text-slate-900 dark:text-slate-100">
                        {proj.title}
                        <span className="font-normal text-slate-500 dark:text-slate-400">
                          {' '}
                          · {proj.tagline}
                        </span>
                      </p>
                      {proj.techStack?.length > 0 && (
                        <p className="text-slate-500 dark:text-slate-400">
                          {proj.techStack.join(' · ')}
                        </p>
                      )}
                      {proj.impactMetric && (
                        <p className="text-emerald-700 dark:text-emerald-400">
                          Outcome: {proj.impactMetric}
                        </p>
                      )}
                    </div>
                    <div className="flex items-center gap-3 shrink-0">
                      {proj.repoUrl && (
                        <a
                          href={proj.repoUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 font-medium text-blue-600 hover:underline dark:text-blue-400"
                        >
                          Repo <ExternalLink className="h-3 w-3" />
                        </a>
                      )}
                      {proj.liveUrl && (
                        <a
                          href={proj.liveUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 font-medium text-blue-600 hover:underline dark:text-blue-400"
                        >
                          Demo <ExternalLink className="h-3 w-3" />
                        </a>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
            </motion.section>
          )}

          {selectedKpi === 'applications' && (
            <motion.section
              key="kpi-applications"
              variants={panelRevealVariants}
              initial="initial"
              animate="animate"
              exit="exit"
              className="rounded-xl border border-slate-200/80 bg-white/88 p-6 backdrop-blur-md dark:border-slate-800/80 dark:bg-slate-900/80"
            >
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4 dark:border-slate-800">
              <div>
                <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  {firebaseUser ? 'Active Applications Pipeline' : 'Open Internships & Roles'}
                </h2>
                <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                  {firebaseUser
                    ? `${applicationsCount} tracked roles across Saved, Applied, Interviewing, and Offer stages`
                    : `${catalogOpportunities.length} live internships and new-grad roles available`}
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  onNavigate('opportunities', firebaseUser ? 'pipeline' : 'discover')
                }
                className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 py-1.5 text-xs font-medium text-white hover:bg-blue-700 whitespace-nowrap"
              >
                {firebaseUser ? 'Open Application Pipeline' : 'Browse All Roles'}
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>

            <div className="mt-4 space-y-3">
              {!firebaseUser ? (
                catalogOpportunities.slice(0, 4).map((opp) => (
                  <div
                    key={opp.id}
                    className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-2.5 text-xs last:border-0 last:pb-0 dark:border-slate-800/70"
                  >
                    <div>
                      <p className="font-medium text-slate-900 dark:text-slate-100">
                        {opp.title}
                      </p>
                      <p className="text-slate-500 dark:text-slate-400">
                        {opp.company} · {opp.location} · {opp.workMode}
                      </p>
                    </div>
                    <span className="font-mono text-slate-600 tabular-nums dark:text-slate-300">
                      {opp.compensation}
                    </span>
                  </div>
                ))
              ) : applications.length === 0 ? (
                <div className="flex flex-wrap items-center justify-between gap-3 py-2 text-xs text-slate-600 dark:text-slate-300">
                  <span>No applications tracked yet. Save an internship or role in Opportunities.</span>
                  <button
                    type="button"
                    onClick={() => onNavigate('opportunities', 'discover')}
                    className="font-medium text-blue-600 hover:underline dark:text-blue-400"
                  >
                    Browse Open Roles
                  </button>
                </div>
              ) : (
                applications.map((app) => (
                  <div
                    key={app.id}
                    className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-2.5 text-xs last:border-0 last:pb-0 dark:border-slate-800/70"
                  >
                    <div>
                      <p className="font-medium text-slate-900 dark:text-slate-100">
                        {app.opportunity?.title || app.customTitle || 'Role'}
                      </p>
                      <p className="text-slate-500 dark:text-slate-400">
                        {app.opportunity?.company || app.customCompany || 'Company'}
                        {app.appliedAt ? ` · Applied ${app.appliedAt}` : ''}
                      </p>
                    </div>
                    <select
                      disabled={updatingId === `app-${app.id}`}
                      value={app.stage}
                      onChange={(e) =>
                        handleApplicationStageChange(
                          app.id,
                          e.target.value as ApplicationItem['stage']
                        )
                      }
                      className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200"
                    >
                      {(['saved', 'applied', 'interviewing', 'offer', 'archived'] as const).map(
                        (st) => (
                          <option key={st} value={st}>
                            {st.charAt(0).toUpperCase() + st.slice(1)}
                          </option>
                        )
                      )}
                    </select>
                  </div>
                ))
              )}
            </div>
            </motion.section>
          )}
        </AnimatePresence>
      </div>

      {auditNote && (
        <div className="rounded-xl border border-slate-200/80 bg-white/86 backdrop-blur-md px-4 py-3 text-sm text-slate-700 dark:border-slate-800/80 dark:bg-slate-900/74 dark:text-slate-300">
          {auditNote}
        </div>
      )}

      {/* Connected Student Journey */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            Student Career Journey
          </h2>
          <span className="text-xs text-slate-500 dark:text-slate-400">
            Select a stage to continue
          </span>
        </div>

        <motion.div
          variants={cardContainerVariants}
          initial="hidden"
          animate="visible"
          className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3"
        >
          {journeyStages.map((stage) => {
            const Icon = stage.icon;
            return (
              <motion.button
                key={stage.key}
                type="button"
                variants={cardItemVariants}
                whileHover={{ y: -2 }}
                whileTap={{ scale: 0.985 }}
                transition={FAST_TRANSITION}
                onClick={() => onNavigate(stage.key)}
                className="group flex flex-col justify-between rounded-xl border border-slate-200/80 bg-white/86 backdrop-blur-md p-5 text-left transition-colors hover:border-blue-300 dark:border-slate-800/80 dark:bg-slate-900/74 dark:hover:border-blue-800"
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-slate-700 group-hover:border-blue-200 group-hover:text-blue-600 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-300">
                      <Icon className="h-4 w-4" />
                    </div>
                    <div>
                      <p className="font-mono text-xs text-slate-400 tabular-nums">
                        {stage.step}
                      </p>
                      <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                        {stage.title}
                      </h3>
                    </div>
                  </div>
                  <ArrowRight className="h-4 w-4 text-slate-400 transition-transform group-hover:translate-x-0.5 group-hover:text-blue-600" />
                </div>
                <p className="mt-4 text-xs text-slate-600 dark:text-slate-400">
                  {stage.detail}
                </p>
              </motion.button>
            );
          })}
        </motion.div>
      </section>

      {/* Today's Daily Challenge & Notification Opt-in */}
      {dailyChallenge && (
        <section className="rounded-xl border border-slate-200/80 bg-white/86 p-6 backdrop-blur-md dark:border-slate-800/80 dark:bg-slate-900/74">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-4 dark:border-slate-800">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2.5 text-xs">
                <span className="font-mono font-medium text-blue-600 dark:text-blue-400">
                  TODAY'S DAILY CHALLENGE
                </span>
                <span className="text-slate-400">·</span>
                <span className="font-mono text-slate-500 tabular-nums dark:text-slate-400">
                  {dailyChallenge.category} · {dailyChallenge.estimatedMinutes}m · +
                  {dailyChallenge.xpPoints} XP
                </span>
                <span className="inline-flex items-center gap-1 font-mono text-amber-600 tabular-nums dark:text-amber-400">
                  <Flame className="h-3.5 w-3.5" />
                  {profile?.challengeStreak || 0}d streak
                </span>
              </div>
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                {dailyChallenge.title}
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              {!notificationsEnabled ? (
                <button
                  type="button"
                  disabled={enablingNotif}
                  onClick={async () => {
                    setEnablingNotif(true);
                    try {
                      await onEnableNotifications();
                    } finally {
                      setEnablingNotif(false);
                    }
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 py-2 text-xs font-medium text-white transition-colors hover:bg-blue-700 disabled:opacity-50 whitespace-nowrap"
                >
                  <BellRing className="h-3.5 w-3.5" />
                  {enablingNotif ? 'Enabling...' : 'Allow Notifications'}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={onOpenNotifications}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  <Bell className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                  Daily Alerts Active
                </button>
              )}
            </div>
          </div>

          <div className="mt-4 flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
            <div className="max-w-2xl space-y-1">
              <p className="text-sm leading-relaxed text-slate-700 dark:text-slate-300">
                {dailyChallenge.prompt}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Career focus: {dailyChallenge.careerFocus}
              </p>
            </div>

            {dailyChallenge.status === 'completed' ? (
              <div className="flex items-center gap-3 shrink-0">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                  <Check className="h-4 w-4" />
                  Completed Today
                </span>
                <button
                  type="button"
                  onClick={onOpenNotifications}
                  className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  Bonus Challenge
                </button>
              </div>
            ) : (
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  setCompletingChallenge(true);
                  try {
                    const ok = await onCompleteChallenge(dailyChallenge.id, challengeNote);
                    if (ok !== false) {
                      setChallengeNote('');
                    }
                  } finally {
                    setCompletingChallenge(false);
                  }
                }}
                className="flex flex-1 flex-wrap items-center justify-end gap-2 lg:max-w-md"
              >
                <input
                  type="text"
                  value={challengeNote}
                  onChange={(e) => setChallengeNote(e.target.value)}
                  placeholder="Quick reflection or proof link (optional)"
                  className="min-w-[200px] flex-1 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none dark:border-slate-800 dark:bg-slate-950 dark:text-slate-100"
                />
                <button
                  type="submit"
                  disabled={completingChallenge}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-slate-800 disabled:opacity-50 whitespace-nowrap dark:bg-blue-600 dark:hover:bg-blue-700"
                >
                  <Check className="h-3.5 w-3.5" />
                  {completingChallenge ? 'Saving...' : 'Complete Challenge'}
                </button>
              </form>
            )}
          </div>
        </section>
      )}

      {/* Two-Column Lower Section: Skill-Gap Alerts + Recent Progress Events */}
      <div className="grid gap-6 lg:grid-cols-2">
        <section className="rounded-xl border border-slate-200/80 bg-white/86 backdrop-blur-md p-6 dark:border-slate-800/80 dark:bg-slate-900/74">
          <div className="flex items-center justify-between border-b border-slate-100 pb-4 dark:border-slate-800">
            <div className="flex items-center gap-2">
              <Bell className="h-4 w-4 text-slate-500" />
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Daily Alerts & Roadmap Reminders
              </h2>
            </div>
            <div className="flex items-center gap-3">
              <span className="font-mono text-xs text-slate-500 tabular-nums">
                {unreadAlerts.length} unread
              </span>
              <button
                type="button"
                onClick={onOpenNotifications}
                className="text-xs font-medium text-blue-600 hover:underline dark:text-blue-400"
              >
                Manage
              </button>
            </div>
          </div>

          <div className="mt-4 space-y-4">
            {!firebaseUser ? (
              <div className="space-y-2.5">
                <p className="text-sm text-slate-500 dark:text-slate-400">
                  Allow notifications to get daily skill challenges, milestone reminders, and automated skill-gap checks.
                </p>
                {!notificationsEnabled && (
                  <button
                    type="button"
                    onClick={onEnableNotifications}
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-blue-600 hover:underline dark:text-blue-400"
                  >
                    <BellRing className="h-3.5 w-3.5" />
                    Allow browser notifications
                  </button>
                )}
              </div>
            ) : (workspace?.alerts || []).length === 0 ? (
              <div className="space-y-3 py-2">
                <p className="text-sm text-slate-500 dark:text-slate-400">
                  No alerts logged yet. Allow notifications or run a skill-gap check to receive daily challenges and tailored reminders.
                </p>
                <button
                  type="button"
                  onClick={handleRunWeeklyCheck}
                  className="text-xs font-medium text-blue-600 hover:underline dark:text-blue-400"
                >
                  Run check now
                </button>
              </div>
            ) : (
              (workspace?.alerts || []).slice(0, 4).map((alert) => (
                <div
                  key={alert.id}
                  className="flex items-start justify-between gap-4 border-b border-slate-100 pb-3.5 last:border-0 last:pb-0 dark:border-slate-800/70"
                >
                  <div className="space-y-1">
                    <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                      {alert.alertType === 'daily_challenge'
                        ? 'Daily Challenge'
                        : alert.alertType === 'challenge_completed'
                          ? 'Challenge Streak'
                          : alert.alertType === 'roadmap_reminder'
                            ? 'Roadmap Reminder'
                            : 'Skill-Gap Audit'}{' '}
                      · {new Date(alert.createdAt).toLocaleDateString()}
                    </p>
                    <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                      {alert.title}
                    </p>
                    <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                      {alert.message}
                    </p>
                  </div>
                  {!alert.isRead && (
                    <button
                      type="button"
                      onClick={() => markAlertRead(alert.id)}
                      className="shrink-0 text-xs font-medium text-blue-600 hover:underline dark:text-blue-400"
                    >
                      Dismiss
                    </button>
                  )}
                </div>
              ))
            )}
          </div>
        </section>

        <section className="rounded-xl border border-slate-200/80 bg-white/86 backdrop-blur-md p-6 dark:border-slate-800/80 dark:bg-slate-900/74">
          <div className="flex items-center justify-between border-b border-slate-100 pb-4 dark:border-slate-800">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-slate-500" />
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Journey Activity & Milestones
              </h2>
            </div>
            <span className="font-mono text-xs text-slate-500 tabular-nums">
              {workspace?.recentEvents?.length || 0} logged
            </span>
          </div>

          <div className="mt-4 space-y-3">
            {!firebaseUser ? (
              <p className="text-sm text-slate-500 dark:text-slate-400">
                Your roadmap updates, parsed resumes, saved courses, and agent actions appear here chronologically.
              </p>
            ) : (workspace?.recentEvents || []).length === 0 ? (
              <p className="text-sm text-slate-500 dark:text-slate-400">
                Start by completing your profile, generating a roadmap, or uploading your PDF resume.
              </p>
            ) : (
              (workspace?.recentEvents || []).slice(0, 6).map((evt) => (
                <div
                  key={evt.id}
                  className="flex items-center justify-between border-b border-slate-100 pb-2.5 text-xs last:border-0 last:pb-0 dark:border-slate-800/70"
                >
                  <span className="font-medium text-slate-700 dark:text-slate-200">
                    {evt.eventName.replace(/_/g, ' ')}
                  </span>
                  <span className="font-mono text-slate-400 tabular-nums">
                    {new Date(evt.createdAt).toLocaleString(undefined, {
                      month: 'short',
                      day: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </span>
                </div>
              ))
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
