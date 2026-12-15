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
  SNAKES_AND_LADDERS_JUMPS,
  computeSnakesAndLaddersMove,
  getCellCoord,
  rollDiceValue,
} from '../utils/snakesAndLaddersUtils';
import { playGameTone, startGameBgm, unlockGameAudio } from '../utils/ticTacToeUtils';
import { useTranslation } from '../i18n/LanguageContext';
import { Avatar } from './Avatar';

interface SnakesAndLaddersArenaProps {
  currentUser: UserProfile;
  isSoundEnabled: boolean;
  /** Jika null -> Mode Solo vs Bot; jika ada GameInvite -> Mode Online Friend */
  multiGame: GameInvite | null;
  onExitToLobby: () => void;
  onAwardCoins: (coins: number) => void;
}

function DiceFace({ value, rolling }: { value: number | null; rolling: boolean }) {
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
      className={`w-12 h-12 rounded-xl bg-white border-2 border-[#008069]/35 shadow-sm grid grid-cols-3 grid-rows-3 p-1.5 gap-0.5 transition-transform duration-150 ${
        rolling ? 'animate-bounce scale-105 ring-2 ring-[#25D366]/50' : ''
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

function SnakesAndLaddersBoardSvg({
  pos1,
  pos2,
  p1Label,
  p2Label,
}: {
  pos1: number;
  pos2: number;
  p1Label: string;
  p2Label: string;
}) {
  const p1Coord = getCellCoord(pos1);
  const p2Coord = getCellCoord(pos2);
  const sameCell = pos1 === pos2;

  return (
    <div className="relative w-full max-w-[390px] mx-auto aspect-square rounded-2xl overflow-hidden border-2 border-[#008069]/30 shadow-sm bg-[#F8FAFB] select-none">
      {/* 10x10 CSS Grid Cells */}
      <div className="grid grid-cols-10 grid-rows-10 w-full h-full">
        {BOARD_CELLS_GRID.map((cell) => {
          const jump = JUMP_BY_START[cell.cell];
          const isFinish = cell.cell === 100;
          const isStart = cell.cell === 1;
          const isCheckerAlt = (cell.row + cell.col) % 2 === 1;

          let bgClass = isCheckerAlt ? 'bg-[#ECF6F2]' : 'bg-white';
          if (isFinish) bgClass = 'bg-amber-100';
          else if (isStart) bgClass = 'bg-[#D9FDD3]';
          else if (jump?.type === 'ladder') bgClass = 'bg-emerald-50';
          else if (jump?.type === 'snake') bgClass = 'bg-rose-50/90';

          return (
            <div
              key={cell.cell}
              className={`relative border-[0.5px] border-[#D8E3DF] flex flex-col items-start justify-between p-[2px] sm:p-1 ${bgClass}`}
            >
              <span
                className={`text-[8px] sm:text-[9px] font-bold leading-none tabular-nums ${
                  isFinish
                    ? 'text-amber-800'
                    : jump?.type === 'ladder'
                      ? 'text-emerald-700'
                      : jump?.type === 'snake'
                        ? 'text-rose-700'
                        : 'text-[#54656F]'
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
                <span className="self-end text-[7px] font-extrabold text-emerald-700 leading-none">
                  ↑{jump.to}
                </span>
              )}
              {jump?.type === 'snake' && (
                <span className="self-end text-[7px] font-extrabold text-rose-600 leading-none">
                  ↓{jump.to}
                </span>
              )}
            </div>
          );
        })}
      </div>

      {/* SVG Overlay: Tangga (Ladders), Ular (Snakes), dan Bidak Pemain */}
      <svg
        viewBox="0 0 1000 1000"
        className="pointer-events-none absolute inset-0 w-full h-full"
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
            <g key={`ladder-${ladder.from}-${ladder.to}`} opacity="0.88">
              {/* Dua tiang tangga */}
              <line
                x1={start.cx + nx}
                y1={start.cy + ny}
                x2={end.cx + nx}
                y2={end.cy + ny}
                stroke="#0D9488"
                strokeWidth="7"
                strokeLinecap="round"
              />
              <line
                x1={start.cx - nx}
                y1={start.cy - ny}
                x2={end.cx - nx}
                y2={end.cy - ny}
                stroke="#0D9488"
                strokeWidth="7"
                strokeLinecap="round"
              />
              {/* Anak tangga */}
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
                    stroke="#14B8A6"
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
          const c2x = (midX + tail.cx) / 2 - perpX;
          const c2y = (midY + tail.cy) / 2 - perpY;

          const pathD = `M ${head.cx} ${head.cy} Q ${c1x} ${c1y}, ${midX} ${midY} T ${tail.cx} ${tail.cy}`;

          return (
            <g key={`snake-${snake.from}-${snake.to}`} opacity="0.88">
              <path
                d={pathD}
                fill="none"
                stroke="#E11D48"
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
              {/* Kepala Ular di kotak asal */}
              <circle cx={head.cx} cy={head.cy} r="16" fill="#BE123C" />
              <circle cx={head.cx - 5} cy={head.cy - 4} r="3" fill="#FFFFFF" />
              <circle cx={head.cx + 5} cy={head.cy - 4} r="3" fill="#FFFFFF" />
            </g>
          );
        })}

        {/* Bidak Pemain 1 (Hijau SSM) */}
        <g
          style={{
            transform: `translate(${p1Coord.cx + (sameCell ? -18 : 0)}px, ${p1Coord.cy}px)`,
            transition: 'transform 320ms cubic-bezier(0.22, 1, 0.36, 1)',
          }}
        >
          <circle
            r="26"
            fill="#008069"
            stroke="#FFFFFF"
            strokeWidth="5"
          />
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
            transform: `translate(${p2Coord.cx + (sameCell ? 18 : 0)}px, ${p2Coord.cy}px)`,
            transition: 'transform 320ms cubic-bezier(0.22, 1, 0.36, 1)',
          }}
        >
          <circle
            r="26"
            fill="#D97706"
            stroke="#FFFFFF"
            strokeWidth="5"
          />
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
    </div>
  );
}

type SoloSlLog =
  | { kind: 'start' }
  | {
      kind: 'move';
      actor: 'player' | 'bot';
      dice: number;
      from: number;
      landed: number;
      bounced: boolean;
      jumpType?: 'ladder' | 'snake';
      finalCell: number;
    };

export const SnakesAndLaddersArena: React.FC<SnakesAndLaddersArenaProps> = ({
  currentUser,
  isSoundEnabled,
  multiGame,
  onExitToLobby,
  onAwardCoins,
}) => {
  const { t } = useTranslation();
  // Solo vs Bot state
  const [soloPosPlayer, setSoloPosPlayer] = useState(1);
  const [soloPosBot, setSoloPosBot] = useState(1);
  const [soloTurn, setSoloTurn] = useState<'player' | 'bot'>('player');
  const [soloWinner, setSoloWinner] = useState<'player' | 'bot' | null>(null);
  const [soloLastDice, setSoloLastDice] = useState<number | null>(null);
  const [soloLogState, setSoloLogState] = useState<SoloSlLog>({ kind: 'start' });
  const [isRolling, setIsRolling] = useState(false);
  const [submittingMulti, setSubmittingMulti] = useState(false);

  const soloAwardedRef = useRef(false);
  const multiAwardedSeqRef = useRef<string | null>(null);
  const prevMultiSeqRef = useRef<number | null>(null);

  const soloLogText = useMemo(() => {
    if (soloLogState.kind === 'start') {
      return t.slStartHint;
    }
    const actorName = soloLogState.actor === 'player' ? t.youLabel : 'Bot';
    let desc = t.slRolledDice
      .replace('{actor}', actorName)
      .replace('{dice}', String(soloLogState.dice))
      .replace('{from}', String(soloLogState.from))
      .replace('{landed}', String(soloLogState.landed));
    if (soloLogState.bounced) {
      desc += t.slBouncedTo.replace('{n}', String(soloLogState.landed));
    }
    if (soloLogState.jumpType === 'ladder') {
      desc += t.slClimbedLadder.replace('{n}', String(soloLogState.finalCell));
    } else if (soloLogState.jumpType === 'snake') {
      desc += t.slBittenSnake.replace('{n}', String(soloLogState.finalCell));
    }
    return desc;
  }, [soloLogState, t]);

  // Reset solo state when mounting solo mode
  const resetSoloMatch = () => {
    unlockGameAudio();
    setSoloPosPlayer(1);
    setSoloPosBot(1);
    setSoloTurn('player');
    setSoloWinner(null);
    setSoloLastDice(null);
    setSoloLogState({ kind: 'start' });
    setIsRolling(false);
    soloAwardedRef.current = false;
  };

  // Bot automatic turn in Solo mode
  useEffect(() => {
    if (multiGame) return;
    if (soloWinner !== null || soloTurn !== 'bot' || isRolling) return;

    const timer = window.setTimeout(() => {
      setIsRolling(true);
      if (isSoundEnabled) playGameTone('moveO');

      window.setTimeout(() => {
        const dice = rollDiceValue();
        setSoloLastDice(dice);
        setIsRolling(false);

        setSoloPosBot((prevBot) => {
          const res = computeSnakesAndLaddersMove(prevBot, dice);
          if (res.jump?.type === 'ladder') {
            if (isSoundEnabled) playGameTone('match');
          } else if (res.jump?.type === 'snake') {
            if (isSoundEnabled) playGameTone('mismatch');
          }

          setSoloLogState({
            kind: 'move',
            actor: 'bot',
            dice,
            from: prevBot,
            landed: res.landedCell,
            bounced: res.bounced,
            jumpType: res.jump?.type,
            finalCell: res.finalCell,
          });

          if (res.won) {
            setSoloWinner('bot');
            if (isSoundEnabled) playGameTone('lose');
          } else {
            setSoloTurn('player');
          }
          return res.finalCell;
        });
      }, 420);
    }, 650);

    return () => window.clearTimeout(timer);
  }, [multiGame, soloWinner, soloTurn, isRolling, isSoundEnabled]);

  // Multiplayer SFX & Reward observer
  useEffect(() => {
    if (!multiGame || multiGame.gameType !== 'snakesladders') {
      prevMultiSeqRef.current = null;
      multiAwardedSeqRef.current = null;
      return;
    }

    const seq = multiGame.slMoveSeq ?? 0;
    if (
      prevMultiSeqRef.current !== null &&
      seq > prevMultiSeqRef.current &&
      isSoundEnabled
    ) {
      playGameTone(
        multiGame.slLastRollerUid === multiGame.fromUid ? 'moveX' : 'moveO'
      );
    }
    prevMultiSeqRef.current = seq;

    if (multiGame.winner && multiGame.status !== 'finished') {
      const awardKey = `${multiGame.id}:${seq}:${multiGame.winner}`;
      if (multiAwardedSeqRef.current !== awardKey) {
        multiAwardedSeqRef.current = awardKey;
        if (multiGame.winner === currentUser.uid) {
          if (isSoundEnabled) playGameTone('win');
          onAwardCoins(30);
        } else {
          if (isSoundEnabled) playGameTone('lose');
        }
      }
    }
  }, [multiGame, currentUser.uid, isSoundEnabled, onAwardCoins]);

  // Handle Player Roll (Solo Mode)
  const handleSoloRoll = () => {
    if (multiGame || soloWinner !== null || soloTurn !== 'player' || isRolling) return;
    unlockGameAudio();
    if (isSoundEnabled) {
      startGameBgm();
      playGameTone('moveX');
    }

    setIsRolling(true);
    window.setTimeout(() => {
      const dice = rollDiceValue();
      setSoloLastDice(dice);
      setIsRolling(false);

      const res = computeSnakesAndLaddersMove(soloPosPlayer, dice);
      setSoloPosPlayer(res.finalCell);

      if (res.jump?.type === 'ladder') {
        if (isSoundEnabled) playGameTone('match');
      } else if (res.jump?.type === 'snake') {
        if (isSoundEnabled) playGameTone('mismatch');
      }

      setSoloLogState({
        kind: 'move',
        actor: 'player',
        dice,
        from: soloPosPlayer,
        landed: res.landedCell,
        bounced: res.bounced,
        jumpType: res.jump?.type,
        finalCell: res.finalCell,
      });

      if (res.won) {
        setSoloWinner('player');
        if (isSoundEnabled) playGameTone('win');
        if (!soloAwardedRef.current) {
          soloAwardedRef.current = true;
          onAwardCoins(15);
        }
      } else {
        setSoloTurn('bot');
      }
    }, 360);
  };

  // Handle Player Roll (Multiplayer Online Friend Mode)
  const handleMultiRoll = async () => {
    if (!multiGame || multiGame.gameType !== 'snakesladders') return;
    if (
      multiGame.status !== 'playing' ||
      multiGame.winner !== null ||
      multiGame.turn !== currentUser.uid ||
      isRolling ||
      submittingMulti
    ) {
      return;
    }

    unlockGameAudio();
    if (isSoundEnabled) {
      startGameBgm();
      playGameTone('moveX');
    }

    setIsRolling(true);
    window.setTimeout(async () => {
      const dice = rollDiceValue();
      setIsRolling(false);

      const isPlayer1 = multiGame.fromUid === currentUser.uid;
      const currentPos = isPlayer1
        ? multiGame.slPos1 ?? 1
        : multiGame.slPos2 ?? 1;
      const opponentUid = isPlayer1 ? multiGame.toUid : multiGame.fromUid;
      const myName = isPlayer1 ? multiGame.fromName : multiGame.toName;

      const res = computeSnakesAndLaddersMove(currentPos, dice);
      const nextPos1 = isPlayer1 ? res.finalCell : multiGame.slPos1 ?? 1;
      const nextPos2 = isPlayer1 ? multiGame.slPos2 ?? 1 : res.finalCell;

      let desc = t.slRolledDice
        .replace('{actor}', myName)
        .replace('{dice}', String(dice))
        .replace('{from}', String(currentPos))
        .replace('{landed}', String(res.landedCell));
      if (res.bounced) {
        desc += t.slBouncedTo.replace('{n}', String(res.landedCell));
      }
      if (res.jump?.type === 'ladder') {
        desc += t.slClimbedLadder.replace('{n}', String(res.finalCell));
      } else if (res.jump?.type === 'snake') {
        desc += t.slBittenSnake.replace('{n}', String(res.finalCell));
      }

      setSubmittingMulti(true);
      try {
        await submitSnakesAndLaddersMove(multiGame.id, {
          slPos1: nextPos1,
          slPos2: nextPos2,
          slLastDice: dice,
          slLastRollerUid: currentUser.uid,
          slMoveSeq: (multiGame.slMoveSeq ?? 0) + 1,
          slLog: desc,
          turn: res.won ? currentUser.uid : opponentUid,
          winner: res.won ? currentUser.uid : null,
        });
      } finally {
        setSubmittingMulti(false);
      }
    }, 340);
  };

  const handleMultiRematch = async () => {
    if (!multiGame || submittingMulti) return;
    unlockGameAudio();
    setSubmittingMulti(true);
    try {
      const nextStarter =
        multiGame.winner === multiGame.fromUid
          ? multiGame.toUid
          : multiGame.fromUid;
      await rematchSnakesAndLaddersGame(multiGame.id, nextStarter);
    } finally {
      setSubmittingMulti(false);
    }
  };

  const handleMultiExit = async () => {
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
    const pos1 = multiGame.slPos1 ?? 1;
    const pos2 = multiGame.slPos2 ?? 1;
    const opponentName = isPlayer1 ? multiGame.toName : multiGame.fromName;
    const isFinishedByExit = multiGame.status === 'finished';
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
    } else if (isMyTurn) {
      statusHeadline = t.slYourTurnRoll;
    } else {
      statusHeadline = t.slWaitingRoll.replace('{name}', opponentName);
    }

    return (
      <div className="p-4 sm:p-5 space-y-3.5 max-h-[84vh] overflow-y-auto ssm-scroll">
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

        {/* Turn / Status Strip */}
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
          {statusHeadline}
        </div>

        {/* 100-Cell Board */}
        <SnakesAndLaddersBoardSvg
          pos1={pos1}
          pos2={pos2}
          p1Label="P1"
          p2Label="P2"
        />

        {/* Last Move Log */}
        <p className="text-center text-xs text-[#54656F] bg-[#F8FAFB] border border-[#E6ECE9] rounded-xl px-3 py-2">
          {multiGame.slLog || t.slMultiStartHint}
        </p>

        {/* Dice & Action Controls */}
        {!multiGame.winner && !isFinishedByExit ? (
          <div className="flex items-center justify-between gap-3 bg-[#F8FAFB] border border-[#E6ECE9] rounded-xl p-3">
            <DiceFace value={multiGame.slLastDice ?? null} rolling={isRolling} />
            <button
              type="button"
              disabled={!isMyTurn || isRolling || submittingMulti}
              onClick={() => void handleMultiRoll()}
              className="flex-1 py-3 px-4 rounded-xl bg-[#008069] hover:bg-[#006B57] disabled:bg-[#E6ECE9] disabled:text-[#667781] text-white text-xs sm:text-sm font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:cursor-not-allowed"
            >
              <Dices className="w-4 h-4 shrink-0" />
              <span>
                {isRolling
                  ? t.slRollingDice
                  : isMyTurn
                    ? t.diceRoll
                    : t.gameOpponentTurn.replace('{name}', opponentName)}
              </span>
            </button>
            <button
              type="button"
              onClick={() => void handleMultiExit()}
              disabled={submittingMulti}
              className="py-3 px-3 rounded-xl border border-[#D1D7DB] bg-white hover:bg-[#F0F2F5] text-xs font-semibold text-[#54656F] cursor-pointer"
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
                className="flex-1 py-2.5 px-4 rounded-xl bg-[#008069] hover:bg-[#006B57] disabled:opacity-60 text-white text-xs sm:text-sm font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer"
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
              } py-2.5 px-4 rounded-xl border border-[#D1D7DB] bg-white hover:bg-[#F0F2F5] text-[#111B21] text-xs sm:text-sm font-semibold transition-colors cursor-pointer`}
            >
              {isFinishedByExit ? t.backToLobby : t.exit}
            </button>
          </div>
        )}
      </div>
    );
  }

  // RENDER SOLO VS BOT ARENA
  return (
    <div className="p-4 sm:p-5 space-y-3.5 max-h-[84vh] overflow-y-auto ssm-scroll">
      {/* Top Bar */}
      <div className="flex items-center justify-between gap-2 bg-[#F8FAFB] border border-[#E6ECE9] rounded-xl px-3.5 py-2">
        <button
          type="button"
          onClick={onExitToLobby}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#54656F] hover:text-[#111B21] cursor-pointer whitespace-nowrap min-h-[34px]"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>{t.lobbyTitle}</span>
        </button>

        <div className="flex items-center gap-3 text-xs font-semibold tabular-nums">
          <span className="text-[#008069]">{t.slYouPos.replace('{n}', String(soloPosPlayer))}</span>
          <span className="text-[#8696A0]">·</span>
          <span className="text-[#D97706] inline-flex items-center gap-1">
            <Bot className="w-3.5 h-3.5" /> {t.slBotPos.replace('{n}', String(soloPosBot))}
          </span>
        </div>
      </div>

      {/* Status Banner */}
      <div
        className={`rounded-xl px-3.5 py-2 text-center text-xs sm:text-sm font-semibold border ${
          soloWinner === 'player'
            ? 'bg-[#D9FDD3] border-[#008069]/30 text-[#005C4B]'
            : soloWinner === 'bot'
              ? 'bg-red-50 border-red-200 text-red-700'
              : soloTurn === 'player'
                ? 'bg-[#E7F8F2] border-[#008069]/25 text-[#008069]'
                : 'bg-[#F8FAFB] border-[#E6ECE9] text-[#54656F]'
        }`}
      >
        {soloWinner === 'player'
          ? t.slSoloWon
          : soloWinner === 'bot'
            ? t.slSoloBotWon
            : soloTurn === 'player'
              ? t.slYourTurnP1
              : t.slBotTurnBanner}
      </div>

      {/* 100-Cell Board */}
      <SnakesAndLaddersBoardSvg
        pos1={soloPosPlayer}
        pos2={soloPosBot}
        p1Label="P1"
        p2Label="BOT"
      />

      {/* Action Log */}
      <p className="text-center text-xs text-[#54656F] bg-[#F8FAFB] border border-[#E6ECE9] rounded-xl px-3 py-2">
        {soloLogText}
      </p>

      {/* Dice & Controls */}
      {soloWinner === null ? (
        <div className="flex items-center justify-between gap-3 bg-[#F8FAFB] border border-[#E6ECE9] rounded-xl p-3">
          <DiceFace value={soloLastDice} rolling={isRolling} />
          <button
            type="button"
            disabled={soloTurn !== 'player' || isRolling}
            onClick={handleSoloRoll}
            className="flex-1 py-3 px-4 rounded-xl bg-[#008069] hover:bg-[#006B57] disabled:bg-[#E6ECE9] disabled:text-[#667781] text-white text-xs sm:text-sm font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:cursor-not-allowed"
          >
            <Dices className="w-4 h-4 shrink-0" />
            <span>
              {isRolling
                ? t.rolling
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
            onClick={resetSoloMatch}
            className="flex-1 py-2.5 px-4 rounded-xl bg-[#008069] hover:bg-[#006B57] text-white text-xs sm:text-sm font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            <Sparkles className="w-4 h-4 shrink-0" />
            <span>{t.rematch}</span>
          </button>
          <button
            type="button"
            onClick={onExitToLobby}
            className="flex-1 py-2.5 px-4 rounded-xl border border-[#D1D7DB] bg-white hover:bg-[#F0F2F5] text-[#111B21] text-xs sm:text-sm font-semibold transition-colors cursor-pointer"
          >
            <span>{t.backToLobby}</span>
          </button>
        </div>
      )}
    </div>
  );
};
