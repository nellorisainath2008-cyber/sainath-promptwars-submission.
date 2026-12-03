import React, { useEffect, useMemo, useState } from 'react';
import { Briefcase, ExternalLink, FileUp, Sparkles } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useAuth } from '../context/AuthContext.tsx';
import { formatApiError } from '../lib/errors.ts';
import {
  FAST_TRANSITION,
  panelRevealVariants,
  sectionTransitionVariants,
} from '../lib/motionPresets.ts';
import {
  ApplicationItem,
  MatchAnalysis,
  Opportunity,
  UserProfile,
} from '../types.ts';

interface OpportunitiesSectionProps {
  opportunities: Opportunity[];
  applications: ApplicationItem[];
  profile: UserProfile | null;
  initialTab?: 'discover' | 'pipeline' | 'jd';
  onRefreshWorkspace: () => Promise<void>;
}

const STAGES: Array<ApplicationItem['stage']> = [
  'saved',
  'applied',
  'interviewing',
  'offer',
  'archived',
];

export function OpportunitiesSection({
  opportunities,
  applications,
  profile,
  initialTab = 'discover',
  onRefreshWorkspace,
}: OpportunitiesSectionProps) {
  const { firebaseUser, signInWithGoogle, apiFetch } = useAuth();
  const [workModeFilter, setWorkModeFilter] = useState<'all' | 'Remote' | 'Hybrid' | 'On-site'>('all');
  const [tab, setTab] = useState<'discover' | 'pipeline' | 'jd'>(initialTab);
  const [savingOppId, setSavingOppId] = useState<number | null>(null);
  const [analyzingAppId, setAnalyzingAppId] = useState<number | null>(null);

  useEffect(() => {
    setTab(initialTab);
  }, [initialTab]);

  const [jdText, setJdText] = useState('');
  const [jdAnalyzing, setJdAnalyzing] = useState(false);
  const [jdAnalysis, setJdAnalysis] = useState<MatchAnalysis | null>(null);
  const [jdError, setJdError] = useState<string | null>(null);
  const [pipelineError, setPipelineError] = useState<string | null>(null);

  const userSkillSet = useMemo(
    () => new Set((profile?.skills || []).map((s) => s.name.trim().toLowerCase())),
    [profile?.skills]
  );

  const appByOppId = useMemo(
    () =>
      new Map(
        applications.filter((a) => a.opportunityId).map((a) => [a.opportunityId!, a])
      ),
    [applications]
  );

  const handleSaveOpportunity = async (
    opportunityId: number,
    stage: 'saved' | 'applied'
  ) => {
    if (!firebaseUser) {
      await signInWithGoogle();
      return;
    }
    setSavingOppId(opportunityId);
    setPipelineError(null);
    try {
      await apiFetch('/api/applications', {
        method: 'POST',
        body: JSON.stringify({ opportunityId, stage }),
      });
      await onRefreshWorkspace();
    } catch (err: unknown) {
      setPipelineError(formatApiError(err, 'Unable to update application status.'));
    } finally {
      setSavingOppId(null);
    }
  };

  const handleStageChange = async (
    appId: number,
    stage: ApplicationItem['stage']
  ) => {
    setPipelineError(null);
    try {
      await apiFetch(`/api/applications/${appId}`, {
        method: 'PATCH',
        body: JSON.stringify({ stage }),
      });
      await onRefreshWorkspace();
    } catch (err: unknown) {
      setPipelineError(formatApiError(err, 'Unable to change application stage.'));
    }
  };

  const handleRunFitAnalysis = async (appId: number) => {
    setAnalyzingAppId(appId);
    setPipelineError(null);
    try {
      await apiFetch(`/api/applications/${appId}`, {
        method: 'PATCH',
        body: JSON.stringify({ analyzeFit: true }),
      });
      await onRefreshWorkspace();
    } catch (err: unknown) {
      setPipelineError(formatApiError(err, 'Unable to analyze application fit right now.'));
    } finally {
      setAnalyzingAppId(null);
    }
  };

  const handleAnalyzeJdText = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firebaseUser) {
      await signInWithGoogle();
      return;
    }
    setJdAnalyzing(true);
    setJdError(null);
    try {
      const res = await apiFetch<{ analysis: MatchAnalysis }>(
        '/api/opportunities/analyze-jd',
        {
          method: 'POST',
          body: JSON.stringify({ jobText: jdText }),
        }
      );
      setJdAnalysis(res.analysis);
    } catch (err: unknown) {
      setJdError(formatApiError(err, 'Unable to analyze JD.'));
    } finally {
      setJdAnalyzing(false);
    }
  };

  const handleJdPdfUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const inputEl = e.currentTarget;
    const file = inputEl.files?.[0];
    if (!file) return;
    if (!firebaseUser) {
      inputEl.value = '';
      await signInWithGoogle();
      return;
    }
    setJdAnalyzing(true);
    setJdError(null);
    try {
      const base64 = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result || ''));
        reader.onerror = () => reject(new Error('Failed to read PDF file.'));
        reader.readAsDataURL(file);
      });
      const res = await apiFetch<{
        analysis: MatchAnalysis;
        extractedText: string;
      }>('/api/opportunities/analyze-jd', {
        method: 'POST',
        body: JSON.stringify({ fileBase64: base64 }),
      });
      setJdText(res.extractedText);
      setJdAnalysis(res.analysis);
    } catch (err: unknown) {
      setJdError(formatApiError(err, 'PDF parsing failed.'));
    } finally {
      inputEl.value = '';
      setJdAnalyzing(false);
    }
  };

  const filteredOpps = useMemo(
    () =>
      workModeFilter === 'all'
        ? opportunities
        : opportunities.filter((o) => o.workMode === workModeFilter),
    [workModeFilter, opportunities]
  );

  return (
    <div className="space-y-8">
      <div className="border-b border-slate-200 pb-6 dark:border-slate-800">
        <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
          05. Opportunities · Internships & Jobs
        </p>
        <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
          Internships, co-ops, and early-career pipelines
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-slate-600 dark:text-slate-400">
          Track live applications, inspect skill overlap against your profile, or upload any job description PDF for instant interview prep.
        </p>

        <div className="mt-5 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1 dark:bg-slate-900">
            <button
              type="button"
              onClick={() => setTab('discover')}
              className={`rounded-md px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                tab === 'discover'
                  ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-800 dark:text-slate-100'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400'
              }`}
            >
              Open Roles ({opportunities.length})
            </button>
            <button
              type="button"
              onClick={() => setTab('pipeline')}
              className={`rounded-md px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                tab === 'pipeline'
                  ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-800 dark:text-slate-100'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400'
              }`}
            >
              My Pipeline ({applications.length})
            </button>
            <button
              type="button"
              onClick={() => setTab('jd')}
              className={`rounded-md px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                tab === 'jd'
                  ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-800 dark:text-slate-100'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400'
              }`}
            >
              JD Fit & Interview Prep
            </button>
          </div>

          {tab === 'discover' && (
            <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1 dark:bg-slate-900">
              {(['all', 'Remote', 'Hybrid', 'On-site'] as const).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => setWorkModeFilter(mode)}
                  className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                    workModeFilter === mode
                      ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-800 dark:text-slate-100'
                      : 'text-slate-600 hover:text-slate-900 dark:text-slate-400'
                  }`}
                >
                  {mode === 'all' ? 'All Modes' : mode}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {pipelineError && tab !== 'jd' && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-2.5 text-xs text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300">
          {pipelineError}
        </div>
      )}

      <AnimatePresence mode="wait">
      {tab === 'discover' && (
        <motion.div
          key="opp-discover"
          variants={sectionTransitionVariants}
          initial="initial"
          animate="animate"
          exit="exit"
          className="grid gap-4 lg:grid-cols-2"
        >
          {filteredOpps.map((opp) => {
            const matched = opp.requiredSkills.filter((s) =>
              userSkillSet.has(s.toLowerCase())
            ).length;
            const existingApp = appByOppId.get(opp.id);

            return (
              <motion.article
                key={opp.id}
                whileHover={{ y: -2 }}
                transition={FAST_TRANSITION}
                className="flex flex-col justify-between rounded-xl border border-slate-200/80 bg-white/86 backdrop-blur-md p-5 dark:border-slate-800/80 dark:bg-slate-900/74"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {opp.company} · {opp.location} · {opp.workMode} ·{' '}
                      <span className="font-mono tabular-nums">{opp.compensation}</span>
                    </p>
                    <a
                      href={opp.applyUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="text-slate-400 hover:text-blue-600"
                      aria-label={`External posting for ${opp.title}`}
                    >
                      <ExternalLink className="h-4 w-4" />
                    </a>
                  </div>

                  <h2 className="mt-1.5 text-base font-semibold text-slate-900 dark:text-slate-100">
                    {opp.title}
                  </h2>
                  <p className="mt-2 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                    {opp.description}
                  </p>
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
                    <span>{opp.requiredSkills.join(' · ')}</span>
                    {profile && (
                      <span className="font-mono tabular-nums">
                        {matched}/{opp.requiredSkills.length} match
                      </span>
                    )}
                  </div>
                </div>

                <div className="mt-4 flex items-center justify-between gap-3 border-t border-slate-100 pt-3.5 dark:border-slate-800">
                  <span className="font-mono text-xs text-slate-500 tabular-nums dark:text-slate-400">
                    Deadline {opp.deadline}
                  </span>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={savingOppId === opp.id}
                      onClick={() => handleSaveOpportunity(opp.id, 'saved')}
                      className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                    >
                      {existingApp ? `In Pipeline (${existingApp.stage})` : 'Save'}
                    </button>
                    <button
                      type="button"
                      disabled={savingOppId === opp.id}
                      onClick={() => handleSaveOpportunity(opp.id, 'applied')}
                      className="rounded-lg bg-blue-600 px-3.5 py-1.5 text-xs font-medium text-white hover:bg-blue-700 whitespace-nowrap"
                    >
                      Mark Applied
                    </button>
                  </div>
                </div>
              </motion.article>
            );
          })}
        </motion.div>
      )}

      {tab === 'pipeline' && (
        <motion.div
          key="opp-pipeline"
          variants={sectionTransitionVariants}
          initial="initial"
          animate="animate"
          exit="exit"
          className="space-y-4"
        >
          {!firebaseUser ? (
            <div className="rounded-xl border border-slate-200/80 bg-white/86 backdrop-blur-md p-8 text-center dark:border-slate-800/80 dark:bg-slate-900/74">
              <p className="text-sm text-slate-600 dark:text-slate-400">
                Sign in with Google to track application stages and save AI interview prep per role.
              </p>
              <button
                type="button"
                onClick={signInWithGoogle}
                className="mt-4 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white"
              >
                Sign in with Google
              </button>
            </div>
          ) : applications.length === 0 ? (
            <div className="rounded-xl border border-slate-200/80 bg-white/86 backdrop-blur-md p-8 text-center dark:border-slate-800/80 dark:bg-slate-900/74">
              <Briefcase className="mx-auto h-8 w-8 text-slate-400" />
              <p className="mt-3 text-sm text-slate-600 dark:text-slate-400">
                No tracked applications yet. Save an open role to begin tracking stages and AI fit analysis.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {applications.map((app) => {
                const title = app.opportunity?.title || app.customTitle || 'Role';
                const company =
                  app.opportunity?.company || app.customCompany || 'Company';
                return (
                  <motion.div
                    key={app.id}
                    whileHover={{ y: -2 }}
                    transition={FAST_TRANSITION}
                    className="rounded-xl border border-slate-200/80 bg-white/86 backdrop-blur-md p-5 dark:border-slate-800/80 dark:bg-slate-900/74"
                  >
                    <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                      <div>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          {company}
                          {app.appliedAt ? ` · Applied ${app.appliedAt}` : ''}
                        </p>
                        <h3 className="mt-0.5 text-base font-semibold text-slate-900 dark:text-slate-100">
                          {title}
                        </h3>
                      </div>

                      <div className="flex flex-wrap items-center gap-2.5">
                        <select
                          value={app.stage}
                          onChange={(e) =>
                            handleStageChange(
                              app.id,
                              e.target.value as ApplicationItem['stage']
                            )
                          }
                          className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200"
                        >
                          {STAGES.map((st) => (
                            <option key={st} value={st}>
                              {st.charAt(0).toUpperCase() + st.slice(1)}
                            </option>
                          ))}
                        </select>

                        <button
                          type="button"
                          disabled={analyzingAppId === app.id}
                          onClick={() => handleRunFitAnalysis(app.id)}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200"
                        >
                          <Sparkles className="h-3.5 w-3.5 text-blue-600" />
                          {analyzingAppId === app.id
                            ? 'Analyzing...'
                            : 'AI Fit & Interview Prep'}
                        </button>
                      </div>
                    </div>

                    {app.matchAnalysis && (
                      <div className="mt-4 space-y-3 border-t border-slate-100 pt-4 text-xs dark:border-slate-800">
                        <p className="leading-relaxed text-slate-700 dark:text-slate-300">
                          {app.matchAnalysis.fitSummary}
                        </p>
                        <div className="grid gap-3 sm:grid-cols-2">
                          <div>
                            <p className="font-medium text-emerald-700 dark:text-emerald-400">
                              Matched Skills
                            </p>
                            <p className="mt-1 text-slate-600 dark:text-slate-400">
                              {app.matchAnalysis.matchedSkills.join(' · ') || 'None yet'}
                            </p>
                          </div>
                          <div>
                            <p className="font-medium text-amber-700 dark:text-amber-400">
                              Gaps to Address
                            </p>
                            <p className="mt-1 text-slate-600 dark:text-slate-400">
                              {app.matchAnalysis.missingSkills.join(' · ') || 'None'}
                            </p>
                          </div>
                        </div>
                        <div>
                          <p className="font-medium text-slate-900 dark:text-slate-100">
                            Targeted Interview Questions
                          </p>
                          <ul className="mt-1.5 list-disc space-y-1 pl-4 text-slate-600 dark:text-slate-400">
                            {app.matchAnalysis.interviewQuestions.map((q, i) => (
                              <li key={i}>{q}</li>
                            ))}
                          </ul>
                        </div>
                      </div>
                    )}
                  </motion.div>
                );
              })}
            </div>
          )}
        </motion.div>
      )}

      {tab === 'jd' && (
        <motion.div
          key="opp-jd"
          variants={sectionTransitionVariants}
          initial="initial"
          animate="animate"
          exit="exit"
          className="grid gap-6 lg:grid-cols-[1fr_1fr]"
        >
          <form
            onSubmit={handleAnalyzeJdText}
            className="space-y-4 rounded-xl border border-slate-200/80 bg-white/86 backdrop-blur-md p-6 dark:border-slate-800/80 dark:bg-slate-900/74"
          >
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Paste or Upload Job Description
              </h2>
              <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200">
                <FileUp className="h-3.5 w-3.5" />
                Upload PDF JD
                <input
                  type="file"
                  accept="application/pdf"
                  onChange={handleJdPdfUpload}
                  className="hidden"
                />
              </label>
            </div>

            <textarea
              rows={10}
              value={jdText}
              onChange={(e) => setJdText(e.target.value)}
              placeholder="Paste the internship or job description here to compare required skills against your profile and generate interview prep..."
              className="w-full rounded-lg border border-slate-200 bg-white p-3.5 text-sm text-slate-900 focus:border-blue-500 focus:outline-none dark:border-slate-800 dark:bg-slate-950 dark:text-slate-100"
            />

            {jdError && <p className="text-xs text-red-600">{jdError}</p>}

            <button
              type="submit"
              disabled={jdAnalyzing || !jdText.trim()}
              className="rounded-lg bg-blue-600 px-5 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
            >
              {jdAnalyzing ? 'Analyzing JD...' : 'Analyze Fit & Generate Questions'}
            </button>
          </form>

          <div className="rounded-xl border border-slate-200/80 bg-white/86 backdrop-blur-md p-6 dark:border-slate-800/80 dark:bg-slate-900/74">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Fit Diagnostic & Interview Prep
            </h2>
            <AnimatePresence mode="wait">
            {!jdAnalysis ? (
              <motion.p
                key="jd-empty"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={FAST_TRANSITION}
                className="mt-3 text-sm text-slate-500 dark:text-slate-400"
              >
                Submit a job description text or PDF on the left to extract missing keywords, matched strengths, and 4 role-specific interview questions.
              </motion.p>
            ) : (
              <motion.div
                key="jd-analysis"
                variants={panelRevealVariants}
                initial="initial"
                animate="animate"
                exit="exit"
                className="mt-4 space-y-4 text-sm"
              >
                <p className="leading-relaxed text-slate-700 dark:text-slate-300">
                  {jdAnalysis.fitSummary}
                </p>
                <div className="border-t border-slate-100 pt-3 dark:border-slate-800">
                  <p className="text-xs font-medium text-emerald-700 dark:text-emerald-400">
                    Matched Skills
                  </p>
                  <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                    {jdAnalysis.matchedSkills.join(' · ') || 'None'}
                  </p>
                </div>
                <div className="border-t border-slate-100 pt-3 dark:border-slate-800">
                  <p className="text-xs font-medium text-amber-700 dark:text-amber-400">
                    Missing / Focus Areas
                  </p>
                  <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                    {jdAnalysis.missingSkills.join(' · ') || 'None'}
                  </p>
                </div>
                <div className="border-t border-slate-100 pt-3 dark:border-slate-800">
                  <p className="text-xs font-medium text-slate-900 dark:text-slate-100">
                    Practice Interview Questions
                  </p>
                  <ul className="mt-2 list-disc space-y-2 pl-4 text-xs text-slate-600 dark:text-slate-300">
                    {jdAnalysis.interviewQuestions.map((q, idx) => (
                      <li key={idx}>{q}</li>
                    ))}
                  </ul>
                </div>
              </motion.div>
            )}
            </AnimatePresence>
          </div>
        </motion.div>
      )}
      </AnimatePresence>
    </div>
  );
}
