import React from 'react';

interface OmniVaultLogoProps {
  className?: string;
  size?: number;
}

export const OmniVaultLogo: React.FC<OmniVaultLogoProps> = ({ className = '', size = 32 }) => {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`shrink-0 ${className}`}
    >
      <defs>
        {/* Outer glowing cyan gradient */}
        <linearGradient id="ov_cyan_glow" x1="4" y1="6" x2="36" y2="34" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#38BDF8" />
          <stop offset="50%" stopColor="#7AA2F7" />
          <stop offset="100%" stopColor="#BB9AF7" />
        </linearGradient>

        {/* Silver metallic inner ribbon */}
        <linearGradient id="ov_silver" x1="32" y1="8" x2="10" y2="34" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#F1F5F9" />
          <stop offset="60%" stopColor="#94A3B8" />
          <stop offset="100%" stopColor="#334155" />
        </linearGradient>

        {/* Deep drop shadow filter */}
        <filter id="ov_shadow" x="-20%" y="-20%" width="140%" height="140%">
          <feDropShadow dx="0" dy="2" stdDeviation="3" floodColor="#7AA2F7" floodOpacity="0.4" />
        </filter>
      </defs>

      {/* Background glow circle */}
      <circle cx="20" cy="20" r="18" fill="#16161E" stroke="rgba(255,255,255,0.08)" strokeWidth="1" />

      {/* Interlocking 'O' Loop */}
      <path
        d="M20 7C12.82 7 7 12.82 7 20C7 27.18 12.82 33 20 33C23.6 33 26.85 31.53 29.2 29.17L26.37 26.34C24.75 27.97 22.5 29 20 29C15.03 29 11 24.97 11 20C11 15.03 15.03 11 20 11C23.7 11 26.85 13.23 28.2 16.43L31.95 14.77C29.83 9.88 25.32 7 20 7Z"
        fill="url(#ov_cyan_glow)"
        filter="url(#ov_shadow)"
      />

      {/* Intersecting 'V' Sharp Ribbon */}
      <path
        d="M16 11L22.5 27.5L34 11H29.5L22.5 21.8L19.8 11H16Z"
        fill="url(#ov_silver)"
      />

      {/* Central Interlocking Node Accent */}
      <circle cx="22.5" cy="21.8" r="1.8" fill="#7AA2F7" />
      <circle cx="20" cy="11" r="1.4" fill="#38BDF8" />
      <circle cx="11" cy="20" r="1.2" fill="#BB9AF7" />
      <circle cx="29.5" cy="11" r="1.2" fill="#7AA2F7" />
    </svg>
  );
};
