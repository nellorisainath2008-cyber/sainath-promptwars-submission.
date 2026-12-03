import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowUp, Check, Sparkles, Trash2, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext.tsx';
import { formatApiError } from '../lib/errors.ts';
import { FAST_TRANSITION, SPRING_SNAPPY } from '../lib/motionPresets.ts';
import { AgentMessage } from '../types.ts';
import { MeridianLogo } from './MeridianLogo.tsx';

interface AgentDrawerProps {
  open: boolean;
  onClose: () => void;
  messages: AgentMessage[];
  onRefreshWorkspace: () => Promise<void>;
  onNavigate: (section: 'overview' | 'discover' | 'roadmap' | 'learn' | 'showcase' | 'opportunities' | 'identity') => void;
}

const TOOL_LABELS: Record<string, string> = {
  create_roadmap: 'Created Career Roadmap',
  find_internships: 'Searched Opportunities (pgvector)',
  recommend_resources: 'Matched Learning Resources',
  update_profile: 'Updated Student Profile',
  run_skill_gap_check: 'Completed Skill-Gap Audit',
};

const QUICK_PROMPTS = [
  'Create a 12-week roadmap for AI Systems Engineer',
  'Find remote or hybrid software internships matching my skills',
  'Run my weekly skill-gap check',
  'Recommend resources to learn pgvector and PostgreSQL',
];

export function AgentDrawer({
  open,
  onClose,
  messages,
  onRefreshWorkspace,
  onNavigate,
}: AgentDrawerProps) {
  const { firebaseUser, signInWithGoogle, apiFetch } = useAuth();
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [localMessages, setLocalMessages] = useState<AgentMessage[]>(messages);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setLocalMessages(messages);
  }, [messages]);

  useEffect(() => {
    if (open) {
      endRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [open, localMessages]);

  const sendMessage = async (textToSend?: string) => {
    const content = (textToSend ?? input).trim();
    if (!content || sending) return;
    setError(null);
    if (!textToSend) setInput('');

    const optimisticUser: AgentMessage = {
      id: Date.now(),
      role: 'user',
      content,
      toolCalls: [],
      createdAt: new Date().toISOString(),
    };
    setLocalMessages((prev) => [...prev, optimisticUser]);
    setSending(true);

    try {
      const res = await apiFetch<{
        assistantMessage: AgentMessage;
        refreshSlices: string[];
      }>('/api/agent/chat', {
        method: 'POST',
        body: JSON.stringify({ message: content }),
      });
      setLocalMessages((prev) => [...prev, res.assistantMessage]);
      if (res.refreshSlices?.length > 0) {
        await onRefreshWorkspace();
      }
    } catch (err: unknown) {
      setError(formatApiError(err, 'Unable to reach AI Career Agent.'));
    } finally {
      setSending(false);
    }
  };

  const clearHistory = async () => {
    try {
      await apiFetch('/api/agent/history', { method: 'DELETE' });
      setLocalMessages([]);
    } catch (err: unknown) {
      setError(formatApiError(err, 'Could not clear history.'));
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
          aria-label="AI Career Agent"
        >
          <motion.div
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={SPRING_SNAPPY}
            className="flex h-full w-full max-w-lg flex-col border-l border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-950"
          >
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4 dark:border-slate-800">
          <div className="flex items-center gap-3">
            <MeridianLogo size="sm" showText={false} />
            <div>
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Your AI Career Agent
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Connected to roadmap, profile, and pgvector search
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {firebaseUser && localMessages.length > 0 && (
              <button
                type="button"
                onClick={clearHistory}
                className="rounded-lg p-2 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-900 dark:hover:text-slate-200"
                title="Clear conversation"
                aria-label="Clear conversation"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg p-2 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-900 dark:hover:text-slate-100"
              aria-label="Close agent panel"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {!firebaseUser ? (
          <div className="flex flex-1 flex-col items-center justify-center px-8 text-center">
            <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-blue-600 dark:border-slate-800 dark:bg-slate-900">
              <Sparkles className="h-5 w-5" />
            </div>
            <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Sign in to activate your Career Agent
            </h3>
            <p className="mt-2 max-w-sm text-sm leading-relaxed text-slate-600 dark:text-slate-400">
              Your AI Career Agent reads your student profile, builds persistent 12-week roadmaps, updates your skills, and runs semantic internship matching.
            </p>
            <button
              type="button"
              onClick={signInWithGoogle}
              className="mt-6 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-blue-700 whitespace-nowrap"
            >
              Sign in with Google
            </button>
          </div>
        ) : (
          <>
            <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
              {localMessages.length === 0 && (
                <div className="space-y-4">
                  <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-900/60">
                    <p className="text-sm leading-relaxed text-slate-700 dark:text-slate-300">
                      Ask me to generate a tailored roadmap, update your skills, search internships by meaning, or run a skill-gap check. Any changes I make save directly to your workspace.
                    </p>
                  </div>
                  <div className="space-y-2">
                    <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                      Suggested commands
                    </p>
                    <div className="grid gap-2">
                      {QUICK_PROMPTS.map((prompt) => (
                        <button
                          key={prompt}
                          type="button"
                          onClick={() => sendMessage(prompt)}
                          className="rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-left text-xs font-medium text-slate-700 transition-colors hover:border-blue-300 hover:bg-blue-50/40 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200 dark:hover:border-blue-800"
                        >
                          {prompt}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {localMessages.map((msg) => (
                <motion.div
                  key={msg.id}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={FAST_TRANSITION}
                  className={
                    msg.role === 'user' ? 'flex justify-end' : 'flex justify-start'
                  }
                >
                  <div
                    className={
                      msg.role === 'user'
                        ? 'max-w-[85%] rounded-xl bg-blue-600 px-4 py-3 text-sm text-white'
                        : 'w-full space-y-2.5 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3.5 text-sm text-slate-800 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200'
                    }
                  >
                    {msg.toolCalls && msg.toolCalls.length > 0 && (
                      <div className="space-y-1.5 border-b border-slate-200 pb-2.5 dark:border-slate-800">
                        {msg.toolCalls.map((tool, i) => (
                          <div
                            key={`${tool.name}-${i}`}
                            className="flex items-start justify-between gap-3 text-xs text-slate-600 dark:text-slate-400"
                          >
                            <span className="flex items-center gap-1.5 font-medium text-emerald-700 dark:text-emerald-400">
                              <Check className="h-3.5 w-3.5 shrink-0" />
                              {TOOL_LABELS[tool.name] || tool.name}
                            </span>
                            <span className="text-right text-slate-500 dark:text-slate-400">
                              {tool.summary}
                            </span>
                          </div>
                        ))}
                        <div className="flex flex-wrap gap-3 pt-1 text-xs">
                          {msg.toolCalls.some((t) => t.name === 'create_roadmap') && (
                            <button
                              type="button"
                              onClick={() => {
                                onNavigate('roadmap');
                                onClose();
                              }}
                              className="font-medium text-blue-600 hover:underline dark:text-blue-400"
                            >
                              View Roadmap
                            </button>
                          )}
                          {msg.toolCalls.some((t) => t.name === 'find_internships') && (
                            <button
                              type="button"
                              onClick={() => {
                                onNavigate('opportunities');
                                onClose();
                              }}
                              className="font-medium text-blue-600 hover:underline dark:text-blue-400"
                            >
                              Open Opportunities
                            </button>
                          )}
                        </div>
                      </div>
                    )}
                    <div className="whitespace-pre-wrap leading-relaxed">{msg.content}</div>
                  </div>
                </motion.div>
              ))}

              {sending && (
                <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-xs text-slate-500 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
                  Thinking and executing workspace tools...
                </div>
              )}

              {error && (
                <div className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300">
                  {error}
                </div>
              )}

              <div ref={endRef} />
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                sendMessage();
              }}
              className="border-t border-slate-200 p-4 dark:border-slate-800"
            >
              <div className="flex items-end gap-2">
                <textarea
                  rows={2}
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey) {
                      e.preventDefault();
                      sendMessage();
                    }
                  }}
                  placeholder="Ask your Career Agent to build a roadmap, find internships, or update skills..."
                  className="w-full resize-none rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none dark:border-slate-800 dark:bg-slate-900 dark:text-slate-100"
                />
                <button
                  type="submit"
                  disabled={sending || !input.trim()}
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-blue-600 text-white transition-colors hover:bg-blue-700 disabled:opacity-40"
                  aria-label="Send message"
                >
                  <ArrowUp className="h-4 w-4" />
                </button>
              </div>
            </form>
          </>
        )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
