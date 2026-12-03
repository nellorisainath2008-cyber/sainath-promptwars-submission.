import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  Download,
  ExternalLink,
  FolderGit2,
  GitBranch,
  Plus,
  Star,
  Trash2,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useAuth } from '../context/AuthContext.tsx';
import { formatApiError } from '../lib/errors.ts';
import {
  cardContainerVariants,
  cardItemVariants,
  FAST_TRANSITION,
  panelRevealVariants,
} from '../lib/motionPresets.ts';
import { GithubRepoDraft, PortfolioProject, UserProfile } from '../types.ts';

interface ShowcaseSectionProps {
  profile: UserProfile | null;
  projects: PortfolioProject[];
  onRefreshWorkspace: () => Promise<void>;
}

const FEATURED_PREVIEW_IMG =
  '/src/assets/images/showcase_architecture_preview_1796215562672.jpg';

export function ShowcaseSection({
  profile,
  projects,
  onRefreshWorkspace,
}: ShowcaseSectionProps) {
  const { firebaseUser, signInWithGoogle, apiFetch } = useAuth();
  const [showForm, setShowForm] = useState(false);
  const [title, setTitle] = useState('');
  const [tagline, setTagline] = useState('');
  const [description, setDescription] = useState('');
  const [techStackRaw, setTechStackRaw] = useState('TypeScript, React, PostgreSQL');
  const [repoUrl, setRepoUrl] = useState('');
  const [liveUrl, setLiveUrl] = useState('');
  const [impactMetric, setImpactMetric] = useState('');
  const [featured, setFeatured] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // GitHub Auto-Import state
  const [showGithubImport, setShowGithubImport] = useState(false);
  const [githubInput, setGithubInput] = useState(profile?.githubUrl || '');
  const [fetchingRepos, setFetchingRepos] = useState(false);
  const [fetchedTarget, setFetchedTarget] = useState<string | null>(null);
  const [fetchedRepos, setFetchedRepos] = useState<GithubRepoDraft[]>([]);
  const [selectedUrls, setSelectedUrls] = useState<string[]>([]);
  const [importingRepos, setImportingRepos] = useState(false);
  const [githubError, setGithubError] = useState<string | null>(null);
  const [githubNote, setGithubNote] = useState<string | null>(null);

  const hasPrefilledGithubRef = useRef(Boolean(profile?.githubUrl));

  useEffect(() => {
    if (!hasPrefilledGithubRef.current && profile?.githubUrl && !githubInput) {
      hasPrefilledGithubRef.current = true;
      setGithubInput(profile.githubUrl);
    }
  }, [profile?.githubUrl, githubInput]);

  const existingRepoSet = useMemo(
    () =>
      new Set(
        projects.map((p) => (p.repoUrl || '').trim().toLowerCase()).filter(Boolean)
      ),
    [projects]
  );

  const handleFetchGithubRepos = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firebaseUser) {
      await signInWithGoogle();
      return;
    }
    const trimmed = githubInput.trim();
    if (!trimmed) {
      setGithubError('Enter a GitHub username or repository URL.');
      return;
    }

    setFetchingRepos(true);
    setGithubError(null);
    setGithubNote(null);
    try {
      const res = await apiFetch<{
        targetLabel: string;
        repos: GithubRepoDraft[];
      }>('/api/projects/github/fetch', {
        method: 'POST',
        body: JSON.stringify({ githubInput: trimmed }),
      });

      setFetchedTarget(res.targetLabel);
      setFetchedRepos(res.repos || []);
      const importable = (res.repos || [])
        .filter((r) => !existingRepoSet.has(r.repoUrl.toLowerCase()))
        .slice(0, 3)
        .map((r) => r.repoUrl);
      setSelectedUrls(importable);

      if (!res.repos || res.repos.length === 0) {
        setGithubNote(`No public non-fork repositories found for ${res.targetLabel}.`);
      }
    } catch (err: unknown) {
      setGithubError(formatApiError(err, 'Unable to fetch GitHub repositories.'));
    } finally {
      setFetchingRepos(false);
    }
  };

  const toggleRepoSelection = (repoUrl: string) => {
    setSelectedUrls((prev) =>
      prev.includes(repoUrl) ? prev.filter((u) => u !== repoUrl) : [...prev, repoUrl]
    );
  };

  const handleImportSelected = async (reposToImport?: GithubRepoDraft[]) => {
    if (!firebaseUser) {
      await signInWithGoogle();
      return;
    }
    const targets =
      reposToImport ||
      fetchedRepos.filter(
        (r) =>
          selectedUrls.includes(r.repoUrl) &&
          !existingRepoSet.has(r.repoUrl.toLowerCase())
      );

    if (targets.length === 0) {
      setGithubError('Select at least one new repository to import.');
      return;
    }

    setImportingRepos(true);
    setGithubError(null);
    setGithubNote(null);
    try {
      const res = await apiFetch<{ importedCount: number; skippedCount: number }>(
        '/api/projects/github/import',
        {
          method: 'POST',
          body: JSON.stringify({
            repos: targets.map((r, idx) => ({
              title: r.name,
              tagline: r.tagline,
              description: r.description,
              techStack: r.techStack,
              repoUrl: r.repoUrl,
              liveUrl: r.liveUrl,
              impactMetric: r.impactMetric,
              featured: idx === 0 && projects.length === 0,
            })),
          }),
        }
      );

      await onRefreshWorkspace();
      setSelectedUrls((prev) =>
        prev.filter((u) => !targets.some((t) => t.repoUrl === u))
      );
      setGithubNote(
        res.importedCount > 0
          ? `Imported ${res.importedCount} ${res.importedCount === 1 ? 'repository' : 'repositories'} into your Showcase.`
          : 'Selected repositories are already in your Showcase.'
      );
    } catch (err: unknown) {
      setGithubError(formatApiError(err, 'Unable to import selected repositories.'));
    } finally {
      setImportingRepos(false);
    }
  };

  const handlePrefillDraft = (repo: GithubRepoDraft) => {
    setTitle(repo.name);
    setTagline(repo.tagline);
    setDescription(repo.description);
    setTechStackRaw(repo.techStack.join(', '));
    setRepoUrl(repo.repoUrl);
    setLiveUrl(repo.liveUrl);
    setImpactMetric(repo.impactMetric);
    setFeatured(true);
    setShowGithubImport(false);
    setShowForm(true);
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firebaseUser) {
      await signInWithGoogle();
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      await apiFetch('/api/projects', {
        method: 'POST',
        body: JSON.stringify({
          title,
          tagline,
          description,
          techStack: techStackRaw
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean),
          repoUrl,
          liveUrl,
          impactMetric,
          imageUrl: featured ? FEATURED_PREVIEW_IMG : '',
          featured,
        }),
      });
      setTitle('');
      setTagline('');
      setDescription('');
      setTechStackRaw('TypeScript, React, PostgreSQL');
      setRepoUrl('');
      setLiveUrl('');
      setImpactMetric('');
      setFeatured(true);
      setShowForm(false);
      await onRefreshWorkspace();
    } catch (err: unknown) {
      setError(formatApiError(err, 'Unable to save project.'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id: number) => {
    if (!firebaseUser) return;
    setError(null);
    try {
      await apiFetch(`/api/projects/${id}`, { method: 'DELETE' });
      await onRefreshWorkspace();
    } catch (err: unknown) {
      setError(formatApiError(err, 'Unable to delete project.'));
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col justify-between gap-4 border-b border-slate-200 pb-6 sm:flex-row sm:items-end dark:border-slate-800">
        <div>
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            04. Build & Showcase
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            Portfolio proof & public engineering showcase
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-slate-600 dark:text-slate-400">
            Document shipped projects with measurable outcomes, repository links, and stack architecture for recruiters and mentors.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => {
              if (!firebaseUser) {
                signInWithGoogle();
                return;
              }
              setShowGithubImport((prev) => !prev);
              setShowForm(false);
            }}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap shrink-0 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            <GitBranch className="h-4 w-4 text-blue-600 dark:text-blue-400" />
            {showGithubImport ? 'Close Import' : 'Import from GitHub'}
          </button>

          <button
            type="button"
            onClick={() => {
              if (!firebaseUser) {
                signInWithGoogle();
                return;
              }
              setShowForm((prev) => !prev);
              setShowGithubImport(false);
            }}
            className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 whitespace-nowrap shrink-0"
          >
            <Plus className="h-4 w-4" />
            {showForm ? 'Cancel' : 'Add Project Build'}
          </button>
        </div>
      </div>

      <AnimatePresence>
      {showGithubImport && (
        <motion.section
          variants={panelRevealVariants}
          initial="initial"
          animate="animate"
          exit="exit"
          className="space-y-4 rounded-xl border border-slate-200/80 bg-white/86 p-6 backdrop-blur-md dark:border-slate-800/80 dark:bg-slate-900/74"
        >
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                GitHub Auto-Import
              </h2>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                Enter a GitHub username, profile URL, or single repository URL to import stack tags, README summaries, and live links.
              </p>
            </div>
            {fetchedRepos.length > 0 && (
              <button
                type="button"
                disabled={importingRepos || selectedUrls.length === 0}
                onClick={() => handleImportSelected()}
                className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 py-1.5 text-xs font-medium text-white hover:bg-blue-700 disabled:opacity-50 whitespace-nowrap shrink-0"
              >
                <Download className="h-3.5 w-3.5" />
                {importingRepos
                  ? 'Importing...'
                  : `Import Selected (${selectedUrls.length})`}
              </button>
            )}
          </div>

          <form onSubmit={handleFetchGithubRepos} className="flex flex-col gap-2.5 sm:flex-row">
            <input
              type="text"
              value={githubInput}
              onChange={(e) => setGithubInput(e.target.value)}
              placeholder="e.g. octocat, https://github.com/username, or owner/repo"
              className="flex-1 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-none dark:border-slate-800 dark:bg-slate-950 dark:text-slate-100"
            />
            <button
              type="submit"
              disabled={fetchingRepos}
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-50 whitespace-nowrap shrink-0 dark:bg-blue-600 dark:hover:bg-blue-700"
            >
              <GitBranch className="h-4 w-4" />
              {fetchingRepos ? 'Fetching...' : 'Fetch Repositories'}
            </button>
          </form>

          {githubError && (
            <p className="text-xs text-red-600 dark:text-red-400">{githubError}</p>
          )}
          {githubNote && (
            <p className="text-xs text-emerald-700 dark:text-emerald-400">{githubNote}</p>
          )}

          {fetchedRepos.length > 0 && (
            <div className="space-y-3">
              <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                <span>
                  Found {fetchedRepos.length} repositories for{' '}
                  <span className="font-medium text-slate-800 dark:text-slate-200">
                    {fetchedTarget}
                  </span>
                </span>
                {fetchedRepos.some(
                  (r) => !existingRepoSet.has(r.repoUrl.toLowerCase())
                ) && (
                  <button
                    type="button"
                    onClick={() => {
                      const importable = fetchedRepos
                        .filter((r) => !existingRepoSet.has(r.repoUrl.toLowerCase()))
                        .map((r) => r.repoUrl);
                      const allSelected =
                        importable.length > 0 &&
                        importable.every((u) => selectedUrls.includes(u));
                      setSelectedUrls(allSelected ? [] : importable);
                    }}
                    className="font-medium text-blue-600 hover:underline dark:text-blue-400"
                  >
                    Toggle All Available
                  </button>
                )}
              </div>

              <div className="grid gap-3 md:grid-cols-2">
                {fetchedRepos.map((repo) => {
                  const alreadyImported = existingRepoSet.has(
                    repo.repoUrl.toLowerCase()
                  );
                  const isSelected = selectedUrls.includes(repo.repoUrl);

                  return (
                    <div
                      key={repo.id}
                      className={`flex flex-col justify-between gap-3 rounded-lg border p-4 transition-colors ${
                        isSelected
                          ? 'border-blue-500 bg-blue-50/40 dark:border-blue-500 dark:bg-blue-950/20'
                          : 'border-slate-200 bg-white/70 dark:border-slate-800 dark:bg-slate-950/50'
                      }`}
                    >
                      <div className="space-y-1.5">
                        <div className="flex items-start justify-between gap-2">
                          <label className="flex cursor-pointer items-center gap-2 text-sm font-semibold text-slate-900 dark:text-slate-100">
                            <input
                              type="checkbox"
                              disabled={alreadyImported}
                              checked={alreadyImported || isSelected}
                              onChange={() => toggleRepoSelection(repo.repoUrl)}
                              className="h-4 w-4 rounded border-slate-300 text-blue-600 disabled:opacity-60"
                            />
                            <span className="truncate">{repo.name}</span>
                          </label>
                          <span className="inline-flex shrink-0 items-center gap-1 font-mono text-xs text-slate-500 tabular-nums dark:text-slate-400">
                            <Star className="h-3 w-3" />
                            {repo.stars}
                          </span>
                        </div>

                        <p className="line-clamp-2 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                          {repo.description}
                        </p>

                        {repo.techStack.length > 0 && (
                          <p className="text-xs text-slate-500 dark:text-slate-400">
                            {repo.techStack.join(' · ')}
                          </p>
                        )}
                      </div>

                      <div className="flex items-center justify-between gap-2 border-t border-slate-100 pt-2.5 text-xs dark:border-slate-800">
                        <button
                          type="button"
                          onClick={() => handlePrefillDraft(repo)}
                          className="font-medium text-blue-600 hover:underline dark:text-blue-400"
                        >
                          Edit Draft
                        </button>

                        {alreadyImported ? (
                          <span className="inline-flex items-center gap-1 font-medium text-emerald-700 dark:text-emerald-400">
                            <Check className="h-3.5 w-3.5" />
                            Imported
                          </span>
                        ) : (
                          <button
                            type="button"
                            disabled={importingRepos}
                            onClick={() => handleImportSelected([repo])}
                            className="rounded-md border border-slate-200 bg-white px-2.5 py-1 font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50 whitespace-nowrap dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
                          >
                            Quick Import
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </motion.section>
      )}
      </AnimatePresence>

      <AnimatePresence>
      {showForm && (
        <motion.form
          variants={panelRevealVariants}
          initial="initial"
          animate="animate"
          exit="exit"
          onSubmit={handleCreate}
          className="space-y-4 rounded-xl border border-slate-200/80 bg-white/86 backdrop-blur-md p-6 dark:border-slate-800/80 dark:bg-slate-900/74"
        >
          <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            Publish New Portfolio Project
          </h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
                Project Title
              </label>
              <input
                required
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Distributed Vector Query Cache"
                className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-100"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
                One-line Tagline
              </label>
              <input
                type="text"
                value={tagline}
                onChange={(e) => setTagline(e.target.value)}
                placeholder="Sub-15ms semantic retrieval over 100k docs"
                className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-100"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
              Architecture & Problem Solved
            </label>
            <textarea
              required
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Explain what you built, engineering tradeoffs, and verification..."
              className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-100"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
                Tech Stack (comma-separated)
              </label>
              <input
                type="text"
                value={techStackRaw}
                onChange={(e) => setTechStackRaw(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-100"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
                GitHub Repository URL
              </label>
              <input
                type="url"
                value={repoUrl}
                onChange={(e) => setRepoUrl(e.target.value)}
                placeholder="https://github.com/username/repo"
                className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-100"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
                Live Demo URL
              </label>
              <input
                type="url"
                value={liveUrl}
                onChange={(e) => setLiveUrl(e.target.value)}
                placeholder="https://project.example.com"
                className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-100"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex-1 min-w-[240px]">
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
                Measurable Outcome / Impact
              </label>
              <input
                type="text"
                value={impactMetric}
                onChange={(e) => setImpactMetric(e.target.value)}
                placeholder="e.g. Reduced p95 query latency by 42% across 12k requests"
                className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-100"
              />
            </div>
            <label className="mt-5 flex items-center gap-2 text-xs font-medium text-slate-700 dark:text-slate-300">
              <input
                type="checkbox"
                checked={featured}
                onChange={(e) => setFeatured(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 text-blue-600"
              />
              Feature on Professional Identity
            </label>
          </div>

          {error && <p className="text-xs text-red-600">{error}</p>}

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={submitting}
              className="rounded-lg bg-blue-600 px-5 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
            >
              {submitting ? 'Publishing...' : 'Publish Project'}
            </button>
          </div>
        </motion.form>
      )}
      </AnimatePresence>

      {/* Professional Identity Preview Strip */}
      <section className="grid items-stretch gap-6 rounded-xl border border-slate-200/80 bg-white/86 backdrop-blur-md p-6 lg:grid-cols-[1.3fr_1fr] dark:border-slate-800/80 dark:bg-slate-900/74">
        <div className="flex flex-col justify-between space-y-4">
          <div className="space-y-2">
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Public Portfolio Identity Preview
            </p>
            <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100">
              {profile?.name || 'Student Builder'}
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-300">
              {profile?.headline || 'Computer Science & Systems Builder'} ·{' '}
              {profile?.university || 'University'} ({profile?.graduationYear || '2027'})
            </p>
            <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-400">
              {profile?.bio ||
                'Add your university, target role, and engineering bio in Professional Identity to personalize your showcase card.'}
            </p>
          </div>

          <div className="space-y-2 border-t border-slate-100 pt-4 dark:border-slate-800">
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Core Stack
            </p>
            <p className="text-xs text-slate-700 dark:text-slate-300">
              {(profile?.skills || []).length > 0
                ? profile!.skills.map((s) => s.name).join(' · ')
                : 'TypeScript · React · PostgreSQL · pgvector'}
            </p>
          </div>
        </div>

        <div className="relative min-h-[210px] overflow-hidden rounded-lg border border-slate-200 bg-slate-100 dark:border-slate-800 dark:bg-slate-950">
          <img
            src={FEATURED_PREVIEW_IMG}
            alt="Engineering workstation hardware and software prototype"
            referrerPolicy="no-referrer"
            className="h-full w-full object-cover"
          />
          <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-slate-950/85 via-slate-950/40 to-transparent p-4">
            <p className="text-xs font-medium text-slate-200">
              Featured Capstone Visual · {projects.length} Published Builds
            </p>
          </div>
        </div>
      </section>

      {/* Projects List */}
      {!showForm && error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-2.5 text-xs text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300">
          {error}
        </div>
      )}
      {projects.length === 0 ? (
        <div className="rounded-xl border border-slate-200/80 bg-white/86 backdrop-blur-md p-8 text-center dark:border-slate-800/80 dark:bg-slate-900/74">
          <FolderGit2 className="mx-auto h-8 w-8 text-slate-400" />
          <h3 className="mt-3 text-base font-semibold text-slate-900 dark:text-slate-100">
            No portfolio builds published yet
          </h3>
          <p className="mx-auto mt-1 max-w-md text-sm text-slate-600 dark:text-slate-400">
            Add your class capstones, hackathon prototypes, or open-source libraries to prove your skills to hiring teams.
          </p>
        </div>
      ) : (
        <motion.div
          variants={cardContainerVariants}
          initial="hidden"
          animate="visible"
          className="grid gap-5 lg:grid-cols-2"
        >
          {projects.map((proj) => (
            <motion.article
              key={proj.id}
              variants={cardItemVariants}
              whileHover={{ y: -2 }}
              transition={FAST_TRANSITION}
              className="flex flex-col justify-between rounded-xl border border-slate-200/80 bg-white/86 backdrop-blur-md p-6 dark:border-slate-800/80 dark:bg-slate-900/74"
            >
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {proj.featured ? 'Featured Build' : 'Portfolio Build'} ·{' '}
                      {proj.tagline}
                    </p>
                    <h3 className="mt-1 text-base font-semibold text-slate-900 dark:text-slate-100">
                      {proj.title}
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDelete(proj.id)}
                    className="rounded-md p-1.5 text-slate-400 hover:bg-slate-100 hover:text-red-600 dark:hover:bg-slate-800"
                    aria-label={`Delete ${proj.title}`}
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>

                <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                  {proj.description}
                </p>

                {proj.impactMetric && (
                  <p className="text-xs font-medium text-emerald-700 dark:text-emerald-400">
                    Outcome: {proj.impactMetric}
                  </p>
                )}

                {proj.techStack && proj.techStack.length > 0 && (
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Stack: {proj.techStack.join(' · ')}
                  </p>
                )}
              </div>

              {(proj.repoUrl || proj.liveUrl) && (
                <div className="mt-4 flex items-center gap-4 border-t border-slate-100 pt-3.5 text-xs dark:border-slate-800">
                  {proj.repoUrl && (
                    <a
                      href={proj.repoUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 font-medium text-blue-600 hover:underline dark:text-blue-400"
                    >
                      Repository <ExternalLink className="h-3 w-3" />
                    </a>
                  )}
                  {proj.liveUrl && (
                    <a
                      href={proj.liveUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 font-medium text-blue-600 hover:underline dark:text-blue-400"
                    >
                      Live Demo <ExternalLink className="h-3 w-3" />
                    </a>
                  )}
                </div>
              )}
            </motion.article>
          ))}
        </motion.div>
      )}
    </div>
  );
}
