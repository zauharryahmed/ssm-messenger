import React from 'react';
import type { PetSpecies } from '../types/chat';

export const PetRoomBackground: React.FC = () => {
  return (
    <svg
      viewBox="0 0 360 190"
      className="w-full h-full object-cover select-none pointer-events-none"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="ssmWallGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#FAF6EE" />
          <stop offset="100%" stopColor="#F0E9DA" />
        </linearGradient>
        <linearGradient id="ssmSkyGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#BAE6FD" />
          <stop offset="100%" stopColor="#E0F2FE" />
        </linearGradient>
        <linearGradient id="ssmFloorGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#E8D2B5" />
          <stop offset="100%" stopColor="#D7BC97" />
        </linearGradient>
      </defs>

      {/* Wall & Wainscoting */}
      <rect x="0" y="0" width="360" height="128" fill="url(#ssmWallGrad)" />
      <rect x="0" y="102" width="360" height="26" fill="#EAE0CE" />
      <line x1="0" y1="102" x2="360" y2="102" stroke="#D8CCB7" strokeWidth="2" />

      {/* Window */}
      <g transform="translate(30, 18)">
        <rect x="0" y="0" width="84" height="66" rx="8" fill="#8C6239" />
        <rect x="5" y="5" width="74" height="56" rx="5" fill="url(#ssmSkyGrad)" />
        {/* Soft Sun & Cloud */}
        <circle cx="62" cy="18" r="8" fill="#FEF08A" />
        <path
          d="M16 44c0-4 3.5-7 7.5-7 1.2 0 2.3.3 3.2.8 1.3-2.9 4.2-4.8 7.5-4.8 4.4 0 8 3.3 8.3 7.5 2.7.5 4.7 2.8 4.7 5.5 0 3.1-2.6 5.5-5.8 5.5H22c-3.3 0-6-2.4-6-5.5z"
          fill="#FFFFFF"
          opacity="0.92"
        />
        {/* Window Crossbars */}
        <line x1="42" y1="5" x2="42" y2="61" stroke="#8C6239" strokeWidth="3.5" />
        <line x1="5" y1="33" x2="79" y2="33" stroke="#8C6239" strokeWidth="3.5" />
        {/* Curtains */}
        <path d="M2 2h16c-2 22-4 40-16 58V2z" fill="#008069" opacity="0.88" />
        <path d="M82 2H66c2 22 4 40 16 58V2z" fill="#008069" opacity="0.88" />
        {/* Sill */}
        <rect x="-4" y="64" width="92" height="6" rx="3" fill="#A67C52" />
      </g>

      {/* Wall Picture & Mini Shelf */}
      <g transform="translate(248, 22)">
        <rect x="0" y="0" width="44" height="34" rx="5" fill="#A67C52" />
        <rect x="4" y="4" width="36" height="26" rx="2.5" fill="#E7F8F2" />
        <circle cx="22" cy="17" r="7" fill="#008069" opacity="0.22" />
        <path d="M16 20c2-4 10-4 12 0" stroke="#008069" strokeWidth="2.2" fill="none" strokeLinecap="round" />
      </g>
      <g transform="translate(306, 42)">
        {/* Potted plant */}
        <rect x="8" y="18" width="16" height="12" rx="3" fill="#D97706" />
        <ellipse cx="16" cy="14" rx="5" ry="9" fill="#16A34A" />
        <ellipse cx="10" cy="16" rx="4" ry="7" transform="rotate(-24 10 16)" fill="#22C55E" />
        <ellipse cx="22" cy="16" rx="4" ry="7" transform="rotate(24 22 16)" fill="#22C55E" />
        <rect x="2" y="30" width="28" height="4.5" rx="2" fill="#8C6239" />
      </g>

      {/* Wooden Floor */}
      <rect x="0" y="128" width="360" height="62" fill="url(#ssmFloorGrad)" />
      <line x1="0" y1="128" x2="360" y2="128" stroke="#BC9E78" strokeWidth="2" />
      <line x1="0" y1="148" x2="360" y2="148" stroke="#C8AC87" strokeWidth="1" opacity="0.6" />
      <line x1="0" y1="168" x2="360" y2="168" stroke="#C8AC87" strokeWidth="1" opacity="0.6" />

      {/* Center Woven Rug */}
      <ellipse cx="180" cy="158" rx="108" ry="21" fill="#008069" opacity="0.18" />
      <ellipse cx="180" cy="158" rx="96" ry="16" fill="#E7F8F2" stroke="#008069" strokeWidth="2" strokeOpacity="0.45" />
      <ellipse cx="180" cy="158" rx="76" ry="10" fill="none" stroke="#25D366" strokeWidth="1.5" strokeDasharray="5 4" strokeOpacity="0.55" />

      {/* Pet Bed (Left Corner) */}
      <g transform="translate(14, 118)">
        <ellipse cx="32" cy="24" rx="30" ry="12" fill="#0F766E" />
        <ellipse cx="32" cy="20" rx="24" ry="9" fill="#FEF3C7" />
        <path d="M8 22c6 6 42 6 48 0" stroke="#115E59" strokeWidth="2" fill="none" />
      </g>

      {/* Food Bowl (Right Floor) */}
      <g transform="translate(274, 130)">
        <ellipse cx="18" cy="14" rx="16" ry="5" fill="#92400E" opacity="0.2" />
        <path d="M5 8h26l-3 10H8L5 8z" fill="#EF4444" />
        <ellipse cx="18" cy="8" rx="13" ry="4" fill="#FCA5A5" />
        <circle cx="14" cy="7.5" r="2" fill="#92400E" />
        <circle cx="19" cy="6.8" r="2" fill="#78350F" />
        <circle cx="22" cy="8" r="1.8" fill="#92400E" />
      </g>

      {/* Toy Ball (Far Right) */}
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
  size?: number;
  className?: string;
}

export const PetVectorCharacter: React.FC<PetVectorCharacterProps> = ({
  species,
  level,
  isHappy = false,
  isSad = false,
  size = 84,
  className = '',
}) => {
  const tier: 1 | 2 | 3 = level <= 2 ? 1 : level <= 4 ? 2 : 3;

  // Character is drawn facing slightly right so scaleX(1) = walking right, scaleX(-1) = walking left.
  const renderAccessory = (headY: number, neckY: number) => (
    <>
      {/* Tier 2 Collar with Gold Bell */}
      {tier === 2 && (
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

      {/* Tier 3 Cozy Hero Scarf + Regal Crown */}
      {tier === 3 && (
        <g>
          {/* Flowing Scarf Tail */}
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

          {/* Golden Crown */}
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
        </g>
      )}
    </>
  );

  const renderFace = (eyeY: number, blushY: number) => (
    <g>
      {/* Blush */}
      <ellipse cx="47" cy={blushY} rx="4.5" ry="2.5" fill="#FB7185" opacity="0.45" />
      <ellipse cx="81" cy={blushY} rx="4.5" ry="2.5" fill="#FB7185" opacity="0.45" />

      {/* Eyes */}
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

      {/* Nose & Mouth (skip default nose for chick which draws beak separately) */}
      {species !== 'chick' && (
        <g>
          <ellipse cx="66" cy={eyeY + 6} rx="3" ry="2" fill={species === 'dog' ? '#1E293B' : '#F43F5E'} />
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
          {/* Tail */}
          <path
            d="M36 92 C18 88 14 66 26 60 C31 58 34 65 29 70 C24 75 28 84 38 85"
            fill="none"
            stroke={bodyColor}
            strokeWidth={tier === 1 ? 7 : 8}
            strokeLinecap="round"
          />
          {/* Body */}
          <ellipse cx="60" cy="88" rx={tier === 1 ? 23 : 24} ry={tier === 1 ? 20 : 22} fill={bodyColor} />
          <ellipse cx="64" cy="91" rx="14" ry="14" fill="#FFF7ED" />
          {/* Paws */}
          <ellipse cx="47" cy="106" rx="7" ry="4.5" fill="#FFF7ED" />
          <ellipse cx="73" cy="106" rx="7" ry="4.5" fill="#FFF7ED" />

          {/* Tier 3 Lion-like Fluffy Mane */}
          {tier === 3 && (
            <circle cx="62" cy="54" r="30" fill="#F97316" opacity="0.32" />
          )}

          {/* Ears */}
          <path d="M36 44 L34 18 L54 32 Z" fill={bodyColor} stroke={darkStripe} strokeWidth="1.2" strokeLinejoin="round" />
          <path d="M39 40 L38 24 L50 33 Z" fill="#FDA4AF" />
          <path d="M70 32 L86 18 L86 44 Z" fill={bodyColor} stroke={darkStripe} strokeWidth="1.2" strokeLinejoin="round" />
          <path d="M73 33 L83 24 L82 40 Z" fill="#FDA4AF" />

          {/* Head */}
          <ellipse cx="62" cy="53" rx={tier === 1 ? 27 : 26} ry={tier === 1 ? 23 : 22} fill={bodyColor} />
          {/* Forehead Stripes */}
          <path d="M58 32v7M63 31v8M68 32v7" stroke={darkStripe} strokeWidth="2.4" strokeLinecap="round" />

          {/* Whiskers */}
          <path d="M34 55 L44 56 M34 61 L44 60" stroke="#9A3412" strokeWidth="1.5" strokeLinecap="round" opacity="0.65" />
          <path d="M82 56 L92 55 M82 60 L92 61" stroke="#9A3412" strokeWidth="1.5" strokeLinecap="round" opacity="0.65" />

          {renderFace(52, 58)}
          {renderAccessory(32, 72)}
        </g>
      );
    }

    if (species === 'dog') {
      const coat = tier === 3 ? '#B45309' : '#D97706';
      const earColor = '#78350F';
      return (
        <g>
          {/* Wagging Tail */}
          <path d="M36 88 Q20 74 26 62" stroke={coat} strokeWidth="8" strokeLinecap="round" fill="none" />
          {/* Body */}
          <ellipse cx="60" cy="88" rx="24" ry="21" fill={coat} />
          <ellipse cx="64" cy="91" rx="14" ry="14" fill="#FEF3C7" />
          {/* Paws */}
          <ellipse cx="47" cy="106" rx="7" ry="4.5" fill="#FEF3C7" />
          <ellipse cx="73" cy="106" rx="7" ry="4.5" fill="#FEF3C7" />

          {/* Floppy Ears */}
          <ellipse cx="36" cy="54" rx="9" ry="17" transform="rotate(14 36 54)" fill={earColor} />
          <ellipse cx="86" cy="54" rx="9" ry="17" transform="rotate(-14 86 54)" fill={earColor} />

          {/* Head */}
          <ellipse cx="62" cy="53" rx="26" ry="23" fill={coat} />
          {/* Muzzle Patch */}
          <ellipse cx="66" cy="60" rx="14" ry="10" fill="#FEF3C7" />
          {/* Cute Brow Spots */}
          <ellipse cx="52" cy="43" rx="4" ry="2" fill="#FEF3C7" />
          <ellipse cx="76" cy="43" rx="4" ry="2" fill="#FEF3C7" />

          {renderFace(51, 58)}
          {renderAccessory(32, 73)}
        </g>
      );
    }

    if (species === 'chick') {
      const bodyFill = tier === 3 ? '#38BDF8' : '#FDE047';
      const wingFill = tier === 3 ? '#0284C7' : '#FACC15';
      const bellyFill = tier === 3 ? '#E0F2FE' : '#FEF9C3';
      return (
        <g>
          {/* Tail Feathers */}
          <path d="M35 88 L22 78 L27 90 L20 96 L36 94 Z" fill={wingFill} />
          {/* Wings */}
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
          {/* Body */}
          <ellipse cx="60" cy="84" rx="24" ry="23" fill={bodyFill} />
          <ellipse cx="64" cy="88" rx="15" ry="15" fill={bellyFill} />

          {/* Tier 1 Baby Cracked Eggshell Pants */}
          {tier === 1 && (
            <path
              d="M36 88 L43 82 L50 89 L57 82 L64 89 L71 82 L78 89 L84 85 C83 102 74 108 60 108 C46 108 37 102 36 88 Z"
              fill="#FFFFFF"
              stroke="#E2E8F0"
              strokeWidth="1.5"
            />
          )}

          {/* Little Orange Feet */}
          <path d="M50 105v5M46 110h8M70 105v5M66 110h8" stroke="#EA580C" strokeWidth="3" strokeLinecap="round" />

          {/* Head */}
          <circle cx="62" cy="52" r="24" fill={bodyFill} />
          {/* Head Feather Tuft */}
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

          {/* Beak */}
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

          {renderAccessory(30, 72)}
        </g>
      );
    }

    // dragon
    const scaleMain = tier === 3 ? '#059669' : '#10B981';
    const scaleWing = '#047857';
    const bellyMint = '#A7F3D0';
    return (
      <g>
        {/* Dragon Wings */}
        <path
          d="M42 74 C22 52 14 66 20 82 C25 78 30 80 33 84 C36 80 39 80 42 82 Z"
          fill={scaleWing}
        />
        <path
          d="M78 72 C96 52 104 66 98 82 C93 78 88 80 85 84 C82 80 79 80 78 82 Z"
          fill={scaleWing}
        />

        {/* Dragon Tail with Spade */}
        <path d="M37 94 C20 96 14 82 22 72" stroke={scaleMain} strokeWidth="7.5" strokeLinecap="round" fill="none" />
        <path d="M22 72 L14 67 L22 64 L27 71 Z" fill="#F59E0B" />

        {/* Dorsal Spikes */}
        <path d="M40 38 L34 32 L42 32 M36 52 L29 48 L36 46 M35 68 L28 66 L36 62" fill="#FBBF24" />

        {/* Body */}
        <ellipse cx="60" cy="87" rx="23" ry="21" fill={scaleMain} />
        <ellipse cx="64" cy="90" rx="14" ry="14" fill={bellyMint} />
        <path d="M54 84h20M53 91h22M55 98h18" stroke="#34D399" strokeWidth="1.5" strokeLinecap="round" />

        {/* Feet */}
        <ellipse cx="47" cy="106" rx="7" ry="4.5" fill={scaleWing} />
        <ellipse cx="73" cy="106" rx="7" ry="4.5" fill={scaleWing} />

        {/* Cute Horns */}
        <path d="M44 34 L38 19 L52 30 Z" fill="#FBBF24" stroke="#B45309" strokeWidth="1" strokeLinejoin="round" />
        <path d="M72 30 L84 19 L78 34 Z" fill="#FBBF24" stroke="#B45309" strokeWidth="1" strokeLinejoin="round" />

        {/* Head */}
        <ellipse cx="62" cy="52" rx="25" ry="22" fill={scaleMain} />
        {/* Snout */}
        <ellipse cx="68" cy="59" rx="13" ry="8.5" fill="#34D399" />

        {renderFace(50, 57)}
        {renderAccessory(32, 72)}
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
      {/* Subtle Ground Shadow */}
      <ellipse cx="60" cy="109" rx="24" ry="5" fill="#111B21" opacity="0.14" />

      {renderSpecies()}

      {/* Cheer Joy Sparkles */}
      {isHappy && (
        <g fill="#FBBF24">
          <path d="M22 24 L24 18 L26 24 L32 26 L26 28 L24 34 L22 28 L16 26 Z" />
          <path d="M96 20 L97.5 15 L99 20 L104 21.5 L99 23 L97.5 28 L96 23 L91 21.5 Z" />
        </g>
      )}
    </svg>
  );
};
