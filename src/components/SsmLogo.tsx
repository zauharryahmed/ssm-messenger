import React from 'react';

interface SsmLogoProps {
  size?: number;
  className?: string;
}

export const SsmLogo: React.FC<SsmLogoProps> = ({ size = 40, className = '' }) => {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-label="Logo SSM Sapa Sapa Messenger"
    >
      {/* Background rounded squircle */}
      <rect width="64" height="64" rx="18" fill="#008069" />

      {/* Back overlapping speech bubble */}
      <path
        d="M25 14C17.268 14 11 19.6 11 26.5C11 29.73 12.38 32.67 14.66 34.89L13.1 41.2L19.95 38.48C21.54 38.82 23.24 39 25 39C32.732 39 39 33.4 39 26.5C39 19.6 32.732 14 25 14Z"
        fill="#FFFFFF"
        fillOpacity="0.26"
        stroke="#FFFFFF"
        strokeOpacity="0.55"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />

      {/* Front primary speech bubble */}
      <path
        d="M39 22C47.284 22 54 27.82 54 35C54 38.48 52.42 41.64 49.84 43.96L51.5 50.6L44.22 47.66C42.56 47.88 40.81 48 39 48C30.716 48 24 42.18 24 35C24 27.82 30.716 22 39 22Z"
        fill="#FFFFFF"
      />

      {/* Subtle PIN/QR geometric matrix motif inside front bubble */}
      <rect x="31.5" y="28.5" width="5.5" height="5.5" rx="1.2" stroke="#008069" strokeWidth="1.8" />
      <rect x="33.5" y="30.5" width="1.5" height="1.5" rx="0.4" fill="#008069" />

      <rect x="41" y="28.5" width="5.5" height="5.5" rx="1.2" stroke="#008069" strokeWidth="1.8" />
      <rect x="43" y="30.5" width="1.5" height="1.5" rx="0.4" fill="#008069" />

      <rect x="31.5" y="36" width="5.5" height="5.5" rx="1.2" stroke="#008069" strokeWidth="1.8" />
      <rect x="33.5" y="38" width="1.5" height="1.5" rx="0.4" fill="#008069" />

      {/* QR data corner dots */}
      <rect x="41" y="36.2" width="2.2" height="2.2" rx="0.6" fill="#008069" />
      <rect x="44.3" y="36.2" width="2.2" height="2.2" rx="0.6" fill="#008069" />
      <rect x="41" y="39.3" width="2.2" height="2.2" rx="0.6" fill="#008069" />
      <rect x="44.3" y="39.3" width="2.2" height="2.2" rx="0.6" fill="#00A884" />
    </svg>
  );
};
