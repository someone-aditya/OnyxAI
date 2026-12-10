import React from 'react';

interface OnyxBrandMarkProps {
  size?: number;
  showWordmark?: boolean;
  className?: string;
}

export const OnyxBrandMark: React.FC<OnyxBrandMarkProps> = ({
  size = 28,
  showWordmark = true,
  className = '',
}) => {
  return (
    <span className={`inline-flex items-center gap-2.5 select-none whitespace-nowrap shrink-0 ${className}`}>
      <svg
        width={size}
        height={size}
        viewBox="0 0 40 40"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        <defs>
          <linearGradient id="onyx-silver-edge" x1="4" y1="4" x2="36" y2="36" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#E4E7EC" />
            <stop offset="55%" stopColor="#94A3B8" />
            <stop offset="100%" stopColor="#38BDF8" />
          </linearGradient>
          <linearGradient id="onyx-core-fill" x1="10" y1="8" x2="30" y2="32" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#171A20" />
            <stop offset="100%" stopColor="#060709" />
          </linearGradient>
        </defs>
        {/* Outer faceted obsidian prism */}
        <polygon
          points="20,2 35,11 35,29 20,38 5,29 5,11"
          fill="url(#onyx-core-fill)"
          stroke="url(#onyx-silver-edge)"
          strokeWidth="1.6"
        />
        {/* Inner precision geometric core */}
        <polygon
          points="20,8 29,14 29,26 20,32 11,26 11,14"
          fill="none"
          stroke="#E2E8F0"
          strokeOpacity="0.45"
          strokeWidth="1.1"
        />
        {/* Central electric cyan optical iris */}
        <circle cx="20" cy="20" r="3.4" fill="#38BDF8" />
        <line x1="20" y1="8" x2="20" y2="14" stroke="#38BDF8" strokeWidth="1.1" strokeOpacity="0.8" />
        <line x1="20" y1="26" x2="20" y2="32" stroke="#38BDF8" strokeWidth="1.1" strokeOpacity="0.8" />
      </svg>
      {showWordmark && (
        <span className="font-display font-bold tracking-[0.18em] text-[#E4E7EC] text-base">
          ONYX
        </span>
      )}
    </span>
  );
};
