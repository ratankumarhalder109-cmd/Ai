import React from 'react';

interface YesminStarLogoProps {
  size?: number;
  className?: string;
}

/**
 * Original AI Yesmin AI geometric brand mark:
 * An A-shaped emblem sculpted from neon purple and electric blue beams,
 * crowned with a 4-point gold star apex inside a deep navy shield ring.
 */
export const YesminStarLogo: React.FC<YesminStarLogoProps> = ({
  size = 40,
  className = '',
}) => {
  const uid = React.useId().replace(/:/g, '');
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-label="AI Yesmin AI Logo"
    >
      <defs>
        <linearGradient id={`beam_${uid}`} x1="12" y1="54" x2="52" y2="10" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#38BDF8" />
          <stop offset="55%" stopColor="#818CF8" />
          <stop offset="100%" stopColor="#C084FC" />
        </linearGradient>
        <linearGradient id={`gold_${uid}`} x1="32" y1="6" x2="32" y2="30" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FDE047" />
          <stop offset="100%" stopColor="#F59E0B" />
        </linearGradient>
      </defs>

      {/* Deep Navy Outer Ring */}
      <rect
        x="2"
        y="2"
        width="60"
        height="60"
        rx="16"
        fill="#070D20"
        stroke={`url(#beam_${uid})`}
        strokeWidth="2"
        strokeOpacity="0.65"
      />

      {/* Subtle Orbital Ring */}
      <circle
        cx="32"
        cy="34"
        r="21"
        stroke="#38BDF8"
        strokeOpacity="0.2"
        strokeWidth="1.25"
        strokeDasharray="4 4"
      />

      {/* Left & Right A-Shape Pillars */}
      <path
        d="M17 50L29.5 18.5C30.4 16.2 33.6 16.2 34.5 18.5L47 50"
        stroke={`url(#beam_${uid})`}
        strokeWidth="4.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* Glowing Gold Crossbar */}
      <path
        d="M23 39H41"
        stroke={`url(#gold_${uid})`}
        strokeWidth="3"
        strokeLinecap="round"
      />

      {/* 4-Point Gold Star at the Apex of the A */}
      <path
        d="M32 7L34.4 13.6L41 16L34.4 18.4L32 25L29.6 18.4L23 16L29.6 13.6L32 7Z"
        fill={`url(#gold_${uid})`}
      />
    </svg>
  );
};
