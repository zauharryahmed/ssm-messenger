import React, { useEffect, useRef, useState } from 'react';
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

function DiceFace({
  value,
  rolling,
  isEn,
}: {
  value: number | null;
  rolling: boolean;
  isEn: boolean;
}) {
  const face = value ?? 1;
  const pipMap: Record<number, number[]> = {
    1: [4],
    2: [2, 6],
    3: [2, 4, 6],
    4: [0, 2, 6, 8],
    5: [0, 2, 4, 6, 8],
    6: [0, 2, 3, 5, 6, 8],
  };
  const activePips = new Set(pipMap[face] ?? [4]);

  const ariaLabel = value
    ? isEn
      ? `Dice showing ${value}`
      : `Dadu angka ${value}`
    : isEn
      ? 'Dice ready to roll'
      : 'Dadu siap dilempar';

  return (
    <div
      className={`w-12 h-12 rounded-xl bg-white border-2 border-[#008069]/35 shadow-sm grid grid-cols-3 grid-rows-3 p-1.5 gap-0.5 transition-transform duration-150 ${
        rolling ? 'animate-bounce scale-105 ring-2 ring-[#25D366]/50' : ''
      }`}
      aria-label={ariaLabel}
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
      <div className="grid grid-cols-10 grid-rows-10 w-full h-full">
        {BOARD_CELLS_GRID.map((cell) => {
          const jump = JUMP_BY_START[cell.cell];
          const isFinish = cell.cell === 100;
          const isStart = cell.cell === 1;
          const isCheckerAlt = (cell.row + cell.col) % 2 === 1;

          let bgClass = isCheckerAlt ? 'bg-[#ECF6F2]' : 'bg-white';
          if (isFinish) bgClass = 'bg-amber-100';
          else if (isStart) bgClass = 'bg-[#D9FDD3]';

          return (
            <div
              key={cell.cell}
              className={`relative border border-[#DCE6E2] flex flex-col justify-between p-0.5 ${bgClass}`}
            >
              <span className="text-[9px] sm:text-[10px] font-bold leading-none text-[#3B4A54] tabular-nums">
                {cell.cell}
              </span>
              {jump && (
                <span
                  className={`text-[8px] sm:text-[9px] font-extrabold leading-none truncate ${
                    jump.type === 'ladder' ? 'text-[#006B57]' : 'text-[#C2410C]'
                  }`}
                >
                  {jump.type === 'ladder' ? `🪜→${jump.to}` : `🐍→${jump.to}`}
                </span>
              )}
            </div>
          );
        })}
      </div>

      {/* Player 1 Token */}
      <div
        style={{
          left: `${p1Coord.xPct}%`,
          top: `${p1Coord.yPct}%`,
          transform: sameCell
            ? 'translate(-78%, -50%)'
            : 'translate(-50%, -50%)',
        }}
        className="absolute z-10 w-5 h-5 sm:w-6 sm:h-6 rounded-full bg-[#008069] text-white border-2 border-white shadow-md flex items-center justify-center text-[9px] sm:text-[10px] font-extrabold transition-all duration-300"
      >
        {p1Label}
      </div>

      {/* Player 2 / Bot Token */}
      <div
        style={{
          left: `${p2Coord.xPct}%`,
          top: `${p2Coord.yPct}%`,
          transform: sameCell
            ? 'translate(-22%, -50%)'
            : 'translate(-50%, -50%)',
        }}
        className="absolute z-10 w-5 h-5 sm:w-6 sm:h-6 rounded-full bg-[#D97706] text-white border-2 border-white shadow-md flex items-center justify-center text-[9px] sm:text-[10px] font-extrabold transition-all duration-300"
      >
        {p2Label}
      </div>
    </div>
  );
}

export const SnakesAndLaddersArena: React.FC<SnakesAndLaddersArenaProps> = ({
  currentUser,
  isSoundEnabled,
  multiGame,
  onExitToLobby,
  onAwardCoins,
}) => {
  const { t, language } = useTranslation();
  const isEn = language === 'en';

  const getInitialSoloLog = () =>
    isEn
      ? 'Your turn! Tap "Roll Dice" to start.'
      : 'Giliran kamu! Tekan "Lempar Dadu" untuk mulai.';

  const [soloPosPlayer, setSoloPosPlayer] = useState(1);
  const [soloPosBot, setSoloPosBot] = useState(1);
  const [soloTurn, setSoloTurn] = useState<'player' | 'bot'>('player');
  const [soloWinner, setSoloWinner] = useState<'player' | 'bot' | null>(null);
  const [soloLastDice, setSoloLastDice] = useState<number | null>(null);
  const [soloLog, setSoloLog] = useState<string>(() => getInitialSoloLog());
  const [isRolling, setIsRolling] = useState(false);
  const [submittingMulti, setSubmittingMulti] = useState(false);

  const soloAwardedRef = useRef(false);
  const multiAwardedSeqRef = useRef<string | null>(null);
  const prevMultiSeqRef = useRef<number | null>(null);

  const resetSoloMatch = () => {
    unlockGameAudio();
    setSoloPosPlayer(1);
    setSoloPosBot(1);
    setSoloTurn('player');
    setSoloWinner(null);
    setSoloLastDice(null);
    setSoloLog(getInitialSoloLog());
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
          let desc = isEn
            ? `Bot rolled ${dice} (${prevBot} → ${res.landedCell})`
            : `Bot melempar dadu ${dice} (${prevBot} → ${res.landedCell})`;
          if (res.bounced) {
            desc += isEn
              ? ` bounced back to ${res.landedCell}`
              : ` memantul ke ${res.landedCell}`;
          }
          if (res.jump?.type === 'ladder') {
            desc += isEn
              ? ` 🪜 climbed ladder to ${res.finalCell}!`
              : ` 🪜 naik tangga ke ${res.finalCell}!`;
            if (isSoundEnabled) playGameTone('match');
          } else if (res.jump?.type === 'snake') {
            desc += isEn
              ? ` 🐍 bitten by snake down to ${res.finalCell}!`
              : ` 🐍 digigit ular turun ke ${res.finalCell}!`;
            if (isSoundEnabled) playGameTone('mismatch');
          }

          setSoloLog(desc);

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
  }, [multiGame, soloWinner, soloTurn, isRolling, isSoundEnabled, isEn]);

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

      let desc = isEn
        ? `You rolled ${dice} (${soloPosPlayer} → ${res.landedCell})`
        : `Kamu melempar dadu ${dice} (${soloPosPlayer} → ${res.landedCell})`;
      if (res.bounced) {
        desc += isEn
          ? ` bounced back to ${res.landedCell}`
          : ` memantul ke ${res.landedCell}`;
      }
      if (res.jump?.type === 'ladder') {
        desc += isEn
          ? ` 🪜 climbed ladder to ${res.finalCell}!`
          : ` 🪜 naik tangga ke ${res.finalCell}!`;
        if (isSoundEnabled) playGameTone('match');
      } else if (res.jump?.type === 'snake') {
        desc += isEn
          ? ` 🐍 hit a snake down to ${res.finalCell}!`
          : ` 🐍 kena ular turun ke ${res.finalCell}!`;
        if (isSoundEnabled) playGameTone('mismatch');
      }

      setSoloLog(desc);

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

      let desc = isEn
        ? `${myName} rolled ${dice} (${currentPos} → ${res.landedCell})`
        : `${myName} melempar dadu ${dice} (${currentPos} → ${res.landedCell})`;
      if (res.jump?.type === 'ladder') {
        desc += isEn
          ? ` 🪜 climbed ladder to ${res.finalCell}!`
          : ` 🪜 naik tangga ke ${res.finalCell}!`;
      } else if (res.jump?.type === 'snake') {
        desc += isEn
          ? ` 🐍 slid down a snake to ${res.finalCell}!`
          : ` 🐍 turun ular ke ${res.finalCell}!`;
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
      statusHeadline = isEn
        ? `${opponentName} left the match`
        : `${opponentName} telah keluar dari permainan`;
    } else if (multiGame.winner === currentUser.uid) {
      statusHeadline = isEn
        ? '🎉 You Win by Reaching Square 100!'
        : '🎉 Kamu Menang Mencapai Kotak 100!';
    } else if (multiGame.winner) {
      statusHeadline = isEn ? `${opponentName} Wins!` : `${opponentName} Menang!`;
    } else if (isMyTurn) {
      statusHeadline = isEn
        ? 'Your Turn to Roll the Dice!'
        : 'Giliran Kamu Lempar Dadu!';
    } else {
      statusHeadline = isEn
        ? `Waiting for ${opponentName} to roll...`
        : `Menunggu ${opponentName} melempar dadu...`;
    }

    const youLabel = isEn ? 'You' : 'Kamu';
    const squareLabel = isEn ? 'Square' : 'Kotak';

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
                {isPlayer1 ? youLabel : multiGame.fromName}
              </p>
              <p className="text-[11px] font-semibold text-[#008069] tabular-nums">
                {squareLabel} {pos1} / 100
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
                {!isPlayer1 ? youLabel : multiGame.toName}
              </p>
              <p className="text-[11px] font-semibold text-[#D97706] tabular-nums">
                {squareLabel} {pos2} / 100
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
          {multiGame.slLog ||
            (isEn
              ? 'Match started! Reach square 100 first.'
              : 'Pertandingan dimulai! Capai kotak 100 lebih dulu.')}
        </p>

        {/* Dice & Action Controls */}
        {!multiGame.winner && !isFinishedByExit ? (
          <div className="flex items-center justify-between gap-3 bg-[#F8FAFB] border border-[#E6ECE9] rounded-xl p-3">
            <DiceFace
              value={multiGame.slLastDice ?? null}
              rolling={isRolling}
              isEn={isEn}
            />
            <button
              type="button"
              disabled={!isMyTurn || isRolling || submittingMulti}
              onClick={() => void handleMultiRoll()}
              className="flex-1 py-3 px-4 rounded-xl bg-[#008069] hover:bg-[#006B57] disabled:bg-[#E6ECE9] disabled:text-[#667781] text-white text-xs sm:text-sm font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:cursor-not-allowed"
            >
              <Dices className="w-4 h-4 shrink-0" />
              <span>
                {isRolling
                  ? isEn
                    ? 'Rolling Dice...'
                    : 'Mengocok Dadu...'
                  : isMyTurn
                    ? isEn
                      ? 'Roll Dice'
                      : 'Lempar Dadu'
                    : isEn
                      ? `${opponentName}'s Turn`
                      : `Giliran ${opponentName}`}
              </span>
            </button>
            <button
              type="button"
              onClick={() => void handleMultiExit()}
              disabled={submittingMulti}
              className="py-3 px-3 rounded-xl border border-[#D1D7DB] bg-white hover:bg-[#F0F2F5] text-xs font-semibold text-[#54656F] cursor-pointer"
            >
              {isEn ? 'Leave' : t.logout}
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
                <span>{isEn ? 'Play Again' : 'Main Lagi'}</span>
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
              {isFinishedByExit
                ? isEn
                  ? 'Back to Lobby'
                  : 'Kembali ke Lobby'
                : isEn
                  ? 'Leave'
                  : t.logout}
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
          <span>Lobby</span>
        </button>

        <div className="flex items-center gap-3 text-xs font-semibold tabular-nums">
          <span className="text-[#008069]">
            {isEn ? 'You' : 'Kamu'}: {soloPosPlayer}
          </span>
          <span className="text-[#8696A0]">·</span>
          <span className="text-[#D97706] inline-flex items-center gap-1">
            <Bot className="w-3.5 h-3.5" /> Bot: {soloPosBot}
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
          ? isEn
            ? '🎉 Congrats! You Reached Square 100!'
            : '🎉 Selamat! Kamu Mencapai Kotak 100!'
          : soloWinner === 'bot'
            ? isEn
              ? 'Bot Reached Square 100 First!'
              : 'Bot Mencapai Kotak 100 Lebih Dulu!'
            : soloTurn === 'player'
              ? isEn
                ? 'Your Turn (P1)'
                : 'Giliran Kamu (P1)'
              : isEn
                ? "SSM Bot's Turn..."
                : 'Giliran Bot SSM...'}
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
        {soloLog}
      </p>

      {/* Dice & Controls */}
      {soloWinner === null ? (
        <div className="flex items-center justify-between gap-3 bg-[#F8FAFB] border border-[#E6ECE9] rounded-xl p-3">
          <DiceFace value={soloLastDice} rolling={isRolling} isEn={isEn} />
          <button
            type="button"
            disabled={soloTurn !== 'player' || isRolling}
            onClick={handleSoloRoll}
            className="flex-1 py-3 px-4 rounded-xl bg-[#008069] hover:bg-[#006B57] disabled:bg-[#E6ECE9] disabled:text-[#667781] text-white text-xs sm:text-sm font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:cursor-not-allowed"
          >
            <Dices className="w-4 h-4 shrink-0" />
            <span>
              {isRolling
                ? isEn
                  ? 'Rolling...'
                  : 'Mengocok...'
                : soloTurn === 'player'
                  ? isEn
                    ? 'Roll Dice'
                    : 'Lempar Dadu'
                  : isEn
                    ? 'Bot Moving...'
                    : 'Bot Berjalan...'}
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
            <span>{isEn ? 'Play Again' : 'Main Lagi'}</span>
          </button>
          <button
            type="button"
            onClick={onExitToLobby}
            className="flex-1 py-2.5 px-4 rounded-xl border border-[#D1D7DB] bg-white hover:bg-[#F0F2F5] text-[#111B21] text-xs sm:text-sm font-semibold transition-colors cursor-pointer"
          >
            <span>{isEn ? 'Back to Lobby' : 'Kembali ke Lobby'}</span>
          </button>
        </div>
      )}
    </div>
  );
};