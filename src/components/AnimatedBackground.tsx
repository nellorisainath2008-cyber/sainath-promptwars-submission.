import { motion, useReducedMotion } from 'motion/react';

const BACKGROUND_IMAGE_SRC =
  '/assets/aistudio/AI_Career_Operating_System_background___2_Dec_2026__1.04_pm_20261202_183415_0000_e0e824c2.png';

export function AnimatedBackground() {
  const prefersReducedMotion = useReducedMotion();

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden bg-slate-50 dark:bg-slate-950"
    >
      {/* Primary Animated Career OS Loop Artwork */}
      <motion.div
        className="absolute -inset-6 will-change-transform"
        initial={false}
        animate={
          prefersReducedMotion
            ? { scale: 1.03, x: 0, y: 0 }
            : {
                scale: [1.03, 1.08, 1.05, 1.03],
                x: [0, -18, 14, 0],
                y: [0, -12, 10, 0],
              }
        }
        transition={
          prefersReducedMotion
            ? undefined
            : {
                duration: 28,
                repeat: Infinity,
                ease: 'easeInOut',
              }
        }
      >
        <img
          src={BACKGROUND_IMAGE_SRC}
          alt=""
          referrerPolicy="no-referrer"
          className="h-full w-full object-cover object-center opacity-35 transition-opacity duration-300 dark:opacity-75"
        />
      </motion.div>

      {/* Subtle Ambient Luminance Pulse */}
      {!prefersReducedMotion && (
        <motion.div
          className="absolute inset-0 will-change-transform"
          style={{
            background:
              'radial-gradient(ellipse 70% 55% at 50% 45%, rgba(59, 130, 246, 0.18), transparent 72%)',
          }}
          animate={{
            opacity: [0.35, 0.75, 0.35],
            scale: [0.98, 1.05, 0.98],
          }}
          transition={{
            duration: 10,
            repeat: Infinity,
            ease: 'easeInOut',
          }}
        />
      )}

      {/* Measured Atmospheric Scrim for WCAG AA Contrast in Light & Dark Modes */}
      <div className="absolute inset-0 bg-gradient-to-b from-slate-50/75 via-slate-50/70 to-slate-100/85 dark:from-slate-950/55 dark:via-slate-950/48 dark:to-slate-950/75" />
    </div>
  );
}
