import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowLeft, Play, RotateCcw, Trophy } from 'lucide-react';
import type { PetSpecies } from '../types/chat';
import { playGameTone } from '../utils/ticTacToeUtils';
import { PetVectorCharacter } from './PetVectorArt';
import { useTranslation } from '../i18n/LanguageContext';

interface PetRunnerGameProps {
  petName: string;
  species: PetSpecies;
  level: number;
  isSoundEnabled: boolean;
  onSuccess: () => void;
  onBack: () => void;
}

type ObstacleKind = 'rock' | 'bush' | 'log';

interface ObstacleItem {
  id: number;
  x: number;
  kind: ObstacleKind;
  width: number;
  height: number;
}

const TARGET_DURATION_SEC = 20;
const STAGE_WIDTH = 360;
const GROUND_Y = 148;
const PET_X = 48;
const PET_HITBOX_W = 36;
const PET_HITBOX_H = 44;

export const PetRunnerGame: React.FC<PetRunnerGameProps> = ({
  petName,
  species,
  level,
  isSoundEnabled,
  onSuccess,
  onBack,
}) => {
  const [phase, setPhase] = useState<'ready' | 'running' | 'won' | 'crashed'>('running');
  const [elapsedSec, setElapsedSec] = useState(0);
  const [petY, setPetY] = useState(0);
  const [obstacles, setObstacles] = useState<ObstacleItem[]>([]);
  const [groundOffset, setGroundOffset] = useState(0);

  const stateRef = useRef({
    petY: 0,
    vy: 0,
    isJumping: false,
    elapsedMs: 0,
    obstacles: [] as ObstacleItem[],
    nextObsId: 1,
    spawnTimerMs: 900,
    groundOffset: 0,
    lastTs: 0,
    active: true,
  });

  const rafRef = useRef<number | null>(null);
  const completedRef = useRef(false);

  const resetAndStart = useCallback(() => {
    completedRef.current = false;
    stateRef.current = {
      petY: 0,
      vy: 0,
      isJumping: false,
      elapsedMs: 0,
      obstacles: [],
      nextObsId: 1,
      spawnTimerMs: 750,
      groundOffset: 0,
      lastTs: 0,
      active: true,
    };
    setPetY(0);
    setElapsedSec(0);
    setObstacles([]);
    setGroundOffset(0);
    setPhase('running');
  }, []);

  const triggerJump = useCallback(() => {
    const s = stateRef.current;
    if (!s.active || phase !== 'running') return;
    if (s.petY <= 2 && !s.isJumping) {
      s.vy = 470;
      s.isJumping = true;
      if (isSoundEnabled) {
        playGameTone('jump');
      }
    }
  }, [phase, isSoundEnabled]);

  useEffect(() => {
    if (phase !== 'running') return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space' || e.code === 'ArrowUp') {
        e.preventDefault();
        triggerJump();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [phase, triggerJump]);

  useEffect(() => {
    if (phase !== 'running') {
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
      return;
    }

    const step = (ts: number) => {
      const s = stateRef.current;
      if (!s.active) return;

      if (s.lastTs === 0) {
        s.lastTs = ts;
      }
      const dtSec = Math.min(0.05, Math.max(0.001, (ts - s.lastTs) / 1000));
      s.lastTs = ts;

      s.elapsedMs += dtSec * 1000;
      const progressRatio = Math.min(1, s.elapsedMs / (TARGET_DURATION_SEC * 1000));
      const speedPxPerSec = 175 + progressRatio * 145; // accelerates smoothly from 175 -> 320 px/s

      // Vertical jump physics
      if (s.isJumping || s.petY > 0) {
        s.petY += s.vy * dtSec;
        s.vy -= 1350 * dtSec;
        if (s.petY <= 0) {
          s.petY = 0;
          s.vy = 0;
          s.isJumping = false;
        }
      }

      // Ground scroll
      s.groundOffset = (s.groundOffset + speedPxPerSec * dtSec) % 60;

      // Spawn obstacles
      s.spawnTimerMs -= dtSec * 1000;
      if (s.spawnTimerMs <= 0) {
        const kinds: ObstacleKind[] = ['rock', 'bush', 'log'];
        const kind = kinds[Math.floor(Math.random() * kinds.length)];
        const dims =
          kind === 'rock'
            ? { width: 26, height: 26 }
            : kind === 'bush'
              ? { width: 32, height: 28 }
              : { width: 34, height: 22 };

        s.obstacles.push({
          id: s.nextObsId++,
          x: STAGE_WIDTH + 20,
          kind,
          width: dims.width,
          height: dims.height,
        });

        const minGapMs = Math.max(760, 1280 - progressRatio * 420);
        s.spawnTimerMs = minGapMs + Math.random() * 480;
      }

      // Move obstacles
      s.obstacles = s.obstacles
        .map((obs) => ({ ...obs, x: obs.x - speedPxPerSec * dtSec }))
        .filter((obs) => obs.x + obs.width > -30);

      // Collision check (forgiving hitbox)
      const petLeft = PET_X + 10;
      const petRight = PET_X + PET_HITBOX_W;
      const petBottom = s.petY;
      const petTop = s.petY + PET_HITBOX_H;

      let crashed = false;
      for (const obs of s.obstacles) {
        const obsLeft = obs.x + 4;
        const obsRight = obs.x + obs.width - 4;
        const obsTop = obs.height - 4;

        if (petRight > obsLeft && petLeft < obsRight && petBottom < obsTop && petTop > 0) {
          crashed = true;
          break;
        }
      }

      if (crashed) {
        s.active = false;
        setPetY(s.petY);
        setObstacles([...s.obstacles]);
        setPhase('crashed');
        if (isSoundEnabled) {
          playGameTone('lose');
        }
        return;
      }

      if (s.elapsedMs >= TARGET_DURATION_SEC * 1000) {
        s.active = false;
        setElapsedSec(TARGET_DURATION_SEC);
        setPetY(0);
        setPhase('won');
        if (!completedRef.current) {
          completedRef.current = true;
          if (isSoundEnabled) {
            playGameTone('win');
          }
          onSuccess();
        }
        return;
      }

      setPetY(s.petY);
      setElapsedSec(s.elapsedMs / 1000);
      setObstacles([...s.obstacles]);
      setGroundOffset(s.groundOffset);
      rafRef.current = requestAnimationFrame(step);
    };

    rafRef.current = requestAnimationFrame(step);
    return () => {
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };
  }, [phase, isSoundEnabled, onSuccess]);

  const { t } = useTranslation();

  const progressPct = Math.min(100, Math.round((elapsedSec / TARGET_DURATION_SEC) * 100));
  const remainingSec = Math.max(0, Math.ceil(TARGET_DURATION_SEC - elapsedSec));

  const renderObstacleSvg = (obs: ObstacleItem) => {
    const baseY = GROUND_Y;
    if (obs.kind === 'rock') {
      return (
        <g key={obs.id} transform={`translate(${obs.x}, ${baseY - obs.height})`}>
          <path
            d="M2 26 L6 10 L14 3 L23 11 L25 26 Z"
            fill="#64748B"
            stroke="#334155"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          <path d="M9 12 L14 6 L17 14" stroke="#94A3B8" strokeWidth="1.8" fill="none" strokeLinecap="round" />
        </g>
      );
    }

    if (obs.kind === 'bush') {
      return (
        <g key={obs.id} transform={`translate(${obs.x}, ${baseY - obs.height})`}>
          <circle cx="10" cy="18" r="8" fill="#15803D" />
          <circle cx="22" cy="18" r="8" fill="#15803D" />
          <circle cx="16" cy="12" r="9" fill="#16A34A" />
          {/* Thorns */}
          <path
            d="M6 12 L2 8 M16 4 L16 0 M26 12 L30 8"
            stroke="#DC2626"
            strokeWidth="2"
            strokeLinecap="round"
          />
        </g>
      );
    }

    // log
    return (
      <g key={obs.id} transform={`translate(${obs.x}, ${baseY - obs.height})`}>
        <rect x="2" y="4" width="30" height="17" rx="5" fill="#92400E" stroke="#451A03" strokeWidth="1.4" />
        <ellipse cx="29" cy="12.5" rx="4" ry="7.5" fill="#FDE68A" stroke="#78350F" strokeWidth="1.3" />
        <circle cx="29" cy="12.5" r="2" fill="#92400E" />
        <line x1="6" y1="10" x2="21" y2="10" stroke="#78350F" strokeWidth="1.6" strokeLinecap="round" />
      </g>
    );
  };

  return (
    <div className="p-4 sm:p-5 space-y-3.5 max-h-[82vh] overflow-y-auto ssm-scroll">
      <div className="flex items-center justify-between gap-2 bg-[#F8FAFB] border border-[#E6ECE9] rounded-xl px-3.5 py-2">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#54656F] hover:text-[#111B21] cursor-pointer whitespace-nowrap min-h-[34px]"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>{t.runnerBack}</span>
        </button>

        <span className="text-xs font-bold text-[#008069] tabular-nums">
          {phase === 'won' ? `${t.runnerFinished} 20/20s` : `${t.runnerSurviving}: ${remainingSec}s`}
        </span>
      </div>

      {/* Survival Progress Bar */}
      <div className="space-y-1">
        <div className="flex items-center justify-between text-[11px] font-semibold text-[#54656F] tabular-nums">
          <span>{t.runnerGameTitle} · {petName}</span>
          <span>{progressPct}%</span>
        </div>
        <div className="h-2 rounded-full bg-[#E6ECE9] overflow-hidden">
          <div
            className="h-full rounded-full bg-[#008069] transition-all duration-100"
            style={{ width: `${progressPct}%` }}
          />
        </div>
      </div>

      {/* Interactive SVG Runner Stage */}
      <div
        role="button"
        tabIndex={0}
        onClick={triggerJump}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            triggerJump();
          }
        }}
        aria-label="Arena Lari Rintangan, ketuk untuk melompat"
        className="relative rounded-2xl overflow-hidden border border-[#E6ECE9] bg-gradient-to-b from-[#BAE6FD] via-[#E0F2FE] to-[#DCFCE7] select-none cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#008069]"
      >
        <svg viewBox="0 0 360 185" className="w-full h-auto block" aria-hidden="true">
          {/* Sky Sun & Clouds */}
          <circle cx="305" cy="36" r="16" fill="#FDE047" opacity="0.85" />
          <path
            d="M55 44c0-4 3.5-7 7.5-7 1.4 0 2.7.4 3.8 1 1.6-3 4.8-5 8.5-5 5.1 0 9.3 3.9 9.7 8.9 2.6.6 4.5 2.8 4.5 5.5 0 3.1-2.5 5.6-5.7 5.6H61c-3.3 0-6-2.5-6-5.5z"
            fill="#FFFFFF"
            opacity="0.9"
          />
          <path
            d="M196 34c0-3 2.7-5.5 6-5.5 1.1 0 2.2.3 3.1.8 1.2-2.4 3.8-4 6.7-4 4.1 0 7.5 3.1 7.8 7 2 .5 3.4 2.2 3.4 4.3 0 2.4-2 4.4-4.5 4.4H201c-2.8 0-5-2-5-4.5z"
            fill="#FFFFFF"
            opacity="0.85"
          />

          {/* Distant Hills */}
          <path d="M0 148 Q75 112 165 140 T360 132 L360 148 L0 148 Z" fill="#86EFAC" opacity="0.65" />

          {/* Ground Track */}
          <rect x="0" y={GROUND_Y} width="360" height="37" fill="#22C55E" />
          <line x1="0" y1={GROUND_Y} x2="360" y2={GROUND_Y} stroke="#15803D" strokeWidth="2.5" />

          {/* Scrolling Pebbles */}
          {[0, 60, 120, 180, 240, 300, 360].map((baseX) => {
            const px = baseX - groundOffset;
            return (
              <g key={baseX}>
                <rect x={px + 12} y={GROUND_Y + 9} width="10" height="3" rx="1.5" fill="#16A34A" />
                <rect x={px + 38} y={GROUND_Y + 20} width="14" height="3" rx="1.5" fill="#15803D" opacity="0.5" />
              </g>
            );
          })}

          {/* Obstacles */}
          {obstacles.map(renderObstacleSvg)}
        </svg>

        {/* Running SVG Pet Sprite overlaid cleanly */}
        <div
          className="pointer-events-none absolute"
          style={{
            left: `${(PET_X / STAGE_WIDTH) * 100}%`,
            bottom: `${((185 - GROUND_Y + petY - 3) / 185) * 100}%`,
            width: '54px',
            height: '54px',
          }}
        >
          <div className={phase === 'running' && petY <= 1 ? 'ssm-pet-walk-bob' : ''}>
            <PetVectorCharacter
              species={species}
              level={level}
              isHappy={phase === 'won'}
              isSad={phase === 'crashed'}
              size={54}
            />
          </div>
        </div>

        {/* Result Overlays */}
        {phase === 'won' && (
          <div className="absolute inset-0 bg-[#008069]/85 backdrop-blur-[1px] flex flex-col items-center justify-center p-4 text-center text-white">
            <Trophy className="w-9 h-9 text-amber-300 mb-1.5" />
            <p className="font-display text-base font-bold">{t.runnerWonTitle}</p>
            <p className="text-xs text-white/90 mt-1">
              {t.runnerWonDesc.replace('{name}', petName)}
            </p>
          </div>
        )}

        {phase === 'crashed' && (
          <div className="absolute inset-0 bg-[#111B21]/78 backdrop-blur-[1px] flex flex-col items-center justify-center p-4 text-center text-white">
            <p className="font-display text-base font-bold">{t.runnerCrashedTitle}</p>
            <p className="text-xs text-white/85 mt-1 tabular-nums">
              {t.runnerSurviving} {elapsedSec.toFixed(1)} / {TARGET_DURATION_SEC}s
            </p>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                resetAndStart();
              }}
              className="mt-3 px-4 py-2 rounded-xl bg-[#25D366] hover:bg-[#1FB858] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer min-h-[40px]"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>{t.runnerRetry}</span>
            </button>
          </div>
        )}
      </div>

      {/* Big Touch Jump Control */}
      {phase === 'running' ? (
        <button
          type="button"
          onClick={triggerJump}
          className="w-full min-h-[50px] py-3 px-4 rounded-xl bg-[#008069] hover:bg-[#006B57] active:scale-[0.99] text-white text-sm font-bold flex items-center justify-center gap-2 transition-all cursor-pointer shadow-xs"
        >
          <Play className="w-4 h-4 -rotate-90" />
          <span>{t.runnerJumpBtn}</span>
        </button>
      ) : (
        <button
          type="button"
          onClick={onBack}
          className="w-full min-h-[46px] py-2.5 px-4 rounded-xl border border-[#D1D7DB] bg-white hover:bg-[#F0F2F5] text-[#111B21] text-sm font-semibold transition-colors cursor-pointer"
        >
          {t.runnerBackToMission}
        </button>
      )}
    </div>
  );
};
