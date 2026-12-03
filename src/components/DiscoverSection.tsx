import React, { useMemo, useState } from 'react';
import { ArrowRight, Search } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useAuth } from '../context/AuthContext.tsx';
import { CAREER_ROADMAP_BLUEPRINTS } from '../data/careerRoadmapBlueprints.ts';
import { formatApiError } from '../lib/errors.ts';
import {
  cardContainerVariants,
  cardItemVariants,
  FAST_TRANSITION,
  panelRevealVariants,
} from '../lib/motionPresets.ts';
import { CareerPath, LearningResource, NavSection, Opportunity, UserProfile } from '../types.ts';

interface DiscoverSectionProps {
  careers: CareerPath[];
  profile: UserProfile | null;
  onRefreshWorkspace: () => Promise<void>;
  onNavigate: (section: NavSection) => void;
  onOpenRoadmapForCareer: (careerTitle: string) => void;
}

export function DiscoverSection({
  careers,
  profile,
  onRefreshWorkspace,
  onNavigate,
  onOpenRoadmapForCareer,
}: DiscoverSectionProps) {
  const { firebaseUser, signInWithGoogle, apiFetch } = useAuth();
  const [query, setQuery] = useState('');
  const [selectedDomain, setSelectedDomain] = useState<string>('All');
  const [searching, setSearching] = useState(false);
  const [searchMode, setSearchMode] = useState<'pgvector' | 'keyword' | null>(null);
  const [searchResults, setSearchResults] = useState<{
    careers: CareerPath[];
    resources: LearningResource[];
    opportunities: Opportunity[];
  } | null>(null);
  const [activeCareerSlug, setActiveCareerSlug] = useState<string | null>(null);
  const [savingRole, setSavingRole] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const userSkillSet = useMemo(
    () => new Set((profile?.skills || []).map((s) => s.name.trim().toLowerCase())),
    [profile?.skills]
  );

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = query.trim();
    if (!trimmed) {
      setSearchResults(null);
      setSearchMode(null);
      return;
    }
    setSearching(true);
    setStatusMessage(null);
    try {
      const res = await fetch('/api/search', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: trimmed }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Search request failed.');
      }
      setSearchMode(data.mode);
      setSearchResults({
        careers: data.careers || [],
        resources: data.resources || [],
        opportunities: data.opportunities || [],
      });
    } catch (err: unknown) {
      setStatusMessage(formatApiError(err, 'Unable to run semantic search.'));
    } finally {
      setSearching(false);
    }
  };

  const handleSelectTargetRole = async (careerTitle: string, adoptOrBuildNow: boolean) => {
    if (!firebaseUser) {
      if (adoptOrBuildNow) {
        onOpenRoadmapForCareer(careerTitle);
        return;
      }
      await signInWithGoogle();
      return;
    }
    setSavingRole(careerTitle);
    setStatusMessage(null);
    try {
      if (adoptOrBuildNow) {
        const blueprint = CAREER_ROADMAP_BLUEPRINTS.find(
          (bp) => bp.title.toLowerCase() === careerTitle.toLowerCase()
        );
        if (blueprint) {
          await apiFetch('/api/roadmaps/adopt', {
            method: 'POST',
            body: JSON.stringify({
              targetRole: blueprint.title,
              summary: blueprint.summary,
              estimatedWeeks: blueprint.estimatedWeeks,
              milestones: blueprint.milestones,
            }),
          });
        } else {
          await apiFetch('/api/roadmaps/generate', {
            method: 'POST',
            body: JSON.stringify({ targetRole: careerTitle }),
          });
        }
        await onRefreshWorkspace();
        onNavigate('roadmap');
      } else {
        await apiFetch('/api/profile', {
          method: 'PATCH',
          body: JSON.stringify({ targetRole: careerTitle }),
        });
        await onRefreshWorkspace();
        setStatusMessage(`Target role updated to ${careerTitle}.`);
      }
    } catch (err: unknown) {
      setStatusMessage(formatApiError(err, 'Unable to set role.'));
    } finally {
      setSavingRole(null);
    }
  };

  const domains = useMemo(
    () => ['All', ...Array.from(new Set(careers.map((c) => c.domain)))],
    [careers]
  );

  const displayedCareers = useMemo(() => {
    const base = searchResults ? searchResults.careers : careers;
    if (selectedDomain === 'All' || searchResults) {
      return base;
    }
    return base.filter((c) => c.domain === selectedDomain);
  }, [searchResults, careers, selectedDomain]);

  return (
    <div className="space-y-8">
      <div className="border-b border-slate-200 pb-6 dark:border-slate-800">
        <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
          01. Career Discovery & Semantic Retrieval
        </p>
        <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
          Discover career paths aligned with your strengths
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-slate-600 dark:text-slate-400">
          Search across career trajectories, courses, and internships by meaning using pgvector embeddings, or compare skill overlap against your current profile.
        </p>

        <form onSubmit={handleSearch} className="mt-5 flex flex-col gap-3 sm:flex-row">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by meaning, e.g. 'distributed systems in Go', 'designing developer UI', 'vector search'..."
              className="w-full rounded-lg border border-slate-200 bg-white py-2.5 pr-4 pl-10 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none dark:border-slate-800/80 dark:bg-slate-900/74 dark:text-slate-100"
            />
          </div>
          <div className="flex items-center gap-2">
            <button
              type="submit"
              disabled={searching}
              className="rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-blue-700 disabled:opacity-50 whitespace-nowrap"
            >
              {searching ? 'Searching...' : 'Semantic Search'}
            </button>
            {searchResults && (
              <button
                type="button"
                onClick={() => {
                  setQuery('');
                  setSearchResults(null);
                  setSearchMode(null);
                }}
                className="rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap dark:border-slate-800/80 dark:bg-slate-900/74 dark:text-slate-200"
              >
                Reset
              </button>
            )}
          </div>
        </form>

        {searchMode && (
          <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
            <span>
              Showing semantic results ({searchMode === 'pgvector' ? 'pgvector cosine similarity' : 'keyword match'}) for "{query}".
            </span>
            <button
              type="button"
              onClick={() => onOpenRoadmapForCareer(query.trim())}
              className="font-medium text-blue-600 hover:underline dark:text-blue-400"
            >
              Generate custom roadmap for "{query.trim()}"
            </button>
          </div>
        )}

        {!searchResults && domains.length > 1 && (
          <div className="mt-4 flex flex-wrap items-center gap-1.5">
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
                {dom === 'All' ? `All Domains (${careers.length})` : dom}
              </button>
            ))}
          </div>
        )}
      </div>

      {statusMessage && (
        <div className="rounded-lg border border-slate-200 bg-white px-4 py-3 text-sm text-slate-700 dark:border-slate-800/80 dark:bg-slate-900/74 dark:text-slate-300">
          {statusMessage}
        </div>
      )}

      {/* Career Tracks Grid */}
      <motion.div
        variants={cardContainerVariants}
        initial="hidden"
        animate="visible"
        className="grid gap-5 lg:grid-cols-2"
      >
        {displayedCareers.map((career) => {
          const matchedCount = career.coreSkills.filter((s) =>
            userSkillSet.has(s.toLowerCase())
          ).length;
          const isCurrentTarget =
            profile?.targetRole?.toLowerCase() === career.title.toLowerCase();
          const isExpanded = activeCareerSlug === career.slug;

          return (
            <motion.article
              key={career.id}
              variants={cardItemVariants}
              whileHover={{ y: -2 }}
              transition={FAST_TRANSITION}
              className="flex flex-col justify-between rounded-xl border border-slate-200/80 bg-white/86 backdrop-blur-md p-6 dark:border-slate-800/80 dark:bg-slate-900/74"
            >
              <div>
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {career.domain} · {career.medianSalary} · {career.growthOutlook}
                    </p>
                    <h2 className="mt-1.5 text-lg font-semibold text-slate-900 dark:text-slate-100">
                      {career.title}
                    </h2>
                  </div>
                  {typeof career.similarity === 'number' && (
                    <span className="font-mono text-xs font-medium text-blue-600 tabular-nums dark:text-blue-400">
                      {Math.max(0, Math.round(career.similarity * 100))}% match
                    </span>
                  )}
                </div>

                <p className="mt-3 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                  {career.summary}
                </p>

                <div className="mt-4 border-t border-slate-100 pt-3.5 dark:border-slate-800">
                  <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                    <span>Core skills</span>
                    {profile && (
                      <span className="font-mono tabular-nums">
                        {matchedCount}/{career.coreSkills.length} in your profile
                      </span>
                    )}
                  </div>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-700 dark:text-slate-300">
                    {career.coreSkills.join(' · ')}
                  </p>
                </div>

                <AnimatePresence initial={false}>
                {isExpanded && (
                  <motion.div
                    variants={panelRevealVariants}
                    initial="initial"
                    animate="animate"
                    exit="exit"
                    className="mt-4 border-t border-slate-100 pt-3.5 dark:border-slate-800"
                  >
                    <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                      Typical day in the role
                    </p>
                    <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                      {career.dayInLife}
                    </p>
                  </motion.div>
                )}
                </AnimatePresence>
              </div>

              <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4 dark:border-slate-800">
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() =>
                      setActiveCareerSlug(isExpanded ? null : career.slug)
                    }
                    className="text-xs font-medium text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100"
                  >
                    {isExpanded ? 'Hide role details' : 'Day in the life'}
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenRoadmapForCareer(career.title)}
                    className="text-xs font-medium text-blue-600 hover:underline dark:text-blue-400"
                  >
                    View Roadmap
                  </button>
                </div>

                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    disabled={savingRole === career.title || isCurrentTarget}
                    onClick={() => handleSelectTargetRole(career.title, false)}
                    className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 disabled:opacity-50 whitespace-nowrap dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                  >
                    {isCurrentTarget ? 'Current Target' : 'Set Target Role'}
                  </button>
                  <button
                    type="button"
                    disabled={savingRole === career.title}
                    onClick={() => handleSelectTargetRole(career.title, true)}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 py-1.5 text-xs font-medium text-white transition-colors hover:bg-blue-700 disabled:opacity-50 whitespace-nowrap"
                  >
                    {savingRole === career.title ? 'Loading...' : 'Adopt Roadmap'}
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </motion.article>
          );
        })}
      </motion.div>

      {/* Cross-entity semantic matches when searching */}
      {searchResults && (
        <div className="grid gap-6 border-t border-slate-200 pt-6 lg:grid-cols-2 dark:border-slate-800">
          <div className="space-y-3">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Matching Learning Resources ({searchResults.resources.length})
            </h3>
            <div className="space-y-2.5">
              {searchResults.resources.slice(0, 4).map((r) => (
                <div
                  key={r.id}
                  className="rounded-lg border border-slate-200 bg-white p-4 dark:border-slate-800/80 dark:bg-slate-900/74"
                >
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {r.provider} · {r.difficulty} · {r.duration}
                  </p>
                  <p className="mt-1 text-sm font-medium text-slate-900 dark:text-slate-100">
                    {r.title}
                  </p>
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-3">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Matching Opportunities ({searchResults.opportunities.length})
            </h3>
            <div className="space-y-2.5">
              {searchResults.opportunities.slice(0, 4).map((o) => (
                <div
                  key={o.id}
                  className="rounded-lg border border-slate-200 bg-white p-4 dark:border-slate-800/80 dark:bg-slate-900/74"
                >
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {o.company} · {o.workMode} · {o.compensation}
                  </p>
                  <p className="mt-1 text-sm font-medium text-slate-900 dark:text-slate-100">
                    {o.title}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
