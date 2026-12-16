import React from 'react';
import type { BattlePetSpecies, PetAccessoryId, PetSpecies } from '../types/chat';
import type { PetSceneId, PetTimeOfDay } from '../utils/petUtils';

interface PetHabitatBackgroundProps {
  scene: PetSceneId;
  timeOfDay: PetTimeOfDay;
}

function renderSkyArtwork(timeOfDay: PetTimeOfDay, skyId: string) {
  if (timeOfDay === 'morning') {
    return (
      <g>
        <rect x="0" y="0" width="360" height="190" fill={`url(#${skyId})`} />
        <circle cx="285" cy="94" r="24" fill="#FDE047" opacity="0.35" />
        <circle cx="285" cy="94" r="15" fill="#FEF08A" />
        <path
          d="M42 40c0-4 3.5-7 7.5-7 1.4 0 2.7.4 3.8 1 1.6-3 4.8-5 8.5-5 5.1 0 9.3 3.9 9.7 8.9 2.6.6 4.5 2.8 4.5 5.5 0 3.1-2.5 5.6-5.7 5.6H48c-3.3 0-6-2.5-6-5.5z"
          fill="#FFFFFF"
          opacity="0.82"
        />
        <path
          d="M168 30c0-3 2.7-5.5 6-5.5 1.1 0 2.2.3 3.1.8 1.2-2.4 3.8-4 6.7-4 4.1 0 7.5 3.1 7.8 7 2 .5 3.4 2.2 3.4 4.3 0 2.4-2 4.4-4.5 4.4H173c-2.8 0-5-2-5-4.5z"
          fill="#FFFFFF"
          opacity="0.72"
        />
      </g>
    );
  }

  if (timeOfDay === 'day') {
    return (
      <g>
        <rect x="0" y="0" width="360" height="190" fill={`url(#${skyId})`} />
        <circle cx="294" cy="34" r="22" fill="#FEF08A" opacity="0.38" />
        <circle cx="294" cy="34" r="14" fill="#FDE047" />
        <path
          d="M52 46c0-4.5 3.8-8 8.5-8 1.6 0 3 .4 4.2 1.1 1.8-3.4 5.5-5.6 9.6-5.6 5.8 0 10.6 4.4 11 10 3 .7 5.2 3.2 5.2 6.3 0 3.5-2.9 6.2-6.5 6.2H59c-3.9 0-7-2.8-7-6.3z"
          fill="#FFFFFF"
          opacity="0.95"
        />
        <path
          d="M178 36c0-3.5 3-6.2 6.8-6.2 1.2 0 2.4.3 3.3.9 1.4-2.7 4.3-4.4 7.6-4.4 4.6 0 8.4 3.4 8.7 7.8 2.4.5 4.1 2.5 4.1 4.9 0 2.8-2.3 5-5.1 5h-20c-3 0-5.4-2.2-5.4-5z"
          fill="#FFFFFF"
          opacity="0.9"
        />
      </g>
    );
  }

  if (timeOfDay === 'sunset') {
    return (
      <g>
        <rect x="0" y="0" width="360" height="190" fill={`url(#${skyId})`} />
        <circle cx="272" cy="96" r="28" fill="#FB923C" opacity="0.35" />
        <circle cx="272" cy="96" r="17" fill="#F97316" />
        <circle cx="272" cy="96" r="11" fill="#FDE047" />
        <path
          d="M46 44c0-4 3.5-7 7.5-7 1.4 0 2.7.4 3.8 1 1.6-3 4.8-5 8.5-5 5.1 0 9.3 3.9 9.7 8.9 2.6.6 4.5 2.8 4.5 5.5 0 3.1-2.5 5.6-5.7 5.6H52c-3.3 0-6-2.5-6-5.5z"
          fill="#FED7AA"
          opacity="0.72"
        />
        <path
          d="M174 56c0-3.2 2.8-5.8 6.2-5.8 1.2 0 2.2.3 3.1.8 1.3-2.5 4-4.1 7-4.1 4.2 0 7.7 3.2 8 7.3 2.1.5 3.7 2.3 3.7 4.5 0 2.5-2.1 4.5-4.7 4.5h-18c-2.9 0-5.3-2-5.3-4.6z"
          fill="#FDBA74"
          opacity="0.65"
        />
      </g>
    );
  }

  // night
  return (
    <g>
      <rect x="0" y="0" width="360" height="190" fill={`url(#${skyId})`} />
      <circle cx="288" cy="36" r="22" fill="#FEF08A" opacity="0.16" />
      <path
        d="M293 23a13 13 0 1 0 11 19.5A10.5 10.5 0 0 1 293 23z"
        fill="#FEF9C3"
      />
      <g fill="#FEF9C3">
        <circle cx="48" cy="28" r="1.6" className="ssm-star-twinkle" />
        <circle cx="88" cy="48" r="1.3" className="ssm-star-twinkle-delay" />
        <circle cx="132" cy="24" r="1.8" className="ssm-star-twinkle" />
        <circle cx="168" cy="52" r="1.2" className="ssm-star-twinkle-delay" />
        <circle cx="212" cy="28" r="1.6" className="ssm-star-twinkle" />
        <circle cx="246" cy="46" r="1.4" className="ssm-star-twinkle-delay" />
        <circle cx="328" cy="54" r="1.5" className="ssm-star-twinkle" />
        <path d="M104 20l1.2 3.2 3.2 1.2-3.2 1.2-1.2 3.2-1.2-3.2-3.2-1.2 3.2-1.2z" className="ssm-star-twinkle-delay" />
        <path d="M254 20l1 2.8 2.8 1-2.8 1-1 2.8-1-2.8-2.8-1 2.8-1z" className="ssm-star-twinkle" />
      </g>
    </g>
  );
}

export const PetHabitatBackground: React.FC<PetHabitatBackgroundProps> = ({
  scene,
  timeOfDay,
}) => {
  const isNight = timeOfDay === 'night';
  const isSunset = timeOfDay === 'sunset';

  const skyTop =
    timeOfDay === 'morning'
      ? '#7DD3FC'
      : timeOfDay === 'day'
        ? '#38BDF8'
        : timeOfDay === 'sunset'
          ? '#6D28D9'
          : '#0F172A';

  const skyMid =
    timeOfDay === 'morning'
      ? '#BAE6FD'
      : timeOfDay === 'day'
        ? '#7DD3FC'
        : timeOfDay === 'sunset'
          ? '#EA580C'
          : '#1E3A8A';

  const skyBottom =
    timeOfDay === 'morning'
      ? '#FEF3C7'
      : timeOfDay === 'day'
        ? '#E0F2FE'
        : timeOfDay === 'sunset'
          ? '#FDE047'
          : '#1E293B';

  if (scene === 'yard') {
    const grassTop = isNight ? '#15803D' : isSunset ? '#4D7C0F' : '#4ADE80';
    const grassBottom = isNight ? '#14532D' : isSunset ? '#3F6212' : '#22C55E';

    return (
      <svg
        viewBox="0 0 360 190"
        className="w-full h-full object-cover select-none pointer-events-none"
        preserveAspectRatio="xMidYMid slice"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="ssmYardSky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={skyTop} />
            <stop offset="58%" stopColor={skyMid} />
            <stop offset="100%" stopColor={skyBottom} />
          </linearGradient>
          <linearGradient id="ssmYardGrass" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={grassTop} />
            <stop offset="100%" stopColor={grassBottom} />
          </linearGradient>
        </defs>

        {renderSkyArtwork(timeOfDay, 'ssmYardSky')}

        <path
          d="M0 124 Q85 96 185 118 T360 112 L360 132 L0 132 Z"
          fill={isNight ? '#166534' : isSunset ? '#65A30D' : '#86EFAC'}
        />

        <g>
          <rect x="0" y="106" width="360" height="5" fill={isNight ? '#CBD5E1' : '#F8FAFC'} />
          <rect x="0" y="118" width="360" height="5" fill={isNight ? '#CBD5E1' : '#F8FAFC'} />
          {[10, 32, 54, 76, 98, 120, 142, 164, 186, 208, 230, 252, 274, 296, 318, 340].map(
            (x) => (
              <path
                key={x}
                d={`M${x} 126 V98 l6-6 6 6 v28 Z`}
                fill={isNight ? '#E2E8F0' : '#FFFFFF'}
                stroke="#CBD5E1"
                strokeWidth="0.9"
              />
            )
          )}
        </g>

        <rect x="0" y="124" width="360" height="66" fill="url(#ssmYardGrass)" />

        <ellipse
          cx="180"
          cy="160"
          rx="106"
          ry="18"
          fill={isNight ? '#16A34A' : '#86EFAC'}
          opacity="0.45"
        />

        <g transform="translate(8, 38)">
          <rect x="20" y="54" width="12" height="38" rx="3" fill="#78350F" />
          <circle cx="26" cy="40" r="24" fill={isNight ? '#166534' : '#16A34A'} />
          <circle cx="14" cy="48" r="16" fill={isNight ? '#15803D' : '#22C55E'} />
          <circle cx="38" cy="48" r="16" fill={isNight ? '#15803D' : '#22C55E'} />
          <circle cx="20" cy="36" r="3" fill="#FB7185" />
          <circle cx="34" cy="44" r="2.5" fill="#FDE047" />
        </g>

        <g transform="translate(18, 108)">
          <rect x="8" y="16" width="44" height="32" rx="3" fill={isNight ? '#D97706' : '#FDE68A'} stroke="#B45309" strokeWidth="1.2" />
          <path d="M2 18 L30 0 L58 18 Z" fill="#B45309" />
          <path d="M22 48 V32 a8 8 0 0 1 16 0 V48 Z" fill="#451A03" />
          <rect x="22" y="10" width="16" height="6" rx="2" fill="#FEF3C7" />
        </g>

        <g transform="translate(245, 138)">
          <path d="M6 14 V6 M18 14 V7" stroke="#15803D" strokeWidth="2" strokeLinecap="round" />
          <circle cx="6" cy="5" r="3.5" fill="#F472B6" />
          <circle cx="6" cy="5" r="1.4" fill="#FEF08A" />
          <circle cx="18" cy="6" r="3.5" fill="#FB923C" />
          <circle cx="18" cy="6" r="1.4" fill="#FEF08A" />
        </g>

        <g transform="translate(298, 86)">
          {isNight && (
            <circle cx="16" cy="18" r="30" fill="#FDE047" opacity="0.28" />
          )}
          <rect x="14" y="24" width="4" height="44" rx="2" fill="#334155" />
          <rect x="8" y="65" width="16" height="5" rx="2" fill="#475569" />
          <path d="M8 10 H24 L21 24 H11 Z" fill={isNight ? '#FEF08A' : '#E2E8F0'} stroke="#334155" strokeWidth="1.4" />
          <path d="M6 10 L16 3 L26 10 Z" fill="#1E293B" />
        </g>
      </svg>
    );
  }

  if (scene === 'picnic') {
    const seaColor = isNight ? '#1E3A8A' : isSunset ? '#0369A1' : '#0284C7';
    const sandTop = isNight ? '#B49A78' : isSunset ? '#FDBA74' : '#FDE68A';
    const sandBottom = isNight ? '#9A805E' : isSunset ? '#F59E0B' : '#FCD34D';

    return (
      <svg
        viewBox="0 0 360 190"
        className="w-full h-full object-cover select-none pointer-events-none"
        preserveAspectRatio="xMidYMid slice"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="ssmPicnicSky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={skyTop} />
            <stop offset="58%" stopColor={skyMid} />
            <stop offset="100%" stopColor={skyBottom} />
          </linearGradient>
          <linearGradient id="ssmBeachSand" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={sandTop} />
            <stop offset="100%" stopColor={sandBottom} />
          </linearGradient>
        </defs>

        {renderSkyArtwork(timeOfDay, 'ssmPicnicSky')}

        <rect x="0" y="106" width="360" height="28" fill={seaColor} />
        {(isSunset || isNight) && (
          <ellipse
            cx={isNight ? 288 : 272}
            cy="118"
            rx="28"
            ry="6"
            fill={isNight ? '#FEF9C3' : '#FDE047'}
            opacity="0.32"
          />
        )}
        <path
          d="M0 128 Q30 123 60 128 T120 128 T180 128 T240 128 T300 128 T360 128 L360 136 L0 136 Z"
          fill="#E0F2FE"
          opacity="0.72"
        />

        <rect x="0" y="132" width="360" height="58" fill="url(#ssmBeachSand)" />

        <g transform="translate(82, 142)">
          <polygon points="20,0 176,0 196,36 0,36" fill="#FFFFFF" stroke="#E11D48" strokeWidth="1.5" />
          <polygon points="44,0 72,0 64,36 32,36" fill="#FB7185" opacity="0.55" />
          <polygon points="104,0 132,0 132,36 100,36" fill="#FB7185" opacity="0.55" />
          <polygon points="154,0 176,0 196,36 168,36" fill="#FB7185" opacity="0.55" />
          <line x1="10" y1="18" x2="186" y2="18" stroke="#FB7185" strokeWidth="6" opacity="0.35" />
        </g>

        <g transform="translate(18, 56)">
          <line x1="36" y1="34" x2="40" y2="94" stroke="#78350F" strokeWidth="4" strokeLinecap="round" />
          <path d="M4 38 C10 14 62 14 68 38 Z" fill="#008069" />
          <path d="M18 38 C22 15 50 15 54 38 Z" fill="#FFFFFF" />
          <path d="M29 38 C31 16 41 16 43 38 Z" fill="#25D366" />
          {isNight && (
            <g>
              <circle cx="46" cy="48" r="22" fill="#FEF08A" opacity="0.28" />
              <circle cx="46" cy="46" r="5" fill="#FEF08A" />
            </g>
          )}
        </g>

        <g transform="translate(284, 126)">
          <rect x="0" y="10" width="34" height="22" rx="4" fill="#B45309" />
          <rect x="2" y="14" width="30" height="4" fill="#D97706" />
          <path d="M8 10 C8 0 26 0 26 10" stroke="#92400E" strokeWidth="3" fill="none" />
          <circle cx="48" cy="24" r="10" fill="#F59E0B" />
          <path d="M41 17c4 4 4 10 0 14 M55 17c-4 4-4 10 0 14" stroke="#FFFFFF" strokeWidth="2.5" fill="none" />
        </g>
      </svg>
    );
  }

  // Default: 'indoor'
  const wallTint = isNight ? '#D9D2C5' : isSunset ? '#F4E4CE' : '#FAF6EE';
  const wallBottomTint = isNight ? '#C8BFAF' : isSunset ? '#EED7BA' : '#F0E9DA';

  return (
    <svg
      viewBox="0 0 360 190"
      className="w-full h-full object-cover select-none pointer-events-none"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="ssmIndoorWallGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={wallTint} />
          <stop offset="100%" stopColor={wallBottomTint} />
        </linearGradient>
        <linearGradient id="ssmIndoorWindowSky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={skyTop} />
          <stop offset="58%" stopColor={skyMid} />
          <stop offset="100%" stopColor={skyBottom} />
        </linearGradient>
        <linearGradient id="ssmIndoorFloorGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={isNight ? '#B89E7E' : '#E8D2B5'} />
          <stop offset="100%" stopColor={isNight ? '#9F8564' : '#D7BC97'} />
        </linearGradient>
        <clipPath id="ssmIndoorWindowClip">
          <rect x="35" y="23" width="74" height="56" rx="5" />
        </clipPath>
      </defs>

      <rect x="0" y="0" width="360" height="128" fill="url(#ssmIndoorWallGrad)" />
      <rect x="0" y="102" width="360" height="26" fill={isNight ? '#B9B0A0' : '#EAE0CE'} />
      <line x1="0" y1="102" x2="360" y2="102" stroke={isNight ? '#A49B8B' : '#D8CCB7'} strokeWidth="2" />

      <rect x="30" y="18" width="84" height="66" rx="8" fill="#8C6239" />
      <g clipPath="url(#ssmIndoorWindowClip)">
        <rect x="35" y="23" width="74" height="56" fill="url(#ssmIndoorWindowSky)" />
        {timeOfDay === 'morning' && (
          <>
            <circle cx="92" cy="64" r="11" fill="#FEF08A" />
            <path d="M44 46c3-4 12-4 16 0" stroke="#FFFFFF" strokeWidth="3" strokeLinecap="round" opacity="0.85" />
          </>
        )}
        {timeOfDay === 'day' && (
          <>
            <circle cx="92" cy="36" r="8" fill="#FDE047" />
            <path
              d="M44 60c0-3.5 3-6 6.5-6 1 0 2 .3 2.8.8 1.2-2.5 3.6-4.1 6.5-4.1 3.8 0 7 2.8 7.2 6.5 2.4.4 4.1 2.4 4.1 4.7 0 2.7-2.2 4.8-5 4.8H49.5c-3 0-5.5-2.1-5.5-4.7z"
              fill="#FFFFFF"
              opacity="0.92"
            />
          </>
        )}
        {timeOfDay === 'sunset' && (
          <>
            <circle cx="88" cy="66" r="12" fill="#F97316" />
            <circle cx="88" cy="66" r="7" fill="#FDE047" />
          </>
        )}
        {timeOfDay === 'night' && (
          <>
            <path d="M90 31a8 8 0 1 0 7 12 6.5 6.5 0 0 1-7-12z" fill="#FEF9C3" />
            <circle cx="52" cy="34" r="1.4" fill="#FEF9C3" className="ssm-star-twinkle" />
            <circle cx="68" cy="48" r="1.2" fill="#FEF9C3" className="ssm-star-twinkle-delay" />
            <circle cx="58" cy="64" r="1.3" fill="#FEF9C3" className="ssm-star-twinkle" />
          </>
        )}
      </g>
      <line x1="72" y1="23" x2="72" y2="79" stroke="#8C6239" strokeWidth="3.5" />
      <line x1="35" y1="51" x2="109" y2="51" stroke="#8C6239" strokeWidth="3.5" />
      <path d="M32 20h16c-2 22-4 40-16 58V20z" fill="#008069" opacity="0.88" />
      <path d="M112 20H96c2 22 4 40 16 58V20z" fill="#008069" opacity="0.88" />
      <rect x="26" y="82" width="92" height="6" rx="3" fill="#A67C52" />

      <g transform="translate(222, 24)">
        <rect x="0" y="0" width="42" height="32" rx="5" fill="#A67C52" />
        <rect x="4" y="4" width="34" height="24" rx="2.5" fill="#E7F8F2" />
        <circle cx="21" cy="16" r="6.5" fill="#008069" opacity="0.22" />
        <path d="M15 19c2-4 10-4 12 0" stroke="#008069" strokeWidth="2.2" fill="none" strokeLinecap="round" />
      </g>

      <g transform="translate(292, 36)">
        {isNight && (
          <>
            <polygon points="8,24 32,24 54,96 -14,96" fill="#FEF08A" opacity="0.24" />
            <circle cx="20" cy="20" r="24" fill="#FDE047" opacity="0.25" />
          </>
        )}
        <rect x="18" y="24" width="4" height="68" fill="#78350F" />
        <ellipse cx="20" cy="92" rx="12" ry="3.5" fill="#78350F" />
        <path
          d="M8 8 H32 L38 26 H2 Z"
          fill={isNight ? '#FEF08A' : '#FDE68A'}
          stroke="#B45309"
          strokeWidth="1.2"
        />
      </g>

      <rect x="0" y="128" width="360" height="62" fill="url(#ssmIndoorFloorGrad)" />
      <line x1="0" y1="128" x2="360" y2="128" stroke="#BC9E78" strokeWidth="2" />
      <line x1="0" y1="148" x2="360" y2="148" stroke="#C8AC87" strokeWidth="1" opacity="0.55" />
      <line x1="0" y1="168" x2="360" y2="168" stroke="#C8AC87" strokeWidth="1" opacity="0.55" />

      <ellipse cx="180" cy="158" rx="108" ry="21" fill="#008069" opacity="0.18" />
      <ellipse cx="180" cy="158" rx="96" ry="16" fill="#E7F8F2" stroke="#008069" strokeWidth="2" strokeOpacity="0.45" />
      <ellipse cx="180" cy="158" rx="76" ry="10" fill="none" stroke="#25D366" strokeWidth="1.5" strokeDasharray="5 4" strokeOpacity="0.55" />

      <g transform="translate(14, 118)">
        <ellipse cx="32" cy="24" rx="30" ry="12" fill="#0F766E" />
        <ellipse cx="32" cy="20" rx="24" ry="9" fill="#FEF3C7" />
        <path d="M8 22c6 6 42 6 48 0" stroke="#115E59" strokeWidth="2" fill="none" />
      </g>

      <g transform="translate(274, 130)">
        <ellipse cx="18" cy="14" rx="16" ry="5" fill="#92400E" opacity="0.2" />
        <path d="M5 8h26l-3 10H8L5 8z" fill="#EF4444" />
        <ellipse cx="18" cy="8" rx="13" ry="4" fill="#FCA5A5" />
        <circle cx="14" cy="7.5" r="2" fill="#92400E" />
        <circle cx="19" cy="6.8" r="2" fill="#78350F" />
        <circle cx="22" cy="8" r="1.8" fill="#92400E" />
      </g>

      <g transform="translate(322, 136)">
        <ellipse cx="12" cy="22" rx="11" ry="3.5" fill="#92400E" opacity="0.18" />
        <circle cx="12" cy="11" r="10.5" fill="#F59E0B" />
        <path d="M4 6c5 3 11 3 16 0" stroke="#FEF3C7" strokeWidth="2.4" fill="none" />
        <path d="M4 16c5-3 11-3 16 0" stroke="#FEF3C7" strokeWidth="2.4" fill="none" />
        <circle cx="8" cy="7" r="2" fill="#FFFFFF" opacity="0.55" />
      </g>
    </svg>
  );
};

interface PetVectorCharacterProps {
  species: PetSpecies;
  level: number;
  isHappy?: boolean;
  isSad?: boolean;
  isExplorer?: boolean;
  equippedAccessory?: PetAccessoryId | null;
  size?: number;
  className?: string;
}

export const PetVectorCharacter: React.FC<PetVectorCharacterProps> = ({
  species,
  level,
  isHappy = false,
  isSad = false,
  isExplorer = false,
  equippedAccessory = null,
  size = 84,
  className = '',
}) => {
  const tier: 1 | 2 | 3 = level <= 2 ? 1 : level <= 4 ? 2 : 3;

  const renderAccessory = (headY: number, neckY: number, eyeY: number) => {
    const activeShopAcc = isExplorer ? null : equippedAccessory;
    const hasShopHeadgear =
      activeShopAcc === 'bow_red' ||
      activeShopAcc === 'cowboy_hat' ||
      activeShopAcc === 'headset' ||
      activeShopAcc === 'royal_crown';
    const hasShopNeckwear = activeShopAcc === 'hero_scarf';

    return (
      <>
        {/* Tier 2 Default Collar (when no custom neckwear equipped) */}
        {tier === 2 && !hasShopNeckwear && (
          <g>
            <path
              d={`M42 ${neckY} Q62 ${neckY + 7} 80 ${neckY}`}
              stroke="#008069"
              strokeWidth="5.5"
              strokeLinecap="round"
              fill="none"
            />
            <circle cx="67" cy={neckY + 5} r="4.5" fill="#FBBF24" stroke="#B45309" strokeWidth="1.2" />
            <circle cx="68" cy={neckY + 4} r="1.2" fill="#FEF3C7" />
          </g>
        )}

        {/* Tier 3 Default Hero Scarf + Crown (when no custom shop item overrides them) */}
        {tier === 3 && (
          <g>
            {!hasShopNeckwear && (
              <>
                <path
                  d={`M43 ${neckY + 1} C33 ${neckY + 6} 26 ${neckY + 14} 28 ${neckY + 21} L39 ${neckY + 17} L47 ${neckY + 5} Z`}
                  fill="#DC2626"
                />
                <path
                  d={`M40 ${neckY - 1} Q62 ${neckY + 8} 82 ${neckY - 1}`}
                  stroke="#EF4444"
                  strokeWidth="7"
                  strokeLinecap="round"
                  fill="none"
                />
                <path
                  d={`M42 ${neckY} Q62 ${neckY + 7} 80 ${neckY}`}
                  stroke="#FCA5A5"
                  strokeWidth="1.6"
                  strokeDasharray="4 4"
                  strokeLinecap="round"
                  fill="none"
                />
              </>
            )}

            {!isExplorer && !hasShopHeadgear && (
              <g transform={`translate(45, ${headY - 22})`}>
                <path
                  d="M3 18 L0 4 L10 11 L17 0 L24 11 L34 4 L31 18 Z"
                  fill="#FBBF24"
                  stroke="#B45309"
                  strokeWidth="1.5"
                  strokeLinejoin="round"
                />
                <rect x="3" y="16" width="28" height="4" rx="1.5" fill="#F59E0B" stroke="#B45309" strokeWidth="1.2" />
                <circle cx="17" cy="11" r="2.2" fill="#EF4444" />
                <circle cx="8" cy="13" r="1.5" fill="#10B981" />
                <circle cx="26" cy="13" r="1.5" fill="#10B981" />
              </g>
            )}
          </g>
        )}

        {/* Shop Accessory 1: Pita Merah */}
        {activeShopAcc === 'bow_red' && (
          <g transform={`translate(44, ${headY - 12})`}>
            <path d="M18 10 L4 2 C2 6 2 14 4 18 Z" fill="#EF4444" stroke="#991B1B" strokeWidth="1.3" strokeLinejoin="round" />
            <path d="M18 10 L32 2 C34 6 34 14 32 18 Z" fill="#EF4444" stroke="#991B1B" strokeWidth="1.3" strokeLinejoin="round" />
            <circle cx="18" cy="10" r="4.2" fill="#FCA5A5" stroke="#991B1B" strokeWidth="1.3" />
          </g>
        )}

        {/* Shop Accessory 2: Topi Koboi */}
        {activeShopAcc === 'cowboy_hat' && (
          <g transform={`translate(32, ${headY - 22})`}>
            <path
              d="M4 18 Q30 25 56 18 Q52 24 30 24 Q8 24 4 18 Z"
              fill="#92400E"
              stroke="#451A03"
              strokeWidth="1.3"
            />
            <path
              d="M14 19 L18 5 Q24 8 30 4 Q36 8 42 5 L46 19 Z"
              fill="#B45309"
              stroke="#451A03"
              strokeWidth="1.3"
              strokeLinejoin="round"
            />
            <rect x="15" y="15.5" width="30" height="3.2" rx="1.2" fill="#FBBF24" />
          </g>
        )}

        {/* Shop Accessory 3: Kacamata Hitam */}
        {activeShopAcc === 'sunglasses' && (
          <g transform={`translate(40, ${eyeY - 6})`}>
            <line x1="0" y1="4" x2="6" y2="5" stroke="#0F172A" strokeWidth="2.2" strokeLinecap="round" />
            <rect x="5" y="0" width="16" height="11" rx="3.5" fill="#0F172A" stroke="#334155" strokeWidth="1.3" />
            <line x1="21" y1="4.5" x2="27" y2="4.5" stroke="#0F172A" strokeWidth="2.4" />
            <rect x="27" y="0" width="16" height="11" rx="3.5" fill="#0F172A" stroke="#334155" strokeWidth="1.3" />
            <line x1="8" y1="2.5" x2="12" y2="8.5" stroke="#38BDF8" strokeWidth="1.5" strokeLinecap="round" opacity="0.7" />
            <line x1="30" y1="2.5" x2="34" y2="8.5" stroke="#38BDF8" strokeWidth="1.5" strokeLinecap="round" opacity="0.7" />
          </g>
        )}

        {/* Shop Accessory 4: Syal Pahlawan */}
        {activeShopAcc === 'hero_scarf' && (
          <g>
            <path
              d={`M43 ${neckY + 1} C31 ${neckY + 6} 23 ${neckY + 15} 26 ${neckY + 23} L39 ${neckY + 18} L47 ${neckY + 5} Z`}
              fill="#DC2626"
            />
            <path
              d={`M40 ${neckY - 1} Q62 ${neckY + 8} 82 ${neckY - 1}`}
              stroke="#EF4444"
              strokeWidth="7.5"
              strokeLinecap="round"
              fill="none"
            />
            <path
              d={`M42 ${neckY} Q62 ${neckY + 7} 80 ${neckY}`}
              stroke="#FDE047"
              strokeWidth="1.8"
              strokeDasharray="4 4"
              strokeLinecap="round"
              fill="none"
            />
          </g>
        )}

        {/* Shop Accessory 5: Headset Gamer */}
        {activeShopAcc === 'headset' && (
          <g>
            <path
              d={`M35 ${eyeY} C35 ${headY - 14} 89 ${headY - 14} 89 ${eyeY}`}
              fill="none"
              stroke="#1E293B"
              strokeWidth="4.5"
              strokeLinecap="round"
            />
            <rect x="30" y={eyeY - 7} width="8" height="15" rx="4" fill="#0F172A" stroke="#25D366" strokeWidth="1.6" />
            <rect x="86" y={eyeY - 7} width="8" height="15" rx="4" fill="#0F172A" stroke="#25D366" strokeWidth="1.6" />
            <path
              d={`M88 ${eyeY + 5} Q83 ${eyeY + 12} 75 ${eyeY + 11}`}
              fill="none"
              stroke="#334155"
              strokeWidth="2"
              strokeLinecap="round"
            />
            <circle cx="74" cy={eyeY + 11} r="2" fill="#25D366" />
          </g>
        )}

        {/* Shop Accessory 6: Mahkota Raja */}
        {activeShopAcc === 'royal_crown' && (
          <g transform={`translate(45, ${headY - 22})`}>
            <path
              d="M3 18 L0 4 L10 11 L17 0 L24 11 L34 4 L31 18 Z"
              fill="#FBBF24"
              stroke="#B45309"
              strokeWidth="1.5"
              strokeLinejoin="round"
            />
            <rect x="3" y="16" width="28" height="4" rx="1.5" fill="#F59E0B" stroke="#B45309" strokeWidth="1.2" />
            <circle cx="17" cy="11" r="2.2" fill="#EF4444" />
            <circle cx="8" cy="13" r="1.5" fill="#10B981" />
            <circle cx="26" cy="13" r="1.5" fill="#10B981" />
          </g>
        )}

        {/* Explorer Safari Hat for Jelajah Alam */}
        {isExplorer && (
          <g transform={`translate(34, ${headY - 21})`}>
            <ellipse cx="28" cy="20" rx="26" ry="5.5" fill="#D97706" stroke="#78350F" strokeWidth="1.3" />
            <path
              d="M11 19 C12 5 44 5 45 19 Z"
              fill="#F59E0B"
              stroke="#78350F"
              strokeWidth="1.3"
              strokeLinejoin="round"
            />
            <rect x="11" y="14.5" width="34" height="3.8" rx="1.5" fill="#008069" />
            <circle cx="28" cy="16.4" r="2.6" fill="#FEF3C7" stroke="#78350F" strokeWidth="1" />
          </g>
        )}
      </>
    );
  };

  const renderFace = (eyeY: number, blushY: number) => (
    <g>
      <ellipse cx="47" cy={blushY} rx="4.5" ry="2.5" fill="#FB7185" opacity="0.45" />
      <ellipse cx="81" cy={blushY} rx="4.5" ry="2.5" fill="#FB7185" opacity="0.45" />

      {isHappy ? (
        <>
          <path d={`M47 ${eyeY + 1} Q52 ${eyeY - 5} 57 ${eyeY + 1}`} stroke="#1E293B" strokeWidth="2.8" strokeLinecap="round" fill="none" />
          <path d={`M71 ${eyeY + 1} Q76 ${eyeY - 5} 81 ${eyeY + 1}`} stroke="#1E293B" strokeWidth="2.8" strokeLinecap="round" fill="none" />
        </>
      ) : (
        <>
          <circle cx="52" cy={eyeY} r={tier === 1 ? 5.2 : 4.6} fill="#1E293B" />
          <circle cx="76" cy={eyeY} r={tier === 1 ? 5.2 : 4.6} fill="#1E293B" />
          <circle cx="53.5" cy={eyeY - 1.5} r="1.8" fill="#FFFFFF" />
          <circle cx="77.5" cy={eyeY - 1.5} r="1.8" fill="#FFFFFF" />
          {isSad && (
            <>
              <path d={`M47 ${eyeY - 6} L56 ${eyeY - 4}`} stroke="#1E293B" strokeWidth="2" strokeLinecap="round" />
              <path d={`M81 ${eyeY - 6} L72 ${eyeY - 4}`} stroke="#1E293B" strokeWidth="2" strokeLinecap="round" />
            </>
          )}
        </>
      )}

      {species !== 'chick' &&
        species !== 'owl' &&
        species !== 'penguin' &&
        species !== 'phoenix' && (
          <g>
            <ellipse
              cx="66"
              cy={eyeY + 6}
              rx="3"
              ry="2"
              fill={
                species === 'dog' || species === 'panda' || species === 'koala'
                  ? '#1E293B'
                  : species === 'turtle'
                    ? '#065F46'
                    : '#F43F5E'
              }
            />
            {isSad ? (
              <path d={`M60 ${eyeY + 14} Q66 ${eyeY + 10} 72 ${eyeY + 14}`} stroke="#1E293B" strokeWidth="2" strokeLinecap="round" fill="none" />
            ) : isHappy ? (
              <path d={`M59 ${eyeY + 9} Q66 ${eyeY + 17} 73 ${eyeY + 9} Z`} fill="#FB7185" stroke="#1E293B" strokeWidth="1.6" strokeLinejoin="round" />
            ) : (
              <path d={`M60 ${eyeY + 10} Q63 ${eyeY + 13} 66 ${eyeY + 10} Q69 ${eyeY + 13} 72 ${eyeY + 10}`} stroke="#1E293B" strokeWidth="2" strokeLinecap="round" fill="none" />
            )}
          </g>
        )}
    </g>
  );

  const renderSpecies = () => {
    if (species === 'cat') {
      const bodyColor = tier === 3 ? '#FB923C' : '#FDBA74';
      const darkStripe = '#EA580C';
      return (
        <g>
          <path
            d="M36 92 C18 88 14 66 26 60 C31 58 34 65 29 70 C24 75 28 84 38 85"
            fill="none"
            stroke={bodyColor}
            strokeWidth={tier === 1 ? 7 : 8}
            strokeLinecap="round"
          />
          <ellipse cx="60" cy="88" rx={tier === 1 ? 23 : 24} ry={tier === 1 ? 20 : 22} fill={bodyColor} />
          <ellipse cx="64" cy="91" rx="14" ry="14" fill="#FFF7ED" />
          <ellipse cx="47" cy="106" rx="7" ry="4.5" fill="#FFF7ED" />
          <ellipse cx="73" cy="106" rx="7" ry="4.5" fill="#FFF7ED" />

          {tier === 3 && (
            <circle cx="62" cy="54" r="30" fill="#F97316" opacity="0.32" />
          )}

          <path d="M36 44 L34 18 L54 32 Z" fill={bodyColor} stroke={darkStripe} strokeWidth="1.2" strokeLinejoin="round" />
          <path d="M39 40 L38 24 L50 33 Z" fill="#FDA4AF" />
          <path d="M70 32 L86 18 L86 44 Z" fill={bodyColor} stroke={darkStripe} strokeWidth="1.2" strokeLinejoin="round" />
          <path d="M73 33 L83 24 L82 40 Z" fill="#FDA4AF" />

          <ellipse cx="62" cy="53" rx={tier === 1 ? 27 : 26} ry={tier === 1 ? 23 : 22} fill={bodyColor} />
          <path d="M58 32v7M63 31v8M68 32v7" stroke={darkStripe} strokeWidth="2.4" strokeLinecap="round" />

          <path d="M34 55 L44 56 M34 61 L44 60" stroke="#9A3412" strokeWidth="1.5" strokeLinecap="round" opacity="0.65" />
          <path d="M82 56 L92 55 M82 60 L92 61" stroke="#9A3412" strokeWidth="1.5" strokeLinecap="round" opacity="0.65" />

          {renderFace(52, 58)}
          {renderAccessory(32, 72, 52)}
        </g>
      );
    }

    if (species === 'dog') {
      const coat = tier === 3 ? '#B45309' : '#D97706';
      const earColor = '#78350F';
      return (
        <g>
          <path d="M36 88 Q20 74 26 62" stroke={coat} strokeWidth="8" strokeLinecap="round" fill="none" />
          <ellipse cx="60" cy="88" rx="24" ry="21" fill={coat} />
          <ellipse cx="64" cy="91" rx="14" ry="14" fill="#FEF3C7" />
          <ellipse cx="47" cy="106" rx="7" ry="4.5" fill="#FEF3C7" />
          <ellipse cx="73" cy="106" rx="7" ry="4.5" fill="#FEF3C7" />

          <ellipse cx="36" cy="54" rx="9" ry="17" transform="rotate(14 36 54)" fill={earColor} />
          <ellipse cx="86" cy="54" rx="9" ry="17" transform="rotate(-14 86 54)" fill={earColor} />

          <ellipse cx="62" cy="53" rx="26" ry="23" fill={coat} />
          <ellipse cx="66" cy="60" rx="14" ry="10" fill="#FEF3C7" />
          <ellipse cx="52" cy="43" rx="4" ry="2" fill="#FEF3C7" />
          <ellipse cx="76" cy="43" rx="4" ry="2" fill="#FEF3C7" />

          {renderFace(51, 58)}
          {renderAccessory(32, 73, 51)}
        </g>
      );
    }

    if (species === 'chick') {
      const bodyFill = tier === 3 ? '#38BDF8' : '#FDE047';
      const wingFill = tier === 3 ? '#0284C7' : '#FACC15';
      const bellyFill = tier === 3 ? '#E0F2FE' : '#FEF9C3';
      return (
        <g>
          <path d="M35 88 L22 78 L27 90 L20 96 L36 94 Z" fill={wingFill} />
          <ellipse
            cx="37"
            cy="84"
            rx={tier === 3 ? 13 : 9}
            ry={tier === 3 ? 16 : 12}
            transform="rotate(24 37 84)"
            fill={wingFill}
          />
          <ellipse
            cx="84"
            cy="84"
            rx={tier === 3 ? 13 : 9}
            ry={tier === 3 ? 16 : 12}
            transform="rotate(-24 84 84)"
            fill={wingFill}
          />
          <ellipse cx="60" cy="84" rx="24" ry="23" fill={bodyFill} />
          <ellipse cx="64" cy="88" rx="15" ry="15" fill={bellyFill} />

          {tier === 1 && (
            <path
              d="M36 88 L43 82 L50 89 L57 82 L64 89 L71 82 L78 89 L84 85 C83 102 74 108 60 108 C46 108 37 102 36 88 Z"
              fill="#FFFFFF"
              stroke="#E2E8F0"
              strokeWidth="1.5"
            />
          )}

          <path d="M50 105v5M46 110h8M70 105v5M66 110h8" stroke="#EA580C" strokeWidth="3" strokeLinecap="round" />

          <circle cx="62" cy="52" r="24" fill={bodyFill} />
          <path
            d={
              tier === 3
                ? 'M52 30 Q62 14 74 28 Q64 26 56 32 Z'
                : 'M57 29 Q61 18 65 28 Q68 20 71 30'
            }
            fill={wingFill}
            stroke={wingFill}
            strokeWidth="2"
            strokeLinecap="round"
          />

          {renderFace(50, 56)}

          <path
            d={
              isHappy
                ? 'M61 54 L73 57 L61 62 Z'
                : 'M61 54 L72 57.5 L61 60 Z'
            }
            fill="#F97316"
            stroke="#C2410C"
            strokeWidth="1"
            strokeLinejoin="round"
          />

          {renderAccessory(30, 72, 50)}
        </g>
      );
    }

    if (species === 'fox') {
      const coat = tier === 3 ? '#EA580C' : '#F97316';
      const darkFur = '#9A3412';
      return (
        <g>
          {/* Fluffy fox tail with white tip */}
          <path d="M35 90 C12 88 10 62 24 54 C30 62 29 74 39 82 Z" fill={coat} stroke={darkFur} strokeWidth="1.1" />
          <path d="M18 62 C18 57 22 54 25 55 C27 60 25 65 20 66 Z" fill="#FFF7ED" />
          <ellipse cx="60" cy="88" rx="23" ry="20" fill={coat} />
          <ellipse cx="64" cy="91" rx="13" ry="14" fill="#FFF7ED" />
          <ellipse cx="47" cy="106" rx="7" ry="4.5" fill={darkFur} />
          <ellipse cx="73" cy="106" rx="7" ry="4.5" fill={darkFur} />
          {/* Pointed ears */}
          <path d="M37 44 L34 15 L54 32 Z" fill={coat} stroke={darkFur} strokeWidth="1.2" strokeLinejoin="round" />
          <path d="M39 40 L37 22 L50 33 Z" fill="#FED7AA" />
          <path d="M70 32 L87 15 L85 44 Z" fill={coat} stroke={darkFur} strokeWidth="1.2" strokeLinejoin="round" />
          <path d="M73 33 L84 22 L82 40 Z" fill="#FED7AA" />
          {/* Head + cheek fluff */}
          <ellipse cx="62" cy="53" rx="26" ry="22" fill={coat} />
          <path d="M36 56 Q50 67 64 67 Q78 67 88 56 Q80 73 62 74 Q44 73 36 56 Z" fill="#FFF7ED" />
          {renderFace(51, 58)}
          {renderAccessory(32, 73, 51)}
        </g>
      );
    }

    if (species === 'panda') {
      const darkPatch = '#1E293B';
      return (
        <g>
          <circle cx="38" cy="88" r="6" fill={darkPatch} />
          <ellipse cx="60" cy="88" rx="25" ry="21" fill="#F8FAFC" stroke="#CBD5E1" strokeWidth="1.2" />
          <path d="M36 77 Q60 85 84 77 L82 88 Q60 95 38 88 Z" fill={darkPatch} />
          <ellipse cx="46" cy="105" rx="7.5" ry="5" fill={darkPatch} />
          <ellipse cx="74" cy="105" rx="7.5" ry="5" fill={darkPatch} />
          {/* Round black ears */}
          <circle cx="40" cy="31" r="9.5" fill={darkPatch} />
          <circle cx="84" cy="31" r="9.5" fill={darkPatch} />
          {/* Head */}
          <ellipse cx="62" cy="53" rx="27" ry="23" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="1.2" />
          {/* Eye patches */}
          <ellipse cx="51" cy="52" rx="7.5" ry="8.5" transform="rotate(-18 51 52)" fill={darkPatch} />
          <ellipse cx="76" cy="52" rx="7.5" ry="8.5" transform="rotate(18 76 52)" fill={darkPatch} />
          <circle cx="52" cy="51" r="3" fill="#FFFFFF" />
          <circle cx="76" cy="51" r="3" fill="#FFFFFF" />
          <ellipse cx="65" cy="58" rx="3.4" ry="2.2" fill={darkPatch} />
          <path d="M60 62 Q65 65 70 62" stroke={darkPatch} strokeWidth="2" fill="none" strokeLinecap="round" />
          {tier === 3 && (
            <path d="M88 92 L95 72 M95 72 L101 76 M95 72 L91 66" stroke="#16A34A" strokeWidth="2.5" strokeLinecap="round" />
          )}
          {renderAccessory(30, 73, 52)}
        </g>
      );
    }

    if (species === 'owl') {
      const feather = tier === 3 ? '#4338CA' : '#6366F1';
      const featherDark = '#312E81';
      return (
        <g>
          <ellipse cx="36" cy="84" rx="10" ry="16" transform="rotate(18 36 84)" fill={featherDark} />
          <ellipse cx="84" cy="84" rx="10" ry="16" transform="rotate(-18 84 84)" fill={featherDark} />
          <ellipse cx="60" cy="85" rx="24" ry="22" fill={feather} />
          <ellipse cx="63" cy="88" rx="15" ry="15" fill="#E0E7FF" />
          <path d="M54 83 Q58 86 62 83 M65 83 Q69 86 73 83 M57 91 Q63 94 69 91" stroke="#818CF8" strokeWidth="1.8" fill="none" strokeLinecap="round" />
          <path d="M49 105 L46 110 M52 105 L52 111 M70 105 L68 111 M73 105 L76 110" stroke="#F59E0B" strokeWidth="2.5" strokeLinecap="round" />
          {/* Ear tufts */}
          <path d="M38 38 L32 22 L48 31 Z" fill={featherDark} />
          <path d="M74 31 L90 22 L84 38 Z" fill={featherDark} />
          <circle cx="62" cy="51" r="24.5" fill={feather} />
          {/* Owl facial disc */}
          <circle cx="52" cy="51" r="10.5" fill="#EEF2FF" />
          <circle cx="74" cy="51" r="10.5" fill="#EEF2FF" />
          {renderFace(50, 58)}
          <path d="M60 54 L66 54 L63 61 Z" fill="#F59E0B" stroke="#B45309" strokeWidth="1" strokeLinejoin="round" />
          {renderAccessory(29, 72, 50)}
        </g>
      );
    }

    if (species === 'bunny') {
      const coat = tier === 3 ? '#F472B6' : '#FDF2F8';
      const inner = '#FDA4AF';
      return (
        <g>
          <circle cx="34" cy="90" r="7" fill="#FFFFFF" stroke="#FBCFE8" strokeWidth="1.2" />
          <ellipse cx="60" cy="88" rx="22" ry="20" fill={coat} stroke="#F9A8D4" strokeWidth="1.2" />
          <ellipse cx="64" cy="91" rx="13" ry="13" fill="#FFFFFF" />
          <ellipse cx="47" cy="106" rx="7" ry="4.5" fill="#FFFFFF" stroke="#F9A8D4" strokeWidth="1" />
          <ellipse cx="73" cy="106" rx="7" ry="4.5" fill="#FFFFFF" stroke="#F9A8D4" strokeWidth="1" />
          {/* Tall bunny ears */}
          <ellipse cx="46" cy="22" rx="7.5" ry="20" transform="rotate(-12 46 22)" fill={coat} stroke="#F9A8D4" strokeWidth="1.2" />
          <ellipse cx="46" cy="23" rx="4" ry="13" transform="rotate(-12 46 23)" fill={inner} />
          <ellipse cx="76" cy="22" rx="7.5" ry="20" transform="rotate(12 76 22)" fill={coat} stroke="#F9A8D4" strokeWidth="1.2" />
          <ellipse cx="76" cy="23" rx="4" ry="13" transform="rotate(12 76 23)" fill={inner} />
          <ellipse cx="62" cy="54" rx="25" ry="21" fill={coat} stroke="#F9A8D4" strokeWidth="1.2" />
          {renderFace(52, 59)}
          {renderAccessory(33, 73, 52)}
        </g>
      );
    }

    if (species === 'penguin') {
      const coat = tier === 3 ? '#0F172A' : '#1E293B';
      return (
        <g>
          <ellipse cx="36" cy="84" rx="8.5" ry="15" transform="rotate(20 36 84)" fill={coat} />
          <ellipse cx="84" cy="84" rx="8.5" ry="15" transform="rotate(-20 84 84)" fill={coat} />
          <ellipse cx="60" cy="85" rx="24" ry="23" fill={coat} />
          <ellipse cx="63" cy="87" rx="16" ry="17" fill="#F8FAFC" />
          <ellipse cx="48" cy="107" rx="8" ry="4" fill="#F97316" />
          <ellipse cx="72" cy="107" rx="8" ry="4" fill="#F97316" />
          <circle cx="62" cy="52" r="24" fill={coat} />
          <path d="M44 53 C44 40 57 39 62 47 C67 39 81 40 81 53 C81 66 72 72 62 72 C52 72 44 66 44 53 Z" fill="#F8FAFC" />
          {renderFace(51, 58)}
          <path d="M60 55 L71 58 L60 61 Z" fill="#F59E0B" stroke="#C2410C" strokeWidth="1" strokeLinejoin="round" />
          {renderAccessory(30, 72, 51)}
        </g>
      );
    }

    if (species === 'koala') {
      const grey = tier === 3 ? '#64748B' : '#94A3B8';
      return (
        <g>
          <ellipse cx="60" cy="88" rx="23" ry="20" fill={grey} />
          <ellipse cx="64" cy="91" rx="14" ry="14" fill="#F1F5F9" />
          <ellipse cx="47" cy="106" rx="7" ry="4.5" fill="#475569" />
          <ellipse cx="73" cy="106" rx="7" ry="4.5" fill="#475569" />
          {/* Big fluffy round ears */}
          <circle cx="34" cy="46" r="14" fill={grey} />
          <circle cx="34" cy="46" r="8.5" fill="#E2E8F0" />
          <circle cx="88" cy="46" r="14" fill={grey} />
          <circle cx="88" cy="46" r="8.5" fill="#E2E8F0" />
          <ellipse cx="62" cy="53" rx="25" ry="22" fill={grey} />
          {renderFace(51, 58)}
          {/* Iconic big oval koala nose overlay */}
          <ellipse cx="66" cy="55" rx="4.5" ry="6.2" fill="#1E293B" />
          {renderAccessory(32, 73, 51)}
        </g>
      );
    }

    if (species === 'lion') {
      const coat = '#FBBF24';
      const mane = tier === 3 ? '#B45309' : '#D97706';
      return (
        <g>
          <path d="M36 90 Q18 82 22 64" stroke={coat} strokeWidth="7" strokeLinecap="round" fill="none" />
          <circle cx="22" cy="62" r="5" fill={mane} />
          <ellipse cx="60" cy="88" rx="23" ry="20" fill={coat} />
          <ellipse cx="64" cy="91" rx="13" ry="13" fill="#FEF3C7" />
          <ellipse cx="47" cy="106" rx="7" ry="4.5" fill="#D97706" />
          <ellipse cx="73" cy="106" rx="7" ry="4.5" fill="#D97706" />
          {/* Fluffy mane ring */}
          <circle cx="62" cy="53" r="30" fill={mane} />
          <circle cx="42" cy="34" r="6" fill={coat} />
          <circle cx="82" cy="34" r="6" fill={coat} />
          <ellipse cx="62" cy="53" rx="22.5" ry="20" fill={coat} />
          {renderFace(51, 58)}
          {renderAccessory(28, 74, 51)}
        </g>
      );
    }

    if (species === 'unicorn') {
      const coat = '#F8FAFC';
      const mane = tier === 3 ? '#A855F7' : '#EC4899';
      return (
        <g>
          {/* Pastel rainbow tail */}
          <path d="M36 88 C16 84 14 66 26 60" stroke="#EC4899" strokeWidth="7" strokeLinecap="round" fill="none" />
          <path d="M36 92 C20 90 18 74 28 68" stroke="#38BDF8" strokeWidth="5" strokeLinecap="round" fill="none" />
          <ellipse cx="60" cy="88" rx="23" ry="20" fill={coat} stroke="#E2E8F0" strokeWidth="1.2" />
          <ellipse cx="47" cy="106" rx="7" ry="4.5" fill="#C084FC" />
          <ellipse cx="73" cy="106" rx="7" ry="4.5" fill="#C084FC" />
          {/* Ears */}
          <path d="M40 36 L36 18 L51 30 Z" fill={coat} stroke="#CBD5E1" strokeWidth="1.2" />
          <path d="M72 30 L85 18 L82 36 Z" fill={coat} stroke="#CBD5E1" strokeWidth="1.2" />
          {/* Mane tufts */}
          <ellipse cx="45" cy="40" rx="8" ry="6" fill={mane} />
          <ellipse cx="52" cy="34" rx="8" ry="5" fill="#38BDF8" />
          <ellipse cx="62" cy="53" rx="25" ry="22" fill={coat} stroke="#E2E8F0" strokeWidth="1.2" />
          {/* Golden Horn */}
          <path d="M58 34 L63 11 L68 34 Z" fill="#FBBF24" stroke="#B45309" strokeWidth="1.1" strokeLinejoin="round" />
          {renderFace(52, 58)}
          {renderAccessory(26, 73, 52)}
        </g>
      );
    }

    if (species === 'turtle') {
      const skin = '#34D399';
      const shell = tier === 3 ? '#0F766E' : '#059669';
      return (
        <g>
          {/* Rounded turtle shell on back */}
          <ellipse cx="56" cy="84" rx="27" ry="22" fill={shell} stroke="#064E3B" strokeWidth="1.5" />
          <path d="M38 78 Q56 68 74 78 M36 90 Q56 80 76 90" stroke="#FDE047" strokeWidth="2.2" fill="none" opacity="0.7" />
          <ellipse cx="64" cy="90" rx="14" ry="14" fill="#A7F3D0" />
          <ellipse cx="46" cy="106" rx="8" ry="4.5" fill="#047857" />
          <ellipse cx="73" cy="106" rx="8" ry="4.5" fill="#047857" />
          {/* Cute round turtle head */}
          <ellipse cx="64" cy="54" rx="24" ry="21" fill={skin} stroke="#047857" strokeWidth="1.2" />
          {renderFace(52, 58)}
          {renderAccessory(33, 73, 52)}
        </g>
      );
    }

    if (species === 'phoenix') {
      const body = tier === 3 ? '#DC2626' : '#EF4444';
      const flame = '#FBBF24';
      return (
        <g>
          {/* Flame tail feathers */}
          <path d="M36 90 C12 88 10 56 26 48 C30 58 28 72 38 80 Z" fill="#F97316" />
          <path d="M34 92 C16 94 14 70 28 62 C31 70 32 78 38 84 Z" fill={flame} />
          {/* Fiery wings */}
          <ellipse cx="37" cy="83" rx="11" ry="15" transform="rotate(24 37 83)" fill="#EA580C" />
          <ellipse cx="84" cy="83" rx="11" ry="15" transform="rotate(-24 84 83)" fill="#EA580C" />
          <ellipse cx="60" cy="85" rx="23" ry="21" fill={body} />
          <ellipse cx="64" cy="88" rx="14" ry="14" fill="#FEF08A" />
          <path d="M50 105v5M46 110h8M70 105v5M66 110h8" stroke="#EA580C" strokeWidth="3" strokeLinecap="round" />
          {/* Crown flame crest */}
          <path d="M50 32 Q56 14 63 26 Q69 12 74 30 Q62 28 50 32 Z" fill={flame} stroke="#EA580C" strokeWidth="1" />
          <circle cx="62" cy="52" r="23.5" fill={body} />
          {renderFace(50, 56)}
          <path d="M61 54 L73 57 L61 61 Z" fill="#FBBF24" stroke="#B45309" strokeWidth="1" strokeLinejoin="round" />
          {renderAccessory(28, 72, 50)}
        </g>
      );
    }

    // dragon
    const scaleMain = tier === 3 ? '#059669' : '#10B981';
    const scaleWing = '#047857';
    const bellyMint = '#A7F3D0';
    return (
      <g>
        <path
          d="M42 74 C22 52 14 66 20 82 C25 78 30 80 33 84 C36 80 39 80 42 82 Z"
          fill={scaleWing}
        />
        <path
          d="M78 72 C96 52 104 66 98 82 C93 78 88 80 85 84 C82 80 79 80 78 82 Z"
          fill={scaleWing}
        />

        <path d="M37 94 C20 96 14 82 22 72" stroke={scaleMain} strokeWidth="7.5" strokeLinecap="round" fill="none" />
        <path d="M22 72 L14 67 L22 64 L27 71 Z" fill="#F59E0B" />

        <path d="M40 38 L34 32 L42 32 M36 52 L29 48 L36 46 M35 68 L28 66 L36 62" fill="#FBBF24" />

        <ellipse cx="60" cy="87" rx="23" ry="21" fill={scaleMain} />
        <ellipse cx="64" cy="90" rx="14" ry="14" fill={bellyMint} />
        <path d="M54 84h20M53 91h22M55 98h18" stroke="#34D399" strokeWidth="1.5" strokeLinecap="round" />

        <ellipse cx="47" cy="106" rx="7" ry="4.5" fill={scaleWing} />
        <ellipse cx="73" cy="106" rx="7" ry="4.5" fill={scaleWing} />

        <path d="M44 34 L38 19 L52 30 Z" fill="#FBBF24" stroke="#B45309" strokeWidth="1" strokeLinejoin="round" />
        <path d="M72 30 L84 19 L78 34 Z" fill="#FBBF24" stroke="#B45309" strokeWidth="1" strokeLinejoin="round" />

        <ellipse cx="62" cy="52" rx="25" ry="22" fill={scaleMain} />
        <ellipse cx="68" cy="59" rx="13" ry="8.5" fill="#34D399" />

        {renderFace(50, 57)}
        {renderAccessory(32, 72, 50)}
      </g>
    );
  };

  return (
    <svg
      viewBox="0 0 120 120"
      width={size}
      height={size}
      className={`select-none overflow-visible ${className}`}
      aria-hidden="true"
    >
      <ellipse cx="60" cy="109" rx="24" ry="5" fill="#111B21" opacity="0.14" />

      {(() => {
        const isEggSpecies =
          species === 'fox' ||
          species === 'panda' ||
          species === 'owl' ||
          species === 'bunny' ||
          species === 'penguin' ||
          species === 'koala' ||
          species === 'lion' ||
          species === 'unicorn' ||
          species === 'turtle' ||
          species === 'phoenix';
        const eggScale = !isEggSpecies ? 1 : tier === 1 ? 0.88 : tier === 3 ? 1.04 : 1;
        return eggScale !== 1 ? (
          <g transform={`translate(60, 76) scale(${eggScale}) translate(-60, -76)`}>
            {renderSpecies()}
          </g>
        ) : (
          renderSpecies()
        );
      })()}

      {isHappy && (
        <g fill="#FBBF24">
          <path d="M22 24 L24 18 L26 24 L32 26 L26 28 L24 34 L22 28 L16 26 Z" />
          <path d="M96 20 L97.5 15 L99 20 L104 21.5 L99 23 L97.5 28 L96 23 L91 21.5 Z" />
        </g>
      )}
    </svg>
  );
};

interface WildMonsterVectorProps {
  species?: BattlePetSpecies;
  size?: number;
  className?: string;
}

export const WildMonsterVector: React.FC<WildMonsterVectorProps> = ({
  species = 'wolf',
  size = 84,
  className = '',
}) => {
  const renderMonsterArtwork = () => {
    if (species === 'scorpion') {
      return (
        <g>
          <path
            d="M36 86 C16 82 10 56 22 40 C28 32 42 28 46 36"
            fill="none"
            stroke="#B45309"
            strokeWidth="10"
            strokeLinecap="round"
          />
          <path
            d="M22 40 L30 34 M16 56 L26 52 M20 72 L30 68"
            stroke="#78350F"
            strokeWidth="2.5"
            strokeLinecap="round"
          />
          <path d="M44 33 L56 40 L42 42 Z" fill="#A855F7" stroke="#581C87" strokeWidth="1.2" />
          <circle cx="55" cy="40" r="2.2" fill="#22C55E" />

          <path
            d="M44 96 L32 106 M56 98 L48 108 M68 98 L72 108 M80 94 L90 105"
            stroke="#92400E"
            strokeWidth="4.2"
            strokeLinecap="round"
          />

          <ellipse cx="62" cy="82" rx="28" ry="18" fill="#D97706" stroke="#78350F" strokeWidth="1.5" />
          <path d="M44 74 Q62 66 80 74 M42 84 Q62 76 82 84" stroke="#92400E" strokeWidth="2.4" fill="none" />

          <g>
            <path d="M78 74 L94 64" stroke="#B45309" strokeWidth="6" strokeLinecap="round" />
            <path d="M90 64 C96 52 108 54 106 64 C100 62 96 64 94 67 Z" fill="#EA580C" />
            <path d="M90 66 C98 76 108 72 106 65 C100 66 96 66 94 65 Z" fill="#C2410C" />
          </g>

          <ellipse cx="72" cy="64" rx="18" ry="14" fill="#F59E0B" stroke="#78350F" strokeWidth="1.4" />
          <path d="M60 56 L72 60 M84 56 L74 60" stroke="#78350F" strokeWidth="2.6" strokeLinecap="round" />
          <circle cx="67" cy="63" r="3.4" fill="#1E293B" />
          <circle cx="80" cy="63" r="3.4" fill="#1E293B" />
          <circle cx="67.8" cy="62" r="1.4" fill="#4ADE80" />
          <circle cx="80.8" cy="62" r="1.4" fill="#4ADE80" />
          <path d="M67 71 L70 75 L73 71 L76 75 L79 71" stroke="#FFFFFF" strokeWidth="1.6" fill="none" />
        </g>
      );
    }

    if (species === 'bat') {
      return (
        <g>
          <path
            d="M44 68 C22 44 6 52 12 72 C18 68 24 72 26 78 C31 74 36 78 40 82 Z"
            fill="#4338CA"
            stroke="#1E1B4B"
            strokeWidth="1.4"
          />
          <path
            d="M78 68 C98 44 114 52 108 72 C102 68 96 72 94 78 C89 74 84 78 80 82 Z"
            fill="#4338CA"
            stroke="#1E1B4B"
            strokeWidth="1.4"
          />

          <path d="M50 100 L46 108 M54 100 L54 108 M68 100 L68 108 M72 100 L76 108" stroke="#F59E0B" strokeWidth="2.4" strokeLinecap="round" />

          <ellipse cx="61" cy="78" rx="22" ry="23" fill="#312E81" />
          <ellipse cx="64" cy="82" rx="13" ry="14" fill="#6366F1" opacity="0.55" />

          <path d="M40 44 L34 16 L54 34 Z" fill="#312E81" stroke="#1E1B4B" strokeWidth="1.2" />
          <path d="M42 40 L38 22 L50 35 Z" fill="#F472B6" opacity="0.7" />
          <path d="M68 34 L88 16 L82 44 Z" fill="#312E81" stroke="#1E1B4B" strokeWidth="1.2" />
          <path d="M72 35 L84 22 L80 40 Z" fill="#F472B6" opacity="0.7" />

          <ellipse cx="62" cy="52" rx="24" ry="20" fill="#3730A3" />
          <path d="M46 43 L58 47 M78 43 L68 47" stroke="#1E1B4B" strokeWidth="2.8" strokeLinecap="round" />

          <circle cx="53" cy="51" r="4.8" fill="#1E1B4B" />
          <circle cx="75" cy="51" r="4.8" fill="#1E1B4B" />
          <circle cx="54" cy="50.5" r="2.3" fill="#FB7185" />
          <circle cx="76" cy="50.5" r="2.3" fill="#FB7185" />

          <path d="M61 52 L65 46 L69 52 Z" fill="#F472B6" />
          <path d="M55 60 Q64 65 73 60" stroke="#1E1B4B" strokeWidth="2" fill="none" strokeLinecap="round" />
          <path d="M58 61 L60 67 L62 61 Z" fill="#FFFFFF" />
          <path d="M68 61 L70 67 L72 61 Z" fill="#FFFFFF" />
        </g>
      );
    }

    if (species === 'croc') {
      return (
        <g>
          <path
            d="M36 92 C14 96 8 78 18 68 C24 72 28 80 38 82"
            fill="none"
            stroke="#15803D"
            strokeWidth="9"
            strokeLinecap="round"
          />
          <path d="M18 68 L22 61 L26 70 L32 65 L34 75" fill="#84CC16" />

          <ellipse cx="58" cy="86" rx="26" ry="20" fill="#16A34A" />
          <ellipse cx="62" cy="90" rx="15" ry="13" fill="#FEF08A" opacity="0.85" />
          <path d="M52 84h20M50 91h22M54 97h16" stroke="#CA8A04" strokeWidth="1.6" strokeLinecap="round" />

          <ellipse cx="44" cy="105" rx="8" ry="4.8" fill="#166534" />
          <ellipse cx="72" cy="105" rx="8" ry="4.8" fill="#166534" />

          <path d="M36 52 L28 46 L37 44 M34 66 L26 62 L35 58" fill="#84CC16" />

          <ellipse cx="56" cy="54" rx="22" ry="19" fill="#16A34A" />
          <rect x="58" y="48" width="38" height="19" rx="9" fill="#22C55E" stroke="#15803D" strokeWidth="1.4" />
          <circle cx="89" cy="53" r="2" fill="#14532D" />
          <path d="M62 61 H94" stroke="#14532D" strokeWidth="2.2" strokeLinecap="round" />
          <path d="M66 61 L69 66 L72 61 Z M75 61 L78 66 L81 61 Z M84 61 L87 66 L90 61 Z" fill="#FFFFFF" />

          <circle cx="52" cy="44" r="6" fill="#15803D" />
          <circle cx="66" cy="44" r="6" fill="#15803D" />
          <circle cx="53" cy="44" r="3.4" fill="#FDE047" />
          <circle cx="67" cy="44" r="3.4" fill="#FDE047" />
          <rect x="52.5" y="41.5" width="1.4" height="5" rx="0.7" fill="#0F172A" />
          <rect x="66.5" y="41.5" width="1.4" height="5" rx="0.7" fill="#0F172A" />
        </g>
      );
    }

    if (species === 'gorilla') {
      return (
        <g>
          <ellipse cx="58" cy="82" rx="28" ry="24" fill="#334155" />
          <ellipse cx="64" cy="84" rx="16" ry="15" fill="#94A3B8" opacity="0.65" />

          <polygon points="30,68 42,56 50,68 38,76" fill="#64748B" stroke="#1E293B" strokeWidth="1.2" />
          <polygon points="74,66 86,56 92,70 80,76" fill="#64748B" stroke="#1E293B" strokeWidth="1.2" />

          <path d="M36 74 C24 84 26 98 34 104" stroke="#1E293B" strokeWidth="11" strokeLinecap="round" fill="none" />
          <path d="M84 74 C96 84 94 98 86 104" stroke="#1E293B" strokeWidth="11" strokeLinecap="round" fill="none" />
          <ellipse cx="48" cy="105" rx="7.5" ry="4.5" fill="#1E293B" />
          <ellipse cx="72" cy="105" rx="7.5" ry="4.5" fill="#1E293B" />

          <ellipse cx="62" cy="48" rx="24" ry="22" fill="#1E293B" />
          <ellipse cx="65" cy="54" rx="17" ry="13" fill="#64748B" />
          <path d="M44 43 Q64 38 82 43" stroke="#0F172A" strokeWidth="5" strokeLinecap="round" fill="none" />

          <circle cx="55" cy="49" r="3.8" fill="#0F172A" />
          <circle cx="75" cy="49" r="3.8" fill="#0F172A" />
          <circle cx="55.5" cy="49" r="2" fill="#F59E0B" />
          <circle cx="75.5" cy="49" r="2" fill="#F59E0B" />

          <circle cx="62" cy="56" r="1.5" fill="#0F172A" />
          <circle cx="68" cy="56" r="1.5" fill="#0F172A" />
          <path d="M56 62 Q65 65 74 62" stroke="#0F172A" strokeWidth="2.2" fill="none" strokeLinecap="round" />
          <path d="M58 62 L60 58 L62 62 Z M70 62 L72 58 L74 62 Z" fill="#FFFFFF" />
        </g>
      );
    }

    if (species === 'kraken') {
      return (
        <g>
          {/* Abyssal swirling tentacles */}
          <path
            d="M34 84 C14 88 10 104 24 106 C30 107 32 100 28 96"
            fill="none"
            stroke="#0369A1"
            strokeWidth="7.5"
            strokeLinecap="round"
          />
          <path
            d="M44 90 C32 102 36 112 46 108"
            fill="none"
            stroke="#0284C7"
            strokeWidth="7"
            strokeLinecap="round"
          />
          <path
            d="M60 92 C58 105 64 112 72 106"
            fill="none"
            stroke="#0369A1"
            strokeWidth="7"
            strokeLinecap="round"
          />
          <path
            d="M78 88 C92 98 92 110 82 108"
            fill="none"
            stroke="#0284C7"
            strokeWidth="7"
            strokeLinecap="round"
          />
          <path
            d="M86 80 C106 82 110 98 96 102 C90 103 88 97 92 94"
            fill="none"
            stroke="#0EA5E9"
            strokeWidth="7"
            strokeLinecap="round"
          />
          {/* Suction cups */}
          <circle cx="20" cy="100" r="2.1" fill="#BAE6FD" />
          <circle cx="27" cy="92" r="2.1" fill="#BAE6FD" />
          <circle cx="40" cy="105" r="2" fill="#BAE6FD" />
          <circle cx="87" cy="103" r="2" fill="#BAE6FD" />
          <circle cx="101" cy="94" r="2.1" fill="#BAE6FD" />

          {/* Spiked deep-sea mantle / dome */}
          <path
            d="M36 56 C30 30 46 14 62 14 C78 14 94 30 88 56 C92 70 82 88 62 88 C42 88 32 70 36 56 Z"
            fill="#0369A1"
            stroke="#0C4A6E"
            strokeWidth="1.8"
          />
          {/* Fin crests */}
          <path d="M35 42 L22 30 L38 30 Z" fill="#0EA5E9" stroke="#0C4A6E" strokeWidth="1.2" />
          <path d="M89 42 L102 30 L86 30 Z" fill="#0EA5E9" stroke="#0C4A6E" strokeWidth="1.2" />
          {/* Glowing bioluminescent spots */}
          <circle cx="52" cy="27" r="3.2" fill="#38BDF8" opacity="0.85" />
          <circle cx="72" cy="28" r="2.6" fill="#38BDF8" opacity="0.8" />
          <circle cx="62" cy="21" r="2.2" fill="#7DD3FC" opacity="0.9" />

          {/* Brow & intense abyssal eyes */}
          <path d="M44 50 L58 55 M80 50 L68 55" stroke="#082F49" strokeWidth="3.2" strokeLinecap="round" />
          <ellipse cx="52" cy="57" rx="5.4" ry="4.4" fill="#082F49" />
          <ellipse cx="74" cy="57" rx="5.4" ry="4.4" fill="#082F49" />
          <circle cx="53" cy="57" r="2.5" fill="#22D3EE" />
          <circle cx="75" cy="57" r="2.5" fill="#22D3EE" />
          <circle cx="53.6" cy="56.2" r="1" fill="#ECFEFF" />
          <circle cx="75.6" cy="56.2" r="1" fill="#ECFEFF" />

          {/* Fierce kraken beak mouth */}
          <path d="M55 70 L63 77 L71 70 L66 66 L60 66 Z" fill="#082F49" stroke="#7DD3FC" strokeWidth="1" />
          <path d="M58 70 L61 74 L63 70 L66 74 L68 70" stroke="#F8FAFC" strokeWidth="1.4" fill="none" />
        </g>
      );
    }

    if (species === 'wyvern') {
      return (
        <g>
          {/* Obsidian & crimson draconic wings */}
          <path
            d="M44 68 L10 34 L18 58 L28 54 L26 70 L40 76 Z"
            fill="#991B1B"
            stroke="#450A0A"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
          <path
            d="M78 68 L112 34 L104 58 L94 54 L96 70 L82 76 Z"
            fill="#991B1B"
            stroke="#450A0A"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
          <path d="M40 66 L16 42 M42 70 L28 60 M82 66 L106 42 M80 70 L94 60" stroke="#F97316" strokeWidth="1.5" opacity="0.85" />

          {/* Spiked magma tail */}
          <path
            d="M38 92 C16 94 12 72 24 62"
            fill="none"
            stroke="#450A0A"
            strokeWidth="8"
            strokeLinecap="round"
          />
          <path d="M22 62 L14 52 L28 56 L26 66 Z" fill="#F97316" />

          {/* Armored torso & molten chest core */}
          <ellipse cx="61" cy="82" rx="23" ry="22" fill="#292524" stroke="#450A0A" strokeWidth="1.5" />
          <ellipse cx="64" cy="84" rx="13" ry="14" fill="#DC2626" opacity="0.88" />
          <path d="M56 78 L64 82 L72 78 M55 86 L64 90 L73 86" stroke="#FDE047" strokeWidth="1.8" fill="none" strokeLinecap="round" />

          {/* Talons */}
          <ellipse cx="47" cy="105" rx="7.5" ry="4.5" fill="#1C1917" />
          <ellipse cx="75" cy="105" rx="7.5" ry="4.5" fill="#1C1917" />
          <path d="M41 106 L38 110 M47 107 L46 111 M75 107 L76 111 M81 106 L84 110" stroke="#FDE047" strokeWidth="1.7" strokeLinecap="round" />

          {/* Curved obsidian horns */}
          <path d="M45 36 L30 14 L52 28 Z" fill="#1C1917" stroke="#F97316" strokeWidth="1.3" strokeLinejoin="round" />
          <path d="M77 36 L92 14 L70 28 Z" fill="#1C1917" stroke="#F97316" strokeWidth="1.3" strokeLinejoin="round" />

          {/* Dragon snout & fierce fiery eyes */}
          <ellipse cx="62" cy="48" rx="22" ry="18" fill="#292524" stroke="#450A0A" strokeWidth="1.4" />
          <rect x="54" y="49" width="32" height="17" rx="7.5" fill="#44403C" stroke="#1C1917" strokeWidth="1.3" />
          <path d="M46 40 L59 45 M80 40 L67 45" stroke="#DC2626" strokeWidth="3" strokeLinecap="round" />

          <ellipse cx="54" cy="46" rx="4.8" ry="4" fill="#0F172A" />
          <ellipse cx="74" cy="46" rx="4.8" ry="4" fill="#0F172A" />
          <circle cx="55" cy="46" r="2.4" fill="#F97316" />
          <circle cx="75" cy="46" r="2.4" fill="#F97316" />
          <circle cx="55.4" cy="45.4" r="1.1" fill="#FEF08A" />
          <circle cx="75.4" cy="45.4" r="1.1" fill="#FEF08A" />

          {/* Fangs & glowing embers */}
          <circle cx="80" cy="54" r="1.8" fill="#F97316" />
          <path d="M58 60 H84" stroke="#1C1917" strokeWidth="2.2" strokeLinecap="round" />
          <path d="M61 60 L63.5 66 L66 60 Z M71 60 L73.5 66 L76 60 Z M79 60 L81 65 L83 60 Z" fill="#FEF9C3" />
        </g>
      );
    }

    const furMain = species === 'monster' ? '#5B21B6' : '#475569';
    const furDark = species === 'monster' ? '#3B0764' : '#1E293B';
    const furBelly = species === 'monster' ? '#DDD6FE' : '#CBD5E1';
    const maneAccent = species === 'monster' ? '#C084FC' : '#38BDF8';
    return (
      <g>
        <path
          d="M36 90 C14 92 8 68 20 58 C26 54 32 62 28 70 C24 76 28 82 38 82"
          fill="none"
          stroke={furDark}
          strokeWidth="9"
          strokeLinecap="round"
        />
        <path d="M18 60 L12 50 L24 54 Z" fill={maneAccent} />

        <ellipse cx="60" cy="84" rx="25" ry="22" fill={furMain} />
        <ellipse cx="66" cy="88" rx="14" ry="14" fill={furBelly} opacity="0.92" />

        <ellipse cx="46" cy="105" rx="8" ry="5" fill={furDark} />
        <ellipse cx="74" cy="105" rx="8" ry="5" fill={furDark} />
        <path d="M40 107 L37 109 M46 108 L45 111 M78 107 L81 109 M74 108 L75 111" stroke="#F8FAFC" strokeWidth="1.8" strokeLinecap="round" />

        <path d="M38 42 L28 34 L40 33 M34 58 L24 53 L35 50 M33 74 L24 72 L35 66" fill={maneAccent} />

        <path d="M42 36 L34 14 L54 30 Z" fill={furDark} stroke={maneAccent} strokeWidth="1.2" strokeLinejoin="round" />
        <path d="M70 30 L84 14 L78 36 Z" fill={furDark} stroke={maneAccent} strokeWidth="1.2" strokeLinejoin="round" />

        <ellipse cx="62" cy="52" rx="25" ry="22" fill={furMain} />
        <path d="M44 42 L58 47 M82 42 L68 47" stroke={furDark} strokeWidth="3.2" strokeLinecap="round" />

        <ellipse cx="53" cy="51" rx="5.2" ry="4.4" fill="#0F172A" />
        <ellipse cx="77" cy="51" rx="5.2" ry="4.4" fill="#0F172A" />
        <circle cx="54" cy="51" r="2.6" fill="#FBBF24" />
        <circle cx="78" cy="51" r="2.6" fill="#FBBF24" />
        <circle cx="54.8" cy="50" r="1" fill="#FEF08A" />
        <circle cx="78.8" cy="50" r="1" fill="#FEF08A" />

        <ellipse cx="68" cy="61" rx="14" ry="8.5" fill={furDark} />
        <ellipse cx="75" cy="58" rx="3" ry="2" fill="#0F172A" />
        <path d="M57 62 Q67 68 77 62" stroke="#0F172A" strokeWidth="2.2" fill="none" strokeLinecap="round" />
        <path d="M59 63 L61 68 L63 63 Z" fill="#FFFFFF" />
        <path d="M71 63 L73 68 L75 63 Z" fill="#FFFFFF" />
      </g>
    );
  };

  return (
    <svg
      viewBox="0 0 120 120"
      width={size}
      height={size}
      className={`select-none overflow-visible ${className}`}
      aria-hidden="true"
    >
      <ellipse cx="60" cy="109" rx="26" ry="5.5" fill="#111B21" opacity="0.18" />
      {renderMonsterArtwork()}
    </svg>
  );
};

interface MysteryEggVectorProps {
  status?: 'idle' | 'incubating' | 'ready';
  size?: number;
  className?: string;
}

export const MysteryEggVector: React.FC<MysteryEggVectorProps> = ({
  status = 'idle',
  size = 64,
  className = '',
}) => {
  return (
    <svg
      viewBox="0 0 120 120"
      width={size}
      height={size}
      className={`select-none overflow-visible ${
        status === 'ready' ? 'ssm-pet-cheer' : status === 'incubating' ? 'animate-pulse' : ''
      } ${className}`}
      aria-hidden="true"
    >
      <defs>
        <radialGradient id="ssmEggGlow" cx="42%" cy="32%" r="65%">
          <stop offset="0%" stopColor="#FEF9C3" />
          <stop offset="55%" stopColor="#FDE047" />
          <stop offset="100%" stopColor="#F59E0B" />
        </radialGradient>
      </defs>
      <ellipse cx="60" cy="107" rx="26" ry="5.5" fill="#111B21" opacity="0.16" />
      {status !== 'idle' && (
        <ellipse cx="60" cy="64" rx="37" ry="44" fill="#FDE047" opacity="0.22" />
      )}
      <path
        d="M60 16 C39 16 25 46 25 74 C25 94 40 105 60 105 C80 105 95 94 95 74 C95 46 81 16 60 16 Z"
        fill="url(#ssmEggGlow)"
        stroke="#B45309"
        strokeWidth="2.2"
      />
      {/* Mystical spots */}
      <circle cx="44" cy="48" r="6" fill="#008069" opacity="0.24" />
      <circle cx="77" cy="56" r="7.5" fill="#008069" opacity="0.22" />
      <circle cx="51" cy="82" r="5" fill="#008069" opacity="0.22" />
      {/* Glossy highlight */}
      <ellipse cx="46" cy="36" rx="5.5" ry="11" transform="rotate(20 46 36)" fill="#FFFFFF" opacity="0.65" />
      {status === 'ready' ? (
        <path
          d="M36 62 L48 54 L57 64 L68 52 L80 62"
          fill="none"
          stroke="#78350F"
          strokeWidth="2.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      ) : (
        <text
          x="60"
          y="72"
          textAnchor="middle"
          fontSize="24"
          fontWeight="800"
          fill="#78350F"
          opacity="0.7"
        >
          ?
        </text>
      )}
    </svg>
  );
};