import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, Bot, Dices, RotateCcw, Sparkles } from 'lucide-react';
import type { GameInvite, UserProfile } from '../types/chat';
import {
  finishGameInvite,
  rematchSnakesAndLaddersGame,
  submitSnakesAndLaddersMove,
} from '../services/ssmService';
import {
  BOARD_CELLS_GRID,
  JUMP_BY_START,
  SL_BOT_ENTRY_FEE,
  SL_BOT_WIN_REWARD,
  SNAKES_AND_LADDERS_JUMPS,
  computeSnakesAndLaddersMove,
  generateSnakesBoardItems,
  getCellCoord,
  getDailySnakesTheme,
  rollDiceValue,
  type SnakesBoardHiddenItem,
  type SnakesDailyTheme,
} from '../utils/snakesAndLaddersUtils';
import {
  DAILY_SL_BOT_LIMIT,
  getPetTimeOfDayInfo,
  type PetTimeOfDay,
} from '../utils/petUtils';
import { playGameTone, startGameBgm, unlockGameAudio } from '../utils/ticTacToeUtils';
import { useTranslation } from '../i18n/LanguageContext';
import { Avatar } from './Avatar';

interface SnakesAndLaddersArenaProps {
  currentUser: UserProfile;
  isSoundEnabled: boolean;
  /** Jika null -> Mode Solo vs Bot; jika ada GameInvite -> Mode Online Friend */
  multiGame: GameInvite | null;
  remainingSoloPlays?: number;
  maxSoloPlays?: number;
  currentCoins?: number;
  entryFee?: number;
  onConsumeSoloPlay?: () => boolean;
  onExitToLobby: () => void;
  onAwardCoins: (coins: number) => void;
  onGameplayActive?: () => void;
}

function DiceFace({
  value,
  rolling,
  landedHold,
}: {
  value: number | null;
  rolling: boolean;
  landedHold: boolean;
}) {
  const { t } = useTranslation();
  const face = value ?? 1;
  // Pip positions on a 3x3 grid (indices 0..8)
  const pipMap: Record<number, number[]> = {
    1: [4],
    2: [2, 6],
    3: [2, 4, 6],
    4: [0, 2, 6, 8],
    5: [0, 2, 4, 6, 8],
    6: [0, 2, 3, 5, 6, 8],
  };
  const activePips = new Set(pipMap[face] ?? [4]);

  return (
    <div
      className={`w-12 h-12 rounded-xl bg-white border-2 shadow-sm grid grid-cols-3 grid-rows-3 p-1.5 gap-0.5 transition-all duration-200 ${
        rolling
          ? 'border-[#25D366] animate-bounce scale-105 rotate-3 ring-2 ring-[#25D366]/45'
          : landedHold
            ? 'border-[#008069] scale-110 ring-2 ring-[#008069]/55 shadow-md'
            : 'border-[#008069]/35'
      }`}
      aria-label={value ? t.slDiceAriaVal.replace('{n}', String(value)) : t.slDiceAriaReady}
    >
      {Array.from({ length: 9 }).map((_, idx) => (
        <span key={idx} className="flex items-center justify-center">
          {activePips.has(idx) && (
            <span
              className={`w-2 h-2 rounded-full ${
                face === 1 || face === 6 ? 'bg-[#D97706]' : 'bg-[#008069]'
              }`}
            />
          )}
        </span>
      ))}
    </div>
  );
}

function SnakesBoardBackdrop({
  timeOfDay,
  theme,
}: {
  timeOfDay: PetTimeOfDay;
  theme: SnakesDailyTheme;
}) {
  const skyStops =
    timeOfDay === 'morning'
      ? ['#FDE68A', '#E0F2FE']
      : timeOfDay === 'day'
        ? ['#7DD3FC', '#F0F9FF']
        : timeOfDay === 'sunset'
          ? ['#FB923C', '#FDE68A']
          : ['#0F172A', '#1E293B'];

  const isNight = timeOfDay === 'night';

  return (
    <svg
      viewBox="0 0 1000 1000"
      preserveAspectRatio="none"
      className="pointer-events-none absolute inset-0 w-full h-full"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={`sl-sky-${timeOfDay}-${theme.id}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={skyStops[0]} />
          <stop offset="100%" stopColor={skyStops[1]} />
        </linearGradient>
      </defs>

      <rect width="1000" height="1000" fill={`url(#sl-sky-${timeOfDay}-${theme.id})`} />

      {/* Sun / Moon & Sky Accents */}
      {timeOfDay === 'morning' && (
        <g opacity="0.72">
          <circle cx="820" cy="175" r="78" fill="#FBBF24" />
          <circle cx="820" cy="175" r="112" fill="#FDE68A" opacity="0.38" />
          <ellipse cx="240" cy="170" rx="115" ry="34" fill="#FFFFFF" opacity="0.65" />
          <ellipse cx="480" cy="240" rx="85" ry="26" fill="#FFFFFF" opacity="0.52" />
        </g>
      )}
      {timeOfDay === 'day' && (
        <g opacity="0.75">
          <circle cx="210" cy="160" r="68" fill="#FACC15" />
          <circle cx="210" cy="160" r="98" fill="#FEF08A" opacity="0.35" />
          <ellipse cx="640" cy="165" rx="135" ry="38" fill="#FFFFFF" opacity="0.72" />
          <ellipse cx="745" cy="215" rx="90" ry="28" fill="#FFFFFF" opacity="0.58" />
        </g>
      )}
      {timeOfDay === 'sunset' && (
        <g opacity="0.78">
          <circle cx="500" cy="430" r="120" fill="#F59E0B" opacity="0.65" />
          <circle cx="500" cy="430" r="165" fill="#FDBA74" opacity="0.28" />
          <ellipse cx="220" cy="220" rx="125" ry="30" fill="#FED7AA" opacity="0.5" />
          <ellipse cx="810" cy="250" rx="105" ry="26" fill="#FECACA" opacity="0.45" />
        </g>
      )}
      {isNight && (
        <g>
          <circle cx="805" cy="175" r="56" fill="#F8FAFC" opacity="0.92" />
          <circle cx="826" cy="164" r="48" fill="#0F172A" />
          {[
            [130, 120, 4],
            [270, 210, 3],
            [390, 95, 5],
            [520, 165, 3.5],
            [640, 115, 4.5],
            [185, 315, 3],
            [450, 290, 4],
            [700, 285, 3],
            [905, 320, 4],
          ].map(([sx, sy, sr], idx) => (
            <circle key={idx} cx={sx} cy={sy} r={sr} fill="#F8FAFC" opacity="0.75" />
          ))}
        </g>
      )}

      {/* Daily Rotating Horizon Hills */}
      <path
        d="M 0 650 Q 260 520 530 640 T 1000 590 L 1000 1000 L 0 1000 Z"
        fill={isNight ? '#1E293B' : theme.hillBackHex}
        opacity={isNight ? 0.85 : 0.42}
      />
      <path
        d="M 0 770 Q 310 660 640 770 T 1000 725 L 1000 1000 L 0 1000 Z"
        fill={isNight ? '#0F172A' : theme.hillFrontHex}
        opacity={isNight ? 0.92 : 0.36}
      />

      {/* Daily Scenic Silhouette Motif */}
      {theme.id === 'lagoon' && (
        <path
          d="M 0 855 Q 125 830 250 855 T 500 855 T 750 855 T 1000 855 L 1000 1000 L 0 1000 Z"
          fill={isNight ? '#1E3A5F' : '#38BDF8'}
          opacity="0.32"
        />
      )}
      {theme.id === 'sakura' && (
        <g opacity={isNight ? 0.38 : 0.55} fill="#F472B6">
          <circle cx="145" cy="640" r="46" />
          <circle cx="195" cy="615" r="38" />
          <circle cx="855" cy="675" r="52" />
          <circle cx="800" cy="650" r="36" />
        </g>
      )}
      {theme.id === 'bamboo' && (
        <g opacity={isNight ? 0.32 : 0.42} stroke={theme.accentHex} strokeWidth="14" strokeLinecap="round">
          <line x1="95" y1="980" x2="105" y2="590" />
          <line x1="138" y1="980" x2="132" y2="635" />
          <line x1="895" y1="980" x2="885" y2="600" />
        </g>
      )}
      {theme.id === 'alpine' && (
        <g opacity={isNight ? 0.4 : 0.5}>
          <polygon points="90,740 240,515 390,740" fill="#94A3B8" />
          <polygon points="200,575 240,515 280,575 256,563 240,578 224,563" fill="#FFFFFF" />
          <polygon points="620,760 790,505 960,760" fill="#64748B" />
          <polygon points="742,576 790,505 838,576 808,562 790,580 772,562" fill="#FFFFFF" />
        </g>
      )}
      {theme.id === 'canyon' && (
        <g opacity={isNight ? 0.36 : 0.42} fill="#D97706">
          <path d="M 40 810 L 95 620 L 210 620 L 265 810 Z" />
          <path d="M 730 830 L 795 645 L 910 645 L 970 830 Z" />
        </g>
      )}
    </svg>
  );
}

interface SnakesBoardEventFx {
  kind: 'treasure' | 'bomb';
  coinsDelta: number;
  cell: number;
  key: number;
}

function SnakesAndLaddersBoardSvg({
  pos1,
  pos2,
  p1Label,
  p2Label,
  activeSteppingActor,
  stepTransitionMs,
  timeOfDay,
  dailyTheme,
  boardItems,
  eventFx,
}: {
  pos1: number;
  pos2: number;
  p1Label: string;
  p2Label: string;
  activeSteppingActor: 'p1' | 'p2' | null;
  stepTransitionMs: number;
  timeOfDay: PetTimeOfDay;
  dailyTheme: SnakesDailyTheme;
  boardItems?: Record<number, SnakesBoardHiddenItem>;
  eventFx?: SnakesBoardEventFx | null;
}) {
  const { t } = useTranslation();
  const p1Coord = getCellCoord(pos1);
  const p2Coord = getCellCoord(pos2);
  const sameCell = pos1 === pos2;
  const isNight = timeOfDay === 'night';
  const isBombShake = eventFx?.kind === 'bomb';

  return (
    <div
      key={isBombShake ? `shake-${eventFx?.key}` : 'board-steady'}
      className={`relative w-full max-w-[390px] mx-auto aspect-square rounded-2xl overflow-hidden border-2 shadow-sm select-none ${
        isNight ? 'border-indigo-400/40 bg-[#0F172A]' : 'border-[#008069]/30 bg-[#F8FAFB]'
      } ${isBombShake ? 'ssm-board-boom-shake' : ''}`}
    >
      {/* Dynamic Time-of-Day & Daily Theme Backdrop */}
      <SnakesBoardBackdrop timeOfDay={timeOfDay} theme={dailyTheme} />

      {/* 10x10 CSS Grid Cells */}
      <div className="relative z-10 grid grid-cols-10 grid-rows-10 w-full h-full">
        {BOARD_CELLS_GRID.map((cell) => {
          const jump = JUMP_BY_START[cell.cell];
          const isFinish = cell.cell === 100;
          const isStart = cell.cell === 1;
          const isCheckerAlt = (cell.row + cell.col) % 2 === 1;

          let customBgStyle: React.CSSProperties | undefined;
          let bgClass = isNight
            ? isCheckerAlt
              ? 'bg-[#1E293B]/74'
              : 'bg-[#0F172A]/78'
            : isCheckerAlt
              ? ''
              : 'bg-white/76';

          if (!isNight && isCheckerAlt && !isFinish && !isStart && !jump) {
            customBgStyle = { backgroundColor: dailyTheme.tileAltBg };
          }

          if (isFinish) {
            bgClass = isNight ? 'bg-amber-900/80' : 'bg-amber-100/90';
          } else if (isStart) {
            bgClass = isNight ? 'bg-emerald-900/80' : 'bg-[#D9FDD3]/88';
          } else if (jump?.type === 'ladder') {
            bgClass = isNight ? 'bg-emerald-950/76' : 'bg-emerald-50/82';
          } else if (jump?.type === 'snake') {
            bgClass = isNight ? 'bg-rose-950/76' : 'bg-rose-50/84';
          }

          return (
            <div
              key={cell.cell}
              style={customBgStyle}
              className={`relative border-[0.5px] ${
                isNight ? 'border-slate-700/75' : 'border-[#D8E3DF]/85'
              } flex flex-col items-start justify-between p-[2px] sm:p-1 ${bgClass}`}
            >
              <span
                className={`text-[8px] sm:text-[9px] font-bold leading-none tabular-nums ${
                  isFinish
                    ? isNight
                      ? 'text-amber-200'
                      : 'text-amber-800'
                    : jump?.type === 'ladder'
                      ? isNight
                        ? 'text-emerald-300'
                        : 'text-emerald-700'
                      : jump?.type === 'snake'
                        ? isNight
                          ? 'text-rose-300'
                          : 'text-rose-700'
                        : isNight
                          ? 'text-slate-100'
                          : 'text-[#3B4A54]'
                }`}
              >
                {cell.cell}
              </span>

              {isFinish && (
                <span className="self-end text-[9px] sm:text-[10px] leading-none">
                  🏆
                </span>
              )}
              {jump?.type === 'ladder' && (
                <span
                  className={`self-end text-[7px] font-extrabold leading-none ${
                    isNight ? 'text-emerald-300' : 'text-emerald-700'
                  }`}
                >
                  ↑{jump.to}
                </span>
              )}
              {jump?.type === 'snake' && (
                <span
                  className={`self-end text-[7px] font-extrabold leading-none ${
                    isNight ? 'text-rose-300' : 'text-rose-600'
                  }`}
                >
                  ↓{jump.to}
                </span>
              )}
              {boardItems?.[cell.cell]?.consumed && (
                <span
                  className="self-end text-[8px] leading-none opacity-80"
                  aria-hidden="true"
                >
                  {boardItems[cell.cell].kind === 'treasure' ? '🪙' : '💥'}
                </span>
              )}
            </div>
          );
        })}
      </div>

      {/* SVG Overlay: Tangga (Ladders), Ular (Snakes), dan Bidak Pemain */}
      <svg
        viewBox="0 0 1000 1000"
        className="pointer-events-none absolute inset-0 z-20 w-full h-full"
        aria-hidden="true"
      >
        {/* Render Tangga (Ladders) */}
        {SNAKES_AND_LADDERS_JUMPS.filter((j) => j.type === 'ladder').map((ladder) => {
          const start = getCellCoord(ladder.from);
          const end = getCellCoord(ladder.to);
          const dx = end.cx - start.cx;
          const dy = end.cy - start.cy;
          const len = Math.hypot(dx, dy) || 1;
          const nx = (-dy / len) * 14;
          const ny = (dx / len) * 14;
          const steps = Math.max(4, Math.floor(len / 55));

          return (
            <g key={`ladder-${ladder.from}-${ladder.to}`} opacity={isNight ? '0.92' : '0.88'}>
              <line
                x1={start.cx + nx}
                y1={start.cy + ny}
                x2={end.cx + nx}
                y2={end.cy + ny}
                stroke={isNight ? '#34D399' : '#0D9488'}
                strokeWidth="7"
                strokeLinecap="round"
              />
              <line
                x1={start.cx - nx}
                y1={start.cy - ny}
                x2={end.cx - nx}
                y2={end.cy - ny}
                stroke={isNight ? '#34D399' : '#0D9488'}
                strokeWidth="7"
                strokeLinecap="round"
              />
              {Array.from({ length: steps - 1 }).map((_, idx) => {
                const t = (idx + 1) / steps;
                const rx = start.cx + dx * t;
                const ry = start.cy + dy * t;
                return (
                  <line
                    key={idx}
                    x1={rx + nx}
                    y1={ry + ny}
                    x2={rx - nx}
                    y2={ry - ny}
                    stroke={isNight ? '#6EE7B7' : '#14B8A6'}
                    strokeWidth="5.5"
                    strokeLinecap="round"
                  />
                );
              })}
            </g>
          );
        })}

        {/* Render Ular (Snakes) */}
        {SNAKES_AND_LADDERS_JUMPS.filter((j) => j.type === 'snake').map((snake) => {
          const head = getCellCoord(snake.from);
          const tail = getCellCoord(snake.to);
          const midX = (head.cx + tail.cx) / 2;
          const midY = (head.cy + tail.cy) / 2;
          const dx = tail.cx - head.cx;
          const dy = tail.cy - head.cy;
          const len = Math.hypot(dx, dy) || 1;
          const perpX = (-dy / len) * 55;
          const perpY = (dx / len) * 55;

          const c1x = (head.cx + midX) / 2 + perpX;
          const c1y = (head.cy + midY) / 2 + perpY;

          const pathD = `M ${head.cx} ${head.cy} Q ${c1x} ${c1y}, ${midX} ${midY} T ${tail.cx} ${tail.cy}`;

          return (
            <g key={`snake-${snake.from}-${snake.to}`} opacity={isNight ? '0.92' : '0.88'}>
              <path
                d={pathD}
                fill="none"
                stroke={isNight ? '#FB7185' : '#E11D48'}
                strokeWidth="12"
                strokeLinecap="round"
              />
              <path
                d={pathD}
                fill="none"
                stroke="#FDA4AF"
                strokeWidth="4.5"
                strokeDasharray="12 14"
                strokeLinecap="round"
              />
              <circle cx={head.cx} cy={head.cy} r="16" fill={isNight ? '#F43F5E' : '#BE123C'} />
              <circle cx={head.cx - 5} cy={head.cy - 4} r="3" fill="#FFFFFF" />
              <circle cx={head.cx + 5} cy={head.cy - 4} r="3" fill="#FFFFFF" />
            </g>
          );
        })}

        {/* Bidak Pemain 1 (Hijau SSM) */}
        <g
          style={{
            transform: `translate(${p1Coord.cx + (sameCell ? -18 : 0)}px, ${p1Coord.cy}px) scale(${
              activeSteppingActor === 'p1' ? 1.15 : 1
            })`,
            transition: `transform ${stepTransitionMs}ms cubic-bezier(0.22, 1, 0.36, 1)`,
          }}
        >
          <circle r="26" fill="#008069" stroke="#FFFFFF" strokeWidth="5" />
          <text
            y="8"
            textAnchor="middle"
            fill="#FFFFFF"
            fontSize="22"
            fontWeight="800"
            fontFamily="sans-serif"
          >
            {p1Label}
          </text>
        </g>

        {/* Bidak Pemain 2 / Bot (Oranye/Amber) */}
        <g
          style={{
            transform: `translate(${p2Coord.cx + (sameCell ? 18 : 0)}px, ${p2Coord.cy}px) scale(${
              activeSteppingActor === 'p2' ? 1.15 : 1
            })`,
            transition: `transform ${stepTransitionMs}ms cubic-bezier(0.22, 1, 0.36, 1)`,
          }}
        >
          <circle r="26" fill="#D97706" stroke="#FFFFFF" strokeWidth="5" />
          <text
            y="8"
            textAnchor="middle"
            fill="#FFFFFF"
            fontSize="22"
            fontWeight="800"
            fontFamily="sans-serif"
          >
            {p2Label}
          </text>
        </g>
      </svg>

      {/* Comical / Cute Treasure & Bomb Pop-Up Animation Overlay */}
      {eventFx && (
        <div
          key={eventFx.key}
          className="pointer-events-none absolute inset-0 z-30 flex items-center justify-center p-4"
        >
          <div
            className={`ssm-funny-pop rounded-2xl px-4 py-3 shadow-xl border-2 text-center max-w-[230px] ${
              eventFx.kind === 'treasure'
                ? 'bg-amber-50/95 border-amber-400 text-amber-950'
                : 'bg-rose-50/95 border-rose-400 text-rose-950'
            }`}
          >
            <div className="text-3xl leading-none animate-bounce mb-1">
              {eventFx.kind === 'treasure' ? '🎁🪙✨' : '💣💥😵‍💫'}
            </div>
            <p className="font-display text-xs font-extrabold">
              {eventFx.kind === 'treasure' ? t.slTreasureFxTitle : t.slBombFxTitle}
            </p>
            <p
              className={`mt-0.5 text-sm font-black tabular-nums ${
                eventFx.kind === 'treasure' ? 'text-[#008069]' : 'text-red-600'
              }`}
            >
              {eventFx.coinsDelta >= 0
                ? `+${eventFx.coinsDelta} 🪙`
                : `${eventFx.coinsDelta} 🪙`}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}

type SoloSlLog =
  | { kind: 'start' }
  | { kind: 'pass'; actor: 'player' | 'bot' }
  | {
      kind: 'move';
      actor: 'player' | 'bot';
      dice: number;
      from: number;
      landed: number;
      bounced: boolean;
      jumpType?: 'ladder' | 'snake';
      finalCell: number;
      bumpedVictim?: 'player' | 'bot' | null;
      hiddenEvents?: number[];
    };

const TURN_PASS_SECONDS = 5;

export const SnakesAndLaddersArena: React.FC<SnakesAndLaddersArenaProps> = ({
  currentUser,
  isSoundEnabled,
  multiGame,
  remainingSoloPlays = DAILY_SL_BOT_LIMIT,
  maxSoloPlays = DAILY_SL_BOT_LIMIT,
  currentCoins = 0,
  entryFee = SL_BOT_ENTRY_FEE,
  onConsumeSoloPlay,
  onExitToLobby,
  onAwardCoins,
  onGameplayActive,
}) => {
  const { t, language } = useTranslation();

  // Dynamic time-of-day + daily background clock
  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 60_000);
    return () => window.clearInterval(id);
  }, []);

  const currentDate = useMemo(() => new Date(nowMs), [nowMs]);
  const timeInfo = useMemo(
    () => getPetTimeOfDayInfo(currentDate, language),
    [currentDate, language]
  );
  const dailyTheme = useMemo(() => getDailySnakesTheme(currentDate), [currentDate]);
  const dailyThemeLabel = language === 'en' ? dailyTheme.nameEn : dailyTheme.nameId;

  // Solo vs Bot state
  const [soloPosPlayer, setSoloPosPlayer] = useState(1);
  const [soloPosBot, setSoloPosBot] = useState(1);
  const soloPosPlayerRef = useRef(soloPosPlayer);
  soloPosPlayerRef.current = soloPosPlayer;
  const soloPosBotRef = useRef(soloPosBot);
  soloPosBotRef.current = soloPosBot;

  const [soloTurn, setSoloTurn] = useState<'player' | 'bot'>('player');
  const [soloWinner, setSoloWinner] = useState<'player' | 'bot' | null>(null);
  const [soloLastDice, setSoloLastDice] = useState<number | null>(null);
  const [soloLogState, setSoloLogState] = useState<SoloSlLog>({ kind: 'start' });

  // Hidden treasure items (5) & hidden bombs (3) for Solo human player only
  const [boardItems, setBoardItems] = useState<Record<number, SnakesBoardHiddenItem>>(() =>
    generateSnakesBoardItems()
  );
  const boardItemsRef = useRef(boardItems);
  boardItemsRef.current = boardItems;
  const [boardEventFx, setBoardEventFx] = useState<SnakesBoardEventFx | null>(null);
  const discoveredItemsCount = useMemo(
    () =>
      Object.values(boardItems).filter(
        (item) => item.kind === 'treasure' && item.consumed
      ).length,
    [boardItems]
  );
  const hitBombsCount = useMemo(
    () =>
      Object.values(boardItems).filter(
        (item) => item.kind === 'bomb' && item.consumed
      ).length,
    [boardItems]
  );

  // Dice roll & step-by-step animation shared state
  const [isRolling, setIsRolling] = useState(false);
  const [rollingFace, setRollingFace] = useState<number | null>(null);
  const [diceLandedHold, setDiceLandedHold] = useState(false);
  const [isAnimatingMove, setIsAnimatingMove] = useState(false);
  const [activeSteppingActor, setActiveSteppingActor] = useState<'p1' | 'p2' | null>(null);
  const [stepTransitionMs, setStepTransitionMs] = useState(190);
  const [submittingMulti, setSubmittingMulti] = useState(false);

  // Visual positions for multiplayer step-by-step playback
  const [multiVisualPos1, setMultiVisualPos1] = useState<number>(multiGame?.slPos1 ?? 1);
  const [multiVisualPos2, setMultiVisualPos2] = useState<number>(multiGame?.slPos2 ?? 1);
  const [multiVisualDice, setMultiVisualDice] = useState<number | null>(
    multiGame?.slLastDice ?? null
  );

  const soloAwardedRef = useRef(false);
  const multiAwardedSeqRef = useRef<string | null>(null);
  const prevMultiSeqRef = useRef<number | null>(null);
  const prevMultiPositionsRef = useRef<{ pos1: number; pos2: number }>({
    pos1: multiGame?.slPos1 ?? 1,
    pos2: multiGame?.slPos2 ?? 1,
  });
  const localAnimatedSeqRef = useRef<number | null>(null);
  const isSoundEnabledRef = useRef(isSoundEnabled);
  isSoundEnabledRef.current = isSoundEnabled;
  const onAwardCoinsRef = useRef(onAwardCoins);
  onAwardCoinsRef.current = onAwardCoins;
  const onGameplayActiveRef = useRef(onGameplayActive);
  onGameplayActiveRef.current = onGameplayActive;
  const reportedGameplayRef = useRef(false);
  const reportGameplayActiveOnce = () => {
    if (reportedGameplayRef.current) return;
    reportedGameplayRef.current = true;
    onGameplayActiveRef.current?.();
  };
  const multiGameRef = useRef(multiGame);
  multiGameRef.current = multiGame;

  // Clean timer tracking & cancellation session
  const animSessionRef = useRef(0);
  const timeoutsRef = useRef<number[]>([]);

  const clearAllAnimations = () => {
    animSessionRef.current += 1;
    timeoutsRef.current.forEach((id) => window.clearTimeout(id));
    timeoutsRef.current = [];
  };

  const waitStep = (ms: number, session: number): Promise<boolean> => {
    return new Promise((resolve) => {
      if (animSessionRef.current !== session) {
        resolve(false);
        return;
      }
      const id = window.setTimeout(() => {
        timeoutsRef.current = timeoutsRef.current.filter((tId) => tId !== id);
        resolve(animSessionRef.current === session);
      }, ms);
      timeoutsRef.current.push(id);
    });
  };

  useEffect(() => {
    return () => {
      clearAllAnimations();
    };
  }, []);

  // Multi-step dice roll visual + hold pause before movement
  const runDiceRollWithHold = async (
    finalDice: number,
    soundTone: 'moveX' | 'moveO',
    onSetFinalDice: (dice: number) => void,
    session: number
  ): Promise<boolean> => {
    setIsRolling(true);
    setDiceLandedHold(false);
    if (isSoundEnabledRef.current) playGameTone(soundTone);

    let lastPreview = finalDice;
    for (let i = 0; i < 7; i++) {
      let nextFace = ((lastPreview % 6) + 1 + Math.floor(Math.random() * 4)) % 6 + 1;
      if (nextFace === lastPreview) nextFace = (lastPreview % 6) + 1;
      lastPreview = nextFace;
      setRollingFace(nextFace);
      if (!(await waitStep(95, session))) return false;
    }

    setRollingFace(null);
    onSetFinalDice(finalDice);
    setIsRolling(false);
    setDiceLandedHold(true);
    if (isSoundEnabledRef.current) playGameTone('move');

    // Clear pause on stopped dice face so user clearly sees the rolled number
    if (!(await waitStep(520, session))) return false;
    setDiceLandedHold(false);
    return true;
  };

  // Check & trigger hidden item / bomb for Solo human player (single-use per game)
  const triggerHiddenItemIfAny = async (
    cell: number,
    session: number,
    collectedEvents: number[]
  ): Promise<boolean> => {
    const item = boardItemsRef.current[cell];
    if (!item || item.consumed) return true;

    const updated = {
      ...boardItemsRef.current,
      [cell]: { ...item, consumed: true },
    };
    boardItemsRef.current = updated;
    setBoardItems(updated);

    collectedEvents.push(item.coinsDelta);
    setBoardEventFx({
      kind: item.kind,
      coinsDelta: item.coinsDelta,
      cell,
      key: Date.now() + cell,
    });

    if (isSoundEnabledRef.current) {
      if (item.kind === 'treasure') {
        playGameTone('claim');
      } else {
        playGameTone('mismatch');
      }
    }
    onAwardCoinsRef.current(item.coinsDelta);

    const ok = await waitStep(950, session);
    setBoardEventFx(null);
    return ok;
  };

  // Step-by-step cell hopping -> optional ladder/snake slide -> optional kick opponent back to 1
  const runStepByStepMove = async ({
    actorSide,
    steps,
    jump,
    finalCell,
    otherPos,
    setActorPos,
    setOtherPos,
    session,
    onLandedCell,
    onJumpedCell,
  }: {
    actorSide: 'p1' | 'p2';
    steps: number[];
    jump: { from: number; to: number; type: 'ladder' | 'snake' } | null;
    finalCell: number;
    otherPos: number;
    setActorPos: React.Dispatch<React.SetStateAction<number>>;
    setOtherPos: React.Dispatch<React.SetStateAction<number>>;
    session: number;
    onLandedCell?: (cell: number) => Promise<boolean>;
    onJumpedCell?: (cell: number) => Promise<boolean>;
  }): Promise<{ completed: boolean; bumped: boolean }> => {
    setIsAnimatingMove(true);
    setActiveSteppingActor(actorSide);
    setStepTransitionMs(185);

    for (const stepCell of steps) {
      setActorPos(stepCell);
      if (isSoundEnabledRef.current) playGameTone('move');
      if (!(await waitStep(210, session))) {
        return { completed: false, bumped: false };
      }
    }

    const landedCell = steps[steps.length - 1];
    if (onLandedCell && landedCell !== undefined) {
      if (!(await onLandedCell(landedCell))) {
        return { completed: false, bumped: false };
      }
    }

    if (jump) {
      if (!(await waitStep(220, session))) {
        return { completed: false, bumped: false };
      }
      setStepTransitionMs(420);
      if (isSoundEnabledRef.current) {
        playGameTone(jump.type === 'ladder' ? 'match' : 'mismatch');
      }
      setActorPos(finalCell);
      if (!(await waitStep(440, session))) {
        return { completed: false, bumped: false };
      }
      if (onJumpedCell && finalCell !== landedCell) {
        if (!(await onJumpedCell(finalCell))) {
          return { completed: false, bumped: false };
        }
      }
    } else {
      if (!(await waitStep(170, session))) {
        return { completed: false, bumped: false };
      }
    }

    const bumped = finalCell > 1 && finalCell < 100 && finalCell === otherPos;
    if (bumped) {
      setStepTransitionMs(360);
      if (isSoundEnabledRef.current) playGameTone('mismatch');
      setOtherPos(1);
      if (!(await waitStep(320, session))) {
        return { completed: false, bumped: false };
      }
    }

    setActiveSteppingActor(null);
    setStepTransitionMs(190);
    setIsAnimatingMove(false);
    return { completed: true, bumped };
  };

  const soloLogText = useMemo(() => {
    if (soloLogState.kind === 'start') {
      return t.slStartHint;
    }
    if (soloLogState.kind === 'pass') {
      const passTemplate =
        t.slSoloPassLog ??
        (language === 'id'
          ? 'Waktu habis ({sec}d)! Giliran langsung lanjut ke Bot untuk melempar dadu.'
          : 'Time up ({sec}s)! Turn passed straight to Bot to roll the dice.');
      return passTemplate.replace('{sec}', String(TURN_PASS_SECONDS));
    }
    const actorName = soloLogState.actor === 'player' ? t.youLabel : 'Bot';
    const victimName = soloLogState.bumpedVictim === 'bot' ? 'Bot' : t.youLabel;
    const rolledTpl =
      t.slRolledDice ?? '{actor} rolled {dice} ({from} → {landed})';
    let desc = rolledTpl
      .replace('{actor}', actorName)
      .replace('{dice}', String(soloLogState.dice))
      .replace('{from}', String(soloLogState.from))
      .replace('{landed}', String(soloLogState.landed));
    if (soloLogState.bounced) {
      desc += (t.slBouncedTo ?? ' (bounced to {n})').replace(
        '{n}',
        String(soloLogState.landed)
      );
    }
    if (soloLogState.jumpType === 'ladder') {
      desc += (t.slClimbedLadder ?? ' → Ladder ↑{n}').replace(
        '{n}',
        String(soloLogState.finalCell)
      );
    } else if (soloLogState.jumpType === 'snake') {
      desc += (t.slBittenSnake ?? ' → Snake ↓{n}').replace(
        '{n}',
        String(soloLogState.finalCell)
      );
    }
    if (soloLogState.hiddenEvents && soloLogState.hiddenEvents.length > 0) {
      for (const delta of soloLogState.hiddenEvents) {
        desc +=
          delta >= 0
            ? (t.slTreasureFoundLog ?? ' · Treasure +{coins}').replace(
                '{coins}',
                String(delta)
              )
            : (t.slBombHitLog ?? ' · Bomb {coins}').replace(
                '{coins}',
                String(delta)
              );
      }
    }
    if (soloLogState.bumpedVictim) {
      desc += (t.slBumpedOther ?? ' · Bumped {victim} back to 1!').replace(
        '{victim}',
        victimName
      );
    }
    return desc;
  }, [soloLogState, t, language]);

  // Reset solo state for rematch (respects 10x/day limit & 10-coin entry fee)
  const resetSoloMatch = () => {
    if (onConsumeSoloPlay && !onConsumeSoloPlay()) {
      return;
    }
    clearAllAnimations();
    unlockGameAudio();
    const freshItems = generateSnakesBoardItems();
    boardItemsRef.current = freshItems;
    setBoardItems(freshItems);
    setBoardEventFx(null);
    setSoloPosPlayer(1);
    setSoloPosBot(1);
    setSoloTurn('player');
    setSoloWinner(null);
    setSoloLastDice(null);
    setRollingFace(null);
    setDiceLandedHold(false);
    setSoloLogState({ kind: 'start' });
    setIsRolling(false);
    setIsAnimatingMove(false);
    setActiveSteppingActor(null);
    soloAwardedRef.current = false;
    reportedGameplayRef.current = false;
  };

  // Bot automatic turn in Solo mode (with roll cycle, landed hold, step-by-step & bump rule)
  useEffect(() => {
    if (multiGame) return;
    if (soloWinner !== null || soloTurn !== 'bot' || isRolling || isAnimatingMove) return;

    const session = ++animSessionRef.current;
    void (async () => {
      if (!(await waitStep(520, session))) return;
      const dice = rollDiceValue();
      const rolledOk = await runDiceRollWithHold(dice, 'moveO', setSoloLastDice, session);
      if (!rolledOk) return;

      const prevBot = soloPosBotRef.current;
      const playerPos = soloPosPlayerRef.current;
      const res = computeSnakesAndLaddersMove(prevBot, dice);

      const moveOutcome = await runStepByStepMove({
        actorSide: 'p2',
        steps: res.steps,
        jump: res.jump,
        finalCell: res.finalCell,
        otherPos: playerPos,
        setActorPos: setSoloPosBot,
        setOtherPos: setSoloPosPlayer,
        session,
      });
      if (!moveOutcome.completed) return;

      setSoloLogState({
        kind: 'move',
        actor: 'bot',
        dice,
        from: prevBot,
        landed: res.landedCell,
        bounced: res.bounced,
        jumpType: res.jump?.type,
        finalCell: res.finalCell,
        bumpedVictim: moveOutcome.bumped ? 'player' : null,
      });

      if (res.won) {
        setSoloWinner('bot');
        if (isSoundEnabledRef.current) playGameTone('lose');
      } else {
        setSoloTurn('player');
      }
    })();

    return () => {
      clearAllAnimations();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [multiGame, soloWinner, soloTurn]);

  // Multiplayer SFX, Step-by-Step Remote Playback & Reward observer
  useEffect(() => {
    if (!multiGame || multiGame.gameType !== 'snakesladders') {
      prevMultiSeqRef.current = null;
      multiAwardedSeqRef.current = null;
      localAnimatedSeqRef.current = null;
      return;
    }

    const pos1 = multiGame.slPos1 ?? 1;
    const pos2 = multiGame.slPos2 ?? 1;
    const seq = multiGame.slMoveSeq ?? 0;

    if (prevMultiSeqRef.current === null || seq === 0) {
      if (prevMultiSeqRef.current !== null && seq === 0) {
        clearAllAnimations();
        setIsRolling(false);
        setDiceLandedHold(false);
        setIsAnimatingMove(false);
        setActiveSteppingActor(null);
      }
      prevMultiSeqRef.current = seq;
      prevMultiPositionsRef.current = { pos1, pos2 };
      setMultiVisualPos1(pos1);
      setMultiVisualPos2(pos2);
      setMultiVisualDice(multiGame.slLastDice ?? null);
    } else if (seq > prevMultiSeqRef.current) {
      const prevPositions = prevMultiPositionsRef.current;
      prevMultiSeqRef.current = seq;
      prevMultiPositionsRef.current = { pos1, pos2 };

      if (localAnimatedSeqRef.current === seq) {
        localAnimatedSeqRef.current = null;
        setMultiVisualPos1(pos1);
        setMultiVisualPos2(pos2);
        if (multiGame.slLastDice && multiGame.slLastDice > 0) {
          setMultiVisualDice(multiGame.slLastDice);
        }
      } else if (!multiGame.slLastDice || multiGame.slLastDice <= 0) {
        // Turn-pass timeout from opponent: sync positions immediately without rolling/moving
        setMultiVisualPos1(pos1);
        setMultiVisualPos2(pos2);
      } else {
        const rollerIsP1 = multiGame.slLastRollerUid === multiGame.fromUid;
        const startPos = rollerIsP1 ? prevPositions.pos1 : prevPositions.pos2;
        const otherPrevPos = rollerIsP1 ? prevPositions.pos2 : prevPositions.pos1;
        const remoteDice = multiGame.slLastDice;
        const res = computeSnakesAndLaddersMove(startPos, remoteDice);
        const session = ++animSessionRef.current;

        void (async () => {
          const rolledOk = await runDiceRollWithHold(
            remoteDice,
            rollerIsP1 ? 'moveX' : 'moveO',
            setMultiVisualDice,
            session
          );
          if (!rolledOk) return;
          const moveOutcome = await runStepByStepMove({
            actorSide: rollerIsP1 ? 'p1' : 'p2',
            steps: res.steps,
            jump: res.jump,
            finalCell: res.finalCell,
            otherPos: otherPrevPos,
            setActorPos: rollerIsP1 ? setMultiVisualPos1 : setMultiVisualPos2,
            setOtherPos: rollerIsP1 ? setMultiVisualPos2 : setMultiVisualPos1,
            session,
          });
          if (!moveOutcome.completed) return;
          setMultiVisualPos1(pos1);
          setMultiVisualPos2(pos2);
        })();
      }
    }

    if (multiGame.winner && multiGame.status !== 'finished') {
      if ((multiGame.slMoveSeq ?? 0) > 0) {
        reportGameplayActiveOnce();
      }
      const awardKey = `${multiGame.id}:${seq}:${multiGame.winner}`;
      if (multiAwardedSeqRef.current !== awardKey) {
        multiAwardedSeqRef.current = awardKey;
        if (multiGame.winner === currentUser.uid) {
          if (isSoundEnabledRef.current) playGameTone('win');
          onAwardCoins(30);
        } else {
          if (isSoundEnabledRef.current) playGameTone('lose');
        }
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [multiGame, currentUser.uid, onAwardCoins]);

  // 5-second idle turn pass timer (Solo & Multiplayer)
  const [passCountdownSec, setPassCountdownSec] = useState<number>(TURN_PASS_SECONDS);
  const passingMultiRef = useRef(false);

  const handleSoloPassTurn = () => {
    if (
      multiGame ||
      soloWinner !== null ||
      soloTurn !== 'player' ||
      isRolling ||
      isAnimatingMove ||
      diceLandedHold ||
      Boolean(boardEventFx)
    ) {
      return;
    }

    clearAllAnimations();
    setSoloLogState({ kind: 'pass', actor: 'player' });
    setSoloTurn('bot');
  };

  const handleMultiPassTurn = async () => {
    const activeGame = multiGameRef.current;
    if (!activeGame || activeGame.gameType !== 'snakesladders') return;
    if (
      activeGame.status !== 'playing' ||
      activeGame.winner !== null ||
      activeGame.turn !== currentUser.uid ||
      isRolling ||
      isAnimatingMove ||
      diceLandedHold ||
      submittingMulti ||
      passingMultiRef.current
    ) {
      return;
    }

    const isPlayer1 = activeGame.fromUid === currentUser.uid;
    const pos1 = activeGame.slPos1 ?? 1;
    const pos2 = activeGame.slPos2 ?? 1;
    const opponentUid = isPlayer1 ? activeGame.toUid : activeGame.fromUid;
    const myName = (isPlayer1 ? activeGame.fromName : activeGame.toName) || 'Player';
    const nextSeq = (activeGame.slMoveSeq ?? 0) + 1;
    const multiPassTemplate =
      t.slMultiPassLog ??
      (language === 'id'
        ? '{actor} melewati giliran karena batas waktu {sec}d habis.'
        : '{actor} passed the turn after {sec}s timeout.');

    passingMultiRef.current = true;
    localAnimatedSeqRef.current = nextSeq;
    setSubmittingMulti(true);
    try {
      await submitSnakesAndLaddersMove(activeGame.id, {
        slPos1: pos1,
        slPos2: pos2,
        slLastDice: 0,
        slLastRollerUid: currentUser.uid,
        slMoveSeq: nextSeq,
        slLog: multiPassTemplate
          .replace('{actor}', myName)
          .replace('{sec}', String(TURN_PASS_SECONDS)),
        turn: opponentUid,
        winner: null,
      });
    } finally {
      setSubmittingMulti(false);
      passingMultiRef.current = false;
    }
  };

  const passTimeoutActionRef = useRef<() => void>(() => {});
  passTimeoutActionRef.current = () => {
    if (multiGameRef.current) {
      void handleMultiPassTurn();
    } else {
      handleSoloPassTurn();
    }
  };

  const isHumanTurnIdleReady = multiGame
    ? multiGame.gameType === 'snakesladders' &&
      multiGame.status === 'playing' &&
      multiGame.winner === null &&
      multiGame.turn === currentUser.uid &&
      !isRolling &&
      !isAnimatingMove &&
      !diceLandedHold &&
      !submittingMulti
    : soloWinner === null &&
      soloTurn === 'player' &&
      !isRolling &&
      !isAnimatingMove &&
      !diceLandedHold &&
      !boardEventFx;

  useEffect(() => {
    if (!isHumanTurnIdleReady) {
      setPassCountdownSec(TURN_PASS_SECONDS);
      return;
    }

    const deadlineMs = Date.now() + TURN_PASS_SECONDS * 1000;
    setPassCountdownSec(TURN_PASS_SECONDS);

    const intervalId = window.setInterval(() => {
      const remainingMs = Math.max(0, deadlineMs - Date.now());
      const secLeft = Math.ceil(remainingMs / 1000);
      setPassCountdownSec(secLeft);

      if (remainingMs <= 0) {
        window.clearInterval(intervalId);
        passTimeoutActionRef.current();
      }
    }, 150);

    return () => window.clearInterval(intervalId);
  }, [
    isHumanTurnIdleReady,
    multiGame?.id,
    multiGame?.slMoveSeq,
    multiGame?.turn,
    soloTurn,
    soloWinner,
  ]);

  // Handle Player Roll (Solo Mode)
  const handleSoloRoll = () => {
    if (
      multiGame ||
      soloWinner !== null ||
      soloTurn !== 'player' ||
      isRolling ||
      isAnimatingMove
    ) {
      return;
    }

    unlockGameAudio();
    if (isSoundEnabled) {
      startGameBgm();
    }
    reportGameplayActiveOnce();

    const session = ++animSessionRef.current;
    const startPlayer = soloPosPlayerRef.current;
    const currentBot = soloPosBotRef.current;
    const dice = rollDiceValue();
    const collectedHiddenEvents: number[] = [];

    void (async () => {
      const rolledOk = await runDiceRollWithHold(dice, 'moveX', setSoloLastDice, session);
      if (!rolledOk) return;

      const res = computeSnakesAndLaddersMove(startPlayer, dice);
      const moveOutcome = await runStepByStepMove({
        actorSide: 'p1',
        steps: res.steps,
        jump: res.jump,
        finalCell: res.finalCell,
        otherPos: currentBot,
        setActorPos: setSoloPosPlayer,
        setOtherPos: setSoloPosBot,
        session,
        onLandedCell: (cell) =>
          triggerHiddenItemIfAny(cell, session, collectedHiddenEvents),
        onJumpedCell: (cell) =>
          triggerHiddenItemIfAny(cell, session, collectedHiddenEvents),
      });
      if (!moveOutcome.completed) return;

      setSoloLogState({
        kind: 'move',
        actor: 'player',
        dice,
        from: startPlayer,
        landed: res.landedCell,
        bounced: res.bounced,
        jumpType: res.jump?.type,
        finalCell: res.finalCell,
        bumpedVictim: moveOutcome.bumped ? 'bot' : null,
        hiddenEvents: collectedHiddenEvents,
      });

      if (res.won) {
        setSoloWinner('player');
        if (isSoundEnabledRef.current) playGameTone('win');
        if (!soloAwardedRef.current) {
          soloAwardedRef.current = true;
          onAwardCoinsRef.current(SL_BOT_WIN_REWARD);
        }
      } else {
        setSoloTurn('bot');
      }
    })();
  };

  // Handle Player Roll (Multiplayer Online Friend Mode)
  const handleMultiRoll = async () => {
    if (!multiGame || multiGame.gameType !== 'snakesladders') return;
    if (
      multiGame.status !== 'playing' ||
      multiGame.winner !== null ||
      multiGame.turn !== currentUser.uid ||
      isRolling ||
      isAnimatingMove ||
      submittingMulti
    ) {
      return;
    }

    unlockGameAudio();
    if (isSoundEnabled) {
      startGameBgm();
    }
    reportGameplayActiveOnce();

    const session = ++animSessionRef.current;
    const isPlayer1 = multiGame.fromUid === currentUser.uid;
    const currentPos = isPlayer1 ? multiGame.slPos1 ?? 1 : multiGame.slPos2 ?? 1;
    const otherPos = isPlayer1 ? multiGame.slPos2 ?? 1 : multiGame.slPos1 ?? 1;
    const opponentUid = isPlayer1 ? multiGame.toUid : multiGame.fromUid;
    const myName = isPlayer1 ? multiGame.fromName : multiGame.toName;
    const opponentName = isPlayer1 ? multiGame.toName : multiGame.fromName;

    const dice = rollDiceValue();
    const rolledOk = await runDiceRollWithHold(
      dice,
      isPlayer1 ? 'moveX' : 'moveO',
      setMultiVisualDice,
      session
    );
    if (!rolledOk) return;

    const res = computeSnakesAndLaddersMove(currentPos, dice);
    const moveOutcome = await runStepByStepMove({
      actorSide: isPlayer1 ? 'p1' : 'p2',
      steps: res.steps,
      jump: res.jump,
      finalCell: res.finalCell,
      otherPos,
      setActorPos: isPlayer1 ? setMultiVisualPos1 : setMultiVisualPos2,
      setOtherPos: isPlayer1 ? setMultiVisualPos2 : setMultiVisualPos1,
      session,
    });
    if (!moveOutcome.completed) return;

    const nextPos1 = isPlayer1
      ? res.finalCell
      : moveOutcome.bumped
        ? 1
        : otherPos;
    const nextPos2 = isPlayer1
      ? moveOutcome.bumped
        ? 1
        : otherPos
      : res.finalCell;

    let desc = (t.slRolledDice ?? '{actor} rolled {dice} ({from} → {landed})')
      .replace('{actor}', myName || 'Player')
      .replace('{dice}', String(dice))
      .replace('{from}', String(currentPos))
      .replace('{landed}', String(res.landedCell));
    if (res.bounced) {
      desc += (t.slBouncedTo ?? ' (bounced to {n})').replace(
        '{n}',
        String(res.landedCell)
      );
    }
    if (res.jump?.type === 'ladder') {
      desc += (t.slClimbedLadder ?? ' → Ladder ↑{n}').replace(
        '{n}',
        String(res.finalCell)
      );
    } else if (res.jump?.type === 'snake') {
      desc += (t.slBittenSnake ?? ' → Snake ↓{n}').replace(
        '{n}',
        String(res.finalCell)
      );
    }
    if (moveOutcome.bumped) {
      desc += (t.slBumpedOther ?? ' · Bumped {victim} back to 1!').replace(
        '{victim}',
        opponentName || 'Opponent'
      );
    }

    const nextSeq = (multiGame.slMoveSeq ?? 0) + 1;
    localAnimatedSeqRef.current = nextSeq;
    setSubmittingMulti(true);
    try {
      await submitSnakesAndLaddersMove(multiGame.id, {
        slPos1: nextPos1,
        slPos2: nextPos2,
        slLastDice: dice,
        slLastRollerUid: currentUser.uid,
        slMoveSeq: nextSeq,
        slLog: desc,
        turn: res.won ? currentUser.uid : opponentUid,
        winner: res.won ? currentUser.uid : null,
      });
    } finally {
      setSubmittingMulti(false);
    }
  };

  const handleMultiRematch = async () => {
    if (!multiGame || submittingMulti) return;
    clearAllAnimations();
    unlockGameAudio();
    setSubmittingMulti(true);
    try {
      const nextStarter =
        multiGame.winner === multiGame.fromUid ? multiGame.toUid : multiGame.fromUid;
      await rematchSnakesAndLaddersGame(multiGame.id, nextStarter);
    } finally {
      setSubmittingMulti(false);
    }
  };

  const handleMultiExit = async () => {
    clearAllAnimations();
    if (!multiGame) {
      onExitToLobby();
      return;
    }
    setSubmittingMulti(true);
    try {
      if (multiGame.status === 'playing') {
        await finishGameInvite(multiGame.id);
      }
      onExitToLobby();
    } finally {
      setSubmittingMulti(false);
    }
  };

  // RENDER MULTIPLAYER ARENA
  if (multiGame) {
    const isPlayer1 = multiGame.fromUid === currentUser.uid;
    const pos1 = multiVisualPos1;
    const pos2 = multiVisualPos2;
    const opponentName = isPlayer1 ? multiGame.toName : multiGame.fromName;
    const isFinishedByExit = multiGame.status === 'finished';
    const isBusyAnimating = isRolling || diceLandedHold || isAnimatingMove;
    const isMyTurn =
      multiGame.status === 'playing' &&
      !multiGame.winner &&
      multiGame.turn === currentUser.uid;

    let statusHeadline = '';
    if (isFinishedByExit) {
      statusHeadline = t.gameOpponentLeft.replace('{name}', opponentName);
    } else if (multiGame.winner === currentUser.uid) {
      statusHeadline = t.slMultiYouWon;
    } else if (multiGame.winner) {
      statusHeadline = t.gameOpponentWon.replace('{name}', opponentName);
    } else if (isAnimatingMove) {
      statusHeadline = t.slSteppingStatus;
    } else if (isMyTurn) {
      statusHeadline = t.slYourTurnRoll;
    } else {
      statusHeadline = t.slWaitingRoll.replace('{name}', opponentName);
    }

    return (
      <div className="p-4 sm:p-5 space-y-3 max-h-[84vh] overflow-y-auto ssm-scroll">
        {/* Players Score Strip */}
        <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2 bg-[#F8FAFB] border border-[#E6ECE9] rounded-xl p-2.5">
          <div
            className={`flex items-center gap-2 min-w-0 rounded-lg p-1.5 ${
              !multiGame.winner && !isFinishedByExit && multiGame.turn === multiGame.fromUid
                ? 'bg-white shadow-2xs ring-1 ring-[#008069]/35'
                : ''
            }`}
          >
            <Avatar
              name={multiGame.fromName}
              color="#008069"
              photoURL={multiGame.fromPhotoURL}
              size="sm"
            />
            <div className="min-w-0">
              <p className="text-xs font-bold text-[#111B21] truncate">
                {isPlayer1 ? t.youLabel : multiGame.fromName}
              </p>
              <p className="text-[11px] font-semibold text-[#008069] tabular-nums">
                {t.slCellLabel.replace('{n}', String(pos1))}
              </p>
            </div>
          </div>

          <span className="text-[11px] font-bold text-[#667781]">VS</span>

          <div
            className={`flex items-center justify-end gap-2 min-w-0 rounded-lg p-1.5 ${
              !multiGame.winner && !isFinishedByExit && multiGame.turn === multiGame.toUid
                ? 'bg-white shadow-2xs ring-1 ring-[#D97706]/40'
                : ''
            }`}
          >
            <div className="min-w-0 text-right">
              <p className="text-xs font-bold text-[#111B21] truncate">
                {!isPlayer1 ? t.youLabel : multiGame.toName}
              </p>
              <p className="text-[11px] font-semibold text-[#D97706] tabular-nums">
                {t.slCellLabel.replace('{n}', String(pos2))}
              </p>
            </div>
            <Avatar
              name={multiGame.toName}
              color="#D97706"
              photoURL={multiGame.toPhotoURL}
              size="sm"
            />
          </div>
        </div>

        {/* Turn / Status Strip + Quiet Scene Subtitle */}
        <div className="space-y-1.5">
          <div
            className={`rounded-xl px-3.5 py-2 text-center text-xs sm:text-sm font-semibold border ${
              isFinishedByExit
                ? 'bg-[#F0F2F5] border-[#D1D7DB] text-[#54656F]'
                : multiGame.winner === currentUser.uid
                  ? 'bg-[#D9FDD3] border-[#008069]/30 text-[#005C4B]'
                  : multiGame.winner
                    ? 'bg-red-50 border-red-200 text-red-700'
                    : isMyTurn
                      ? 'bg-[#E7F8F2] border-[#008069]/25 text-[#008069]'
                      : 'bg-[#F8FAFB] border-[#E6ECE9] text-[#54656F]'
            }`}
          >
            <span>{statusHeadline}</span>
            {isHumanTurnIdleReady && (
              <span
                className={`ml-2 inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-bold tabular-nums ${
                  passCountdownSec <= 2
                    ? 'bg-red-100 text-red-700 animate-pulse'
                    : 'bg-amber-100 text-amber-800'
                }`}
              >
                {passCountdownSec}s
              </span>
            )}
          </div>
          <p className="text-[11px] font-medium text-[#54656F] text-center">
            {timeInfo.badgeText} <span aria-hidden="true">·</span> {dailyThemeLabel}
          </p>
        </div>

        {/* 100-Cell Board */}
        <SnakesAndLaddersBoardSvg
          pos1={pos1}
          pos2={pos2}
          p1Label="P1"
          p2Label="P2"
          activeSteppingActor={activeSteppingActor}
          stepTransitionMs={stepTransitionMs}
          timeOfDay={timeInfo.id}
          dailyTheme={dailyTheme}
        />

        {/* Last Move Log */}
        <p className="text-center text-xs text-[#54656F] bg-[#F8FAFB] border border-[#E6ECE9] rounded-xl px-3 py-2">
          {multiGame.slLog || t.slMultiStartHint}
        </p>

        {/* Dice & Action Controls */}
        {!multiGame.winner && !isFinishedByExit ? (
          <div className="flex items-center justify-between gap-3 bg-[#F8FAFB] border border-[#E6ECE9] rounded-xl p-3">
            <DiceFace
              value={rollingFace ?? multiVisualDice}
              rolling={isRolling}
              landedHold={diceLandedHold}
            />
            <button
              type="button"
              disabled={!isMyTurn || isBusyAnimating || submittingMulti}
              onClick={() => void handleMultiRoll()}
              className="flex-1 py-3 px-4 rounded-xl bg-[#008069] hover:bg-[#006B57] disabled:bg-[#E6ECE9] disabled:text-[#667781] text-white text-xs sm:text-sm font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:cursor-not-allowed whitespace-nowrap"
            >
              <Dices className="w-4 h-4 shrink-0" />
              <span>
                {isRolling
                  ? t.slRollingDice
                  : isAnimatingMove
                    ? t.slSteppingStatus
                    : isMyTurn
                      ? t.diceRoll
                      : t.gameOpponentTurn.replace('{name}', opponentName)}
              </span>
            </button>
            <button
              type="button"
              onClick={() => void handleMultiExit()}
              disabled={submittingMulti}
              className="py-3 px-3 rounded-xl border border-[#D1D7DB] bg-white hover:bg-[#F0F2F5] text-xs font-semibold text-[#54656F] cursor-pointer whitespace-nowrap"
            >
              {t.exit}
            </button>
          </div>
        ) : (
          <div className="flex items-center justify-center gap-3">
            {multiGame.winner && !isFinishedByExit && (
              <button
                type="button"
                onClick={() => void handleMultiRematch()}
                disabled={submittingMulti}
                className="flex-1 py-2.5 px-4 rounded-xl bg-[#008069] hover:bg-[#006B57] disabled:opacity-60 text-white text-xs sm:text-sm font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
              >
                <RotateCcw className="w-4 h-4 shrink-0" />
                <span>{t.rematch}</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => void handleMultiExit()}
              disabled={submittingMulti}
              className={`${
                multiGame.winner && !isFinishedByExit ? 'flex-1' : 'w-full'
              } py-2.5 px-4 rounded-xl border border-[#D1D7DB] bg-white hover:bg-[#F0F2F5] text-[#111B21] text-xs sm:text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap`}
            >
              {isFinishedByExit ? t.backToLobby : t.exit}
            </button>
          </div>
        )}
      </div>
    );
  }

  const isBusySolo = isRolling || diceLandedHold || isAnimatingMove || Boolean(boardEventFx);

  // RENDER SOLO VS BOT ARENA
  return (
    <div className="p-4 sm:p-5 space-y-3 max-h-[84vh] overflow-y-auto ssm-scroll">
      {/* Top Bar */}
      <div className="flex items-center justify-between gap-2 bg-[#F8FAFB] border border-[#E6ECE9] rounded-xl px-3.5 py-2">
        <button
          type="button"
          onClick={() => {
            clearAllAnimations();
            onExitToLobby();
          }}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#54656F] hover:text-[#111B21] cursor-pointer whitespace-nowrap min-h-[34px]"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>{t.lobbyTitle}</span>
        </button>

        <div className="flex items-center gap-2.5 text-xs font-semibold tabular-nums">
          <span className="text-[#008069]">{t.slYouPos.replace('{n}', String(soloPosPlayer))}</span>
          <span className="text-[#8696A0]">·</span>
          <span className="text-[#D97706] inline-flex items-center gap-1">
            <Bot className="w-3.5 h-3.5" /> {t.slBotPos.replace('{n}', String(soloPosBot))}
          </span>
        </div>
      </div>

      {/* Status Banner + Quiet Scene Metadata */}
      <div className="space-y-1.5">
        <div
          className={`rounded-xl px-3.5 py-2 text-center text-xs sm:text-sm font-semibold border ${
            soloWinner === 'player'
              ? 'bg-[#D9FDD3] border-[#008069]/30 text-[#005C4B]'
              : soloWinner === 'bot'
                ? 'bg-red-50 border-red-200 text-red-700'
                : isAnimatingMove
                  ? 'bg-[#E7F8F2] border-[#008069]/25 text-[#008069]'
                  : soloTurn === 'player'
                    ? 'bg-[#E7F8F2] border-[#008069]/25 text-[#008069]'
                    : 'bg-[#F8FAFB] border-[#E6ECE9] text-[#54656F]'
          }`}
        >
          {soloWinner === 'player'
            ? t.slSoloWon
            : soloWinner === 'bot'
              ? t.slSoloBotWon
              : isAnimatingMove
                ? t.slSteppingStatus
                : soloTurn === 'player'
                  ? t.slYourTurnP1
                  : t.slBotTurnBanner}
          {isHumanTurnIdleReady && (
            <span
              className={`ml-2 inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-bold tabular-nums ${
                passCountdownSec <= 2
                  ? 'bg-red-100 text-red-700 animate-pulse'
                  : 'bg-amber-100 text-amber-800'
              }`}
            >
              {passCountdownSec}s
            </span>
          )}
        </div>
        <p className="text-[11px] font-medium text-[#54656F] text-center tabular-nums">
          {timeInfo.badgeText} <span aria-hidden="true">·</span> {dailyThemeLabel}{' '}
          <span aria-hidden="true">·</span>{' '}
          {t.slDailyBotQuota
            .replace('{remaining}', String(remainingSoloPlays))
            .replace('{max}', String(maxSoloPlays))}
        </p>
        <p className="text-[11px] font-semibold text-[#3B4A54] text-center tabular-nums">
          {t.slHiddenProgressLabel
            .replace('{items}', String(discoveredItemsCount))
            .replace('{bombs}', String(hitBombsCount))
            .replace('{coins}', String(currentCoins))}
        </p>
      </div>

      {/* 100-Cell Board */}
      <SnakesAndLaddersBoardSvg
        pos1={soloPosPlayer}
        pos2={soloPosBot}
        p1Label="P1"
        p2Label="BOT"
        activeSteppingActor={activeSteppingActor}
        stepTransitionMs={stepTransitionMs}
        timeOfDay={timeInfo.id}
        dailyTheme={dailyTheme}
        boardItems={boardItems}
        eventFx={boardEventFx}
      />

      {/* Action Log */}
      <p className="text-center text-xs text-[#54656F] bg-[#F8FAFB] border border-[#E6ECE9] rounded-xl px-3 py-2">
        {soloLogText}
      </p>

      {/* Dice & Controls */}
      {soloWinner === null ? (
        <div className="flex items-center justify-between gap-3 bg-[#F8FAFB] border border-[#E6ECE9] rounded-xl p-3">
          <DiceFace
            value={rollingFace ?? soloLastDice}
            rolling={isRolling}
            landedHold={diceLandedHold}
          />
          <button
            type="button"
            disabled={soloTurn !== 'player' || isBusySolo}
            onClick={handleSoloRoll}
            className="flex-1 py-3 px-4 rounded-xl bg-[#008069] hover:bg-[#006B57] disabled:bg-[#E6ECE9] disabled:text-[#667781] text-white text-xs sm:text-sm font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:cursor-not-allowed whitespace-nowrap"
          >
            <Dices className="w-4 h-4 shrink-0" />
            <span>
              {isRolling
                ? t.rolling
                : isAnimatingMove || diceLandedHold || Boolean(boardEventFx)
                  ? t.slSteppingStatus
                  : soloTurn === 'player'
                    ? t.diceRoll
                    : t.slBotMoving}
            </span>
          </button>
        </div>
      ) : (
        <div className="flex items-center justify-center gap-3">
          <button
            type="button"
            disabled={remainingSoloPlays <= 0 || currentCoins < entryFee}
            onClick={resetSoloMatch}
            className="flex-1 py-2.5 px-4 rounded-xl bg-[#008069] hover:bg-[#006B57] disabled:bg-[#D1D7DB] disabled:text-[#54656F] text-white text-xs sm:text-sm font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:cursor-not-allowed whitespace-nowrap"
          >
            <Sparkles className="w-4 h-4 shrink-0" />
            <span>
              {remainingSoloPlays <= 0
                ? t.slDailyBotLimitReached.replace('{max}', String(maxSoloPlays))
                : currentCoins < entryFee
                  ? t.slInsufficientCoinsBtn.replace('{fee}', String(entryFee))
                  : t.slRematchWithFeeBtn
                      .replace('{label}', t.rematch)
                      .replace('{fee}', String(entryFee))
                      .replace('{remaining}', String(remainingSoloPlays))
                      .replace('{max}', String(maxSoloPlays))}
            </span>
          </button>
          <button
            type="button"
            onClick={() => {
              clearAllAnimations();
              onExitToLobby();
            }}
            className="flex-1 py-2.5 px-4 rounded-xl border border-[#D1D7DB] bg-white hover:bg-[#F0F2F5] text-[#111B21] text-xs sm:text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap"
          >
            <span>{t.backToLobby}</span>
          </button>
        </div>
      )}
    </div>
  );
};