import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Download, Play, X } from 'lucide-react';
import { SPRING_SNAPPY } from '../lib/motionPresets.ts';
import { MeridianLogo } from './MeridianLogo.tsx';

interface AppVideoModalProps {
  open: boolean;
  onClose: () => void;
}

const VIDEO_SRC = '/assets/meridian-career-os-overview.mp4';

const CHAPTERS: Array<{
  num: string;
  time: number;
  timeLabel: string;
  title: string;
  summary: string;
}> = [
  {
    num: '01',
    time: 0,
    timeLabel: '00:00',
    title: 'Architecture & Journey',
    summary: 'All 7 student stages backed by Cloud SQL pgvector, Firebase Auth, and Gemini AI.',
  },
  {
    num: '02',
    time: 4.5,
    timeLabel: '00:04',
    title: 'Overview & Clickable KPIs',
    summary: 'Inspect Roadmap Completion, Verified Skills, Portfolio Builds, and Active Applications.',
  },
  {
    num: '03',
    time: 9.0,
    timeLabel: '00:09',
    title: 'Discover (pgvector)',
    summary: 'Semantic vector search across career tracks, salary outlook, and core skill overlap.',
  },
  {
    num: '04',
    time: 13.5,
    timeLabel: '00:13',
    title: '12-Week AI Roadmap',
    summary: 'Interactive milestones across Foundation, Applied Engineering, Proof, and Recruiting.',
  },
  {
    num: '05',
    time: 18.0,
    timeLabel: '00:18',
    title: 'Learn & 1:1 Mentors',
    summary: 'Course progress tracking paired with live 1:1 industry mentor session booking.',
  },
  {
    num: '06',
    time: 22.5,
    timeLabel: '00:22',
    title: 'Build & Showcase',
    summary: 'Architecture previews, measurable outcomes, GitHub repos, and live demo links.',
  },
  {
    num: '07',
    time: 27.0,
    timeLabel: '00:27',
    title: 'Opportunities & JD Fit',
    summary: 'Internship pipeline tracking alongside Gemini-powered job description fit analysis.',
  },
  {
    num: '08',
    time: 31.5,
    timeLabel: '00:31',
    title: 'Identity & PDF Parser',
    summary: 'Upload PDF resumes to extract verified skills, academic details, and feedback.',
  },
  {
    num: '09',
    time: 36.0,
    timeLabel: '00:36',
    title: 'Your AI Career Agent',
    summary: 'Autonomous Gemini function calling executing roadmaps, checks, and searches live.',
  },
];

export function AppVideoModal({ open, onClose }: AppVideoModalProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [currentTime, setCurrentTime] = useState(0);

  useEffect(() => {
    if (!open && videoRef.current) {
      videoRef.current.pause();
    }
  }, [open]);

  const activeChapterIndex = CHAPTERS.reduce((acc, ch, idx) => {
    return currentTime >= ch.time - 0.15 ? idx : acc;
  }, 0);

  const seekTo = (time: number) => {
    if (!videoRef.current) return;
    videoRef.current.currentTime = time;
    void videoRef.current.play();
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
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label="Meridian Career OS Complete Walkthrough Video"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 8 }}
            transition={SPRING_SNAPPY}
            className="flex max-h-[92vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border border-slate-200/80 bg-white/95 shadow-2xl backdrop-blur-md dark:border-slate-800 dark:bg-slate-900/95"
          >
        <div className="flex items-center justify-between gap-4 border-b border-slate-200 px-6 py-4 dark:border-slate-800">
          <div className="flex items-center gap-3">
            <MeridianLogo size="sm" showText={false} />
            <div>
              <p className="font-mono text-xs text-blue-600 dark:text-blue-400">
                COMPLETE PLATFORM WALKTHROUGH · 1280×720 MP4
              </p>
              <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
                Meridian Career OS — End-to-End Student Journey
              </h2>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <a
              href={VIDEO_SRC}
              download="meridian-career-os-overview.mp4"
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              <Download className="h-3.5 w-3.5" />
              Download MP4
            </a>
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-800 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
              aria-label="Close video walkthrough"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="grid flex-1 overflow-y-auto lg:grid-cols-[1.65fr_1fr]">
          <div className="flex flex-col justify-between bg-slate-950 p-4 sm:p-6">
            <video
              ref={videoRef}
              src={VIDEO_SRC}
              controls
              autoPlay
              playsInline
              preload="metadata"
              onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
              className="aspect-video w-full rounded-xl border border-slate-800 bg-slate-950 object-contain"
            />
            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
              <span>
                Chapter {CHAPTERS[activeChapterIndex].num} ·{' '}
                <strong className="font-medium text-slate-200">
                  {CHAPTERS[activeChapterIndex].title}
                </strong>
              </span>
              <span className="font-mono tabular-nums">
                {CHAPTERS[activeChapterIndex].timeLabel} / 00:41
              </span>
            </div>
            <p className="mt-1 text-xs text-slate-400">
              {CHAPTERS[activeChapterIndex].summary}
            </p>
          </div>

          <div className="border-t border-slate-200 p-4 lg:border-t-0 lg:border-l dark:border-slate-800">
            <p className="mb-3 text-xs font-semibold tracking-wide text-slate-500 uppercase dark:text-slate-400">
              Walkthrough Chapters
            </p>
            <div className="space-y-1.5">
              {CHAPTERS.map((ch, idx) => {
                const isActive = idx === activeChapterIndex;
                return (
                  <button
                    key={ch.num}
                    type="button"
                    onClick={() => seekTo(ch.time)}
                    className={`flex w-full items-start gap-3 rounded-lg border px-3 py-2 text-left transition-colors ${
                      isActive
                        ? 'border-blue-500 bg-blue-50/70 dark:border-blue-500/80 dark:bg-blue-950/40'
                        : 'border-transparent hover:border-slate-200 hover:bg-slate-50 dark:hover:border-slate-800 dark:hover:bg-slate-800/50'
                    }`}
                  >
                    <Play
                      className={`mt-0.5 h-3.5 w-3.5 shrink-0 ${
                        isActive ? 'text-blue-600 dark:text-blue-400' : 'text-slate-400'
                      }`}
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={`truncate text-xs font-semibold ${
                            isActive
                              ? 'text-blue-700 dark:text-blue-300'
                              : 'text-slate-800 dark:text-slate-200'
                          }`}
                        >
                          {ch.num}. {ch.title}
                        </span>
                        <span className="font-mono text-[11px] text-slate-400 tabular-nums">
                          {ch.timeLabel}
                        </span>
                      </div>
                      <p className="mt-0.5 line-clamp-1 text-[11px] text-slate-500 dark:text-slate-400">
                        {ch.summary}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
