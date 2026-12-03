import React from 'react';

interface MeridianLogoProps {
  size?: 'sm' | 'md' | 'lg';
  showText?: boolean;
  subtitle?: string;
}

const SIZE_CLASSES: Record<'sm' | 'md' | 'lg', string> = {
  sm: 'h-7 w-7',
  md: 'h-8 w-8',
  lg: 'h-10 w-10',
};

export function MeridianLogo({
  size = 'md',
  showText = true,
  subtitle,
}: MeridianLogoProps) {
  return (
    <span className="inline-flex items-center gap-2.5 select-none">
      <svg
        viewBox="0 0 64 64"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={`${SIZE_CLASSES[size]} shrink-0 rounded-lg shadow-xs`}
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="meridianLogoBg" x1="8" y1="6" x2="58" y2="58" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#0B1221" />
            <stop offset="55%" stopColor="#172554" />
            <stop offset="100%" stopColor="#2563EB" />
          </linearGradient>
          <linearGradient id="meridianLogoArc" x1="14" y1="50" x2="52" y2="14" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#38BDF8" />
            <stop offset="100%" stopColor="#E0F2FE" />
          </linearGradient>
        </defs>
        <rect width="64" height="64" rx="16" fill="url(#meridianLogoBg)" />
        <rect
          x="1.5"
          y="1.5"
          width="61"
          height="61"
          rx="14.5"
          stroke="#60A5FA"
          strokeOpacity="0.35"
          strokeWidth="1.5"
        />
        <circle
          cx="32"
          cy="32"
          r="20"
          stroke="#38BDF8"
          strokeOpacity="0.3"
          strokeWidth="1.5"
          strokeDasharray="4 3"
        />
        <path
          d="M16 42C19.5 28.5 29.5 18 45.5 15.5"
          stroke="url(#meridianLogoArc)"
          strokeWidth="2.8"
          strokeLinecap="round"
        />
        <path
          d="M21 44L33.5 22L44 37.5"
          stroke="#FFFFFF"
          strokeWidth="2.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M33.5 22L38 14L46 18.5"
          stroke="#38BDF8"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="45.5" cy="15.5" r="3.2" fill="#38BDF8" />
        <circle cx="33.5" cy="22" r="2.6" fill="#FFFFFF" />
      </svg>

      {showText && (
        <span className="flex flex-col text-left leading-none">
          <span className="text-base font-bold tracking-tight text-slate-900 dark:text-slate-100">
            Meridian
          </span>
          {subtitle && (
            <span className="mt-0.5 text-[10px] font-medium tracking-wider text-slate-500 uppercase dark:text-slate-400">
              {subtitle}
            </span>
          )}
        </span>
      )}
    </span>
  );
}
