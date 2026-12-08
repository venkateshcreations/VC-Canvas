import React from 'react';

interface BrandLogoProps {
  size?: number;
  showWordmark?: boolean;
  compact?: boolean;
  className?: string;
}

export const BrandLogo: React.FC<BrandLogoProps> = ({
  size = 20,
  showWordmark = true,
  compact = false,
  className = '',
}) => {
  return (
    <div className={`inline-flex items-center gap-2 select-none ${className}`}>
      <svg
        width={size}
        height={size}
        viewBox="0 0 512 512"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="shrink-0 drop-shadow-[0_2px_6px_rgba(56,189,248,0.28)]"
      >
        <defs>
          <linearGradient id="vcc-ui-bg" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#161b2a" />
            <stop offset="100%" stopColor="#0a0c12" />
          </linearGradient>
          <linearGradient id="vcc-ui-v" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#38bdf8" />
            <stop offset="100%" stopColor="#6366f1" />
          </linearGradient>
          <linearGradient id="vcc-ui-c" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#818cf8" />
            <stop offset="100%" stopColor="#c084fc" />
          </linearGradient>
        </defs>
        <rect
          x="20"
          y="20"
          width="472"
          height="472"
          rx="112"
          fill="url(#vcc-ui-bg)"
          stroke="rgba(255,255,255,0.16)"
          strokeWidth="14"
        />
        <path
          d="M114 162 L198 354 L268 196"
          stroke="url(#vcc-ui-v)"
          strokeWidth="46"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M390 186 C362 152 308 152 280 186 C252 220 252 292 280 326 C308 360 362 360 390 326"
          stroke="url(#vcc-ui-c)"
          strokeWidth="46"
          strokeLinecap="round"
        />
        <circle cx="114" cy="162" r="14" fill="#ffffff" stroke="#38bdf8" strokeWidth="7" />
        <circle cx="198" cy="354" r="14" fill="#ffffff" stroke="#6366f1" strokeWidth="7" />
        <circle cx="390" cy="186" r="13" fill="#ffffff" stroke="#818cf8" strokeWidth="7" />
        <circle cx="390" cy="326" r="13" fill="#ffffff" stroke="#c084fc" strokeWidth="7" />
      </svg>
      {showWordmark && (
        <div className="flex items-baseline gap-1.5 leading-none">
          <span className="font-bold tracking-tight text-ui-text text-[13px]">
            VC-Canvas
          </span>
          {!compact && (
            <span className="text-[10px] font-semibold uppercase tracking-[0.12em] px-1.5 py-0.5 rounded bg-ui-accent/15 text-ui-accent border border-ui-accent/25">
              Studio
            </span>
          )}
        </div>
      )}
    </div>
  );
};
