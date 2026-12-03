import React, { useMemo, useState } from 'react';
import { Calendar, Check, ExternalLink, Search, UserCheck } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useAuth } from '../context/AuthContext.tsx';
import { formatApiError } from '../lib/errors.ts';
import {
  cardContainerVariants,
  cardItemVariants,
  FAST_TRANSITION,
  panelRevealVariants,
} from '../lib/motionPresets.ts';
import {
  LearningResource,
  MentorBooking,
  SavedResourceItem,
  UserProfile,
} from '../types.ts';

interface LearnSectionProps {
  resources: LearningResource[];
  savedResources: SavedResourceItem[];
  mentorBookings: MentorBooking[];
  profile: UserProfile | null;
  onRefreshWorkspace: () => Promise<void>;
}

const MENTORS = [
  {
    name: 'Elena Vance',
    role: 'Staff Systems Engineer · Cloud Infrastructure',
    specialty: 'Distributed Systems, PostgreSQL, Backend Interviews',
    rate: 'Included in Pro ($19/mo) or $45/session',
    image: '/src/assets/images/mentor_engineering_lead_1796215562543.jpg',
    slots: ['Thu Dec 4 · 16:00', 'Mon Dec 8 · 17:30', 'Wed Dec 10 · 15:00'],
  },
  {
    name: 'Clara Lin',
    role: 'Product Design Director · Developer Tools',
    specialty: 'Design Engineering, Portfolio Reviews, Case Studies',
    rate: 'Included in Pro ($19/mo) or $45/session',
    image: '/src/assets/images/mentor_product_director_1796215562841.jpg',
    slots: ['Fri Dec 5 · 14:00', 'Tue Dec 9 · 16:30', 'Thu Dec 11 · 18:00'],
  },
];

export function LearnSection({
  resources,
  savedResources,
  mentorBookings,
  profile,
  onRefreshWorkspace,
}: LearnSectionProps) {
  const { firebaseUser, signInWithGoogle, apiFetch } = useAuth();
  const [filterDiff, setFilterDiff] = useState<'all' | 'Beginner' | 'Intermediate' | 'Advanced'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [semanticMatches, setSemanticMatches] = useState<LearningResource[] | null>(null);
  const [searching, setSearching] = useState(false);
  const [savingId, setSavingId] = useState<number | null>(null);
  const [bookingTopic, setBookingTopic] = useState('Resume & portfolio review');
  const [bookingSlot, setBookingSlot] = useState<Record<string, string>>({});
  const [bookingMessage, setBookingMessage] = useState<string | null>(null);
  const [learnError, setLearnError] = useState<string | null>(null);
  const [upgrading, setUpgrading] = useState(false);

  const savedMap = useMemo(
    () => new Map(savedResources.map((s) => [s.resourceId, s])),
    [savedResources]
  );

  const handleSemanticSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchQuery.trim()) {
      setSemanticMatches(null);
      return;
    }
    setSearching(true);
    setBookingMessage(null);
    setLearnError(null);
    try {
      const res = await fetch('/api/search', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: searchQuery.trim() }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Unable to search learning resources.');
      }
      setSemanticMatches(data.resources || []);
    } catch (err: unknown) {
      setLearnError(formatApiError(err, 'Unable to search learning resources.'));
    } finally {
      setSearching(false);
    }
  };

  const handleResourceStatus = async (
    resourceId: number,
    progressStatus: 'saved' | 'in_progress' | 'completed'
  ) => {
    if (!firebaseUser) {
      await signInWithGoogle();
      return;
    }
    setSavingId(resourceId);
    setBookingMessage(null);
    setLearnError(null);
    try {
      await apiFetch('/api/resources/save', {
        method: 'POST',
        body: JSON.stringify({ resourceId, progressStatus }),
      });
      await onRefreshWorkspace();
    } catch (err: unknown) {
      setLearnError(formatApiError(err, 'Unable to save resource progress.'));
    } finally {
      setSavingId(null);
    }
  };

  const handleBookMentor = async (mentorName: string, mentorRole: string, defaultSlot: string) => {
    if (!firebaseUser) {
      await signInWithGoogle();
      return;
    }
    const scheduledFor = bookingSlot[mentorName] || defaultSlot;
    setBookingMessage(null);
    setLearnError(null);
    try {
      await apiFetch('/api/mentors/book', {
        method: 'POST',
        body: JSON.stringify({
          mentorName,
          mentorRole,
          topic: bookingTopic || 'Career strategy review',
          scheduledFor,
        }),
      });
      setBookingMessage(`Confirmed 1:1 session with ${mentorName} for ${scheduledFor}.`);
      await onRefreshWorkspace();
    } catch (err: unknown) {
      setLearnError(formatApiError(err, 'Unable to confirm booking.'));
    }
  };

  const handlePlanChange = async (planTier: 'free' | 'pro') => {
    if (!firebaseUser) {
      await signInWithGoogle();
      return;
    }
    setUpgrading(true);
    setBookingMessage(null);
    setLearnError(null);
    try {
      await apiFetch('/api/billing/upgrade', {
        method: 'POST',
        body: JSON.stringify({ planTier }),
      });
      await onRefreshWorkspace();
      setBookingMessage(
        planTier === 'pro'
          ? 'Pro Career Plan activated: mentor sessions and certification tracks unlocked.'
          : 'Switched to Free Student Plan.'
      );
    } catch (err: unknown) {
      setLearnError(formatApiError(err, 'Unable to update subscription tier.'));
    } finally {
      setUpgrading(false);
    }
  };

  const filteredList = useMemo(() => {
    const baseList = semanticMatches ?? resources;
    return filterDiff === 'all'
      ? baseList
      : baseList.filter((r) => r.difficulty === filterDiff);
  }, [semanticMatches, resources, filterDiff]);

  return (
    <div className="space-y-10">
      <div className="border-b border-slate-200 pb-6 dark:border-slate-800">
        <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
          03. Learn & Upskill
        </p>
        <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
          Close skill gaps with targeted courses and labs
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-slate-600 dark:text-slate-400">
          Search resources by concept, track active study progress, and book 1:1 industry mentor reviews.
        </p>

        <div className="mt-5 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <form onSubmit={handleSemanticSearch} className="flex flex-1 gap-2">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search courses by topic (e.g. pgvector indexing, OAuth security, SQL tuning)..."
                className="w-full rounded-lg border border-slate-200 bg-white py-2 pr-4 pl-10 text-sm text-slate-900 focus:border-blue-500 focus:outline-none dark:border-slate-800/80 dark:bg-slate-900/74 dark:text-slate-100"
              />
            </div>
            <button
              type="submit"
              disabled={searching}
              className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50 whitespace-nowrap"
            >
              {searching ? 'Searching...' : 'Find'}
            </button>
            {semanticMatches && (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setSemanticMatches(null);
                }}
                className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 dark:border-slate-800/80 dark:bg-slate-900/74 dark:text-slate-200"
              >
                Clear
              </button>
            )}
          </form>

          <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1 dark:bg-slate-900">
            {(['all', 'Beginner', 'Intermediate', 'Advanced'] as const).map((level) => (
              <button
                key={level}
                type="button"
                onClick={() => setFilterDiff(level)}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                  filterDiff === level
                    ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-800 dark:text-slate-100'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
                }`}
              >
                {level === 'all' ? 'All Levels' : level}
              </button>
            ))}
          </div>
        </div>
      </div>

      {learnError && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-2.5 text-xs text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300">
          {learnError}
        </div>
      )}

      {/* Resource Catalog */}
      <motion.div
        variants={cardContainerVariants}
        initial="hidden"
        animate="visible"
        className="grid gap-4 lg:grid-cols-2"
      >
        {filteredList.map((resource) => {
          const saved = savedMap.get(resource.id);
          return (
            <motion.article
              key={resource.id}
              variants={cardItemVariants}
              whileHover={{ y: -2 }}
              transition={FAST_TRANSITION}
              className="flex flex-col justify-between rounded-xl border border-slate-200/80 bg-white/86 backdrop-blur-md p-5 dark:border-slate-800/80 dark:bg-slate-900/74"
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {resource.provider} · {resource.resourceType} · {resource.difficulty} ·{' '}
                    <span className="font-mono tabular-nums">{resource.duration}</span>
                  </p>
                  <a
                    href={resource.url}
                    target="_blank"
                    rel="noreferrer"
                    className="shrink-0 text-slate-400 hover:text-blue-600"
                    aria-label={`Open ${resource.title}`}
                  >
                    <ExternalLink className="h-4 w-4" />
                  </a>
                </div>
                <h2 className="mt-1.5 text-base font-semibold text-slate-900 dark:text-slate-100">
                  {resource.title}
                </h2>
                <p className="mt-2 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                  {resource.description}
                </p>
                <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">
                  Covers: {resource.skills.join(' · ')}
                </p>
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3.5 dark:border-slate-800">
                <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
                  {saved
                    ? saved.progressStatus === 'completed'
                      ? 'Completed'
                      : saved.progressStatus === 'in_progress'
                        ? 'In Progress'
                        : 'Saved to Study List'
                    : 'Not Saved'}
                </span>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={savingId === resource.id}
                    onClick={() => handleResourceStatus(resource.id, 'saved')}
                    className={`rounded-md border px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                      saved?.progressStatus === 'saved'
                        ? 'border-blue-600 bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300'
                        : 'border-slate-200 text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300'
                    }`}
                  >
                    Save
                  </button>
                  <button
                    type="button"
                    disabled={savingId === resource.id}
                    onClick={() => handleResourceStatus(resource.id, 'in_progress')}
                    className={`rounded-md border px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                      saved?.progressStatus === 'in_progress'
                        ? 'border-blue-600 bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300'
                        : 'border-slate-200 text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300'
                    }`}
                  >
                    Studying
                  </button>
                  <button
                    type="button"
                    disabled={savingId === resource.id}
                    onClick={() => handleResourceStatus(resource.id, 'completed')}
                    className={`inline-flex items-center gap-1 rounded-md border px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                      saved?.progressStatus === 'completed'
                        ? 'border-emerald-600 bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                        : 'border-slate-200 text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300'
                    }`}
                  >
                    <Check className="h-3 w-3" />
                    Done
                  </button>
                </div>
              </div>
            </motion.article>
          );
        })}
      </motion.div>

      {/* Mentor Sessions & Pro Certification Access */}
      <section className="space-y-5 border-t border-slate-200 pt-8 dark:border-slate-800">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
              1:1 Mentor Sessions & Pro Certification Access
            </h2>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
              Book mock technical interviews or portfolio reviews with industry leads, or activate Pro access for unlimited certification tracks.
            </p>
          </div>
          <div className="flex items-center gap-2">
            {profile?.planTier === 'pro' ? (
              <button
                type="button"
                disabled={upgrading}
                onClick={() => handlePlanChange('free')}
                className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap dark:border-slate-800/80 dark:bg-slate-900/74 dark:text-slate-200"
              >
                Pro Plan Active (Switch to Free)
              </button>
            ) : (
              <button
                type="button"
                disabled={upgrading}
                onClick={() => handlePlanChange('pro')}
                className="rounded-lg bg-slate-900 px-4 py-2 text-xs font-medium text-white hover:bg-slate-800 whitespace-nowrap dark:bg-blue-600 dark:hover:bg-blue-700"
              >
                {upgrading ? 'Updating...' : 'Activate Pro ($19/mo)'}
              </button>
            )}
          </div>
        </div>

        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <label
            htmlFor="mentor-topic"
            className="text-xs font-medium text-slate-600 dark:text-slate-400"
          >
            Session topic:
          </label>
          <input
            id="mentor-topic"
            type="text"
            value={bookingTopic}
            onChange={(e) => setBookingTopic(e.target.value)}
            className="max-w-md flex-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-900 focus:border-blue-500 focus:outline-none dark:border-slate-800/80 dark:bg-slate-900/74 dark:text-slate-100"
          />
        </div>

        <AnimatePresence>
        {bookingMessage && (
          <motion.div
            variants={panelRevealVariants}
            initial="initial"
            animate="animate"
            exit="exit"
            className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs text-emerald-800 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-300"
          >
            {bookingMessage}
          </motion.div>
        )}
        </AnimatePresence>

        <div className="grid gap-5 lg:grid-cols-2">
          {MENTORS.map((mentor) => (
            <motion.div
              key={mentor.name}
              whileHover={{ y: -2 }}
              transition={FAST_TRANSITION}
              className="flex flex-col justify-between gap-4 rounded-xl border border-slate-200/80 bg-white/86 backdrop-blur-md p-5 dark:border-slate-800/80 dark:bg-slate-900/74"
            >
              <div className="flex items-start gap-4">
                <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-xl border border-slate-200 bg-slate-100 dark:border-slate-800 dark:bg-slate-800">
                  <img
                    src={mentor.image}
                    alt={`${mentor.name}, ${mentor.role}`}
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover"
                  />
                </div>
                <div className="space-y-1">
                  <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                    {mentor.name}
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {mentor.role}
                  </p>
                  <p className="text-xs text-slate-600 dark:text-slate-300">
                    {mentor.specialty}
                  </p>
                  <p className="font-mono text-xs text-slate-500 dark:text-slate-400">
                    {mentor.rate}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-3.5 dark:border-slate-800">
                <div className="flex items-center gap-2">
                  <Calendar className="h-3.5 w-3.5 text-slate-400" />
                  <select
                    value={bookingSlot[mentor.name] || mentor.slots[0]}
                    onChange={(e) =>
                      setBookingSlot((prev) => ({
                        ...prev,
                        [mentor.name]: e.target.value,
                      }))
                    }
                    className="rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs text-slate-700 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200"
                  >
                    {mentor.slots.map((slot) => (
                      <option key={slot} value={slot}>
                        {slot}
                      </option>
                    ))}
                  </select>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    handleBookMentor(mentor.name, mentor.role, mentor.slots[0])
                  }
                  className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 py-1.5 text-xs font-medium text-white hover:bg-blue-700 whitespace-nowrap"
                >
                  <UserCheck className="h-3.5 w-3.5" />
                  Book Session
                </button>
              </div>
            </motion.div>
          ))}
        </div>

        {mentorBookings.length > 0 && (
          <div className="rounded-xl border border-slate-200/80 bg-white/86 backdrop-blur-md p-5 dark:border-slate-800/80 dark:bg-slate-900/74">
            <h3 className="text-xs font-semibold text-slate-900 dark:text-slate-100">
              Upcoming Confirmed Sessions
            </h3>
            <div className="mt-3 divide-y divide-slate-100 dark:divide-slate-800">
              {mentorBookings.map((b) => (
                <div
                  key={b.id}
                  className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-xs"
                >
                  <div>
                    <span className="font-medium text-slate-900 dark:text-slate-100">
                      {b.mentorName}
                    </span>{' '}
                    <span className="text-slate-500">· {b.topic}</span>
                  </div>
                  <span className="font-mono text-slate-600 tabular-nums dark:text-slate-300">
                    {b.scheduledFor} · {b.status}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
