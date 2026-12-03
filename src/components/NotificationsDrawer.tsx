import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Bell,
  BellOff,
  BellRing,
  Check,
  CheckCheck,
  Clock,
  Flame,
  RefreshCw,
  Sparkles,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.tsx';
import { SPRING_SNAPPY } from '../lib/motionPresets.ts';
import {
  type BrowserNotificationState,
  getBrowserNotificationStatus,
} from '../lib/notifications.ts';
import { CareerAlert, DailyChallengeItem, UserProfile } from '../types.ts';

interface NotificationsDrawerProps {
  open: boolean;
  onClose: () => void;
  profile: UserProfile | null;
  alerts: CareerAlert[];
  dailyChallenge: DailyChallengeItem | null;
  notificationsEnabled: boolean;
  reminderTime: string;
  onEnableNotifications: (time?: string) => Promise<void>;
  onDisableNotifications: () => Promise<void>;
  onChangeReminderTime: (time: string) => Promise<void>;
  onSendTestNotification: () => void;
  onCompleteChallenge: (
    challengeId: number,
    reflectionNote: string
  ) => Promise<boolean | void>;
  onRefreshChallenge: () => Promise<boolean | void>;
  onRefreshWorkspace: () => Promise<void>;
}

const REMINDER_TIMES = ['08:00', '09:00', '12:00', '18:00', '20:00'];

const ALERT_TYPE_LABELS: Record<string, string> = {
  daily_challenge: 'Daily Challenge',
  challenge_completed: 'Challenge Streak',
  roadmap_reminder: 'Roadmap Reminder',
  skill_gap: 'Skill-Gap Audit',
};

export function NotificationsDrawer({
  open,
  onClose,
  profile,
  alerts,
  dailyChallenge,
  notificationsEnabled,
  reminderTime,
  onEnableNotifications,
  onDisableNotifications,
  onChangeReminderTime,
  onSendTestNotification,
  onCompleteChallenge,
  onRefreshChallenge,
  onRefreshWorkspace,
}: NotificationsDrawerProps) {
  const { firebaseUser, signInWithGoogle, apiFetch } = useAuth();
  const [browserPerm, setBrowserPerm] = useState<BrowserNotificationState>(
    getBrowserNotificationStatus()
  );
  const [savingPrefs, setSavingPrefs] = useState(false);
  const [completing, setCompleting] = useState(false);
  const [refreshingChallenge, setRefreshingChallenge] = useState(false);
  const [markingAll, setMarkingAll] = useState(false);
  const [reflectionNote, setReflectionNote] = useState(
    dailyChallenge?.reflectionNote || ''
  );
  const [feedback, setFeedback] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setBrowserPerm(getBrowserNotificationStatus());
      setReflectionNote(dailyChallenge?.reflectionNote || '');
    }
  }, [open, dailyChallenge?.id, dailyChallenge?.reflectionNote]);

  const unreadCount = alerts.filter((a) => !a.isRead).length;
  const streak = profile?.challengeStreak || 0;

  const handleEnableClick = async () => {
    setSavingPrefs(true);
    setFeedback(null);
    try {
      await onEnableNotifications(reminderTime);
      const perm = getBrowserNotificationStatus();
      setBrowserPerm(perm);
      setFeedback(
        perm === 'granted'
          ? `Notifications allowed. Daily challenges will notify at ${reminderTime}.`
          : 'In-app daily challenge alerts enabled. Browser push notifications are blocked or unavailable in this preview frame.'
      );
    } finally {
      setSavingPrefs(false);
    }
  };

  const handleDisableClick = async () => {
    setSavingPrefs(true);
    setFeedback(null);
    try {
      await onDisableNotifications();
      setFeedback('Daily challenge notifications paused.');
    } finally {
      setSavingPrefs(false);
    }
  };

  const handleMarkAlertRead = async (id: number) => {
    if (!firebaseUser) return;
    try {
      await apiFetch(`/api/alerts/${id}/read`, { method: 'PATCH' });
      await onRefreshWorkspace();
    } catch {
      // ignore non-blocking
    }
  };

  const handleMarkAllRead = async () => {
    if (!firebaseUser || unreadCount === 0) return;
    setMarkingAll(true);
    try {
      await apiFetch('/api/alerts/mark-all-read', { method: 'POST' });
      await onRefreshWorkspace();
    } finally {
      setMarkingAll(false);
    }
  };

  const handleComplete = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!dailyChallenge) return;
    setCompleting(true);
    setFeedback(null);
    try {
      const ok = await onCompleteChallenge(dailyChallenge.id, reflectionNote);
      if (ok !== false) {
        setFeedback(
          firebaseUser
            ? `Completed "${dailyChallenge.title}" (+${dailyChallenge.xpPoints} XP).`
            : `Completed "${dailyChallenge.title}" in preview. Sign in to save streaks.`
        );
      }
    } finally {
      setCompleting(false);
    }
  };

  const handleNewChallenge = async () => {
    if (!firebaseUser) {
      await signInWithGoogle();
      return;
    }
    setRefreshingChallenge(true);
    setFeedback(null);
    try {
      const ok = await onRefreshChallenge();
      if (ok !== false) {
        setReflectionNote('');
        setFeedback('Generated a fresh daily challenge for today.');
      }
    } finally {
      setRefreshingChallenge(false);
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16 }}
          onClick={(e) => {
            if (e.target === e.currentTarget) onClose();
          }}
          className="fixed inset-0 z-50 flex justify-end bg-slate-950/35 backdrop-blur-[1px]"
          role="dialog"
          aria-modal="true"
          aria-label="Daily Challenges and Notifications"
        >
          <motion.div
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={SPRING_SNAPPY}
            className="flex h-full w-full max-w-lg flex-col border-l border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-950"
          >
        {/* Drawer Header */}
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4 dark:border-slate-800">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-blue-600 dark:border-slate-800 dark:bg-slate-900 dark:text-blue-400">
              <Bell className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Daily Challenges & Notifications
              </h2>
              <p className="font-mono text-xs text-slate-500 tabular-nums dark:text-slate-400">
                {streak} day streak · {unreadCount} unread alerts
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-2 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-900 dark:hover:text-slate-100"
            aria-label="Close notifications panel"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 space-y-6 overflow-y-auto px-6 py-5">
          {/* Notification Permission & Schedule Controls */}
          <section className="space-y-3.5 rounded-xl border border-slate-200 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-900/60">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  Notification Preferences
                </h3>
                <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-400">
                  {notificationsEnabled
                    ? browserPerm === 'granted'
                      ? 'Browser and in-app daily challenge notifications are active.'
                      : 'In-app daily challenge alerts are active for your workspace.'
                    : 'Allow notifications to receive daily skill challenges, streak alerts, and roadmap reminders.'}
                </p>
              </div>
              {notificationsEnabled ? (
                <button
                  type="button"
                  disabled={savingPrefs}
                  onClick={handleDisableClick}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50 whitespace-nowrap dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                >
                  <BellOff className="h-3.5 w-3.5" />
                  Pause
                </button>
              ) : (
                <button
                  type="button"
                  disabled={savingPrefs}
                  onClick={handleEnableClick}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 py-1.5 text-xs font-medium text-white hover:bg-blue-700 disabled:opacity-50 whitespace-nowrap"
                >
                  <BellRing className="h-3.5 w-3.5" />
                  {savingPrefs ? 'Enabling...' : 'Allow Notifications'}
                </button>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200/80 pt-3 dark:border-slate-800">
              <div className="flex items-center gap-2 text-xs">
                <Clock className="h-3.5 w-3.5 text-slate-400" />
                <label
                  htmlFor="drawer-reminder-time"
                  className="text-slate-600 dark:text-slate-400"
                >
                  Daily reminder:
                </label>
                <select
                  id="drawer-reminder-time"
                  value={reminderTime}
                  onChange={(e) => onChangeReminderTime(e.target.value)}
                  className="rounded-md border border-slate-200 bg-white px-2 py-1 font-mono text-xs text-slate-800 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200"
                >
                  {REMINDER_TIMES.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>

              <button
                type="button"
                onClick={onSendTestNotification}
                className="text-xs font-medium text-blue-600 hover:underline dark:text-blue-400"
              >
                Send test notification
              </button>
            </div>
          </section>

          {feedback && (
            <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs text-emerald-800 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-300">
              {feedback}
            </div>
          )}

          {/* Today's Daily Challenge Card */}
          {dailyChallenge && (
            <section className="space-y-3 rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900/70">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="font-mono text-xs text-blue-600 dark:text-blue-400">
                    TODAY'S CHALLENGE · {dailyChallenge.category.toUpperCase()} ·{' '}
                    {dailyChallenge.estimatedMinutes}M · +{dailyChallenge.xpPoints} XP
                  </p>
                  <h3 className="mt-1 text-base font-semibold text-slate-900 dark:text-slate-100">
                    {dailyChallenge.title}
                  </h3>
                </div>
                <div className="flex items-center gap-1 font-mono text-xs font-medium text-amber-600 tabular-nums dark:text-amber-400">
                  <Flame className="h-3.5 w-3.5" />
                  {streak}d
                </div>
              </div>

              <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                {dailyChallenge.prompt}
              </p>

              <p className="text-xs text-slate-500 dark:text-slate-400">
                Track: {dailyChallenge.careerFocus}
              </p>

              {dailyChallenge.status === 'completed' ? (
                <div className="space-y-2 border-t border-slate-100 pt-3 dark:border-slate-800">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="inline-flex items-center gap-1.5 font-medium text-emerald-700 dark:text-emerald-400">
                      <Check className="h-3.5 w-3.5" />
                      Completed today
                    </span>
                    <button
                      type="button"
                      disabled={refreshingChallenge}
                      onClick={handleNewChallenge}
                      className="inline-flex items-center gap-1 font-medium text-blue-600 hover:underline disabled:opacity-50 dark:text-blue-400"
                    >
                      <RefreshCw
                        className={`h-3 w-3 ${refreshingChallenge ? 'animate-spin' : ''}`}
                      />
                      Take Bonus Challenge
                    </button>
                  </div>
                  {dailyChallenge.reflectionNote && (
                    <p className="rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-600 dark:bg-slate-950 dark:text-slate-400">
                      Note: {dailyChallenge.reflectionNote}
                    </p>
                  )}
                </div>
              ) : (
                <form
                  onSubmit={handleComplete}
                  className="space-y-2.5 border-t border-slate-100 pt-3 dark:border-slate-800"
                >
                  <input
                    type="text"
                    value={reflectionNote}
                    onChange={(e) => setReflectionNote(e.target.value)}
                    placeholder="Optional takeaway or link to your proof..."
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none dark:border-slate-800 dark:bg-slate-950 dark:text-slate-100"
                  />
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <button
                      type="button"
                      disabled={refreshingChallenge}
                      onClick={handleNewChallenge}
                      className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 hover:text-slate-900 disabled:opacity-50 dark:text-slate-400 dark:hover:text-slate-200"
                    >
                      <Sparkles className="h-3.5 w-3.5" />
                      Swap Challenge
                    </button>
                    <button
                      type="submit"
                      disabled={completing}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 py-1.5 text-xs font-medium text-white hover:bg-blue-700 disabled:opacity-50 whitespace-nowrap"
                    >
                      <Check className="h-3.5 w-3.5" />
                      {completing ? 'Saving...' : 'Complete Challenge'}
                    </button>
                  </div>
                </form>
              )}
            </section>
          )}

          {/* Notifications Feed */}
          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                Recent Notifications
              </h3>
              {firebaseUser && unreadCount > 0 && (
                <button
                  type="button"
                  disabled={markingAll}
                  onClick={handleMarkAllRead}
                  className="inline-flex items-center gap-1 text-xs font-medium text-blue-600 hover:underline disabled:opacity-50 dark:text-blue-400"
                >
                  <CheckCheck className="h-3.5 w-3.5" />
                  Mark all read
                </button>
              )}
            </div>

            {!firebaseUser ? (
              <div className="rounded-xl border border-slate-200 p-4 text-xs text-slate-600 dark:border-slate-800 dark:text-slate-400">
                <p>
                  Sign in with Google to receive synced daily challenge notifications, milestone reminders, and skill-gap alerts across sessions.
                </p>
                <button
                  type="button"
                  onClick={signInWithGoogle}
                  className="mt-3 rounded-lg bg-blue-600 px-3.5 py-1.5 text-xs font-medium text-white hover:bg-blue-700"
                >
                  Sign in with Google
                </button>
              </div>
            ) : alerts.length === 0 ? (
              <p className="rounded-xl border border-slate-200 p-4 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
                No notifications yet. Allow notifications above or run a skill-gap check to start receiving daily challenges and reminders.
              </p>
            ) : (
              <div className="divide-y divide-slate-200 rounded-xl border border-slate-200 dark:divide-slate-800 dark:border-slate-800">
                {alerts.map((alert) => (
                  <div
                    key={alert.id}
                    className={`flex items-start justify-between gap-3 p-4 ${
                      alert.isRead ? 'opacity-65' : 'bg-blue-50/30 dark:bg-blue-950/15'
                    }`}
                  >
                    <div className="space-y-1">
                      <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                        {ALERT_TYPE_LABELS[alert.alertType] || 'Career Alert'} ·{' '}
                        {new Date(alert.createdAt).toLocaleDateString()}
                      </p>
                      <p className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                        {alert.title}
                      </p>
                      <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                        {alert.message}
                      </p>
                    </div>
                    {!alert.isRead && (
                      <button
                        type="button"
                        onClick={() => handleMarkAlertRead(alert.id)}
                        className="shrink-0 text-xs font-medium text-blue-600 hover:underline dark:text-blue-400"
                      >
                        Dismiss
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
