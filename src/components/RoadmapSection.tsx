import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  BookmarkCheck,
  Check,
  Circle,
  Clock,
  Compass,
  Plus,
  Search,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useAuth } from '../context/AuthContext.tsx';
import {
  CAREER_ROADMAP_BLUEPRINTS,
  type CareerBlueprint,
} from '../data/careerRoadmapBlueprints.ts';
import { formatApiError } from '../lib/errors.ts';
import {
  FAST_TRANSITION,
  panelRevealVariants,
  sectionTransitionVariants,
} from '../lib/motionPresets.ts';
import {
  Roadmap,
  RoadmapMilestone,
  RoadmapWithMilestones,
  UserProfile,
} from '../types.ts';

interface RoadmapSectionProps {
  profile: UserProfile | null;
  roadmap: Roadmap | null;
  milestones: RoadmapMilestone[];
  savedRoadmaps?: RoadmapWithMilestones[];
  prefillCareer?: string | null;
  onClearPrefill?: () => void;
  onRefreshWorkspace: () => Promise<void>;
}

interface PreviewRoadmapState {
  targetRole: string;
  summary: string;
  estimatedWeeks: number;
  milestones: Array<{
    id: number;
    phase: string;
    title: string;
    description: string;
    skillsCovered: string[];
    estimatedHours: number;
    dueDate: string;
    status: 'pending' | 'in_progress' | 'completed';
  }>;
}

const EXPERIENCE_LEVELS = [
  'Beginner / Exploring',
  'Student / Building',
  'Intermediate',
  'Career Switcher',
  'Advanced / Senior',
];

const DURATION_OPTIONS = [4, 8, 12, 16, 24];

const PHASE_OPTIONS = [
  '01. Foundation',
  '02. Applied Practice',
  '03. Portfolio & Proof',
  '04. Career Readiness',
];

export function RoadmapSection({
  profile,
  roadmap,
  milestones,
  savedRoadmaps = [],
  prefillCareer,
  onClearPrefill,
  onRefreshWorkspace,
}: RoadmapSectionProps) {
  const { firebaseUser, signInWithGoogle, apiFetch } = useAuth();

  const [viewTab, setViewTab] = useState<'workspace' | 'directory'>(
    savedRoadmaps.length > 0 || milestones.length > 0 ? 'workspace' : 'directory'
  );

  // Custom Any-Career Generator state
  const [targetRole, setTargetRole] = useState(
    profile?.targetRole || 'Full-Stack AI Engineer'
  );
  const [experienceLevel, setExperienceLevel] = useState('Student / Building');
  const [durationWeeks, setDurationWeeks] = useState(12);
  const [focusNotes, setFocusNotes] = useState('');
  const [generating, setGenerating] = useState(false);
  const [adoptingSlug, setAdoptingSlug] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [statusNote, setStatusNote] = useState<string | null>(null);

  // Saved roadmap selection & editing
  const [selectedRoadmapId, setSelectedRoadmapId] = useState<number | null>(
    roadmap?.id ?? null
  );
  const [updatingId, setUpdatingId] = useState<number | null>(null);
  const [deletingRoadmapId, setDeletingRoadmapId] = useState<number | null>(null);

  // Custom milestone creation form
  const [showAddMilestone, setShowAddMilestone] = useState(false);
  const [newMilestonePhase, setNewMilestonePhase] = useState(PHASE_OPTIONS[1]);
  const [newMilestoneTitle, setNewMilestoneTitle] = useState('');
  const [newMilestoneDesc, setNewMilestoneDesc] = useState('');
  const [newMilestoneSkills, setNewMilestoneSkills] = useState('');
  const [newMilestoneHours, setNewMilestoneHours] = useState(6);
  const [newMilestoneDue, setNewMilestoneDue] = useState('Week 6');
  const [addingMilestone, setAddingMilestone] = useState(false);

  // Directory search & blueprint inspection
  const [directorySearch, setDirectorySearch] = useState('');
  const [selectedDomain, setSelectedDomain] = useState('All');
  const [inspectedBlueprint, setInspectedBlueprint] =
    useState<CareerBlueprint | null>(CAREER_ROADMAP_BLUEPRINTS[0]);

  // Guest / preview roadmap state (when not signed in, or previewing before saving)
  const [previewRoadmap, setPreviewRoadmap] = useState<PreviewRoadmapState | null>(null);

  // Sync selectedRoadmapId when workspace reloads
  useEffect(() => {
    if (savedRoadmaps.length > 0) {
      const stillExists = savedRoadmaps.some((r) => r.id === selectedRoadmapId);
      if (!stillExists) {
        setSelectedRoadmapId(savedRoadmaps[0].id);
      }
    } else if (roadmap) {
      setSelectedRoadmapId(roadmap.id);
    }
  }, [savedRoadmaps, roadmap, selectedRoadmapId]);

  // Handle prefillCareer passed from DiscoverSection
  useEffect(() => {
    if (!prefillCareer) return;
    const cleaned = prefillCareer.trim();
    if (!cleaned) return;
    setTargetRole(cleaned);
    const matched = CAREER_ROADMAP_BLUEPRINTS.find(
      (bp) => bp.title.toLowerCase() === cleaned.toLowerCase()
    );
    if (matched) {
      setInspectedBlueprint(matched);
      setViewTab('directory');
    } else {
      setViewTab('workspace');
    }
    onClearPrefill?.();
  }, [prefillCareer, onClearPrefill]);

  const domains = useMemo(
    () => ['All', ...Array.from(new Set(CAREER_ROADMAP_BLUEPRINTS.map((b) => b.domain)))],
    []
  );

  const filteredBlueprints = useMemo(() => {
    const q = directorySearch.trim().toLowerCase();
    return CAREER_ROADMAP_BLUEPRINTS.filter((bp) => {
      const domainMatch = selectedDomain === 'All' || bp.domain === selectedDomain;
      if (!domainMatch) return false;
      if (!q) return true;
      return (
        bp.title.toLowerCase().includes(q) ||
        bp.domain.toLowerCase().includes(q) ||
        bp.summary.toLowerCase().includes(q) ||
        bp.coreSkills.some((s) => s.toLowerCase().includes(q))
      );
    });
  }, [directorySearch, selectedDomain]);

  // Resolve which saved roadmap is active
  const activeSavedRoadmap: RoadmapWithMilestones | null = useMemo(() => {
    if (savedRoadmaps.length > 0) {
      return (
        savedRoadmaps.find((r) => r.id === selectedRoadmapId) || savedRoadmaps[0]
      );
    }
    if (roadmap) {
      return { ...roadmap, milestones };
    }
    return null;
  }, [savedRoadmaps, selectedRoadmapId, roadmap, milestones]);

  const matchingBlueprint = useMemo(() => {
    const q = targetRole.trim().toLowerCase();
    if (!q) return null;
    return (
      CAREER_ROADMAP_BLUEPRINTS.find((bp) => bp.title.toLowerCase() === q) ||
      CAREER_ROADMAP_BLUEPRINTS.find(
        (bp) => bp.title.toLowerCase().includes(q) || q.includes(bp.title.toLowerCase())
      ) ||
      null
    );
  }, [targetRole]);

  const handleGenerateCustom = async (e?: React.FormEvent, overrideRole?: string) => {
    e?.preventDefault();
    const roleToBuild = (overrideRole ?? targetRole).trim();
    if (!roleToBuild) {
      setError('Enter any career or role title to generate a roadmap.');
      return;
    }

    setGenerating(true);
    setError(null);
    setStatusNote(null);

    try {
      if (firebaseUser) {
        const res = await apiFetch<{ roadmap: Roadmap }>('/api/roadmaps/generate', {
          method: 'POST',
          body: JSON.stringify({
            targetRole: roleToBuild,
            focusNotes,
            durationWeeks,
            experienceLevel,
          }),
        });
        await onRefreshWorkspace();
        if (res.roadmap?.id) {
          setSelectedRoadmapId(res.roadmap.id);
        }
        setPreviewRoadmap(null);
        setViewTab('workspace');
        setStatusNote(`Generated and saved ${durationWeeks}-week roadmap for ${roleToBuild}.`);
      } else {
        const res = await fetch('/api/roadmaps/preview', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            targetRole: roleToBuild,
            focusNotes,
            durationWeeks,
            experienceLevel,
          }),
        });
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.error || 'Unable to generate roadmap preview.');
        }
        setPreviewRoadmap({
          targetRole: data.roadmap.targetRole,
          summary: data.roadmap.summary,
          estimatedWeeks: data.roadmap.estimatedWeeks,
          milestones: (data.milestones || []).map(
            (m: Omit<PreviewRoadmapState['milestones'][number], 'id'>, idx: number) => ({
              ...m,
              id: -(idx + 1),
              status: 'pending',
            })
          ),
        });
        setViewTab('workspace');
        setStatusNote(
          `Preview ready for ${roleToBuild}. Sign in with Google anytime to save it to your account.`
        );
      }
    } catch (err: unknown) {
      setError(formatApiError(err, 'Unable to generate roadmap.'));
    } finally {
      setGenerating(false);
    }
  };

  const handleAdoptBlueprint = async (bp: CareerBlueprint) => {
    setError(null);
    setStatusNote(null);

    if (!firebaseUser) {
      setPreviewRoadmap({
        targetRole: bp.title,
        summary: bp.summary,
        estimatedWeeks: bp.estimatedWeeks,
        milestones: bp.milestones.map((m, idx) => ({
          id: -(idx + 1),
          phase: m.phase,
          title: m.title,
          description: m.description,
          skillsCovered: m.skillsCovered,
          estimatedHours: m.estimatedHours,
          dueDate: m.dueDate,
          status: 'pending',
        })),
      });
      setTargetRole(bp.title);
      setViewTab('workspace');
      setStatusNote(
        `Loaded ${bp.title} blueprint into workspace preview. Sign in to save progress permanently.`
      );
      return;
    }

    setAdoptingSlug(bp.slug);
    try {
      const res = await apiFetch<{ roadmap: Roadmap }>('/api/roadmaps/adopt', {
        method: 'POST',
        body: JSON.stringify({
          targetRole: bp.title,
          summary: bp.summary,
          estimatedWeeks: bp.estimatedWeeks,
          milestones: bp.milestones,
        }),
      });
      await onRefreshWorkspace();
      if (res.roadmap?.id) {
        setSelectedRoadmapId(res.roadmap.id);
      }
      setTargetRole(bp.title);
      setPreviewRoadmap(null);
      setViewTab('workspace');
      setStatusNote(`Added ${bp.title} roadmap to your workspace.`);
    } catch (err: unknown) {
      setError(formatApiError(err, 'Unable to save blueprint.'));
    } finally {
      setAdoptingSlug(null);
    }
  };

  const handleSavePreviewToAccount = async () => {
    if (!previewRoadmap) return;
    if (!firebaseUser) {
      const ok = await signInWithGoogle();
      if (!ok) return;
    }
    setAdoptingSlug('preview');
    setError(null);
    try {
      const res = await apiFetch<{ roadmap: Roadmap }>('/api/roadmaps/adopt', {
        method: 'POST',
        body: JSON.stringify({
          targetRole: previewRoadmap.targetRole,
          summary: previewRoadmap.summary,
          estimatedWeeks: previewRoadmap.estimatedWeeks,
          milestones: previewRoadmap.milestones,
        }),
      });
      await onRefreshWorkspace();
      if (res.roadmap?.id) {
        setSelectedRoadmapId(res.roadmap.id);
      }
      setPreviewRoadmap(null);
      setStatusNote(`Saved ${previewRoadmap.targetRole} roadmap to your account.`);
    } catch (err: unknown) {
      setError(formatApiError(err, 'Unable to save roadmap.'));
    } finally {
      setAdoptingSlug(null);
    }
  };

  const handleToggleStatus = async (
    milestone: { id: number; status: 'pending' | 'in_progress' | 'completed' },
    isPreview: boolean
  ) => {
    const nextStatus: 'pending' | 'in_progress' | 'completed' =
      milestone.status === 'pending'
        ? 'in_progress'
        : milestone.status === 'in_progress'
          ? 'completed'
          : 'pending';

    if (isPreview) {
      setPreviewRoadmap((prev) =>
        prev
          ? {
              ...prev,
              milestones: prev.milestones.map((m) =>
                m.id === milestone.id ? { ...m, status: nextStatus } : m
              ),
            }
          : null
      );
      return;
    }

    if (!firebaseUser) return;
    setUpdatingId(milestone.id);
    setError(null);
    try {
      await apiFetch(`/api/roadmaps/milestones/${milestone.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ status: nextStatus }),
      });
      await onRefreshWorkspace();
    } catch (err: unknown) {
      setError(formatApiError(err, 'Unable to update milestone status.'));
    } finally {
      setUpdatingId(null);
    }
  };

  const handleDeleteMilestone = async (milestoneId: number) => {
    if (!firebaseUser) return;
    setUpdatingId(milestoneId);
    setError(null);
    try {
      await apiFetch(`/api/roadmaps/milestones/${milestoneId}`, {
        method: 'DELETE',
      });
      await onRefreshWorkspace();
    } catch (err: unknown) {
      setError(formatApiError(err, 'Unable to delete milestone.'));
    } finally {
      setUpdatingId(null);
    }
  };

  const handleDeleteRoadmap = async (roadmapId: number) => {
    if (!firebaseUser) return;
    setDeletingRoadmapId(roadmapId);
    setError(null);
    try {
      await apiFetch(`/api/roadmaps/${roadmapId}`, { method: 'DELETE' });
      await onRefreshWorkspace();
      setStatusNote('Removed roadmap from your saved plans.');
    } catch (err: unknown) {
      setError(formatApiError(err, 'Unable to delete roadmap.'));
    } finally {
      setDeletingRoadmapId(null);
    }
  };

  const handleAddCustomMilestone = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeSavedRoadmap || !newMilestoneTitle.trim()) return;
    setAddingMilestone(true);
    setError(null);
    try {
      await apiFetch(`/api/roadmaps/${activeSavedRoadmap.id}/milestones`, {
        method: 'POST',
        body: JSON.stringify({
          phase: newMilestonePhase,
          title: newMilestoneTitle.trim(),
          description: newMilestoneDesc.trim(),
          skillsCovered: newMilestoneSkills
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean),
          estimatedHours: newMilestoneHours,
          dueDate: newMilestoneDue.trim() || 'Custom',
        }),
      });
      setNewMilestoneTitle('');
      setNewMilestoneDesc('');
      setNewMilestoneSkills('');
      setShowAddMilestone(false);
      await onRefreshWorkspace();
    } catch (err: unknown) {
      setError(formatApiError(err, 'Unable to add milestone.'));
    } finally {
      setAddingMilestone(false);
    }
  };

  // Determine active workspace display (either previewRoadmap if user just generated one as guest/preview, or activeSavedRoadmap)
  const showingPreview = Boolean(previewRoadmap && (!firebaseUser || !activeSavedRoadmap));
  const displayedTitle = showingPreview
    ? previewRoadmap!.targetRole
    : activeSavedRoadmap?.targetRole || 'Design a roadmap for any career';
  const displayedSummary = showingPreview
    ? previewRoadmap!.summary
    : activeSavedRoadmap?.summary ||
      'Choose from 24 curated multi-industry roadmaps or enter any career in the world to generate a tailored milestone plan.';
  const displayedWeeks = showingPreview
    ? previewRoadmap!.estimatedWeeks
    : activeSavedRoadmap?.estimatedWeeks || durationWeeks;
  const displayedMilestones = useMemo(
    () =>
      showingPreview
        ? previewRoadmap!.milestones
        : activeSavedRoadmap?.milestones || [],
    [showingPreview, previewRoadmap, activeSavedRoadmap]
  );

  const { completedCount, totalHours, remainingHours, phases } = useMemo(() => {
    let completed = 0;
    let total = 0;
    let remaining = 0;
    const phaseSet = new Set<string>();
    for (const m of displayedMilestones) {
      const hrs = m.estimatedHours || 0;
      total += hrs;
      if (m.status === 'completed') {
        completed += 1;
      } else {
        remaining += hrs;
      }
      phaseSet.add(m.phase);
    }
    return {
      completedCount: completed,
      totalHours: total,
      remainingHours: remaining,
      phases: Array.from(phaseSet),
    };
  }, [displayedMilestones]);

  return (
    <div className="space-y-8">
      {/* Header + Custom Any-Career Roadmap Generator */}
      <div className="border-b border-slate-200 pb-6 dark:border-slate-800">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              02. Career Roadmaps & Custom Plan Builder
            </p>
            <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
              {viewTab === 'workspace' && displayedMilestones.length > 0
                ? displayedTitle
                : 'Every career roadmap, built your way'}
            </h1>
            <p className="mt-2 max-w-2xl text-sm text-slate-600 dark:text-slate-400">
              {viewTab === 'workspace' && displayedMilestones.length > 0
                ? displayedSummary
                : 'Explore complete step-by-step roadmaps across engineering, AI, design, finance, healthcare, law, and more — or enter any custom career to generate a tailored plan.'}
            </p>
          </div>

          <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1 dark:bg-slate-900">
            <button
              type="button"
              onClick={() => setViewTab('workspace')}
              className={`rounded-md px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                viewTab === 'workspace'
                  ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-800 dark:text-slate-100'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
              }`}
            >
              My Roadmaps ({firebaseUser ? savedRoadmaps.length : previewRoadmap ? 1 : 0})
            </button>
            <button
              type="button"
              onClick={() => setViewTab('directory')}
              className={`rounded-md px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                viewTab === 'directory'
                  ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-800 dark:text-slate-100'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
              }`}
            >
              All Career Roadmaps ({CAREER_ROADMAP_BLUEPRINTS.length})
            </button>
          </div>
        </div>

        {/* Custom Any-Career Generator Form */}
        <form
          onSubmit={(e) => handleGenerateCustom(e)}
          className="mt-6 rounded-xl border border-slate-200/80 bg-white/86 p-4 backdrop-blur-md dark:border-slate-800/80 dark:bg-slate-900/74"
        >
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-semibold text-slate-900 dark:text-slate-100">
              Generate Custom Roadmap for Any Career
            </span>
            <span className="text-xs text-slate-500 dark:text-slate-400">
              Works for any profession, specialty, or hybrid role
            </span>
          </div>

          <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-[1.3fr_0.9fr_0.7fr_1.2fr_auto]">
            <div>
              <label htmlFor="career-role-input" className="sr-only">
                Target career or role
              </label>
              <input
                id="career-role-input"
                list="career-suggestions"
                type="text"
                value={targetRole}
                onChange={(e) => setTargetRole(e.target.value)}
                placeholder="Any career (e.g. Robotics Engineer, UX Designer, Quant Trader, Pediatric Nurse)"
                className="w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-500 focus:outline-none dark:border-slate-800 dark:bg-slate-950/70 dark:text-slate-100"
              />
              <datalist id="career-suggestions">
                {CAREER_ROADMAP_BLUEPRINTS.map((bp) => (
                  <option key={bp.slug} value={bp.title} />
                ))}
                <option value="Aerospace Propulsion Engineer" />
                <option value="Clinical Pharmacist" />
                <option value="Architectural Designer" />
                <option value="Renewable Energy Grid Engineer" />
                <option value="Film & Creative Producer" />
                <option value="Corporate & IP Attorney" />
              </datalist>
            </div>

            <div>
              <label htmlFor="experience-level-select" className="sr-only">
                Experience level
              </label>
              <select
                id="experience-level-select"
                value={experienceLevel}
                onChange={(e) => setExperienceLevel(e.target.value)}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-900 focus:border-blue-500 focus:outline-none dark:border-slate-800 dark:bg-slate-950/70 dark:text-slate-100"
              >
                {EXPERIENCE_LEVELS.map((lvl) => (
                  <option key={lvl} value={lvl}>
                    {lvl}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="duration-weeks-select" className="sr-only">
                Timeline duration
              </label>
              <select
                id="duration-weeks-select"
                value={durationWeeks}
                onChange={(e) => setDurationWeeks(Number(e.target.value))}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-900 focus:border-blue-500 focus:outline-none dark:border-slate-800 dark:bg-slate-950/70 dark:text-slate-100"
              >
                {DURATION_OPTIONS.map((wks) => (
                  <option key={wks} value={wks}>
                    {wks} weeks
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="focus-notes-input" className="sr-only">
                Optional focus notes
              </label>
              <input
                id="focus-notes-input"
                type="text"
                value={focusNotes}
                onChange={(e) => setFocusNotes(e.target.value)}
                placeholder="Focus (e.g. exam prep, portfolio, certifications)"
                className="w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-500 focus:outline-none dark:border-slate-800 dark:bg-slate-950/70 dark:text-slate-100"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="submit"
                disabled={generating}
                className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-blue-700 disabled:opacity-50 whitespace-nowrap shrink-0 lg:flex-initial"
              >
                <Sparkles className="h-4 w-4" />
                {generating ? 'Building Plan...' : 'Build Roadmap'}
              </button>
              {matchingBlueprint && (
                <button
                  type="button"
                  disabled={adoptingSlug === matchingBlueprint.slug}
                  onClick={() => handleAdoptBlueprint(matchingBlueprint)}
                  className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 disabled:opacity-50 whitespace-nowrap shrink-0 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
                  title={`Load complete curated ${matchingBlueprint.title} roadmap immediately`}
                >
                  <BookmarkCheck className="h-4 w-4 text-blue-600 dark:text-blue-400" />
                  {adoptingSlug === matchingBlueprint.slug ? 'Loading...' : 'Instant Blueprint'}
                </button>
              )}
            </div>
          </div>
        </form>

        {error && (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50/90 px-4 py-3 text-xs text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/50 dark:text-amber-200">
            <span>{error}</span>
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                disabled={generating}
                onClick={() => handleGenerateCustom()}
                className="rounded-md border border-amber-300 bg-white px-3 py-1.5 font-medium text-amber-900 hover:bg-amber-100 disabled:opacity-50 dark:border-amber-800 dark:bg-slate-900 dark:text-amber-200 dark:hover:bg-slate-800 whitespace-nowrap"
              >
                {generating ? 'Retrying...' : 'Retry AI Build'}
              </button>
              {matchingBlueprint ? (
                <button
                  type="button"
                  disabled={adoptingSlug === matchingBlueprint.slug}
                  onClick={() => handleAdoptBlueprint(matchingBlueprint)}
                  className="rounded-md bg-blue-600 px-3 py-1.5 font-medium text-white hover:bg-blue-700 disabled:opacity-50 whitespace-nowrap"
                >
                  {adoptingSlug === matchingBlueprint.slug
                    ? 'Loading...'
                    : `Load ${matchingBlueprint.title} Blueprint`}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setViewTab('directory')}
                  className="rounded-md bg-blue-600 px-3 py-1.5 font-medium text-white hover:bg-blue-700 whitespace-nowrap"
                >
                  Browse {CAREER_ROADMAP_BLUEPRINTS.length} Ready Roadmaps
                </button>
              )}
            </div>
          </div>
        )}
        {statusNote && (
          <p className="mt-3 text-xs text-emerald-700 dark:text-emerald-400">
            {statusNote}
          </p>
        )}
      </div>

      {/* TAB 1: MY ROADMAPS WORKSPACE */}
      <AnimatePresence mode="wait">
      {viewTab === 'workspace' && (
        <motion.div
          key="roadmap-workspace"
          variants={sectionTransitionVariants}
          initial="initial"
          animate="animate"
          exit="exit"
          className="space-y-6"
        >
          {/* Multiple Saved Roadmaps Switcher */}
          {firebaseUser && savedRoadmaps.length > 0 && (
            <section className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                  Saved Career Roadmaps ({savedRoadmaps.length})
                </h2>
                <button
                  type="button"
                  onClick={() => setViewTab('directory')}
                  className="inline-flex items-center gap-1 text-xs font-medium text-blue-600 hover:underline dark:text-blue-400"
                >
                  <Compass className="h-3.5 w-3.5" />
                  Browse {CAREER_ROADMAP_BLUEPRINTS.length} Career Blueprints
                </button>
              </div>

              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {savedRoadmaps.map((rm) => {
                  const isSelected = activeSavedRoadmap?.id === rm.id;
                  const rmDone = rm.milestones.filter(
                    (m) => m.status === 'completed'
                  ).length;
                  return (
                    <div
                      key={rm.id}
                      className={`flex items-center justify-between gap-3 rounded-xl border p-4 transition-colors backdrop-blur-md ${
                        isSelected
                          ? 'border-blue-500 bg-white/95 dark:border-blue-500 dark:bg-slate-900/90'
                          : 'border-slate-200/80 bg-white/80 hover:border-slate-300 dark:border-slate-800/80 dark:bg-slate-900/65 dark:hover:border-slate-700'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedRoadmapId(rm.id);
                          setPreviewRoadmap(null);
                        }}
                        className="min-w-0 flex-1 text-left"
                      >
                        <p className="truncate text-sm font-semibold text-slate-900 dark:text-slate-100">
                          {rm.targetRole}
                        </p>
                        <p className="mt-1 font-mono text-xs text-slate-500 tabular-nums dark:text-slate-400">
                          {rmDone}/{rm.milestones.length} done · {rm.estimatedWeeks} wks
                        </p>
                      </button>

                      <button
                        type="button"
                        disabled={deletingRoadmapId === rm.id}
                        onClick={() => handleDeleteRoadmap(rm.id)}
                        className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-red-50 hover:text-red-600 disabled:opacity-40 dark:hover:bg-red-950/40 dark:hover:text-red-400"
                        title={`Delete ${rm.targetRole} roadmap`}
                        aria-label={`Delete ${rm.targetRole} roadmap`}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          {/* Guest Preview Save Banner */}
          {showingPreview && previewRoadmap && (
            <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-blue-200 bg-blue-50/80 px-5 py-4 backdrop-blur-md dark:border-blue-900/60 dark:bg-blue-950/35">
              <div>
                <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  Interactive Preview · {previewRoadmap.targetRole}
                </p>
                <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-300">
                  Save this roadmap to track milestone completion and sync it with your Career OS profile.
                </p>
              </div>
              <button
                type="button"
                disabled={adoptingSlug === 'preview'}
                onClick={handleSavePreviewToAccount}
                className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-xs font-medium text-white hover:bg-blue-700 disabled:opacity-50 whitespace-nowrap"
              >
                <BookmarkCheck className="h-3.5 w-3.5" />
                {firebaseUser ? 'Save to My Roadmaps' : 'Sign in & Save'}
              </button>
            </div>
          )}

          {/* Empty Workspace State */}
          {displayedMilestones.length === 0 ? (
            <div className="rounded-xl border border-slate-200/80 bg-white/86 p-8 text-center backdrop-blur-md dark:border-slate-800/80 dark:bg-slate-900/74">
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                No active roadmap selected yet
              </h2>
              <p className="mx-auto mt-2 max-w-lg text-sm text-slate-600 dark:text-slate-400">
                Enter any career above to generate a custom roadmap, or browse our library of {CAREER_ROADMAP_BLUEPRINTS.length} complete multi-industry blueprints and adopt one in a single click.
              </p>
              <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() => setViewTab('directory')}
                  className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-blue-700"
                >
                  Explore All {CAREER_ROADMAP_BLUEPRINTS.length} Career Roadmaps
                  <ArrowRight className="h-4 w-4" />
                </button>
                {!firebaseUser && (
                  <button
                    type="button"
                    onClick={signInWithGoogle}
                    className="rounded-lg border border-slate-200 bg-white px-5 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                  >
                    Sign in with Google
                  </button>
                )}
              </div>
            </div>
          ) : (
            <div className="space-y-6">
              {/* Progress Bar & Controls */}
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div className="flex flex-wrap items-center gap-4 text-xs text-slate-600 dark:text-slate-400">
                    <span className="font-mono tabular-nums">
                      {completedCount}/{displayedMilestones.length} milestones completed
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">
                      {remainingHours}h remaining of {totalHours}h total
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">{displayedWeeks} weeks</span>
                  </div>

                  {!showingPreview && activeSavedRoadmap && (
                    <button
                      type="button"
                      onClick={() => setShowAddMilestone((prev) => !prev)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      {showAddMilestone ? 'Cancel' : 'Add Custom Milestone'}
                    </button>
                  )}
                </div>

                <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-200/80 dark:bg-slate-800/80">
                  <motion.div
                    className="h-full w-full origin-left bg-blue-600 dark:bg-blue-500"
                    initial={{ scaleX: 0 }}
                    animate={{
                      scaleX:
                        displayedMilestones.length > 0
                          ? completedCount / displayedMilestones.length
                          : 0,
                    }}
                    transition={FAST_TRANSITION}
                  />
                </div>
              </div>

              {/* Add Custom Milestone Inline Form */}
              <AnimatePresence>
              {showAddMilestone && activeSavedRoadmap && (
                <motion.form
                  variants={panelRevealVariants}
                  initial="initial"
                  animate="animate"
                  exit="exit"
                  onSubmit={handleAddCustomMilestone}
                  className="space-y-3 rounded-xl border border-slate-200/80 bg-white/86 p-5 backdrop-blur-md dark:border-slate-800/80 dark:bg-slate-900/74"
                >
                  <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                    Add Milestone to {activeSavedRoadmap.targetRole}
                  </h3>
                  <div className="grid gap-3 sm:grid-cols-3">
                    <select
                      value={newMilestonePhase}
                      onChange={(e) => setNewMilestonePhase(e.target.value)}
                      className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-100"
                    >
                      {PHASE_OPTIONS.map((p) => (
                        <option key={p} value={p}>
                          {p}
                        </option>
                      ))}
                    </select>
                    <input
                      type="text"
                      required
                      value={newMilestoneTitle}
                      onChange={(e) => setNewMilestoneTitle(e.target.value)}
                      placeholder="Milestone title"
                      className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-100"
                    />
                    <div className="grid grid-cols-2 gap-2">
                      <input
                        type="number"
                        min={1}
                        max={200}
                        value={newMilestoneHours}
                        onChange={(e) => setNewMilestoneHours(Number(e.target.value))}
                        placeholder="Hours"
                        className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-100"
                      />
                      <input
                        type="text"
                        value={newMilestoneDue}
                        onChange={(e) => setNewMilestoneDue(e.target.value)}
                        placeholder="Week 6"
                        className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-100"
                      />
                    </div>
                  </div>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <input
                      type="text"
                      value={newMilestoneDesc}
                      onChange={(e) => setNewMilestoneDesc(e.target.value)}
                      placeholder="Deliverable description (what will you build or verify?)"
                      className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-100"
                    />
                    <input
                      type="text"
                      value={newMilestoneSkills}
                      onChange={(e) => setNewMilestoneSkills(e.target.value)}
                      placeholder="Skills comma-separated (e.g. Python, SQL)"
                      className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-100"
                    />
                  </div>
                  <div className="flex justify-end">
                    <button
                      type="submit"
                      disabled={addingMilestone}
                      className="rounded-lg bg-blue-600 px-4 py-2 text-xs font-medium text-white hover:bg-blue-700 disabled:opacity-50"
                    >
                      {addingMilestone ? 'Adding...' : 'Save Milestone'}
                    </button>
                  </div>
                </motion.form>
              )}
              </AnimatePresence>

              {/* Phase-Grouped Milestones */}
              <div className="space-y-6">
                {phases.map((phase) => {
                  const items = displayedMilestones.filter((m) => m.phase === phase);
                  return (
                    <section key={phase} className="space-y-3">
                      <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                        {phase}
                      </h2>
                      <div className="divide-y divide-slate-200 rounded-xl border border-slate-200/80 bg-white/86 backdrop-blur-md dark:divide-slate-800 dark:border-slate-800/80 dark:bg-slate-900/74">
                        {items.map((m) => {
                          const isDone = m.status === 'completed';
                          const isActive = m.status === 'in_progress';
                          return (
                            <div
                              key={m.id}
                              className="flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-start"
                            >
                              <div className="flex items-start gap-3.5">
                                <motion.button
                                  whileTap={{ scale: 0.92 }}
                                  transition={FAST_TRANSITION}
                                  type="button"
                                  disabled={updatingId === m.id}
                                  onClick={() => handleToggleStatus(m, showingPreview)}
                                  className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md border transition-colors ${
                                    isDone
                                      ? 'border-emerald-600 bg-emerald-600 text-white'
                                      : isActive
                                        ? 'border-blue-600 bg-blue-50 text-blue-600 dark:bg-blue-950/60 dark:text-blue-400'
                                        : 'border-slate-300 text-transparent hover:border-slate-400 dark:border-slate-700'
                                  }`}
                                  title="Cycle milestone status"
                                  aria-label={`Toggle status for ${m.title}`}
                                >
                                  {isDone ? (
                                    <Check className="h-3.5 w-3.5" />
                                  ) : isActive ? (
                                    <Clock className="h-3.5 w-3.5" />
                                  ) : (
                                    <Circle className="h-3.5 w-3.5" />
                                  )}
                                </motion.button>

                                <div className="space-y-1.5">
                                  <h3
                                    className={`text-sm font-semibold ${
                                      isDone
                                        ? 'text-slate-400 line-through dark:text-slate-500'
                                        : 'text-slate-900 dark:text-slate-100'
                                    }`}
                                  >
                                    {m.title}
                                  </h3>
                                  {m.description && (
                                    <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                                      {m.description}
                                    </p>
                                  )}
                                  {m.skillsCovered && m.skillsCovered.length > 0 && (
                                    <p className="text-xs text-slate-500 dark:text-slate-400">
                                      Skills: {m.skillsCovered.join(' · ')}
                                    </p>
                                  )}
                                </div>
                              </div>

                              <div className="flex shrink-0 items-center gap-3 pl-9 text-xs sm:pl-0">
                                <span
                                  className={
                                    isDone
                                      ? 'font-medium text-emerald-700 dark:text-emerald-400'
                                      : isActive
                                        ? 'font-medium text-blue-600 dark:text-blue-400'
                                        : 'text-slate-500 dark:text-slate-400'
                                  }
                                >
                                  {isDone
                                    ? 'Completed'
                                    : isActive
                                      ? 'In Progress'
                                      : 'Pending'}
                                </span>
                                <span className="font-mono text-slate-500 tabular-nums dark:text-slate-400">
                                  {m.estimatedHours}h · {m.dueDate}
                                </span>
                                {!showingPreview && (
                                  <button
                                    type="button"
                                    disabled={updatingId === m.id}
                                    onClick={() => handleDeleteMilestone(m.id)}
                                    className="rounded p-1 text-slate-400 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/40 dark:hover:text-red-400"
                                    title="Remove milestone"
                                    aria-label={`Remove ${m.title}`}
                                  >
                                    <Trash2 className="h-3.5 w-3.5" />
                                  </button>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </section>
                  );
                })}
              </div>
            </div>
          )}
        </motion.div>
      )}

      {/* TAB 2: ALL CAREER ROADMAPS DIRECTORY */}
      {viewTab === 'directory' && (
        <motion.div
          key="roadmap-directory"
          variants={sectionTransitionVariants}
          initial="initial"
          animate="animate"
          exit="exit"
          className="space-y-6"
        >
          {/* Search & Domain Filter */}
          <div className="space-y-3">
            <div className="relative">
              <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={directorySearch}
                onChange={(e) => setDirectorySearch(e.target.value)}
                placeholder="Filter career roadmaps by title, industry, or skill (e.g. Quant, Bioinformatics, Security, React, Finance)..."
                className="w-full rounded-lg border border-slate-200 bg-white py-2.5 pr-4 pl-10 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none dark:border-slate-800/80 dark:bg-slate-900/74 dark:text-slate-100"
              />
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {domains.map((dom) => (
                <button
                  key={dom}
                  type="button"
                  onClick={() => setSelectedDomain(dom)}
                  className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                    selectedDomain === dom
                      ? 'bg-slate-900 text-white dark:bg-blue-600 dark:text-white'
                      : 'border border-slate-200 bg-white/80 text-slate-600 hover:text-slate-900 dark:border-slate-800 dark:bg-slate-900/60 dark:text-slate-300 dark:hover:text-white'
                  }`}
                >
                  {dom === 'All'
                    ? `All Domains (${CAREER_ROADMAP_BLUEPRINTS.length})`
                    : dom}
                </button>
              ))}
            </div>
          </div>

          {/* Two-Column Directory + Live Blueprint Inspector */}
          <div className="grid gap-6 lg:grid-cols-[1fr_1.15fr] lg:items-start">
            {/* Left: Career List */}
            <div className="space-y-3">
              {filteredBlueprints.length === 0 ? (
                <div className="rounded-xl border border-slate-200/80 bg-white/86 p-6 text-center backdrop-blur-md dark:border-slate-800/80 dark:bg-slate-900/74">
                  <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                    No curated blueprint named "{directorySearch}"
                  </p>
                  <p className="mt-1.5 text-xs text-slate-600 dark:text-slate-400">
                    You can generate a complete custom roadmap for any career instantly.
                  </p>
                  <button
                    type="button"
                    disabled={generating}
                    onClick={(e) => {
                      setTargetRole(directorySearch.trim());
                      handleGenerateCustom(e, directorySearch.trim());
                    }}
                    className="mt-4 inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-xs font-medium text-white hover:bg-blue-700"
                  >
                    <Sparkles className="h-3.5 w-3.5" />
                    Generate Roadmap for "{directorySearch.trim()}"
                  </button>
                </div>
              ) : (
                filteredBlueprints.map((bp) => {
                  const isActive = inspectedBlueprint?.slug === bp.slug;
                  const alreadySaved = savedRoadmaps.some(
                    (r) => r.targetRole.toLowerCase() === bp.title.toLowerCase()
                  );
                  return (
                    <motion.button
                      key={bp.slug}
                      type="button"
                      whileHover={{ y: -2 }}
                      whileTap={{ scale: 0.99 }}
                      transition={FAST_TRANSITION}
                      onClick={() => setInspectedBlueprint(bp)}
                      className={`w-full rounded-xl border p-4 text-left transition-colors backdrop-blur-md ${
                        isActive
                          ? 'border-blue-500 bg-white/95 dark:border-blue-500 dark:bg-slate-900/90'
                          : 'border-slate-200/80 bg-white/84 hover:border-blue-300 dark:border-slate-800/80 dark:bg-slate-900/70 dark:hover:border-blue-800'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <p className="text-xs text-slate-500 dark:text-slate-400">
                            {bp.domain} · {bp.medianSalary} · {bp.growthOutlook}
                          </p>
                          <h3 className="mt-1 text-base font-semibold text-slate-900 dark:text-slate-100">
                            {bp.title}
                          </h3>
                        </div>
                        <span className="shrink-0 font-mono text-xs text-slate-500 tabular-nums dark:text-slate-400">
                          {alreadySaved ? 'Saved · ' : ''}
                          {bp.milestones.length} steps
                        </span>
                      </div>
                      <p className="mt-2 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                        {bp.summary}
                      </p>
                      <p className="mt-2.5 text-xs text-slate-500 dark:text-slate-400">
                        {bp.coreSkills.slice(0, 5).join(' · ')}
                      </p>
                    </motion.button>
                  );
                })
              )}
            </div>

            {/* Right: Full Blueprint Roadmap Inspector */}
            <AnimatePresence mode="wait">
            {inspectedBlueprint && (
              <motion.aside
                key={inspectedBlueprint.slug}
                variants={panelRevealVariants}
                initial="initial"
                animate="animate"
                exit="exit"
                className="rounded-xl border border-slate-200/80 bg-white/90 p-6 backdrop-blur-md lg:sticky lg:top-24 dark:border-slate-800/80 dark:bg-slate-900/84"
              >
                <div className="border-b border-slate-100 pb-4 dark:border-slate-800">
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {inspectedBlueprint.domain} · {inspectedBlueprint.estimatedWeeks} weeks ·{' '}
                    {inspectedBlueprint.milestones.reduce((s, m) => s + m.estimatedHours, 0)}h total
                  </p>
                  <h2 className="mt-1 text-xl font-bold text-slate-900 dark:text-slate-100">
                    {inspectedBlueprint.title}
                  </h2>
                  <p className="mt-2 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                    {inspectedBlueprint.summary}
                  </p>

                  <div className="mt-4 flex flex-wrap items-center gap-2.5">
                    <button
                      type="button"
                      disabled={adoptingSlug === inspectedBlueprint.slug}
                      onClick={() => handleAdoptBlueprint(inspectedBlueprint)}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-blue-700 disabled:opacity-50 whitespace-nowrap"
                    >
                      <BookmarkCheck className="h-3.5 w-3.5" />
                      {adoptingSlug === inspectedBlueprint.slug
                        ? 'Saving...'
                        : firebaseUser
                          ? 'Adopt Blueprint to My Roadmaps'
                          : 'Open Interactive Roadmap'}
                    </button>
                    <button
                      type="button"
                      disabled={generating}
                      onClick={(e) => {
                        setTargetRole(inspectedBlueprint.title);
                        handleGenerateCustom(e, inspectedBlueprint.title);
                      }}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 disabled:opacity-50 whitespace-nowrap dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
                    >
                      <Sparkles className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400" />
                      Personalize with AI
                    </button>
                  </div>
                </div>

                <div className="mt-4 max-h-[540px] space-y-4 overflow-y-auto pr-1">
                  {Array.from(
                    new Set(inspectedBlueprint.milestones.map((m) => m.phase))
                  ).map((phase) => {
                    const phaseSteps = inspectedBlueprint.milestones.filter(
                      (m) => m.phase === phase
                    );
                    return (
                      <div key={phase} className="space-y-2">
                        <h3 className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                          {phase}
                        </h3>
                        <div className="divide-y divide-slate-100 rounded-lg border border-slate-200/70 dark:divide-slate-800 dark:border-slate-800">
                          {phaseSteps.map((step) => (
                            <div key={step.title} className="p-3.5">
                              <div className="flex items-start justify-between gap-3">
                                <p className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                                  {step.title}
                                </p>
                                <span className="shrink-0 font-mono text-xs text-slate-500 tabular-nums dark:text-slate-400">
                                  {step.estimatedHours}h · {step.dueDate}
                                </span>
                              </div>
                              <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                                {step.description}
                              </p>
                              <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
                                {step.skillsCovered.join(' · ')}
                              </p>
                            </div>
                          ))}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </motion.aside>
            )}
            </AnimatePresence>
          </div>
        </motion.div>
      )}
      </AnimatePresence>
    </div>
  );
}
