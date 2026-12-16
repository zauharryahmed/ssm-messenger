import React, { useEffect, useMemo, useRef, useState } from 'react';
import { doc, onSnapshot } from 'firebase/firestore';
import {
  AlertCircle,
  ArrowLeft,
  Bot,
  Check,
  Clock,
  Dices,
  Gamepad2,
  LayoutGrid,
  Lock,
  RotateCcw,
  SkipForward,
  Trophy,
  User,
  Users,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { db, isFirebaseConfigured } from '../firebase.js';
import type {
  GameInvite,
  PinDirectoryEntry,
  TicTacToeCell,
  UserPet,
  UserProfile,
} from '../types/chat';
import {
  acceptGameInvite,
  cancelGameInvite,
  createGameInvite,
  createSnakesAndLaddersInvite,
  declineGameInvite,
  finishGameInvite,
  makeTicTacToeMove,
  rematchTicTacToeGame,
  saveUserPet,
} from '../services/ssmService';
import { isContactEffectivelyOnline } from '../utils/presenceUtils';
import {
  DAILY_MEMORY_LIMIT,
  DAILY_SL_BOT_LIMIT,
  applyPetDecay,
  applyPetXpAndCoins,
  createDefaultPet,
  getEffectiveDailyMemoryCount,
  getEffectiveDailySlBotCount,
  getTodayLocalDateStr,
  normalizePet,
} from '../utils/petUtils';
import {
  EMPTY_TICTACTOE_BOARD,
  MEMORY_LEVELS,
  chooseBotMove,
  createMemoryDeck,
  evaluateTicTacToe,
  playGameTone,
  startGameBgm,
  stopGameBgm,
  unlockGameAudio,
  type BotDifficulty,
  type MemoryCardItem,
} from '../utils/ticTacToeUtils';
import {
  SL_BOT_ENTRY_FEE,
  SL_BOT_WIN_REWARD,
} from '../utils/snakesAndLaddersUtils';
import { Avatar } from './Avatar';
import { SnakesAndLaddersArena } from './SnakesAndLaddersArena';
import { useTranslation } from '../i18n/LanguageContext';

type GoStone = 'B' | 'W';
type GoBoardSize = 9 | 13 | 19;
type GoGameMode = 'bot' | 'local';
type GoCell = GoStone | null;

function createEmptyGoBoard(size: GoBoardSize): GoCell[][] {
  return Array.from({ length: size }, () => Array<GoCell>(size).fill(null));
}

function cloneGoBoard(board: GoCell[][]): GoCell[][] {
  return board.map((row) => [...row]);
}

function serializeGoBoard(board: GoCell[][]): string {
  return board.map((row) => row.map((c) => c ?? '.').join('')).join('|');
}

function getGoNeighbors(r: number, c: number, size: GoBoardSize): Array<[number, number]> {
  const res: Array<[number, number]> = [];
  if (r > 0) res.push([r - 1, c]);
  if (r < size - 1) res.push([r + 1, c]);
  if (c > 0) res.push([r, c - 1]);
  if (c < size - 1) res.push([r, c + 1]);
  return res;
}

function getGoGroupAndLiberties(
  board: GoCell[][],
  startR: number,
  startC: number
): { group: Array<[number, number]>; liberties: Set<string> } {
  const size = board.length as GoBoardSize;
  const color = board[startR][startC];
  if (!color) return { group: [], liberties: new Set() };

  const visited = new Set<string>();
  const liberties = new Set<string>();
  const group: Array<[number, number]> = [];
  const stack: Array<[number, number]> = [[startR, startC]];

  while (stack.length > 0) {
    const [r, c] = stack.pop()!;
    const key = `${r},${c}`;
    if (visited.has(key)) continue;
    visited.add(key);
    group.push([r, c]);

    for (const [nr, nc] of getGoNeighbors(r, c, size)) {
      const adj = board[nr][nc];
      if (adj === null) {
        liberties.add(`${nr},${nc}`);
      } else if (adj === color && !visited.has(`${nr},${nc}`)) {
        stack.push([nr, nc]);
      }
    }
  }

  return { group, liberties };
}

function evaluateGoMove(
  board: GoCell[][],
  r: number,
  c: number,
  color: GoStone,
  previousBoardKey: string | null
): { valid: boolean; nextBoard?: GoCell[][]; capturedCount: number; nextKey?: string } {
  const size = board.length as GoBoardSize;
  if (r < 0 || r >= size || c < 0 || c >= size || board[r][c] !== null) {
    return { valid: false, capturedCount: 0 };
  }

  const nextBoard = cloneGoBoard(board);
  nextBoard[r][c] = color;

  const opponent: GoStone = color === 'B' ? 'W' : 'B';
  let capturedCount = 0;

  const directions: Array<[number, number]> = [
    [-1, 0],
    [1, 0],
    [0, -1],
    [0, 1],
    [-1, -1],
    [-1, 1],
    [1, -1],
    [1, 1],
  ];

  for (const [dr, dc] of directions) {
    const midR = r + dr;
    const midC = c + dc;
    const endR = r + dr * 2;
    const endC = c + dc * 2;

    if (
      midR >= 0 &&
      midR < size &&
      midC >= 0 &&
      midC < size &&
      endR >= 0 &&
      endR < size &&
      endC >= 0 &&
      endC < size
    ) {
      if (nextBoard[midR][midC] === opponent && nextBoard[endR][endC] === color) {
        nextBoard[midR][midC] = color;
        capturedCount += 1;
      }
    }
  }

  const nextKey = serializeGoBoard(nextBoard);
  if (previousBoardKey && nextKey === previousBoardKey) {
    return { valid: false, capturedCount: 0 };
  }

  return { valid: true, nextBoard, capturedCount, nextKey };
}

  const ownGroup = getGoGroupAndLiberties(nextBoard, r, c);
  if (ownGroup.liberties.size === 0 && capturedCount === 0) {
    return { valid: false, capturedCount: 0 };
  }

  const nextKey = serializeGoBoard(nextBoard);
  if (previousBoardKey && nextKey === previousBoardKey) {
    return { valid: false, capturedCount: 0 };
  }

  return { valid: true, nextBoard, capturedCount, nextKey };
}

function getGoStarPoints(size: GoBoardSize): Array<[number, number]> {
  if (size === 9) {
    return [
      [2, 2],
      [2, 6],
      [4, 4],
      [6, 2],
      [6, 6],
    ];
  }
  if (size === 13) {
    return [
      [3, 3],
      [3, 9],
      [6, 6],
      [9, 3],
      [9, 9],
    ];
  }
  return [
    [3, 3],
    [3, 9],
    [3, 15],
    [9, 3],
    [9, 9],
    [9, 15],
    [15, 3],
    [15, 9],
    [15, 15],
  ];
}

function computeGoTerritoryScore(
  board: GoCell[][],
  blackCaptures: number,
  whiteCaptures: number
): { blackScore: number; whiteScore: number; komi: number } {
  const size = board.length as GoBoardSize;
  const komi = 5.5;
  const visited = new Set<string>();
  let blackTerritory = 0;
  let whiteTerritory = 0;

  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      const key = `${r},${c}`;
      if (board[r][c] !== null || visited.has(key)) continue;

      const region: Array<[number, number]> = [];
      const borders = new Set<GoStone>();
      const stack: Array<[number, number]> = [[r, c]];
      visited.add(key);

      while (stack.length > 0) {
        const [cr, cc] = stack.pop()!;
        region.push([cr, cc]);

        for (const [nr, nc] of getGoNeighbors(cr, cc, size)) {
          const cell = board[nr][nc];
          if (cell === null) {
            const nKey = `${nr},${nc}`;
            if (!visited.has(nKey)) {
              visited.add(nKey);
              stack.push([nr, nc]);
            }
          } else {
            borders.add(cell);
          }
        }
      }

      if (borders.size === 1) {
        const owner = Array.from(borders)[0];
        if (owner === 'B') blackTerritory += region.length;
        if (owner === 'W') whiteTerritory += region.length;
      }
    }
  }

  return {
    blackScore: blackTerritory + blackCaptures,
    whiteScore: whiteTerritory + whiteCaptures + komi,
    komi,
  };
}

function pickGoBotMove(
  board: GoCell[][],
  botColor: GoStone,
  previousBoardKey: string | null
): [number, number] | null {
  const size = board.length as GoBoardSize;
  const opponent: GoStone = botColor === 'B' ? 'W' : 'B';
  const candidates: Array<{ r: number; c: number; score: number }> = [];

  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      if (board[r][c] !== null) continue;
      const evalRes = evaluateGoMove(board, r, c, botColor, previousBoardKey);
      if (!evalRes.valid || !evalRes.nextBoard) continue;

      let score = evalRes.capturedCount * 35;
      const center = (size - 1) / 2;
      const distCenter = Math.abs(r - center) + Math.abs(c - center);
      score += Math.max(0, size - distCenter) * 1.2;

      for (const [nr, nc] of getGoNeighbors(r, c, size)) {
        if (evalRes.nextBoard[nr][nc] === botColor) {
          score += 3;
        } else if (evalRes.nextBoard[nr][nc] === opponent) {
          const oppInfo = getGoGroupAndLiberties(evalRes.nextBoard, nr, nc);
          if (oppInfo.liberties.size === 1) {
            score += 12;
          }
        }
      }

      const ownInfo = getGoGroupAndLiberties(evalRes.nextBoard, r, c);
      if (ownInfo.liberties.size === 1 && evalRes.capturedCount === 0) {
        score -= 20;
      }

      score += Math.random() * 4;
      candidates.push({ r, c, score });
    }
  }

  if (candidates.length === 0) return null;
  candidates.sort((a, b) => b.score - a.score);
  const topSlice = candidates.slice(0, Math.min(3, candidates.length));
  const chosen = topSlice[Math.floor(Math.random() * topSlice.length)];
  return [chosen.r, chosen.c];
}

interface GameHubModalProps {
  isOpen: boolean;
  currentUser: UserProfile;
  incomingGameInvites: GameInvite[];
  outgoingPendingInvite: GameInvite | null;
  activeGame: GameInvite | null;
  onClose: () => void;
  onClearFinishedGame: () => void;
}

function SymbolGlyph({
  symbol,
  size = 'lg',
}: {
  symbol: TicTacToeCell;
  size?: 'sm' | 'lg';
}) {
  if (!symbol) return null;
  const stroke = size === 'sm' ? 3 : 3.5;
  const cls = size === 'sm' ? 'w-4 h-4' : 'w-10 h-10 sm:w-12 sm:h-12';

  if (symbol === 'X') {
    return (
      <svg
        viewBox="0 0 36 36"
        className={`${cls} text-[#008069] transition-transform duration-150`}
        fill="none"
        aria-hidden="true"
      >
        <path
          d="M8 8L28 28M28 8L8 28"
          stroke="currentColor"
          strokeWidth={stroke}
          strokeLinecap="round"
        />
      </svg>
    );
  }

  return (
    <svg
      viewBox="0 0 36 36"
      className={`${cls} text-[#D97706] transition-transform duration-150`}
      fill="none"
      aria-hidden="true"
    >
      <circle
        cx="18"
        cy="18"
        r="10"
        stroke="currentColor"
        strokeWidth={stroke}
      />
    </svg>
  );
}

export const GameHubModal: React.FC<GameHubModalProps> = ({
  isOpen,
  currentUser,
  incomingGameInvites,
  outgoingPendingInvite,
  activeGame,
  onClose,
  onClearFinishedGame,
}) => {
  const { t, language } = useTranslation();
  const isEn = language === 'en';
  const [selectedGame, setSelectedGame] = useState<
    'snakesladders' | 'tictactoe' | 'memory' | 'go' | null
  >(null);

  // Solo Bot State (Tic-Tac-Toe)
  const [soloActive, setSoloActive] = useState(false);
  const [botDifficulty, setBotDifficulty] = useState<BotDifficulty>('hard');
  const [soloBoard, setSoloBoard] = useState<TicTacToeCell[]>(EMPTY_TICTACTOE_BOARD);
  const [soloTurn, setSoloTurn] = useState<'X' | 'O'>('X');
  const [soloScores, setSoloScores] = useState({ win: 0, draw: 0, lose: 0 });
  const soloLastScoredRef = useRef<string | null>(null);

  // Solo Bot State (Snakes & Ladders 100 Kotak)
  const [snakesSoloActive, setSnakesSoloActive] = useState(false);

  // Go / Weiqi Arena State (Vector Board & Bowls)
  const [goActive, setGoActive] = useState(false);
  const [goBoardSize, setGoBoardSize] = useState<GoBoardSize>(9);
  const [goMode, setGoMode] = useState<GoGameMode>('bot');
  const [goBoard, setGoBoard] = useState<GoCell[][]>(() => createEmptyGoBoard(9));
  const [goTurn, setGoTurn] = useState<GoStone>('B');
  const [goBlackCaptures, setGoBlackCaptures] = useState(0);
  const [goWhiteCaptures, setGoWhiteCaptures] = useState(0);
  const [goPasses, setGoPasses] = useState(0);
  const [goLastMove, setGoLastMove] = useState<[number, number] | null>(null);
  const [goPrevKey, setGoPrevKey] = useState<string | null>(null);
  const [goStatusMsg, setGoStatusMsg] = useState<string | null>(null);
  const [goGameOver, setGoGameOver] = useState(false);

  // Memory Pairing (Tebak Gambar) Solo State
  const [memoryActive, setMemoryActive] = useState(false);
  const [memoryLevel, setMemoryLevel] = useState<number>(1);
  const [memoryCards, setMemoryCards] = useState<MemoryCardItem[]>(() => createMemoryDeck(1));
  const [flippedIndices, setFlippedIndices] = useState<number[]>([]);
  const [wrongCount, setWrongCount] = useState(0);
  const [isCheckingMismatch, setIsCheckingMismatch] = useState(false);
  const [memoryStatus, setMemoryStatus] = useState<
    'playing' | 'level_won' | 'all_cleared' | 'game_over'
  >('playing');
  const mismatchTimerRef = useRef<number | null>(null);

  // Lobby Invite & Presence State
  const [presenceByPin, setPresenceByPin] = useState<Record<string, PinDirectoryEntry>>({});
  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const [lobbyError, setLobbyError] = useState<string | null>(null);
  const [invitingUid, setInvitingUid] = useState<string | null>(null);
  const [processingInviteId, setProcessingInviteId] = useState<string | null>(null);

  // Multiplayer Move / Sound State
  const [submittingMove, setSubmittingMove] = useState(false);
  const [isSoundEnabled, setIsSoundEnabled] = useState(true);
  const lastMultiWinnerRef = useRef<string | null>(null);
  const prevMultiBoardRef = useRef<{ id: string; board: TicTacToeCell[] } | null>(null);
  const lastLocalBoardSigRef = useRef<string | null>(null);

  // Pet Reward Sync & Toast State
  const [petState, setPetState] = useState<UserPet>(() =>
    currentUser.pet ? normalizePet(currentUser.pet) : createDefaultPet(Date.now(), { randomStarter: true })
  );
  const petStateRef = useRef<UserPet>(petState);
  petStateRef.current = petState;
  const currentUserPetRef = useRef<UserPet | null | undefined>(currentUser.pet);
  currentUserPetRef.current = currentUser.pet;
  const [rewardToast, setRewardToast] = useState<string | null>(null);
  const rewardToastTimerRef = useRef<number | null>(null);

  const memoryUnlockedLevel = Math.min(5, Math.max(1, petState.memoryUnlockedLevel ?? 1));
  const memoryUsedToday = getEffectiveDailyMemoryCount(petState, getTodayLocalDateStr());
  const remainingMemoryPlays = Math.max(0, DAILY_MEMORY_LIMIT - memoryUsedToday);

  const slBotUsedToday = getEffectiveDailySlBotCount(petState, getTodayLocalDateStr());
  const remainingSlBotPlays = Math.max(0, DAILY_SL_BOT_LIMIT - slBotUsedToday);

  const soloEvaluation = useMemo(() => evaluateTicTacToe(soloBoard), [soloBoard]);
  const multiEvaluation = useMemo(
    () =>
      activeGame && activeGame.gameType === 'tictactoe'
        ? evaluateTicTacToe(activeGame.board ?? EMPTY_TICTACTOE_BOARD)
        : { winner: null, line: null },
    [activeGame]
  );

  const goScoreSummary = useMemo(
    () => computeGoTerritoryScore(goBoard, goBlackCaptures, goWhiteCaptures),
    [goBoard, goBlackCaptures, goWhiteCaptures]
  );

  const friendPinsKey = useMemo(() => {
    const pins = (currentUser.friends || [])
      .map((f) => f.pin)
      .filter(Boolean);
    return Array.from(new Set(pins)).sort().join(',');
  }, [currentUser.friends]);

  // Refresh presence freshness check every 5s while modal is open
  useEffect(() => {
    if (!isOpen) return;
    setNowMs(Date.now());
    const id = window.setInterval(() => {
      setNowMs(Date.now());
    }, 5_000);
    return () => window.clearInterval(id);
  }, [isOpen]);

  // Subscribe to real-time pinDirectory/{pin} for each friend
  useEffect(() => {
    if (!isOpen || !isFirebaseConfigured || !friendPinsKey) {
      setPresenceByPin({});
      return;
    }

    const pins = friendPinsKey.split(',').filter(Boolean);
    const unsubscribes = pins.map((pin) =>
      onSnapshot(
        doc(db, 'pinDirectory', pin),
        (snap) => {
          if (!snap.exists()) return;
          const entry = snap.data() as PinDirectoryEntry;
          setPresenceByPin((prev) => ({ ...prev, [pin]: entry }));
        },
        () => {}
      )
    );

    return () => {
      unsubscribes.forEach((unsub) => unsub());
    };
  }, [isOpen, friendPinsKey]);

  const sortedFriendsWithPresence = useMemo(() => {
    const list = (currentUser.friends || []).map((friend) => {
      const entry = friend.pin ? presenceByPin[friend.pin] : undefined;
      const isOnline = isContactEffectivelyOnline(
        entry?.isOnline,
        entry?.lastSeen,
        nowMs
      );
      return { friend, isOnline };
    });

    list.sort((a, b) => {
      if (a.isOnline === b.isOnline) {
        return a.friend.displayName.localeCompare(b.friend.displayName);
      }
      return a.isOnline ? -1 : 1;
    });

    return list;
  }, [currentUser.friends, presenceByPin, nowMs]);

  const onlineFriendsCount = useMemo(
    () => sortedFriendsWithPresence.filter((item) => item.isOnline).length,
    [sortedFriendsWithPresence]
  );

  const clearMismatchTimer = () => {
    if (mismatchTimerRef.current !== null) {
      window.clearTimeout(mismatchTimerRef.current);
      mismatchTimerRef.current = null;
    }
  };

  const clearRewardToastTimer = () => {
    if (rewardToastTimerRef.current !== null) {
      window.clearTimeout(rewardToastTimerRef.current);
      rewardToastTimerRef.current = null;
    }
  };

  const awardPetCoins = (coinsDelta: number) => {
    const rawUserPet = currentUserPetRef.current;
    const fromUser = rawUserPet ? normalizePet(rawUserPet) : null;
    const prev =
      fromUser && fromUser.lastUpdated > petStateRef.current.lastUpdated
        ? fromUser
        : petStateRef.current;
    const nextNow = Math.max(Date.now(), prev.lastUpdated + 1);
    const decayedBase = applyPetDecay(prev, nextNow).pet;
    const nextPet = normalizePet(
      applyPetXpAndCoins(decayedBase, 0, coinsDelta, nextNow).pet,
      nextNow
    );
    petStateRef.current = nextPet;
    setPetState(nextPet);
    void saveUserPet(currentUser.uid, nextPet);

    clearRewardToastTimer();
    setRewardToast(
      coinsDelta < 0
        ? t.slCoinDeltaNegToast
            .replace('{coins}', String(Math.abs(coinsDelta)))
            .replace('{pet}', nextPet.name)
        : t.gameCoinRewardToast
            .replace('{coins}', String(coinsDelta))
            .replace('{pet}', nextPet.name)
    );
    rewardToastTimerRef.current = window.setTimeout(() => {
      setRewardToast(null);
      rewardToastTimerRef.current = null;
    }, 3000);
  };

  const recordMemoryWin = (wonLevel: number, coinsGain: number) => {
    const rawUserPet = currentUserPetRef.current;
    const fromUser = rawUserPet ? normalizePet(rawUserPet) : null;
    const prev =
      fromUser && fromUser.lastUpdated > petStateRef.current.lastUpdated
        ? fromUser
        : petStateRef.current;
    const nextNow = Math.max(Date.now(), prev.lastUpdated + 1);
    const decayedBase = applyPetDecay(prev, nextNow).pet;
    const rewardedBase = applyPetXpAndCoins(decayedBase, 0, coinsGain, nextNow).pet;
    const currentUnlocked = Math.min(5, Math.max(1, rewardedBase.memoryUnlockedLevel ?? 1));
    const nextUnlocked = Math.min(5, Math.max(currentUnlocked, wonLevel + 1));
    const nextPet = normalizePet(
      {
        ...rewardedBase,
        memoryUnlockedLevel: nextUnlocked,
        lastUpdated: nextNow,
      },
      nextNow
    );
    petStateRef.current = nextPet;
    setPetState(nextPet);
    void saveUserPet(currentUser.uid, nextPet);

    clearRewardToastTimer();
    setRewardToast(
      t.gameCoinRewardToast
        .replace('{coins}', String(coinsGain))
        .replace('{pet}', nextPet.name)
    );
    rewardToastTimerRef.current = window.setTimeout(() => {
      setRewardToast(null);
      rewardToastTimerRef.current = null;
    }, 3000);
  };

  // Sync pet state with Firestore snapshot when modal opens or user profile updates
  useEffect(() => {
    if (!currentUser.pet) return;
    const incoming = normalizePet(currentUser.pet);
    if (
      incoming.lastUpdated > petStateRef.current.lastUpdated ||
      (isOpen && incoming.lastUpdated >= petStateRef.current.lastUpdated)
    ) {
      petStateRef.current = incoming;
      setPetState(incoming);
    }
  }, [isOpen, currentUser.pet]);

  // Keep selected memory level within unlocked range
  useEffect(() => {
    setMemoryLevel((prev) => (prev > memoryUnlockedLevel ? memoryUnlockedLevel : prev));
  }, [memoryUnlockedLevel]);

  // Reset error & solo arena state when closing modal
  useEffect(() => {
    if (!isOpen) {
      clearMismatchTimer();
      clearRewardToastTimer();
      setRewardToast(null);
      setLobbyError(null);
      setSelectedGame(null);
      setSoloActive(false);
      setSnakesSoloActive(false);
      setGoActive(false);
      setMemoryActive(false);
      setIsCheckingMismatch(false);
      stopGameBgm();
    }
  }, [isOpen]);

  // Manage background music (calm marimba BGM in Arena Game)
  const isInRegularArena =
    isOpen &&
    (soloActive ||
      snakesSoloActive ||
      goActive ||
      memoryActive ||
      Boolean(
        activeGame &&
          (activeGame.gameType === 'tictactoe' ||
            activeGame.gameType === 'snakesladders') &&
          activeGame.status !== 'finished'
      ));

  useEffect(() => {
    if (isSoundEnabled && document.visibilityState === 'visible' && isInRegularArena) {
      startGameBgm();
    } else {
      stopGameBgm();
    }

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'hidden') {
        stopGameBgm();
      } else if (isSoundEnabled && isInRegularArena) {
        unlockGameAudio();
        startGameBgm();
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [isInRegularArena, isSoundEnabled]);

  useEffect(() => {
    if (activeGame) {
      clearMismatchTimer();
      setSelectedGame(null);
      setMemoryActive(false);
      setSoloActive(false);
      setSnakesSoloActive(false);
      setGoActive(false);
      setIsCheckingMismatch(false);
    }
  }, [activeGame]);

  useEffect(() => {
    return () => {
      clearMismatchTimer();
      clearRewardToastTimer();
      stopGameBgm();
    };
  }, []);

  // Go Bot turn (White) when active
  useEffect(() => {
    if (!isOpen || !goActive || goGameOver || goMode !== 'bot' || goTurn !== 'W') return;

    const timerId = window.setTimeout(() => {
      const botMove = pickGoBotMove(goBoard, 'W', goPrevKey);
      if (botMove) {
        const [br, bc] = botMove;
        const prevKey = serializeGoBoard(goBoard);
        const evalRes = evaluateGoMove(goBoard, br, bc, 'W', goPrevKey);
        if (evalRes.valid && evalRes.nextBoard && evalRes.nextKey) {
          setGoBoard(evalRes.nextBoard);
          setGoWhiteCaptures((prev) => prev + evalRes.capturedCount);
          setGoPrevKey(prevKey);
          setGoLastMove([br, bc]);
          setGoPasses(0);
          setGoTurn('B');
          setGoStatusMsg(
            evalRes.capturedCount > 0
              ? isEn
                ? `White captured ${evalRes.capturedCount} stone(s)!`
                : `Putih menangkap ${evalRes.capturedCount} bidak!`
              : null
          );
          if (isSoundEnabled) playGameTone('moveO');
          return;
        }
      }

      const nextPasses = goPasses + 1;
      setGoPasses(nextPasses);
      setGoPrevKey(null);
      if (nextPasses >= 2) {
        setGoGameOver(true);
        setGoStatusMsg(isEn ? 'White passed. Game ended!' : 'Putih pass. Permainan selesai!');
        if (isSoundEnabled) playGameTone('win');
      } else {
        setGoTurn('B');
        setGoStatusMsg(isEn ? 'White passed its turn.' : 'Putih melewatkan giliran.');
      }
    }, 360);

    return () => window.clearTimeout(timerId);
  }, [
    isOpen,
    goActive,
    goGameOver,
    goMode,
    goTurn,
    goBoard,
    goPrevKey,
    goPasses,
    isEn,
    isSoundEnabled,
  ]);

  // Tic-Tac-Toe Bot turn timer (~400ms delay)
  useEffect(() => {
    if (!isOpen || !soloActive || activeGame) return;
    if (soloTurn !== 'O' || soloEvaluation.winner !== null) return;

    const timerId = window.setTimeout(() => {
      const moveIdx = chooseBotMove(soloBoard, botDifficulty);
      if (moveIdx === null) return;

      const nextBoard = [...soloBoard];
      nextBoard[moveIdx] = 'O';
      setSoloBoard(nextBoard);
      setSoloTurn('X');
      if (isSoundEnabled) {
        const nextEval = evaluateTicTacToe(nextBoard);
        if (!nextEval.winner) {
          playGameTone('moveO');
        }
      }
    }, 400);

    return () => window.clearTimeout(timerId);
  }, [isOpen, soloActive, activeGame, soloTurn, soloBoard, botDifficulty, soloEvaluation.winner, isSoundEnabled]);

  // Solo Tic-Tac-Toe match end sound & score update
  useEffect(() => {
    if (!soloActive || !soloEvaluation.winner) {
      soloLastScoredRef.current = null;
      return;
    }

    const signature = `${soloBoard.join(',')}:${soloEvaluation.winner}`;
    if (soloLastScoredRef.current === signature) return;
    soloLastScoredRef.current = signature;

    if (soloEvaluation.winner === 'X') {
      setSoloScores((prev) => ({ ...prev, win: prev.win + 1 }));
      if (isSoundEnabled) playGameTone('win');
    } else if (soloEvaluation.winner === 'O') {
      setSoloScores((prev) => ({ ...prev, lose: prev.lose + 1 }));
      if (isSoundEnabled) playGameTone('lose');
    } else {
      setSoloScores((prev) => ({ ...prev, draw: prev.draw + 1 }));
      if (isSoundEnabled) playGameTone('draw');
    }
  }, [soloActive, soloBoard, soloEvaluation.winner, isSoundEnabled]);

  // Multiplayer Tic-Tac-Toe opponent move SFX & match end fanfare
  useEffect(() => {
    if (!activeGame || activeGame.gameType !== 'tictactoe') {
      lastMultiWinnerRef.current = null;
      prevMultiBoardRef.current = null;
      lastLocalBoardSigRef.current = null;
      return;
    }

    const board = activeGame.board ?? EMPTY_TICTACTOE_BOARD;
    const prev = prevMultiBoardRef.current;
    const currentSig = `${activeGame.id}:${board.join(',')}`;
    if (prev && prev.id === activeGame.id) {
      let changedSymbol: 'X' | 'O' | null = null;
      let diffCount = 0;
      for (let i = 0; i < 9; i++) {
        if (prev.board[i] === '' && board[i] !== '') {
          diffCount += 1;
          changedSymbol = board[i] as 'X' | 'O';
        }
      }

      if (
        diffCount === 1 &&
        changedSymbol &&
        lastLocalBoardSigRef.current !== currentSig &&
        !activeGame.winner &&
        isSoundEnabled
      ) {
        playGameTone(changedSymbol === 'X' ? 'moveX' : 'moveO');
      }
    }
    prevMultiBoardRef.current = { id: activeGame.id, board: [...board] };

    if (!activeGame.winner) {
      lastMultiWinnerRef.current = null;
      return;
    }

    const sig = `${activeGame.id}:${board.join(',')}:${activeGame.winner}`;
    if (lastMultiWinnerRef.current === sig) return;
    lastMultiWinnerRef.current = sig;

    const mySymbol: 'X' | 'O' = activeGame.playerX === currentUser.uid ? 'X' : 'O';
    if (activeGame.winner === 'draw') {
      if (isSoundEnabled) playGameTone('draw');
    } else if (activeGame.winner === mySymbol) {
      if (isSoundEnabled) playGameTone('win');
    } else {
      if (isSoundEnabled) playGameTone('lose');
    }
  }, [activeGame, currentUser.uid, isSoundEnabled]);

  if (!isOpen) return null;

  const resetGoMatch = (
    nextSize: GoBoardSize = goBoardSize,
    nextMode: GoGameMode = goMode
  ) => {
    setGoBoardSize(nextSize);
    setGoMode(nextMode);
    setGoBoard(createEmptyGoBoard(nextSize));
    setGoTurn('B');
    setGoBlackCaptures(0);
    setGoWhiteCaptures(0);
    setGoPasses(0);
    setGoLastMove(null);
    setGoPrevKey(null);
    setGoStatusMsg(null);
    setGoGameOver(false);
  };

  const startGoGame = (
    nextSize: GoBoardSize = goBoardSize,
    nextMode: GoGameMode = goMode
  ) => {
    unlockGameAudio();
    resetGoMatch(nextSize, nextMode);
    setGoActive(true);
    setSoloActive(false);
    setSnakesSoloActive(false);
    setMemoryActive(false);
    setLobbyError(null);
    if (isSoundEnabled) {
      startGameBgm();
    }
  };

  const handleGoCellTap = (r: number, c: number) => {
    if (!goActive || goGameOver) return;
    if (goMode === 'bot' && goTurn === 'W') return;

    const prevKey = serializeGoBoard(goBoard);
    const evalRes = evaluateGoMove(goBoard, r, c, goTurn, goPrevKey);
    if (!evalRes.valid || !evalRes.nextBoard || !evalRes.nextKey) {
      setGoStatusMsg(
        isEn
          ? 'Invalid move (occupied, suicide, or Ko).'
          : 'Langkah tidak valid (terisi, bunuh diri, atau Ko).'
      );
      return;
    }

    unlockGameAudio();
    setGoBoard(evalRes.nextBoard);
    if (goTurn === 'B') {
      setGoBlackCaptures((prev) => prev + evalRes.capturedCount);
    } else {
      setGoWhiteCaptures((prev) => prev + evalRes.capturedCount);
    }
    setGoPrevKey(prevKey);
    setGoLastMove([r, c]);
    setGoPasses(0);
    setGoTurn(goTurn === 'B' ? 'W' : 'B');
    setGoStatusMsg(
      evalRes.capturedCount > 0
        ? isEn
          ? `${goTurn === 'B' ? 'Black' : 'White'} captured ${evalRes.capturedCount} stone(s)!`
          : `${goTurn === 'B' ? 'Hitam' : 'Putih'} menangkap ${evalRes.capturedCount} bidak!`
        : null
    );
    if (isSoundEnabled) {
      playGameTone(goTurn === 'B' ? 'moveX' : 'moveO');
    }
  };

  const handleGoPass = () => {
    if (!goActive || goGameOver) return;
    if (goMode === 'bot' && goTurn === 'W') return;

    const nextPasses = goPasses + 1;
    setGoPasses(nextPasses);
    setGoPrevKey(null);
    if (nextPasses >= 2) {
      setGoGameOver(true);
      setGoStatusMsg(
        isEn ? 'Both players passed. Game ended!' : 'Kedua pemain pass. Permainan selesai!'
      );
      if (isSoundEnabled) playGameTone('win');
      return;
    }

    setGoStatusMsg(
      isEn
        ? `${goTurn === 'B' ? 'Black' : 'White'} passed.`
        : `${goTurn === 'B' ? 'Hitam' : 'Putih'} memilih pass.`
    );
    setGoTurn(goTurn === 'B' ? 'W' : 'B');
  };

  const startSoloGame = () => {
    unlockGameAudio();
    setSoloBoard([...EMPTY_TICTACTOE_BOARD]);
    setSoloTurn('X');
    soloLastScoredRef.current = null;
    setSoloActive(true);
    setSnakesSoloActive(false);
    setGoActive(false);
    setMemoryActive(false);
    setLobbyError(null);
    if (isSoundEnabled) {
      startGameBgm();
    }
  };

  const consumeSnakesBotPlay = (): boolean => {
    const rawUserPet = currentUserPetRef.current;
    const fromUser = rawUserPet ? normalizePet(rawUserPet) : null;
    const latestPet =
      fromUser && fromUser.lastUpdated > petStateRef.current.lastUpdated
        ? fromUser
        : petStateRef.current;

    const todayStr = getTodayLocalDateStr();
    const usedToday = getEffectiveDailySlBotCount(latestPet, todayStr);
    if (usedToday >= DAILY_SL_BOT_LIMIT) {
      setLobbyError(
        t.slDailyBotLimitError.replace('{max}', String(DAILY_SL_BOT_LIMIT))
      );
      return false;
    }

    if (latestPet.coins < SL_BOT_ENTRY_FEE) {
      setLobbyError(
        t.slInsufficientCoinsError.replace('{fee}', String(SL_BOT_ENTRY_FEE))
      );
      return false;
    }

    const nextNow = Math.max(Date.now(), latestPet.lastUpdated + 1);
    const decayedBase = applyPetDecay(latestPet, nextNow).pet;
    const chargedBase = applyPetXpAndCoins(decayedBase, 0, -SL_BOT_ENTRY_FEE, nextNow).pet;
    const updatedPet = normalizePet(
      {
        ...chargedBase,
        slBotDailyDate: todayStr,
        slBotDailyCount: usedToday + 1,
        lastUpdated: nextNow,
      },
      nextNow
    );
    petStateRef.current = updatedPet;
    setPetState(updatedPet);
    void saveUserPet(currentUser.uid, updatedPet);
    return true;
  };

  const startSnakesSoloGame = () => {
    if (!consumeSnakesBotPlay()) return;
    unlockGameAudio();
    setSnakesSoloActive(true);
    setSoloActive(false);
    setGoActive(false);
    setMemoryActive(false);
    setLobbyError(null);
    if (isSoundEnabled) {
      startGameBgm();
    }
  };

  const resetSoloGame = () => {
    unlockGameAudio();
    setSoloBoard([...EMPTY_TICTACTOE_BOARD]);
    setSoloTurn('X');
    soloLastScoredRef.current = null;
  };

  const startMemoryLevel = (targetLevel: number) => {
    const safeLevel = Math.min(5, Math.max(1, targetLevel));
    const rawUserPet = currentUserPetRef.current;
    const fromUser = rawUserPet ? normalizePet(rawUserPet) : null;
    const latestPet =
      fromUser && fromUser.lastUpdated > petStateRef.current.lastUpdated
        ? fromUser
        : petStateRef.current;

    const currentUnlocked = Math.min(5, Math.max(1, latestPet.memoryUnlockedLevel ?? 1));
    if (safeLevel > currentUnlocked) {
      setLobbyError(
        t.gameMemoryLevelLockedError
          .replace('{n}', String(safeLevel))
          .replace('{prev}', String(safeLevel - 1))
      );
      return;
    }

    const todayStr = getTodayLocalDateStr();
    const usedToday = getEffectiveDailyMemoryCount(latestPet, todayStr);
    if (usedToday >= DAILY_MEMORY_LIMIT) {
      setLobbyError(
        t.gameMemoryDailyLimitError.replace('{max}', String(DAILY_MEMORY_LIMIT))
      );
      return;
    }

    const nextNow = Math.max(Date.now(), latestPet.lastUpdated + 1);
    const updatedPet = normalizePet(
      {
        ...latestPet,
        memoryDailyDate: todayStr,
        memoryDailyCount: usedToday + 1,
        lastUpdated: nextNow,
      },
      nextNow
    );
    petStateRef.current = updatedPet;
    setPetState(updatedPet);
    void saveUserPet(currentUser.uid, updatedPet);

    clearMismatchTimer();
    unlockGameAudio();
    setMemoryLevel(safeLevel);
    setMemoryCards(createMemoryDeck(safeLevel));
    setFlippedIndices([]);
    setWrongCount(0);
    setIsCheckingMismatch(false);
    setMemoryStatus('playing');
    setMemoryActive(true);
    setSoloActive(false);
    setSnakesSoloActive(false);
    setGoActive(false);
    setLobbyError(null);
    if (isSoundEnabled) {
      startGameBgm();
    }
  };

  const exitMemoryToLobby = () => {
    clearMismatchTimer();
    setMemoryActive(false);
    setIsCheckingMismatch(false);
  };

  const handleMemoryCardClick = (index: number) => {
    if (!memoryActive || memoryStatus !== 'playing' || isCheckingMismatch) return;
    const clickedCard = memoryCards[index];
    if (!clickedCard || clickedCard.isFlipped || clickedCard.isMatched) return;

    unlockGameAudio();
    if (isSoundEnabled) {
      startGameBgm();
    }

    const levelConfig =
      MEMORY_LEVELS.find((l) => l.level === memoryLevel) || MEMORY_LEVELS[0];

    const revealedCards = memoryCards.map((c, idx) =>
      idx === index ? { ...c, isFlipped: true } : c
    );

    if (flippedIndices.length === 0) {
      setMemoryCards(revealedCards);
      setFlippedIndices([index]);
      if (isSoundEnabled) {
        playGameTone('moveX');
      }
      return;
    }

    const firstIdx = flippedIndices[0];
    const firstCard = revealedCards[firstIdx];
    const secondCard = revealedCards[index];

    if (firstCard && secondCard && firstCard.symbol === secondCard.symbol) {
      const matchedCards = revealedCards.map((c, idx) =>
        idx === firstIdx || idx === index ? { ...c, isMatched: true } : c
      );
      setMemoryCards(matchedCards);
      setFlippedIndices([]);

      const allMatched = matchedCards.every((c) => c.isMatched);
      if (allMatched) {
        const isFinalClear = memoryLevel >= 5;
        setMemoryStatus(isFinalClear ? 'all_cleared' : 'level_won');
        if (isSoundEnabled) {
          playGameTone('win');
        }
        recordMemoryWin(memoryLevel, levelConfig.rewardCoins);
      } else if (isSoundEnabled) {
        playGameTone('match');
      }
      return;
    }

    const nextWrong = wrongCount + 1;
    setMemoryCards(revealedCards);
    setFlippedIndices([firstIdx, index]);
    setWrongCount(nextWrong);

    if (nextWrong > levelConfig.maxWrong) {
      setIsCheckingMismatch(false);
      setMemoryStatus('game_over');
      if (isSoundEnabled) {
        playGameTone('lose');
      }
      return;
    }

    setIsCheckingMismatch(true);
    if (isSoundEnabled) {
      playGameTone('mismatch');
    }

    clearMismatchTimer();
    mismatchTimerRef.current = window.setTimeout(() => {
      setMemoryCards((prev) =>
        prev.map((c, idx) =>
          idx === firstIdx || idx === index ? { ...c, isFlipped: false } : c
        )
      );
      setFlippedIndices([]);
      setIsCheckingMismatch(false);
      mismatchTimerRef.current = null;
    }, 750);
  };

  const handleSoloCellClick = (index: number) => {
    if (!soloActive || soloTurn !== 'X' || soloEvaluation.winner !== null) return;
    if (soloBoard[index] !== '') return;

    unlockGameAudio();
    if (isSoundEnabled) {
      startGameBgm();
    }

    const nextBoard = [...soloBoard];
    nextBoard[index] = 'X';
    setSoloBoard(nextBoard);
    setSoloTurn('O');

    if (isSoundEnabled) {
      const nextEval = evaluateTicTacToe(nextBoard);
      if (!nextEval.winner) {
        playGameTone('moveX');
      }
    }
  };

  const handleInviteFriend = async (
    target: {
      uid: string;
      displayName: string;
      photoURL?: string | null;
    },
    mode: 'tictactoe' | 'snakesladders'
  ) => {
    unlockGameAudio();
    setLobbyError(null);
    setInvitingUid(target.uid);
    try {
      if (mode === 'snakesladders') {
        await createSnakesAndLaddersInvite(currentUser, target);
      } else {
        await createGameInvite(currentUser, target);
      }
    } catch (err) {
      setLobbyError(err instanceof Error ? err.message : t.gameErrSendInvite);
    } finally {
      setInvitingUid(null);
    }
  };

  const handleCancelPendingInvite = async () => {
    if (!outgoingPendingInvite) return;
    setProcessingInviteId(outgoingPendingInvite.id);
    try {
      await cancelGameInvite(outgoingPendingInvite.id);
    } catch (err) {
      setLobbyError(err instanceof Error ? err.message : t.gameErrCancelInvite);
    } finally {
      setProcessingInviteId(null);
    }
  };

  const handleAcceptInvite = async (invite: GameInvite) => {
    unlockGameAudio();
    setProcessingInviteId(invite.id);
    setLobbyError(null);
    try {
      await acceptGameInvite(invite.id);
      if (isSoundEnabled) {
        startGameBgm();
      }
    } catch (err) {
      setLobbyError(err instanceof Error ? err.message : t.gameErrAcceptInvite);
    } finally {
      setProcessingInviteId(null);
    }
  };

  const handleDeclineInvite = async (inviteId: string) => {
    setProcessingInviteId(inviteId);
    setLobbyError(null);
    try {
      await declineGameInvite(inviteId);
    } catch (err) {
      setLobbyError(err instanceof Error ? err.message : t.gameErrDeclineInvite);
    } finally {
      setProcessingInviteId(null);
    }
  };

  const handleMultiCellClick = async (index: number) => {
    if (!activeGame || activeGame.gameType !== 'tictactoe' || submittingMove) return;
    if (activeGame.status !== 'playing' || activeGame.winner !== null) return;
    if (activeGame.turn !== currentUser.uid) return;
    const currentBoard = activeGame.board ?? EMPTY_TICTACTOE_BOARD;
    if (currentBoard[index] !== '') return;

    unlockGameAudio();
    if (isSoundEnabled) {
      startGameBgm();
    }

    const playerX = activeGame.playerX ?? activeGame.fromUid;
    const playerO = activeGame.playerO ?? activeGame.toUid;
    const mySymbol: 'X' | 'O' = playerX === currentUser.uid ? 'X' : 'O';
    const opponentUid = playerX === currentUser.uid ? playerO : playerX;

    const nextBoard: TicTacToeCell[] = [...currentBoard];
    nextBoard[index] = mySymbol;

    lastLocalBoardSigRef.current = `${activeGame.id}:${nextBoard.join(',')}`;
    const evalResult = evaluateTicTacToe(nextBoard);
    const nextTurnUid = opponentUid;

    setSubmittingMove(true);
    try {
      if (isSoundEnabled && !evalResult.winner) {
        playGameTone(mySymbol === 'X' ? 'moveX' : 'moveO');
      }
      await makeTicTacToeMove(
        activeGame.id,
        nextBoard,
        nextTurnUid,
        evalResult.winner
      );
    } catch (err) {
      setLobbyError(err instanceof Error ? err.message : t.gameErrSendMove);
    } finally {
      setSubmittingMove(false);
    }
  };

  const handleMultiRematch = async () => {
    if (!activeGame || activeGame.gameType !== 'tictactoe' || submittingMove) return;
    unlockGameAudio();
    setSubmittingMove(true);
    try {
      const playerX = activeGame.playerX ?? activeGame.fromUid;
      const playerO = activeGame.playerO ?? activeGame.toUid;
      const nextStarter = activeGame.winner === 'X' ? playerO : playerX;
      await rematchTicTacToeGame(activeGame, nextStarter);
    } catch (err) {
      setLobbyError(err instanceof Error ? err.message : t.gameErrRematch);
    } finally {
      setSubmittingMove(false);
    }
  };

  const handleMultiExit = async () => {
    if (!activeGame) return;
    stopGameBgm();
    setSubmittingMove(true);
    try {
      if (activeGame.status === 'playing') {
        await finishGameInvite(activeGame.id);
      }
      onClearFinishedGame();
    } catch (err) {
      setLobbyError(err instanceof Error ? err.message : t.gameErrExitArena);
    } finally {
      setSubmittingMove(false);
    }
  };

  const renderGoArena = () => {
    const starPoints = getGoStarPoints(goBoardSize);
    const svgSize = 420;
    const pad = 28;
    const step = (svgSize - pad * 2) / (goBoardSize - 1);
    const stoneRadius = Math.min(16, Math.max(5.5, step * 0.44));

    return (
      <div className="p-4 space-y-3 max-h-[82vh] overflow-y-auto ssm-scroll">
        <div className="flex flex-wrap items-center justify-between gap-2 bg-[#F8FAFB] border border-[#E6ECE9] rounded-xl px-3 py-2">
          <button
            type="button"
            onClick={() => setGoActive(false)}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#54656F] hover:text-[#111B21] cursor-pointer whitespace-nowrap min-h-[34px]"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>{t.lobbyTitle}</span>
          </button>

          <div className="inline-flex rounded-xl bg-white p-0.5 border border-black/10">
            {([9, 13, 19] as const).map((sz) => (
              <button
                key={sz}
                type="button"
                onClick={() => resetGoMatch(sz, goMode)}
                className={`px-2 py-1 rounded-lg text-[11px] font-bold tabular-nums transition-colors cursor-pointer ${
                  goBoardSize === sz
                    ? 'bg-[#008069] text-white'
                    : 'text-[#54656F] hover:text-[#111B21]'
                }`}
              >
                {sz}x{sz}
              </button>
            ))}
          </div>
        </div>

        {/* Vector Wooden Bowls */}
        <div className="grid grid-cols-2 gap-2.5">
          <div
            className={`rounded-xl border px-3 py-2 flex items-center gap-2.5 transition-colors ${
              !goGameOver && goTurn === 'B'
                ? 'bg-amber-50/90 border-[#008069] ring-1 ring-[#008069]/30'
                : 'bg-[#F8FAFB] border-[#E6ECE9]'
            }`}
          >
            <svg width="38" height="30" viewBox="0 0 48 38" className="shrink-0" aria-hidden="true">
              <ellipse cx="24" cy="11" rx="20" ry="7" fill="#5C3A18" />
              <path d="M4 11 C4 29, 44 29, 44 11 Z" fill="#A97138" />
              <ellipse cx="24" cy="11" rx="16" ry="4.5" fill="#2A1A0A" />
              <circle cx="19" cy="10.5" r="3.4" fill="#18181B" />
              <circle cx="25" cy="11" r="3.4" fill="#27272A" />
              <circle cx="30" cy="10.5" r="3.4" fill="#18181B" />
            </svg>
            <div className="min-w-0">
              <p className="text-xs font-bold text-[#111B21] truncate">
                {isEn ? 'Black' : 'Hitam'}
              </p>
              <p className="text-[11px] text-[#54656F] tabular-nums">
                {isEn ? 'Captures' : 'Tangkap'}: <strong>{goBlackCaptures}</strong>
              </p>
            </div>
          </div>

          <div
            className={`rounded-xl border px-3 py-2 flex items-center gap-2.5 transition-colors ${
              !goGameOver && goTurn === 'W'
                ? 'bg-amber-50/90 border-[#008069] ring-1 ring-[#008069]/30'
                : 'bg-[#F8FAFB] border-[#E6ECE9]'
            }`}
          >
            <svg width="38" height="30" viewBox="0 0 48 38" className="shrink-0" aria-hidden="true">
              <ellipse cx="24" cy="11" rx="20" ry="7" fill="#5C3A18" />
              <path d="M4 11 C4 29, 44 29, 44 11 Z" fill="#A97138" />
              <ellipse cx="24" cy="11" rx="16" ry="4.5" fill="#2A1A0A" />
              <circle cx="19" cy="10.5" r="3.4" fill="#F8FAFC" stroke="#CBD5E1" strokeWidth="0.8" />
              <circle cx="25" cy="11" r="3.4" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="0.8" />
              <circle cx="30" cy="10.5" r="3.4" fill="#F1F5F9" stroke="#CBD5E1" strokeWidth="0.8" />
            </svg>
            <div className="min-w-0">
              <p className="text-xs font-bold text-[#111B21] truncate">
                {isEn ? 'White' : 'Putih'} {goMode === 'bot' ? '(Bot)' : ''}
              </p>
              <p className="text-[11px] text-[#54656F] tabular-nums">
                {isEn ? 'Captures' : 'Tangkap'}: <strong>{goWhiteCaptures}</strong>
              </p>
            </div>
          </div>
        </div>

        {/* Vector Go Board */}
        <div className="rounded-2xl bg-[#D8A866] p-2 shadow-inner border border-[#9E6B32]">
          <svg
            viewBox={`0 0 ${svgSize} ${svgSize}`}
            className="w-full h-auto rounded-xl block select-none touch-manipulation"
            role="img"
            aria-label={isEn ? 'Go board' : 'Papan permainan Go'}
          >
            <defs>
              <linearGradient id="goHubWoodGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#E6BC7A" />
                <stop offset="55%" stopColor="#D59F58" />
                <stop offset="100%" stopColor="#C18740" />
              </linearGradient>
              <radialGradient id="goHubBlackStone" cx="35%" cy="30%" r="65%">
                <stop offset="0%" stopColor="#52525B" />
                <stop offset="55%" stopColor="#18181B" />
                <stop offset="100%" stopColor="#09090B" />
              </radialGradient>
              <radialGradient id="goHubWhiteStone" cx="35%" cy="30%" r="65%">
                <stop offset="0%" stopColor="#FFFFFF" />
                <stop offset="75%" stopColor="#F1F5F9" />
                <stop offset="100%" stopColor="#CBD5E1" />
              </radialGradient>
            </defs>

            <rect x="0" y="0" width={svgSize} height={svgSize} rx="12" fill="url(#goHubWoodGrad)" />

            {Array.from({ length: goBoardSize }).map((_, idx) => {
              const pos = pad + idx * step;
              const endPos = pad + (goBoardSize - 1) * step;
              return (
                <g key={`go-grid-${idx}`} stroke="#5A3814" strokeWidth={goBoardSize === 19 ? 1 : 1.35}>
                  <line x1={pad} y1={pos} x2={endPos} y2={pos} />
                  <line x1={pos} y1={pad} x2={pos} y2={endPos} />
                </g>
              );
            })}

            {starPoints.map(([sr, sc]) => (
              <circle
                key={`go-star-${sr}-${sc}`}
                cx={pad + sc * step}
                cy={pad + sr * step}
                r={goBoardSize === 19 ? 2.8 : 3.6}
                fill="#5A3814"
              />
            ))}

            {goBoard.map((row, r) =>
              row.map((cell, c) => {
                const cx = pad + c * step;
                const cy = pad + r * step;
                const isLast = goLastMove?.[0] === r && goLastMove?.[1] === c;
                const canTap = !goGameOver && !(goMode === 'bot' && goTurn === 'W') && cell === null;

                return (
                  <g
                    key={`go-cell-${r}-${c}`}
                    onClick={() => canTap && handleGoCellTap(r, c)}
                    className={canTap ? 'cursor-pointer' : ''}
                  >
                    <circle cx={cx} cy={cy} r={Math.max(6, step * 0.48)} fill="transparent" />
                    {cell === 'B' && (
                      <g>
                        <circle cx={cx + 0.8} cy={cy + 1.4} r={stoneRadius} fill="rgba(0,0,0,0.28)" />
                        <circle cx={cx} cy={cy} r={stoneRadius} fill="url(#goHubBlackStone)" />
                        {isLast && (
                          <circle cx={cx} cy={cy} r={Math.max(2, stoneRadius * 0.28)} fill="#FBBF24" />
                        )}
                      </g>
                    )}
                    {cell === 'W' && (
                      <g>
                        <circle cx={cx + 0.8} cy={cy + 1.4} r={stoneRadius} fill="rgba(0,0,0,0.24)" />
                        <circle
                          cx={cx}
                          cy={cy}
                          r={stoneRadius}
                          fill="url(#goHubWhiteStone)"
                          stroke="#94A3B8"
                          strokeWidth="0.7"
                        />
                        {isLast && (
                          <circle cx={cx} cy={cy} r={Math.max(2, stoneRadius * 0.28)} fill="#008069" />
                        )}
                      </g>
                    )}
                  </g>
                );
              })
            )}
          </svg>
        </div>

        {goGameOver ? (
          <div className="rounded-xl bg-[#E7F8F2] border border-[#008069]/30 px-3.5 py-2.5 flex items-center gap-2">
            <Trophy className="w-4 h-4 text-[#008069] shrink-0" />
            <div className="text-xs text-[#111B21] min-w-0">
              <p className="font-bold truncate">
                {goScoreSummary.blackScore > goScoreSummary.whiteScore
                  ? isEn
                    ? 'Black Wins!'
                    : 'Hitam Menang!'
                  : goScoreSummary.whiteScore > goScoreSummary.blackScore
                    ? isEn
                      ? 'White Wins!'
                      : 'Putih Menang!'
                    : isEn
                      ? 'Draw!'
                      : 'Seri!'}
              </p>
              <p className="text-[11px] text-[#3B4A54] tabular-nums">
                {isEn ? 'Black' : 'Hitam'} {goScoreSummary.blackScore} ·{' '}
                {isEn ? 'White' : 'Putih'} {goScoreSummary.whiteScore} (Komi {goScoreSummary.komi})
              </p>
            </div>
          </div>
        ) : (
          <div className="px-1 flex items-center justify-between gap-2 text-xs text-[#3B4A54]">
            <span className="font-semibold">
              {isEn ? 'Turn' : 'Giliran'}:{' '}
              <strong className="text-[#008069]">
                {goTurn === 'B'
                  ? isEn
                    ? 'Black'
                    : 'Hitam'
                  : isEn
                    ? goMode === 'bot'
                      ? 'White (Bot...)'
                      : 'White'
                    : goMode === 'bot'
                      ? 'Putih (Bot...)'
                      : 'Putih'}
              </strong>
            </span>
            <span className="text-[11px] text-[#54656F] truncate">
              {goStatusMsg ||
                (isEn ? 'Tap intersection to place stone' : 'Ketuk titik garis untuk menaruh bidak')}
            </span>
          </div>
        )}

        <div className="flex items-center gap-2 pt-0.5">
          <button
            type="button"
            onClick={handleGoPass}
            disabled={goGameOver || (goMode === 'bot' && goTurn === 'W')}
            className="flex-1 min-h-[40px] px-3 py-2 rounded-xl border border-[#D1D7DB] bg-white hover:bg-[#F0F2F5] disabled:opacity-50 text-xs font-bold text-[#111B21] flex items-center justify-center gap-1.5 transition-colors cursor-pointer disabled:cursor-not-allowed"
          >
            <SkipForward className="w-3.5 h-3.5 text-[#008069]" />
            <span>Pass</span>
          </button>
          <button
            type="button"
            onClick={() => resetGoMatch(goBoardSize, goMode)}
            className="flex-1 min-h-[40px] px-3 py-2 rounded-xl bg-[#008069] hover:bg-[#006B57] text-white text-xs font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>{isEn ? 'New Game' : 'Mulai Ulang'}</span>
          </button>
        </div>
      </div>
    );
  };

  const renderMultiplayerArena = (game: GameInvite) => {
    const isPlayerX = game.playerX === currentUser.uid;
    const mySymbol: 'X' | 'O' = isPlayerX ? 'X' : 'O';
    const opponentName = isPlayerX ? game.toName : game.fromName;
    const isMyTurn = game.status === 'playing' && !game.winner && game.turn === currentUser.uid;
    const isFinishedByExit = game.status === 'finished';

    let statusHeadline = '';
    if (isFinishedByExit) {
      statusHeadline = t.gameOpponentLeft.replace('{name}', opponentName);
    } else if (game.winner === 'draw') {
      statusHeadline = t.draw;
    } else if (game.winner === mySymbol) {
      statusHeadline = t.youWin;
    } else if (game.winner) {
      statusHeadline = t.gameOpponentWon.replace('{name}', opponentName);
    } else if (isMyTurn) {
      statusHeadline = t.gameYourTurnSymbol.replace('{symbol}', mySymbol);
    } else {
      statusHeadline = t.gameOpponentTurn.replace('{name}', opponentName);
    }

    return (
      <div className="p-5 space-y-5">
        <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3 bg-[#F8FAFB] border border-[#E6ECE9] rounded-xl p-3">
          <div
            className={`flex items-center gap-2.5 min-w-0 rounded-lg p-2 transition-colors ${
              !game.winner && !isFinishedByExit && game.turn === game.playerX
                ? 'bg-white shadow-xs ring-1 ring-[#008069]/30'
                : ''
            }`}
          >
            <Avatar
              name={game.fromName}
              color="#008069"
              photoURL={game.fromPhotoURL}
              size="sm"
            />
            <div className="min-w-0">
              <p className="text-xs font-bold text-[#111B21] truncate">
                {game.playerX === currentUser.uid ? t.youLabel : game.fromName}
              </p>
              <div className="flex items-center gap-1 text-[11px] font-semibold text-[#008069]">
                <SymbolGlyph symbol="X" size="sm" />
                <span>{t.gamePlayerX}</span>
              </div>
            </div>
          </div>

          <span className="text-xs font-bold text-[#667781] px-1">VS</span>

          <div
            className={`flex items-center justify-end gap-2.5 min-w-0 rounded-lg p-2 transition-colors ${
              !game.winner && !isFinishedByExit && game.turn === game.playerO
                ? 'bg-white shadow-xs ring-1 ring-[#D97706]/40'
                : ''
            }`}
          >
            <div className="min-w-0 text-right">
              <p className="text-xs font-bold text-[#111B21] truncate">
                {game.playerO === currentUser.uid ? t.youLabel : game.toName}
              </p>
              <div className="flex items-center justify-end gap-1 text-[11px] font-semibold text-[#D97706]">
                <span>{t.gamePlayerO}</span>
                <SymbolGlyph symbol="O" size="sm" />
              </div>
            </div>
            <Avatar
              name={game.toName}
              color="#D97706"
              photoURL={game.toPhotoURL}
              size="sm"
            />
          </div>
        </div>

        <div
          className={`rounded-xl px-4 py-2.5 text-center text-sm font-semibold border ${
            isFinishedByExit
              ? 'bg-[#F0F2F5] border-[#D1D7DB] text-[#54656F]'
              : game.winner === mySymbol
                ? 'bg-[#D9FDD3] border-[#008069]/30 text-[#005C4B]'
                : game.winner === 'draw'
                  ? 'bg-amber-50 border-amber-200 text-amber-900'
                  : game.winner
                    ? 'bg-red-50 border-red-200 text-red-700'
                    : isMyTurn
                      ? 'bg-[#E7F8F2] border-[#008069]/25 text-[#008069]'
                      : 'bg-[#F8FAFB] border-[#E6ECE9] text-[#54656F]'
          }`}
        >
          {statusHeadline}
        </div>

        <div className="max-w-[300px] mx-auto grid grid-cols-3 gap-2.5 bg-[#E6ECE9] p-2.5 rounded-2xl">
          {(game.board ?? EMPTY_TICTACTOE_BOARD).map((cell, idx) => {
            const isWinningCell = multiEvaluation.line?.includes(idx) ?? false;
            const canClick =
              !submittingMove &&
              !isFinishedByExit &&
              game.status === 'playing' &&
              game.winner === null &&
              isMyTurn &&
              cell === '';

            return (
              <button
                key={idx}
                type="button"
                disabled={!canClick}
                onClick={() => void handleMultiCellClick(idx)}
                aria-label={t.gameBoardCellAria
                  .replace('{n}', String(idx + 1))
                  .replace('{val}', cell || t.gameBoardCellEmpty)}
                className={`aspect-square rounded-xl flex items-center justify-center transition-transform duration-150 ${
                  isWinningCell
                    ? 'bg-[#D9FDD3] ring-2 ring-[#008069]'
                    : 'bg-white'
                } ${
                  canClick
                    ? 'hover:bg-[#F4FBF7] active:scale-95 cursor-pointer shadow-2xs'
                    : 'cursor-default'
                }`}
              >
                <SymbolGlyph symbol={cell} size="lg" />
              </button>
            );
          })}
        </div>

        <div className="flex items-center justify-center gap-3 pt-1">
          {game.winner && !isFinishedByExit && (
            <button
              type="button"
              onClick={() => void handleMultiRematch()}
              disabled={submittingMove}
              className="flex-1 py-2.5 px-4 rounded-xl bg-[#008069] hover:bg-[#006B57] disabled:opacity-60 text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
            >
              <RotateCcw className="w-4 h-4 shrink-0" />
              <span>{t.rematch}</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => void handleMultiExit()}
            disabled={submittingMove}
            className={`${
              game.winner && !isFinishedByExit ? 'flex-1' : 'w-full'
            } py-2.5 px-4 rounded-xl border border-[#D1D7DB] bg-white hover:bg-[#F0F2F5] disabled:opacity-60 text-[#111B21] text-sm font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap`}
          >
            <span>{isFinishedByExit ? t.backToLobby : t.exit}</span>
          </button>
        </div>
      </div>
    );
  };

  const renderSoloArena = () => {
    const botLabel = botDifficulty === 'hard' ? t.botHard : t.botEasy;
    let statusHeadline = '';
    if (soloEvaluation.winner === 'X') {
      statusHeadline = t.youWin;
    } else if (soloEvaluation.winner === 'O') {
      statusHeadline = t.gameOpponentWon.replace('{name}', botLabel);
    } else if (soloEvaluation.winner === 'draw') {
      statusHeadline = t.draw;
    } else if (soloTurn === 'X') {
      statusHeadline = t.gameYourTurnSymbol.replace('{symbol}', 'X');
    } else {
      statusHeadline = t.gameBotTurn.replace('{bot}', botLabel);
    }

    return (
      <div className="p-5 space-y-5">
        <div className="flex items-center justify-between gap-2 bg-[#F8FAFB] border border-[#E6ECE9] rounded-xl px-3.5 py-2.5">
          <button
            type="button"
            onClick={() => setSoloActive(false)}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#54656F] hover:text-[#111B21] cursor-pointer whitespace-nowrap shrink-0 min-h-[36px]"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>{t.lobbyTitle}</span>
          </button>

          <div className="flex items-center gap-2 text-xs text-[#3B4A54] font-semibold tabular-nums">
            <span className="text-[#008069]">{t.gameScoreWin.replace('{n}', String(soloScores.win))}</span>
            <span aria-hidden="true" className="text-[#8696A0]">·</span>
            <span>{t.gameScoreDraw.replace('{n}', String(soloScores.draw))}</span>
            <span aria-hidden="true" className="text-[#8696A0]">·</span>
            <span className="text-[#D97706]">{t.gameScoreLose.replace('{n}', String(soloScores.lose))}</span>
          </div>
        </div>

        <div
          className={`rounded-xl px-4 py-2.5 text-center text-sm font-semibold border ${
            soloEvaluation.winner === 'X'
              ? 'bg-[#D9FDD3] border-[#008069]/30 text-[#005C4B]'
              : soloEvaluation.winner === 'draw'
                ? 'bg-amber-50 border-amber-200 text-amber-900'
                : soloEvaluation.winner === 'O'
                  ? 'bg-red-50 border-red-200 text-red-700'
                  : soloTurn === 'X'
                    ? 'bg-[#E7F8F2] border-[#008069]/25 text-[#008069]'
                    : 'bg-[#F8FAFB] border-[#E6ECE9] text-[#54656F]'
          }`}
        >
          {statusHeadline}
        </div>

        <div className="max-w-[300px] mx-auto grid grid-cols-3 gap-2.5 bg-[#E6ECE9] p-2.5 rounded-2xl">
          {soloBoard.map((cell, idx) => {
            const isWinningCell = soloEvaluation.line?.includes(idx) ?? false;
            const canClick =
              soloTurn === 'X' &&
              soloEvaluation.winner === null &&
              cell === '';

            return (
              <button
                key={idx}
                type="button"
                disabled={!canClick}
                onClick={() => handleSoloCellClick(idx)}
                aria-label={t.gameBoardCellAria
                  .replace('{n}', String(idx + 1))
                  .replace('{val}', cell || t.gameBoardCellEmpty)}
                className={`aspect-square rounded-xl flex items-center justify-center transition-transform duration-150 ${
                  isWinningCell
                    ? 'bg-[#D9FDD3] ring-2 ring-[#008069]'
                    : 'bg-white'
                } ${
                  canClick
                    ? 'hover:bg-[#F4FBF7] active:scale-95 cursor-pointer shadow-2xs'
                    : 'cursor-default'
                }`}
              >
                <SymbolGlyph symbol={cell} size="lg" />
              </button>
            );
          })}
        </div>

        <div className="flex items-center justify-center gap-3 pt-1">
          <button
            type="button"
            onClick={resetSoloGame}
            className="flex-1 py-2.5 px-4 rounded-xl bg-[#008069] hover:bg-[#006B57] text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
          >
            <RotateCcw className="w-4 h-4 shrink-0" />
            <span>{t.rematch}</span>
          </button>
          <button
            type="button"
            onClick={() => setSoloActive(false)}
            className="flex-1 py-2.5 px-4 rounded-xl border border-[#D1D7DB] bg-white hover:bg-[#F0F2F5] text-[#111B21] text-sm font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
          >
            <span>{t.exit}</span>
          </button>
        </div>
      </div>
    );
  };

  const renderMemoryArena = () => {
    const levelConfig =
      MEMORY_LEVELS.find((l) => l.level === memoryLevel) || MEMORY_LEVELS[0];
    const matchedPairs = memoryCards.filter((c) => c.isMatched).length / 2;
    const remainingWrong = levelConfig.maxWrong - wrongCount;
    const isDangerWrong = remainingWrong <= 1;

    const gridColsClass =
      levelConfig.cols === 3
        ? 'grid-cols-3 max-w-[290px]'
        : levelConfig.cols === 4
          ? 'grid-cols-4 max-w-[340px]'
          : levelConfig.cols === 5
            ? 'grid-cols-5 max-w-[390px]'
            : 'grid-cols-6 max-w-[440px]';

    const cardTextClass =
      levelConfig.cols >= 5 ? 'text-xl sm:text-2xl' : 'text-2xl sm:text-3xl';

    return (
      <div className="p-4 sm:p-5 space-y-4 max-h-[82vh] overflow-y-auto ssm-scroll">
        <div className="flex flex-wrap items-center justify-between gap-2 bg-[#F8FAFB] border border-[#E6ECE9] rounded-xl px-3.5 py-2.5">
          <button
            type="button"
            onClick={exitMemoryToLobby}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#54656F] hover:text-[#111B21] cursor-pointer whitespace-nowrap shrink-0 min-h-[34px]"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>{t.lobbyTitle}</span>
          </button>

          <div className="flex flex-wrap items-center gap-2 text-xs font-semibold tabular-nums">
            <span className="text-[#008069]">{t.playMemoryLevel.replace('{n}', String(memoryLevel))} / 5</span>
            <span aria-hidden="true" className="text-[#8696A0]">·</span>
            <span
              className={
                isDangerWrong ? 'text-red-600 font-bold' : 'text-[#3B4A54]'
              }
            >
              {t.memoryWrongProgress
                .replace('{wrong}', String(wrongCount))
                .replace('{max}', String(levelConfig.maxWrong))}
            </span>
            <span aria-hidden="true" className="text-[#8696A0]">·</span>
            <span className="text-[#111B21]">
              {t.memoryPairsProgress
                .replace('{matched}', String(matchedPairs))
                .replace('{total}', String(levelConfig.totalPairs))}
            </span>
          </div>
        </div>

        {memoryStatus === 'game_over' ? (
          <div className="rounded-xl px-4 py-2.5 text-center text-sm font-semibold border bg-red-50 border-red-200 text-red-700">
            {t.memoryGameOver}
          </div>
        ) : memoryStatus === 'level_won' ? (
          <div className="rounded-xl px-4 py-2.5 text-center text-sm font-semibold border bg-[#D9FDD3] border-[#008069]/30 text-[#005C4B]">
            {t.gameMemoryLevelWonReward
              .replace('{level}', String(memoryLevel))
              .replace('{coins}', String(levelConfig.rewardCoins))}
          </div>
        ) : memoryStatus === 'all_cleared' ? (
          <div className="rounded-xl px-4 py-2.5 text-center text-sm font-semibold border bg-[#D9FDD3] border-[#008069]/35 text-[#005C4B]">
            {t.gameMemoryAllClearedReward.replace('{coins}', String(levelConfig.rewardCoins))}
          </div>
        ) : (
          <div className="rounded-xl px-4 py-2 flex flex-wrap items-center justify-between gap-2 text-xs font-medium border bg-[#E7F8F2] border-[#008069]/20 text-[#008069]">
            <span>
              {t.memoryMatchHint
                .replace('{total}', String(levelConfig.totalPairs))
                .replace('{max}', String(levelConfig.maxWrong))}
            </span>
            <span className="font-bold tabular-nums">
              {t.gameMemoryRewardBadge.replace('{coins}', String(levelConfig.rewardCoins))}
            </span>
          </div>
        )}

        <div
          className={`mx-auto grid ${gridColsClass} ${
            levelConfig.cols >= 5 ? 'gap-1.5 sm:gap-2 p-2' : 'gap-2.5 p-2.5'
          } bg-[#E6ECE9] rounded-2xl`}
        >
          {memoryCards.map((card, idx) => {
            const isOpenCard = card.isFlipped || card.isMatched;
            const isMismatchedCard =
              !card.isMatched &&
              flippedIndices.length === 2 &&
              flippedIndices.includes(idx);

            const canClick =
              memoryStatus === 'playing' &&
              !isCheckingMismatch &&
              !isOpenCard;

            return (
              <button
                key={card.id}
                type="button"
                disabled={!canClick}
                onClick={() => handleMemoryCardClick(idx)}
                aria-label={
                  isOpenCard
                    ? t.memoryCardOpenAria
                        .replace('{n}', String(idx + 1))
                        .replace('{symbol}', card.symbol)
                    : t.memoryCardClosedAria.replace('{n}', String(idx + 1))
                }
                className={`aspect-square rounded-xl flex items-center justify-center select-none transition-transform duration-150 ${
                  card.isMatched
                    ? 'bg-[#D9FDD3] border-2 border-[#25D366]'
                    : isMismatchedCard
                      ? 'bg-red-50 border-2 border-red-400'
                      : isOpenCard
                        ? 'bg-white border-2 border-[#008069]/35 shadow-2xs'
                        : 'bg-[#008069] hover:bg-[#006B57] text-white shadow-2xs'
                } ${
                  canClick
                    ? 'active:scale-95 cursor-pointer'
                    : 'cursor-default'
                }`}
              >
                {isOpenCard ? (
                  <span className={cardTextClass} role="img" aria-hidden="true">
                    {card.symbol}
                  </span>
                ) : (
                  <span className="text-sm sm:text-base font-bold opacity-85">?</span>
                )}
              </button>
            );
          })}
        </div>

        {memoryStatus === 'game_over' ? (
          <div className="flex items-center justify-center gap-3 pt-1">
            <button
              type="button"
              disabled={remainingMemoryPlays <= 0}
              onClick={() => startMemoryLevel(memoryLevel)}
              className="flex-1 py-2.5 px-4 rounded-xl bg-[#008069] hover:bg-[#006B57] disabled:bg-[#D1D7DB] disabled:text-[#54656F] text-white text-xs sm:text-sm font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:cursor-not-allowed whitespace-nowrap"
            >
              <RotateCcw className="w-4 h-4 shrink-0" />
              <span>
                {remainingMemoryPlays <= 0
                  ? t.gameMemoryDailyLimitReached.replace('{max}', String(DAILY_MEMORY_LIMIT))
                  : `${t.memoryRetryLevel} (${remainingMemoryPlays}/${DAILY_MEMORY_LIMIT})`}
              </span>
            </button>
            <button
              type="button"
              onClick={exitMemoryToLobby}
              className="flex-1 py-2.5 px-4 rounded-xl border border-[#D1D7DB] bg-white hover:bg-[#F0F2F5] text-[#111B21] text-xs sm:text-sm font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
            >
              <span>{t.backToLobby}</span>
            </button>
          </div>
        ) : memoryStatus === 'level_won' ? (
          <div className="flex items-center justify-center gap-3 pt-1">
            <button
              type="button"
              disabled={remainingMemoryPlays <= 0}
              onClick={() => startMemoryLevel(memoryLevel + 1)}
              className="flex-1 py-2.5 px-4 rounded-xl bg-[#008069] hover:bg-[#006B57] disabled:bg-[#D1D7DB] disabled:text-[#54656F] text-white text-xs sm:text-sm font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:cursor-not-allowed whitespace-nowrap"
            >
              <span>
                {remainingMemoryPlays <= 0
                  ? t.gameMemoryDailyLimitReached.replace('{max}', String(DAILY_MEMORY_LIMIT))
                  : `${t.memoryNextLevel} (${remainingMemoryPlays}/${DAILY_MEMORY_LIMIT})`}
              </span>
            </button>
            <button
              type="button"
              onClick={exitMemoryToLobby}
              className="flex-1 py-2.5 px-4 rounded-xl border border-[#D1D7DB] bg-white hover:bg-[#F0F2F5] text-[#111B21] text-xs sm:text-sm font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
            >
              <span>{t.backToLobby}</span>
            </button>
          </div>
        ) : memoryStatus === 'all_cleared' ? (
          <div className="flex items-center justify-center gap-3 pt-1">
            <button
              type="button"
              disabled={remainingMemoryPlays <= 0}
              onClick={() => startMemoryLevel(1)}
              className="flex-1 py-2.5 px-4 rounded-xl bg-[#008069] hover:bg-[#006B57] disabled:bg-[#D1D7DB] disabled:text-[#54656F] text-white text-xs sm:text-sm font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:cursor-not-allowed whitespace-nowrap"
            >
              <RotateCcw className="w-4 h-4 shrink-0" />
              <span>
                {remainingMemoryPlays <= 0
                  ? t.gameMemoryDailyLimitReached.replace('{max}', String(DAILY_MEMORY_LIMIT))
                  : `${t.memoryRestartLevel1} (${remainingMemoryPlays}/${DAILY_MEMORY_LIMIT})`}
              </span>
            </button>
            <button
              type="button"
              onClick={exitMemoryToLobby}
              className="flex-1 py-2.5 px-4 rounded-xl border border-[#D1D7DB] bg-white hover:bg-[#F0F2F5] text-[#111B21] text-xs sm:text-sm font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
            >
              <span>{t.backToLobby}</span>
            </button>
          </div>
        ) : (
          <div className="flex items-center justify-center gap-3 pt-1">
            <button
              type="button"
              disabled={remainingMemoryPlays <= 0}
              onClick={() => startMemoryLevel(memoryLevel)}
              className="flex-1 py-2.5 px-4 rounded-xl bg-[#008069] hover:bg-[#006B57] disabled:bg-[#D1D7DB] disabled:text-[#54656F] text-white text-xs sm:text-sm font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:cursor-not-allowed whitespace-nowrap"
            >
              <RotateCcw className="w-4 h-4 shrink-0" />
              <span>
                {remainingMemoryPlays <= 0
                  ? t.gameMemoryDailyLimitReached.replace('{max}', String(DAILY_MEMORY_LIMIT))
                  : `${t.memoryRetryLevel} (${remainingMemoryPlays}/${DAILY_MEMORY_LIMIT})`}
              </span>
            </button>
            <button
              type="button"
              onClick={exitMemoryToLobby}
              className="flex-1 py-2.5 px-4 rounded-xl border border-[#D1D7DB] bg-white hover:bg-[#F0F2F5] text-[#111B21] text-xs sm:text-sm font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
            >
              <span>{t.backToLobby}</span>
            </button>
          </div>
        )}
      </div>
    );
  };

  const renderOnlineFriendInviteList = (mode: 'snakesladders' | 'tictactoe') => {
    return (
      <section className="rounded-2xl border border-[#E6ECE9] bg-white p-4 space-y-3">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-[#008069]/10 text-[#008069] flex items-center justify-center shrink-0">
            <Users className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <h4 className="font-display text-sm font-bold text-[#111B21]">
              {t.gameMultiSectionTitle}
            </h4>
            <p className="text-xs text-[#54656F]">{t.gameInviteThisGameDesc}</p>
          </div>
        </div>

        {(sortedFriendsWithPresence.length === 0 || onlineFriendsCount === 0) && (
          <div className="rounded-xl bg-[#F8FAFB] border border-[#E6ECE9] px-3.5 py-3 text-xs text-[#54656F] leading-relaxed text-center">
            {t.gameNoOnlineFriends}
          </div>
        )}

        {sortedFriendsWithPresence.length > 0 && (
          <div className="divide-y divide-[#F0F2F5] max-h-56 overflow-y-auto ssm-scroll">
            {sortedFriendsWithPresence.map(({ friend, isOnline }) => {
              const isWaitingThisFriend = outgoingPendingInvite?.toUid === friend.uid;
              const isInviting = invitingUid === friend.uid;
              const canInvite =
                isOnline && !Boolean(outgoingPendingInvite) && !isInviting;

              return (
                <div
                  key={friend.uid}
                  className="py-2.5 flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <Avatar
                      name={friend.displayName}
                      color={friend.avatarColor}
                      photoURL={friend.photoURL}
                      size="sm"
                      isOnline={isOnline}
                      showOnlineIndicator
                    />
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-[#111B21] truncate">
                        {friend.displayName}
                      </p>
                      <div className="flex items-center gap-1.5 mt-0.5">
                        <span
                          className={`w-2 h-2 rounded-full shrink-0 ${
                            isOnline ? 'bg-[#25D366]' : 'bg-[#8696A0]'
                          }`}
                          aria-hidden="true"
                        />
                        <span
                          className={`text-[11px] font-medium ${
                            isOnline ? 'text-[#008069]' : 'text-[#667781]'
                          }`}
                        >
                          {isOnline ? t.online : t.offline}
                        </span>
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={!canInvite}
                    onClick={() =>
                      void handleInviteFriend(
                        {
                          uid: friend.uid,
                          displayName: friend.displayName,
                          photoURL: friend.photoURL ?? null,
                        },
                        mode
                      )
                    }
                    className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap shrink-0 min-h-[36px] ${
                      !isOnline
                        ? 'bg-[#F0F2F5] text-[#667781] cursor-not-allowed'
                        : 'bg-[#008069] hover:bg-[#006B57] disabled:opacity-50 text-white cursor-pointer disabled:cursor-not-allowed'
                    }`}
                  >
                    {!isOnline
                      ? t.offline
                      : isWaitingThisFriend
                        ? t.gameWaitingStatus
                        : isInviting
                          ? t.gameInvitingStatus
                          : t.gameInvitePlayBtn}
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </section>
    );
  };

  const renderSelectedGameMenu = () => {
    const selectedLevelCfg =
      MEMORY_LEVELS.find((l) => l.level === memoryLevel) || MEMORY_LEVELS[0];

    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between gap-2 bg-[#F8FAFB] border border-[#E6ECE9] rounded-xl px-3 py-2">
          <button
            type="button"
            onClick={() => setSelectedGame(null)}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#54656F] hover:text-[#111B21] cursor-pointer whitespace-nowrap min-h-[36px]"
          >
            <ArrowLeft className="w-4 h-4 shrink-0" />
            <span>{t.gameBackAllGames}</span>
          </button>

          <span className="text-xs font-bold text-[#008069] truncate">
            {selectedGame === 'snakesladders'
              ? t.tabSnakesLadders
              : selectedGame === 'tictactoe'
                ? t.tabTicTacToe
                : selectedGame === 'go'
                  ? 'Go / Weiqi'
                  : t.tabMemory}
          </span>
        </div>

        {selectedGame === 'go' && (
          <section className="rounded-2xl border border-[#E6ECE9] bg-[#F8FAFB] p-4 space-y-3.5">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-amber-600/15 text-amber-800 flex items-center justify-center shrink-0">
                <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">
                  <circle cx="9" cy="11" r="5" fill="#18181B" />
                  <circle cx="15" cy="13" r="5" fill="#FFFFFF" stroke="#475569" strokeWidth="1.4" />
                </svg>
              </div>
              <div className="min-w-0">
                <h4 className="font-display text-sm font-bold text-[#111B21]">
                  {isEn ? 'Go / Weiqi Territory' : 'Go / Weiqi Wilayah'}
                </h4>
                <p className="text-xs text-[#54656F]">
                  {isEn
                    ? 'Surround territory & capture opponent stones.'
                    : 'Kelilingi wilayah & tangkap bidak lawan.'}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="inline-flex rounded-xl bg-white p-0.5 border border-black/10">
                <button
                  type="button"
                  onClick={() => setGoMode('bot')}
                  className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1 cursor-pointer ${
                    goMode === 'bot' ? 'bg-[#008069] text-white' : 'text-[#54656F]'
                  }`}
                >
                  <Bot className="w-3.5 h-3.5" />
                  <span>{isEn ? 'vs Bot' : 'Lawan Bot'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setGoMode('local')}
                  className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1 cursor-pointer ${
                    goMode === 'local' ? 'bg-[#008069] text-white' : 'text-[#54656F]'
                  }`}
                >
                  <User className="w-3.5 h-3.5" />
                  <span>{isEn ? '2 Players' : '2 Pemain'}</span>
                </button>
              </div>

              <div className="inline-flex rounded-xl bg-white p-0.5 border border-black/10">
                {([9, 13, 19] as const).map((sz) => (
                  <button
                    key={sz}
                    type="button"
                    onClick={() => setGoBoardSize(sz)}
                    className={`px-2 py-1.5 rounded-lg text-xs font-bold tabular-nums cursor-pointer ${
                      goBoardSize === sz ? 'bg-[#008069] text-white' : 'text-[#54656F]'
                    }`}
                  >
                    {sz}x{sz}
                  </button>
                ))}
              </div>
            </div>

            <button
              type="button"
              onClick={() => startGoGame(goBoardSize, goMode)}
              className="w-full py-2.5 px-4 rounded-xl bg-[#008069] hover:bg-[#006B57] text-white text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap min-h-[42px]"
            >
              {t.gameStartPlayBtn}
            </button>
          </section>
        )}

        {selectedGame === 'snakesladders' && (
          <div className="space-y-4">
            <section className="rounded-2xl border border-[#008069]/25 bg-[#F4FBF7] p-4 space-y-3">
              <div className="flex items-start justify-between gap-2.5">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-9 h-9 rounded-xl bg-[#008069]/15 text-[#008069] flex items-center justify-center shrink-0">
                    <Dices className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <h4 className="font-display text-sm font-bold text-[#111B21]">
                      {t.gameSnakesVsBotTitle}
                    </h4>
                    <p className="text-xs text-[#54656F]">
                      {t.gameSnakesVsBotDesc
                        .replace('{fee}', String(SL_BOT_ENTRY_FEE))
                        .replace('{reward}', String(SL_BOT_WIN_REWARD))}
                    </p>
                  </div>
                </div>

                <span
                  className={`text-[11px] font-bold tabular-nums shrink-0 whitespace-nowrap ${
                    remainingSlBotPlays > 0 ? 'text-[#008069]' : 'text-red-600'
                  }`}
                >
                  🪙 {petState.coins} · {remainingSlBotPlays}/{DAILY_SL_BOT_LIMIT}
                </span>
              </div>

              <button
                type="button"
                disabled={remainingSlBotPlays <= 0 || petState.coins < SL_BOT_ENTRY_FEE}
                onClick={startSnakesSoloGame}
                className="w-full py-2.5 px-4 rounded-xl bg-[#008069] hover:bg-[#006B57] disabled:bg-[#D1D7DB] disabled:text-[#54656F] text-white text-xs font-semibold transition-colors cursor-pointer disabled:cursor-not-allowed whitespace-nowrap min-h-[42px]"
              >
                {remainingSlBotPlays <= 0
                  ? t.slDailyBotLimitReached.replace('{max}', String(DAILY_SL_BOT_LIMIT))
                  : petState.coins < SL_BOT_ENTRY_FEE
                    ? t.slInsufficientCoinsBtn.replace('{fee}', String(SL_BOT_ENTRY_FEE))
                    : t.slPlayBotWithFeeBtn.replace('{fee}', String(SL_BOT_ENTRY_FEE))}
              </button>
            </section>

            {renderOnlineFriendInviteList('snakesladders')}
          </div>
        )}

        {selectedGame === 'tictactoe' && (
          <div className="space-y-4">
            <section className="rounded-2xl border border-[#E6ECE9] bg-[#F8FAFB] p-4 space-y-3">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-[#008069]/10 text-[#008069] flex items-center justify-center shrink-0">
                  <Bot className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <h4 className="font-display text-sm font-bold text-[#111B21]">
                    {t.gameVsBotSoloTitle}
                  </h4>
                  <p className="text-xs text-[#54656F]">{t.gameVsBotSoloDesc}</p>
                </div>
              </div>

              <div className="flex items-center justify-between gap-2 pt-1">
                <div className="grid grid-cols-2 p-1 bg-[#E6ECE9] rounded-xl shrink-0">
                  <button
                    type="button"
                    onClick={() => setBotDifficulty('easy')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer whitespace-nowrap min-h-[34px] ${
                      botDifficulty === 'easy'
                        ? 'bg-white text-[#008069] shadow-2xs'
                        : 'text-[#54656F] hover:text-[#111B21]'
                    }`}
                  >
                    {t.gameDiffEasy}
                  </button>
                  <button
                    type="button"
                    onClick={() => setBotDifficulty('hard')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer whitespace-nowrap min-h-[34px] ${
                      botDifficulty === 'hard'
                        ? 'bg-white text-[#008069] shadow-2xs'
                        : 'text-[#54656F] hover:text-[#111B21]'
                    }`}
                  >
                    {t.gameDiffHard}
                  </button>
                </div>

                <button
                  type="button"
                  onClick={startSoloGame}
                  className="flex-1 py-2.5 px-4 rounded-xl bg-[#008069] hover:bg-[#006B57] text-white text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap min-h-[42px]"
                >
                  {t.gameStartPlayBtn}
                </button>
              </div>
            </section>

            {renderOnlineFriendInviteList('tictactoe')}
          </div>
        )}

        {selectedGame === 'memory' && (
          <section className="rounded-2xl border border-[#E6ECE9] bg-[#F8FAFB] p-4 space-y-4">
            <div className="flex items-start justify-between gap-2.5">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-[#008069]/10 text-[#008069] flex items-center justify-center shrink-0">
                  <LayoutGrid className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <h4 className="font-display text-sm font-bold text-[#111B21]">
                    {t.gameMemoryCardTitle}
                  </h4>
                  <p className="text-xs text-[#54656F] tabular-nums">
                    {t.gameMemoryLevelRewardDetail
                      .replace('{pairs}', String(selectedLevelCfg.totalPairs))
                      .replace('{max}', String(selectedLevelCfg.maxWrong))
                      .replace('{coins}', String(selectedLevelCfg.rewardCoins))}
                  </p>
                </div>
              </div>

              <span
                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold tabular-nums shrink-0 whitespace-nowrap ${
                  remainingMemoryPlays > 0
                    ? 'bg-[#D9FDD3] text-[#005C4B]'
                    : 'bg-red-100 text-red-700'
                }`}
              >
                {t.gameMemoryDailyQuota
                  .replace('{remaining}', String(remainingMemoryPlays))
                  .replace('{max}', String(DAILY_MEMORY_LIMIT))}
              </span>
            </div>

            <div className="space-y-2">
              <p className="text-xs font-semibold text-[#54656F]">
                {t.gameSelectLevelLabel}
              </p>
              <div className="grid grid-cols-5 gap-1.5">
                {MEMORY_LEVELS.map((lvl) => {
                  const isUnlocked = lvl.level <= memoryUnlockedLevel;
                  const isActive = memoryLevel === lvl.level && isUnlocked;
                  return (
                    <button
                      key={lvl.level}
                      type="button"
                      disabled={!isUnlocked}
                      onClick={() => {
                        if (!isUnlocked) return;
                        setLobbyError(null);
                        setMemoryLevel(lvl.level);
                      }}
                      title={
                        !isUnlocked
                          ? t.gameMemoryLockedHint.replace('{prev}', String(lvl.level - 1))
                          : t.gameMemoryRewardBadge.replace('{coins}', String(lvl.rewardCoins))
                      }
                      className={`min-h-[50px] py-1.5 px-1 rounded-xl flex flex-col items-center justify-center gap-0.5 text-xs font-bold tabular-nums transition-colors border ${
                        !isUnlocked
                          ? 'bg-[#F0F2F5] text-[#8696A0] border-[#E6ECE9] cursor-not-allowed'
                          : isActive
                            ? 'bg-[#008069] text-white border-[#008069] shadow-xs cursor-pointer'
                            : 'bg-white text-[#3B4A54] border-[#E6ECE9] hover:border-[#008069]/40 cursor-pointer'
                      }`}
                    >
                      <span className="inline-flex items-center gap-1">
                        {!isUnlocked && <Lock className="w-3 h-3 shrink-0" aria-hidden="true" />}
                        <span>Lv.{lvl.level}</span>
                      </span>
                      <span
                        className={`text-[10px] font-semibold ${
                          !isUnlocked
                            ? 'text-[#8696A0]'
                            : isActive
                              ? 'text-[#D9FDD3]'
                              : 'text-[#008069]'
                        }`}
                      >
                        +{lvl.rewardCoins}🪙
                      </span>
                    </button>
                  );
                })}
              </div>
              {memoryUnlockedLevel < 5 && (
                <p className="text-[11px] text-[#54656F]">
                  {t.gameMemoryLockedHint.replace('{prev}', String(memoryUnlockedLevel))}
                </p>
              )}
            </div>

            <button
              type="button"
              disabled={remainingMemoryPlays <= 0}
              onClick={() => startMemoryLevel(memoryLevel)}
              className="w-full py-2.5 px-4 rounded-xl bg-[#008069] hover:bg-[#006B57] disabled:bg-[#D1D7DB] disabled:text-[#54656F] text-white text-xs font-semibold transition-colors cursor-pointer disabled:cursor-not-allowed whitespace-nowrap min-h-[44px]"
            >
              {remainingMemoryPlays <= 0
                ? t.gameMemoryDailyLimitReached.replace('{max}', String(DAILY_MEMORY_LIMIT))
                : t.gameStartMemoryBtn}
            </button>
          </section>
        )}
      </div>
    );
  };

  const renderLobby = () => {
    return (
      <div className="p-4 sm:p-5 space-y-4 max-h-[78vh] overflow-y-auto ssm-scroll">
        {lobbyError && (
          <div className="rounded-xl bg-red-50 border border-red-200 p-3 text-xs text-red-700 flex items-start gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{lobbyError}</span>
          </div>
        )}

        {incomingGameInvites.length > 0 && (
          <section className="space-y-2">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#008069]">
              {t.gameIncomingInvitesCount.replace('{n}', String(incomingGameInvites.length))}
            </h3>
            <div className="space-y-2">
              {incomingGameInvites.map((invite) => {
                const isBusy = processingInviteId === invite.id;
                const isSnakes = invite.gameType === 'snakesladders';
                return (
                  <div
                    key={invite.id}
                    className="rounded-xl border border-[#008069]/30 bg-[#F4FBF7] p-3.5 flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <Avatar
                        name={invite.fromName}
                        color="#008069"
                        photoURL={invite.fromPhotoURL}
                        size="md"
                      />
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-[#111B21] truncate">
                          {(isSnakes ? t.inviteBannerSnakes : t.inviteBannerTicTacToe).replace(
                            '{name}',
                            invite.fromName
                          )}
                        </p>
                        <p className="text-[11px] text-[#54656F] mt-0.5">
                          {isSnakes ? t.gameSnakesSubTitle : t.gameTttSubTitle}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => void handleAcceptInvite(invite)}
                        className="px-3 py-2 rounded-xl bg-[#25D366] hover:bg-[#1FB858] disabled:opacity-60 text-white text-xs font-semibold flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap"
                      >
                        <Check className="w-3.5 h-3.5" />
                        <span>{t.accept}</span>
                      </button>
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => void handleDeclineInvite(invite.id)}
                        className="px-3 py-2 rounded-xl border border-[#D1D7DB] bg-white hover:bg-red-50 hover:border-red-200 hover:text-red-600 disabled:opacity-60 text-[#54656F] text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
                      >
                        {t.decline}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {outgoingPendingInvite && (
          <section className="rounded-xl border border-amber-200 bg-amber-50 p-3.5 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <Clock className="w-5 h-5 text-amber-700 shrink-0" />
              <p className="text-xs font-semibold text-amber-950 truncate">
                {t.gameWaitingInvite
                  .replace('{name}', outgoingPendingInvite.toName)
                  .replace(
                    '{game}',
                    outgoingPendingInvite.gameType === 'snakesladders'
                      ? t.tabSnakesLadders
                      : t.tabTicTacToe
                  )}
              </p>
            </div>
            <button
              type="button"
              disabled={processingInviteId === outgoingPendingInvite.id}
              onClick={() => void handleCancelPendingInvite()}
              className="px-3 py-1.5 rounded-lg bg-white border border-amber-300 hover:bg-amber-100 text-xs font-semibold text-amber-900 shrink-0 transition-colors cursor-pointer whitespace-nowrap"
            >
              {t.gameCancelInviteBtn}
            </button>
          </section>
        )}

        {selectedGame ? (
          renderSelectedGameMenu()
        ) : (
          <div className="space-y-3">
            <p className="text-xs text-[#54656F] text-center">{t.gameChooseHint}</p>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {/* Game Icon 1: Snakes & Ladders */}
              <button
                type="button"
                onClick={() => setSelectedGame('snakesladders')}
                className="group rounded-2xl border border-[#E6ECE9] bg-[#F8FAFB] hover:bg-[#F4FBF7] hover:border-[#008069]/40 active:scale-[0.97] p-3 flex flex-col items-center justify-center gap-2 min-h-[118px] transition-all cursor-pointer"
              >
                <div className="w-12 h-12 rounded-2xl bg-[#008069]/12 text-[#008069] group-hover:bg-[#008069] group-hover:text-white flex items-center justify-center transition-colors shadow-2xs">
                  <Dices className="w-6 h-6" />
                </div>
                <div className="text-center space-y-0.5 w-full">
                  <p className="font-display text-xs font-bold text-[#111B21] leading-tight line-clamp-2">
                    {t.tabSnakesLadders}
                  </p>
                  <p className="text-[10px] text-[#54656F] truncate tabular-nums">
                    {t.gameSnakesTileSub.replace('{n}', String(remainingSlBotPlays))}
                  </p>
                </div>
              </button>

              {/* Game Icon 2: Tic-Tac-Toe */}
              <button
                type="button"
                onClick={() => setSelectedGame('tictactoe')}
                className="group rounded-2xl border border-[#E6ECE9] bg-[#F8FAFB] hover:bg-[#F4FBF7] hover:border-[#008069]/40 active:scale-[0.97] p-3 flex flex-col items-center justify-center gap-2 min-h-[118px] transition-all cursor-pointer"
              >
                <div className="w-12 h-12 rounded-2xl bg-amber-500/15 text-amber-700 group-hover:bg-amber-600 group-hover:text-white flex items-center justify-center transition-colors shadow-2xs">
                  <svg
                    viewBox="0 0 28 28"
                    className="w-6 h-6"
                    fill="none"
                    aria-hidden="true"
                  >
                    <path
                      d="M5 5L11 11M11 5L5 11"
                      stroke="currentColor"
                      strokeWidth="2.5"
                      strokeLinecap="round"
                    />
                    <circle
                      cx="20"
                      cy="20"
                      r="3.2"
                      stroke="currentColor"
                      strokeWidth="2.5"
                    />
                    <path
                      d="M14 4V24M4 14H24"
                      stroke="currentColor"
                      strokeWidth="1.6"
                      strokeLinecap="round"
                      opacity="0.45"
                    />
                  </svg>
                </div>
                <div className="text-center space-y-0.5 w-full">
                  <p className="font-display text-xs font-bold text-[#111B21] leading-tight line-clamp-2">
                    {t.tabTicTacToe}
                  </p>
                  <p className="text-[10px] text-[#54656F] truncate">
                    {t.gameTileSoloOnline}
                  </p>
                </div>
              </button>

              {/* Game Icon 3: Memory Match */}
              <button
                type="button"
                onClick={() => setSelectedGame('memory')}
                className="group rounded-2xl border border-[#E6ECE9] bg-[#F8FAFB] hover:bg-[#F4FBF7] hover:border-[#008069]/40 active:scale-[0.97] p-3 flex flex-col items-center justify-center gap-2 min-h-[118px] transition-all cursor-pointer"
              >
                <div className="w-12 h-12 rounded-2xl bg-sky-500/15 text-sky-700 group-hover:bg-sky-600 group-hover:text-white flex items-center justify-center transition-colors shadow-2xs">
                  <LayoutGrid className="w-6 h-6" />
                </div>
                <div className="text-center space-y-0.5 w-full">
                  <p className="font-display text-xs font-bold text-[#111B21] leading-tight line-clamp-2">
                    {t.tabMemory}
                  </p>
                  <p className="text-[10px] text-[#54656F] truncate tabular-nums">
                    {t.gameMemoryTileSub.replace('{n}', String(remainingMemoryPlays))}
                  </p>
                </div>
              </button>

              {/* Game Icon 4: Go / Weiqi (Vector Board) */}
              <button
                type="button"
                onClick={() => setSelectedGame('go')}
                className="group rounded-2xl border border-[#E6ECE9] bg-[#F8FAFB] hover:bg-[#F4FBF7] hover:border-[#008069]/40 active:scale-[0.97] p-3 flex flex-col items-center justify-center gap-2 min-h-[118px] transition-all cursor-pointer"
              >
                <div className="w-12 h-12 rounded-2xl bg-amber-600/15 text-amber-800 group-hover:bg-amber-700 group-hover:text-white flex items-center justify-center transition-colors shadow-2xs">
                  <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true">
                    <circle cx="9" cy="11" r="5" fill="currentColor" />
                    <circle cx="15" cy="13" r="5" fill="#FFFFFF" stroke="currentColor" strokeWidth="1.6" />
                  </svg>
                </div>
                <div className="text-center space-y-0.5 w-full">
                  <p className="font-display text-xs font-bold text-[#111B21] leading-tight line-clamp-2">
                    Go / Weiqi
                  </p>
                  <p className="text-[10px] text-[#54656F] truncate">
                    {isEn ? 'Territory' : 'Wilayah'}
                  </p>
                </div>
              </button>
            </div>
          </div>
        )}
      </div>
    );
  };

  const memoryCols =
    (MEMORY_LEVELS.find((l) => l.level === memoryLevel) || MEMORY_LEVELS[0]).cols;

  const isSnakesModeActive =
    snakesSoloActive || Boolean(activeGame && activeGame.gameType === 'snakesladders');

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="ssm-game-hub-title"
    >
      <div
        className="fixed inset-0 bg-black/45 backdrop-blur-[1px]"
        onClick={activeGame ? undefined : onClose}
        aria-hidden="true"
      />

      <div
        className={`relative z-10 w-full ${
          isSnakesModeActive ||
          goActive ||
          (memoryActive && !activeGame && !soloActive && memoryCols >= 5)
            ? 'max-w-lg'
            : 'max-w-md'
        } bg-white rounded-2xl shadow-2xl border border-black/5 overflow-hidden`}
      >
        <header className="bg-[#008069] text-white px-5 py-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <Gamepad2 className="w-5 h-5 shrink-0" />
            <h2
              id="ssm-game-hub-title"
              className="font-display text-base font-semibold truncate"
            >
              {activeGame
                ? activeGame.gameType === 'snakesladders'
                  ? t.gameArenaHeaderTemplate.replace('{name}', t.tabSnakesLadders)
                  : t.gameArenaHeaderTemplate.replace('{name}', t.tabTicTacToe)
                : snakesSoloActive
                  ? t.gameSnakesSoloTitle
                  : goActive
                    ? 'Go / Weiqi'
                    : soloActive
                      ? t.gameSoloModeTemplate.replace('{name}', t.tabTicTacToe)
                      : memoryActive
                        ? t.gameSoloModeTemplate.replace('{name}', t.tabMemory)
                        : selectedGame === 'snakesladders'
                          ? t.tabSnakesLadders
                          : selectedGame === 'tictactoe'
                            ? t.tabTicTacToe
                            : selectedGame === 'go'
                              ? 'Go / Weiqi'
                              : selectedGame === 'memory'
                                ? t.tabMemory
                                : t.gameArenaTitle}
            </h2>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() => {
                setIsSoundEnabled((prev) => {
                  const next = !prev;
                  if (next) {
                    unlockGameAudio();
                  } else {
                    stopGameBgm();
                  }
                  return next;
                });
              }}
              aria-label={isSoundEnabled ? t.gameSoundMuteAria : t.gameSoundUnmuteAria}
              title={isSoundEnabled ? t.gameSoundOnTitle : t.gameSoundOffTitle}
              className="w-9 h-9 rounded-full flex items-center justify-center hover:bg-white/15 transition-colors cursor-pointer"
            >
              {isSoundEnabled ? (
                <Volume2 className="w-4 h-4" />
              ) : (
                <VolumeX className="w-4 h-4" />
              )}
            </button>
            <button
              type="button"
              onClick={() => {
                clearMismatchTimer();
                clearRewardToastTimer();
                stopGameBgm();
                if (activeGame) {
                  if (activeGame.status === 'playing') {
                    void handleMultiExit();
                  } else {
                    onClearFinishedGame();
                  }
                }
                setSelectedGame(null);
                setSoloActive(false);
                setSnakesSoloActive(false);
                setGoActive(false);
                setMemoryActive(false);
                onClose();
              }}
              aria-label={t.gameArenaCloseAria}
              className="w-9 h-9 -mr-1.5 rounded-full flex items-center justify-center hover:bg-white/15 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </header>

        {activeGame && activeGame.gameType === 'snakesladders' ? (
          <SnakesAndLaddersArena
            currentUser={currentUser}
            isSoundEnabled={isSoundEnabled}
            multiGame={activeGame}
            onExitToLobby={() => {
              stopGameBgm();
              onClearFinishedGame();
            }}
            onAwardCoins={awardPetCoins}
          />
        ) : activeGame ? (
          renderMultiplayerArena(activeGame)
        ) : snakesSoloActive ? (
          <SnakesAndLaddersArena
            currentUser={currentUser}
            isSoundEnabled={isSoundEnabled}
            multiGame={null}
            remainingSoloPlays={remainingSlBotPlays}
            maxSoloPlays={DAILY_SL_BOT_LIMIT}
            currentCoins={petState.coins}
            entryFee={SL_BOT_ENTRY_FEE}
            onConsumeSoloPlay={consumeSnakesBotPlay}
            onExitToLobby={() => setSnakesSoloActive(false)}
            onAwardCoins={awardPetCoins}
          />
        ) : goActive ? (
          renderGoArena()
        ) : soloActive ? (
          renderSoloArena()
        ) : memoryActive ? (
          renderMemoryArena()
        ) : (
          renderLobby()
        )}

        {rewardToast && (
          <div
            role="status"
            aria-live="polite"
            className="pointer-events-none absolute top-16 left-1/2 -translate-x-1/2 z-30 px-3.5 py-2 rounded-xl bg-[#111B21]/92 text-white text-xs font-semibold shadow-lg whitespace-nowrap"
          >
            {rewardToast}
          </div>
        )}
      </div>
    </div>
  );
};