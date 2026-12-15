import React from 'react';
import type { PetBattleLastAction } from '../types/chat';
import type { PetTimeOfDay } from '../utils/petUtils';

interface BattleArenaBackgroundProps {
  timeOfDay: PetTimeOfDay;
}

export const BattleArenaBackground: React.FC<BattleArenaBackgroundProps> = ({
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

  const grassTop = isNight ? '#15803D' : isSunset ? '#4D7C0F' : '#4ADE80';
  const grassBottom = isNight ? '#14532D' : isSunset ? '#3F6212' : '#16A34A';
  const stoneColor = isNight ? '#334155' : isSunset ? '#78716C' : '#CBD5E1';
  const stoneInner = isNight ? '#1E293B' : isSunset ? '#57534E' : '#E2E8F0';

  return (
    <svg
      viewBox="0 0 360 190"
      className="w-full h-full object-cover select-none pointer-events-none"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="ssmBattleSky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={skyTop} />
          <stop offset="60%" stopColor={skyMid} />
          <stop offset="100%" stopColor={skyBottom} />
        </linearGradient>
        <linearGradient id="ssmBattleGrass" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={grassTop} />
          <stop offset="100%" stopColor={grassBottom} />
        </linearGradient>
      </defs>

      {/* Sky */}
      <rect x="0" y="0" width="360" height="190" fill="url(#ssmBattleSky)" />

      {/* Celestial Body & Clouds */}
      {timeOfDay === 'morning' && (
        <g>
          <circle cx="290" cy="86" r="24" fill="#FDE047" opacity="0.35" />
          <circle cx="290" cy="86" r="14" fill="#FEF08A" />
          <path
            d="M44 38c0-4 3.5-7 7.5-7 1.4 0 2.7.4 3.8 1 1.6-3 4.8-5 8.5-5 5.1 0 9.3 3.9 9.7 8.9 2.6.6 4.5 2.8 4.5 5.5 0 3.1-2.5 5.6-5.7 5.6H50c-3.3 0-6-2.5-6-5.5z"
            fill="#FFFFFF"
            opacity="0.82"
          />
        </g>
      )}

      {timeOfDay === 'day' && (
        <g>
          <circle cx="296" cy="34" r="22" fill="#FEF08A" opacity="0.38" />
          <circle cx="296" cy="34" r="13" fill="#FDE047" />
          <path
            d="M52 40c0-4.2 3.5-7.6 8-7.6 1.5 0 2.8.4 4 1.1 1.7-3.2 5.2-5.3 9-5.3 5.5 0 10 4.2 10.4 9.5 2.8.7 4.9 3 4.9 5.9 0 3.3-2.7 5.9-6.1 5.9H58.5c-3.6 0-6.5-2.7-6.5-6z"
            fill="#FFFFFF"
            opacity="0.92"
          />
          <path
            d="M178 32c0-3.2 2.8-5.8 6.4-5.8 1.2 0 2.3.3 3.2.8 1.4-2.5 4.2-4.1 7.2-4.1 4.4 0 8 3.3 8.3 7.4 2.2.5 3.9 2.4 3.9 4.7 0 2.6-2.2 4.7-4.9 4.7h-19c-2.9 0-5.1-2.1-5.1-4.7z"
            fill="#FFFFFF"
            opacity="0.88"
          />
        </g>
      )}

      {timeOfDay === 'sunset' && (
        <g>
          <circle cx="272" cy="90" r="28" fill="#FB923C" opacity="0.35" />
          <circle cx="272" cy="90" r="16" fill="#F97316" />
          <circle cx="272" cy="90" r="10" fill="#FDE047" />
          <path
            d="M54 44c0-3.8 3.2-6.8 7-6.8 1.3 0 2.5.3 3.5.9 1.5-2.8 4.6-4.7 8-4.7 4.9 0 8.9 3.7 9.2 8.4 2.5.6 4.3 2.7 4.3 5.2 0 3-2.4 5.3-5.4 5.3H60c-3.1 0-6-2.4-6-5.3z"
            fill="#FED7AA"
            opacity="0.72"
          />
        </g>
      )}

      {timeOfDay === 'night' && (
        <g>
          <circle cx="288" cy="36" r="20" fill="#FEF08A" opacity="0.16" />
          <path
            d="M293 23a13 13 0 1 0 11 19.5A10.5 10.5 0 0 1 293 23z"
            fill="#FEF9C3"
          />
          <g fill="#FEF9C3">
            <circle cx="48" cy="28" r="1.5" className="ssm-star-twinkle" />
            <circle cx="94" cy="46" r="1.3" className="ssm-star-twinkle-delay" />
            <circle cx="144" cy="24" r="1.7" className="ssm-star-twinkle" />
            <circle cx="192" cy="48" r="1.3" className="ssm-star-twinkle-delay" />
            <circle cx="238" cy="28" r="1.5" className="ssm-star-twinkle" />
            <circle cx="328" cy="52" r="1.4" className="ssm-star-twinkle-delay" />
          </g>
        </g>
      )}

      {/* Distant Arena Mountains & Silhouettes */}
      <path
        d="M0 118 L48 86 L96 112 L152 78 L214 114 L274 84 L328 110 L360 96 L360 128 L0 128 Z"
        fill={isNight ? '#1E293B' : isSunset ? '#9A3412' : '#64748B'}
        opacity="0.38"
      />
      <path
        d="M0 122 Q90 98 180 118 T360 112 L360 132 L0 132 Z"
        fill={isNight ? '#166534' : isSunset ? '#65A30D' : '#86EFAC'}
      />

      {/* Open-Air Battle Ground */}
      <rect x="0" y="120" width="360" height="70" fill="url(#ssmBattleGrass)" />

      {/* Arena Stone Ring */}
      <ellipse
        cx="180"
        cy="158"
        rx="156"
        ry="25"
        fill={stoneColor}
        opacity="0.72"
      />
      <ellipse
        cx="180"
        cy="158"
        rx="142"
        ry="19"
        fill={stoneInner}
        opacity="0.72"
      />
      <ellipse
        cx="180"
        cy="158"
        rx="116"
        ry="13"
        fill="none"
        stroke={isNight ? '#475569' : '#94A3B8'}
        strokeWidth="1.5"
        strokeDasharray="6 5"
        opacity="0.75"
      />

      {/* Arena Corner Torches / Pillars */}
      <g transform="translate(18, 92)">
        <rect x="0" y="12" width="8" height="24" rx="2" fill={stoneColor} />
        <rect x="-2" y="9" width="12" height="4" rx="1" fill={stoneInner} />
        {isNight && <circle cx="4" cy="4" r="14" fill="#FDE047" opacity="0.24" />}
        <path d="M4 -2 C7 2 7 7 4 9 C1 7 1 2 4 -2 Z" fill="#F97316" />
        <path d="M4 2 C5.5 4.5 5.5 7 4 8.5 C2.5 7 2.5 4.5 4 2 Z" fill="#FDE047" />
      </g>
      <g transform="translate(334, 92)">
        <rect x="0" y="12" width="8" height="24" rx="2" fill={stoneColor} />
        <rect x="-2" y="9" width="12" height="4" rx="1" fill={stoneInner} />
        {isNight && <circle cx="4" cy="4" r="14" fill="#FDE047" opacity="0.24" />}
        <path d="M4 -2 C7 2 7 7 4 9 C1 7 1 2 4 -2 Z" fill="#F97316" />
        <path d="M4 2 C5.5 4.5 5.5 7 4 8.5 C2.5 7 2.5 4.5 4 2 Z" fill="#FDE047" />
      </g>

      {/* Fighter Ground Shadow Spots */}
      <ellipse cx="90" cy="160" rx="34" ry="8" fill="#0F172A" opacity="0.22" />
      <ellipse cx="270" cy="160" rx="34" ry="8" fill="#0F172A" opacity="0.22" />
    </svg>
  );
};

interface PetBattleVfxOverlayProps {
  action: PetBattleLastAction | null;
}

export const PetBattleVfxOverlay: React.FC<PetBattleVfxOverlayProps> = ({
  action,
}) => {
  if (!action) return null;

  const attackerIsLeft = action.actorSide === 'left';
  const targetSideClass = attackerIsLeft ? 'right-[12%]' : 'left-[12%]';
  const actorSideClass = attackerIsLeft ? 'left-[12%]' : 'right-[12%]';
  const flyClass = attackerIsLeft ? 'ssm-vfx-fly-right' : 'ssm-vfx-fly-left';
  const flipForLeftTarget = attackerIsLeft ? '' : 'scale-x-[-1]';

  if (action.type === 'defend') {
    return (
      <div
        key={`vfx-${action.seq}`}
        className="pointer-events-none absolute inset-0 z-20"
        aria-hidden="true"
      >
        {/* Blue Vector Shield Dome + Green Floating Heal */}
        <div
          className={`absolute bottom-[18%] ${actorSideClass} w-24 h-24 flex items-center justify-center`}
        >
          <svg
            viewBox="0 0 100 100"
            className="w-full h-full ssm-vfx-slash"
            fill="none"
          >
            <path
              d="M50 10 L84 24 V50 C84 72 68 86 50 92 C32 86 16 72 16 50 V24 L50 10 Z"
              fill="#38BDF8"
              fillOpacity="0.26"
              stroke="#0284C7"
              strokeWidth="4"
            />
            <path
              d="M50 20 L74 30 V50 C74 66 63 76 50 81"
              stroke="#E0F2FE"
              strokeWidth="2.5"
              strokeLinecap="round"
            />
          </svg>
        </div>
        {action.heal > 0 && (
          <div
            className={`absolute top-[28%] ${actorSideClass} w-24 text-center ssm-battle-float-up`}
          >
            <span className="inline-block px-2 py-0.5 rounded-lg bg-[#15803D] text-white text-xs font-extrabold shadow-md tabular-nums">
              +{action.heal} HP
            </span>
          </div>
        )}
      </div>
    );
  }

  return (
    <div
      key={`vfx-${action.seq}`}
      className="pointer-events-none absolute inset-0 z-20"
      aria-hidden="true"
    >
      {/* Species-specific SVG Attack Effect on Target */}
      <div
        className={`absolute bottom-[20%] ${targetSideClass} w-24 h-24 flex items-center justify-center`}
      >
        {action.type === 'special' && action.species === 'cat' && (
          <svg
            viewBox="0 0 100 100"
            className={`w-full h-full ssm-vfx-slash ${flipForLeftTarget}`}
            fill="none"
          >
            <path
              d="M18 18 L76 74 M30 12 L86 64 M10 34 L66 86"
              stroke="#FACC15"
              strokeWidth="7"
              strokeLinecap="round"
            />
            <path
              d="M18 18 L76 74 M30 12 L86 64 M10 34 L66 86"
              stroke="#38BDF8"
              strokeWidth="2.6"
              strokeLinecap="round"
            />
            <path d="M54 14 L46 30 L58 32 L48 48" stroke="#FEF08A" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        )}

        {action.type === 'special' && action.species === 'dog' && (
          <svg
            viewBox="0 0 100 100"
            className={`w-full h-full ${flyClass} ${flipForLeftTarget}`}
            fill="none"
          >
            <path d="M22 30 Q46 50 22 70" stroke="#6366F1" strokeWidth="5" strokeLinecap="round" />
            <path d="M40 20 Q72 50 40 80" stroke="#38BDF8" strokeWidth="5.5" strokeLinecap="round" />
            <path d="M58 10 Q94 50 58 90" stroke="#A855F7" strokeWidth="6" strokeLinecap="round" />
          </svg>
        )}

        {action.type === 'special' && action.species === 'chick' && (
          <svg
            viewBox="0 0 100 100"
            className="w-full h-full ssm-vfx-vortex"
            fill="none"
          >
            <ellipse cx="50" cy="24" rx="34" ry="9" stroke="#34D399" strokeWidth="5" />
            <ellipse cx="50" cy="44" rx="26" ry="7.5" stroke="#ECFDF5" strokeWidth="4.5" />
            <ellipse cx="50" cy="64" rx="18" ry="6" stroke="#10B981" strokeWidth="4.5" />
            <ellipse cx="50" cy="82" rx="10" ry="4" stroke="#6EE7B7" strokeWidth="4" />
          </svg>
        )}

        {action.type === 'special' && action.species === 'dragon' && (
          <svg
            viewBox="0 0 100 100"
            className={`w-full h-full ${flyClass} ${flipForLeftTarget}`}
            fill="none"
          >
            <path
              d="M12 52 C28 30 56 20 82 32 C94 38 96 62 82 68 C56 80 28 70 12 52 Z"
              fill="#EA580C"
              opacity="0.92"
            />
            <path
              d="M28 52 C40 38 60 32 76 40 C86 46 86 56 76 62 C60 68 40 62 28 52 Z"
              fill="#F97316"
            />
            <circle cx="68" cy="51" r="12" fill="#FEF08A" />
          </svg>
        )}

        {action.type === 'special' && action.species === 'wolf' && (
          <svg
            viewBox="0 0 100 100"
            className={`w-full h-full ssm-vfx-slash ${flipForLeftTarget}`}
            fill="none"
          >
            <path
              d="M84 18 L24 78 M74 10 L14 66 M88 34 L34 88"
              stroke="#38BDF8"
              strokeWidth="7"
              strokeLinecap="round"
            />
            <path
              d="M84 18 L24 78 M74 10 L14 66"
              stroke="#E0F2FE"
              strokeWidth="2.8"
              strokeLinecap="round"
            />
          </svg>
        )}

        {action.type === 'special' && action.species === 'scorpion' && (
          <svg
            viewBox="0 0 100 100"
            className="w-full h-full ssm-vfx-slash"
            fill="none"
          >
            <path
              d="M50 12 L62 46 L50 86 L38 46 Z"
              fill="#A855F7"
              stroke="#4ADE80"
              strokeWidth="3"
            />
            <circle cx="28" cy="34" r="6" fill="#22C55E" />
            <circle cx="74" cy="40" r="5" fill="#A855F7" />
            <circle cx="32" cy="70" r="4.5" fill="#4ADE80" />
            <circle cx="68" cy="72" r="5.5" fill="#22C55E" />
          </svg>
        )}

        {action.type === 'special' && action.species === 'bat' && (
          <svg
            viewBox="0 0 100 100"
            className={`w-full h-full ${flyClass} ${flipForLeftTarget}`}
            fill="none"
          >
            <path d="M24 28 Q50 50 24 72" stroke="#6366F1" strokeWidth="5.5" strokeLinecap="round" />
            <path d="M44 18 Q76 50 44 82" stroke="#A855F7" strokeWidth="6" strokeLinecap="round" />
            <path d="M70 24 A16 16 0 1 0 82 54 A12 12 0 0 1 70 24 Z" fill="#FDE047" />
          </svg>
        )}

        {action.type === 'special' && action.species === 'croc' && (
          <svg
            viewBox="0 0 100 100"
            className="w-full h-full ssm-vfx-slash"
            fill="none"
          >
            <path
              d="M12 68 Q34 38 56 62 T90 54 L90 86 L12 86 Z"
              fill="#0D9488"
              opacity="0.72"
            />
            <path
              d="M20 26 L28 42 L36 26 L44 42 L52 26 L60 42 L68 26 L76 42"
              stroke="#FFFFFF"
              strokeWidth="4"
              strokeLinejoin="round"
            />
            <path
              d="M20 76 L28 60 L36 76 L44 60 L52 76 L60 60 L68 76 L76 60"
              stroke="#FFFFFF"
              strokeWidth="4"
              strokeLinejoin="round"
            />
          </svg>
        )}

        {action.type === 'special' && action.species === 'gorilla' && (
          <svg
            viewBox="0 0 100 100"
            className="w-full h-full ssm-vfx-slash"
            fill="none"
          >
            <polygon
              points="50,14 78,34 72,72 28,72 22,34"
              fill="#78716C"
              stroke="#F59E0B"
              strokeWidth="3.5"
            />
            <path d="M10 82 Q50 96 90 82" stroke="#F59E0B" strokeWidth="5" strokeLinecap="round" />
            <path d="M18 72 Q50 84 82 72" stroke="#FDE047" strokeWidth="3.5" strokeLinecap="round" />
          </svg>
        )}

        {action.type === 'special' && action.species === 'monster' && (
          <svg
            viewBox="0 0 100 100"
            className={`w-full h-full ssm-vfx-slash ${flipForLeftTarget}`}
            fill="none"
          >
            <path
              d="M84 18 L24 78 M74 10 L14 66 M88 34 L34 88"
              stroke="#7C3AED"
              strokeWidth="7.5"
              strokeLinecap="round"
            />
            <path
              d="M84 18 L24 78 M74 10 L14 66"
              stroke="#E9D5FF"
              strokeWidth="2.4"
              strokeLinecap="round"
            />
          </svg>
        )}

        {action.type === 'attack' && (
          <svg
            viewBox="0 0 100 100"
            className="w-20 h-20 ssm-vfx-slash"
            fill="none"
          >
            <path
              d="M50 12 L58 38 L86 34 L66 54 L84 78 L54 68 L38 88 L38 60 L12 52 L38 40 Z"
              fill="#FBBF24"
              stroke="#DC2626"
              strokeWidth="3.5"
              strokeLinejoin="round"
            />
            <circle cx="50" cy="50" r="10" fill="#FFFFFF" />
          </svg>
        )}
      </div>

      {/* Floating Damage + Critical Indicator */}
      <div
        className={`absolute top-[22%] ${targetSideClass} w-28 text-center ssm-battle-float-up`}
      >
        {action.isCritical && (
          <div className="text-[11px] font-black tracking-wide text-amber-300 drop-shadow-[0_2px_3px_rgba(0,0,0,0.9)]">
            CRITICAL!
          </div>
        )}
        <span
          className={`inline-block px-2 py-0.5 rounded-lg text-white text-xs font-extrabold shadow-md tabular-nums ${
            action.isCritical ? 'bg-amber-600' : 'bg-red-600'
          }`}
        >
          -{action.damage} HP
        </span>
      </div>
    </div>
  );
};
