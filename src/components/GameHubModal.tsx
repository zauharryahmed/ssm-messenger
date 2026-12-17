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
  acceptMiniChessInvite,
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
  recordArenaMissionGame,
  type ArenaMissionGameId,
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
import { MiniChessLogoIcon, SsmMiniChessFlow } from '../games/ssmMiniChess';
import { useTranslation } from '../i18n/LanguageContext';

interface GameHubModalProps {
  isOpen: boolean;
  currentUser: UserProfile;
  incomingGameInvites: GameInvite[];
  outgoingPendingInvite: GameInvite | null;
  outgoingMiniChessInvites: GameInvite[];
  activeMiniChessRoomId: string | null;
  activeGame: GameInvite | null;
  onClose: () => void;
  onClearFinishedGame: () => void;
  onClearMiniChessRoom: () => void;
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
  outgoingMiniChessInvites,
  activeMiniChessRoomId,
  activeGame,
  onClose,
  onClearFinishedGame,
  onClearMiniChessRoom,
}) => {
  const { t } = useTranslation();
  const [selectedGame, setSelectedGame] = useState<'snakesladders' | 'tictactoe' | 'memory' | null>(null);

  // Solo Bot State (Tic-Tac-Toe)
  const [soloActive, setSoloActive] = useState(false);
  const [botDifficulty, setBotDifficulty] = useState<BotDifficulty>('hard');
  const [soloBoard, setSoloBoard] = useState<TicTacToeCell[]>(EMPTY_TICTACTOE_BOARD);
  const [soloTurn, setSoloTurn] = useState<'X' | 'O'>('X');
  const [soloScores, setSoloScores] = useState({ win: 0, draw: 0, lose: 0 });
  const soloLastScoredRef = useRef<string | null>(null);

  // Solo Bot State (Snakes & Ladders 100 Kotak)
  const [snakesSoloActive, setSnakesSoloActive] = useState(false);

  // Solo Bot State (SSM Mini Chess 6x6)
  const [miniChessActive, setMiniChessActive] = useState(false);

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

  const recordArenaGamePlayed = (gameId: ArenaMissionGameId) => {
    const rawUserPet = currentUserPetRef.current;
    const fromUser = rawUserPet ? normalizePet(rawUserPet) : null;
    const prev =
      fromUser && fromUser.lastUpdated > petStateRef.current.lastUpdated
        ? fromUser
        : petStateRef.current;
    const nextNow = Math.max(Date.now(), prev.lastUpdated + 1);
    const decayedBase = applyPetDecay(prev, nextNow).pet;
    const recorded = recordArenaMissionGame(decayedBase, gameId, nextNow);
    if (!recorded.changed) return;

    petStateRef.current = recorded.pet;
    setPetState(recorded.pet);
    void saveUserPet(currentUser.uid, recorded.pet);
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

  // Auto-open Mini Chess Waiting Room when an accepted Mini Chess room is active
  useEffect(() => {
    if (isOpen && activeMiniChessRoomId) {
      setMiniChessActive(true);
      setSelectedGame(null);
      setSoloActive(false);
      setSnakesSoloActive(false);
      setMemoryActive(false);
      setLobbyError(null);
    }
  }, [isOpen, activeMiniChessRoomId]);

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
      setMiniChessActive(false);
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
      setMiniChessActive(false);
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

  // Solo Tic-Tac-Toe match end sound & score update (tanpa hadiah koin)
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

  // Multiplayer Tic-Tac-Toe opponent move SFX & match end fanfare (tanpa hadiah koin)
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

  const startSoloGame = () => {
    unlockGameAudio();
    setSoloBoard([...EMPTY_TICTACTOE_BOARD]);
    setSoloTurn('X');
    soloLastScoredRef.current = null;
    setSoloActive(true);
    setSnakesSoloActive(false);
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
    recordArenaGamePlayed('memory');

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

    // Mismatch case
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
    recordArenaGamePlayed('tictactoe');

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
      if (invite.gameType === 'minichess') {
        await acceptMiniChessInvite(invite, currentUser);
        setMiniChessActive(true);
        setSelectedGame(null);
        setSoloActive(false);
        setSnakesSoloActive(false);
        setMemoryActive(false);
      } else {
        await acceptGameInvite(invite.id);
        if (isSoundEnabled) {
          startGameBgm();
        }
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
      recordArenaGamePlayed('tictactoe');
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
                : t.tabMemory}
          </span>
        </div>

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
                const isMiniChess = invite.gameType === 'minichess';
                const bannerTemplate = isMiniChess
                  ? t.inviteBannerMiniChess
                  : isSnakes
                    ? t.inviteBannerSnakes
                    : t.inviteBannerTicTacToe;
                const subLabel = isMiniChess
                  ? t.gameMiniChessSubTitle
                  : isSnakes
                    ? t.gameSnakesSubTitle
                    : t.gameTttSubTitle;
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
                          {bannerTemplate.replace('{name}', invite.fromName)}
                        </p>
                        <p className="text-[11px] text-[#54656F] mt-0.5">
                          {subLabel}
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

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 sm:gap-3">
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

              {/* Game Icon 4: SSM Mini Chess */}
              <button
                type="button"
                onClick={() => {
                  setLobbyError(null);
                  setMiniChessActive(true);
                }}
                className="group rounded-2xl border border-[#E6ECE9] bg-[#F8FAFB] hover:bg-[#F4FBF7] hover:border-[#008069]/40 active:scale-[0.97] p-3 flex flex-col items-center justify-center gap-2 min-h-[118px] transition-all cursor-pointer"
              >
                <div className="w-12 h-12 rounded-2xl bg-emerald-600/15 text-emerald-700 group-hover:bg-[#008069] group-hover:text-white flex items-center justify-center transition-colors shadow-2xs">
                  <MiniChessLogoIcon className="w-6 h-6" />
                </div>
                <div className="text-center space-y-0.5 w-full">
                  <p className="font-display text-xs font-bold text-[#111B21] leading-tight line-clamp-2">
                    SSM Mini Chess
                  </p>
                  <p className="text-[10px] text-[#54656F] truncate tabular-nums">
                    6x6 · Bot / Friend · Top 2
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
  const isMiniChessFullscreen =
    miniChessActive &&
    !activeGame &&
    !snakesSoloActive &&
    !soloActive &&
    !memoryActive;

  return (
    <div
      className={`fixed inset-0 z-50 flex items-center justify-center ${
        isMiniChessFullscreen ? 'p-0 lg:p-3' : 'p-4'
      }`}
      role="dialog"
      aria-modal="true"
      aria-labelledby={isMiniChessFullscreen ? undefined : 'ssm-game-hub-title'}
      aria-label={isMiniChessFullscreen ? 'SSM Mini Chess' : undefined}
    >
      <div
        className="fixed inset-0 bg-black/45 backdrop-blur-[1px]"
        onClick={activeGame ? undefined : onClose}
        aria-hidden="true"
      />

      <div
        className={`relative z-10 w-full ${
          isMiniChessFullscreen
            ? 'max-w-6xl h-dvh max-h-dvh lg:h-auto lg:max-h-[95dvh] rounded-none lg:rounded-2xl flex flex-col'
            : isSnakesModeActive ||
                (memoryActive && !activeGame && !soloActive && memoryCols >= 5)
              ? 'max-w-lg rounded-2xl'
              : 'max-w-md rounded-2xl'
        } bg-white shadow-2xl border border-black/5 overflow-hidden`}
      >
        {!isMiniChessFullscreen && (
          <header className="bg-[#008069] text-white flex items-center justify-between gap-3 shrink-0 px-5 py-4">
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
                    : soloActive
                      ? t.gameSoloModeTemplate.replace('{name}', t.tabTicTacToe)
                      : memoryActive
                        ? t.gameSoloModeTemplate.replace('{name}', t.tabMemory)
                        : selectedGame === 'snakesladders'
                          ? t.tabSnakesLadders
                          : selectedGame === 'tictactoe'
                            ? t.tabTicTacToe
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
              {!(activeGame && activeGame.status === 'playing') && (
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
                    setMiniChessActive(false);
                    setMemoryActive(false);
                    onClearMiniChessRoom();
                    onClose();
                  }}
                  aria-label={t.gameArenaCloseAria}
                  className="w-9 h-9 -mr-1.5 rounded-full flex items-center justify-center hover:bg-white/15 transition-colors cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              )}
            </div>
          </header>
        )}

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
            onGameplayActive={() => recordArenaGamePlayed('snakesladders')}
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
            onGameplayActive={() => recordArenaGamePlayed('snakesladders')}
          />
        ) : miniChessActive ? (
          <SsmMiniChessFlow
            isOpen={isOpen}
            currentUser={currentUser}
            friendsWithPresence={sortedFriendsWithPresence}
            outgoingMiniChessInvites={outgoingMiniChessInvites}
            activeRoomId={activeMiniChessRoomId}
            isSoundEnabled={isSoundEnabled}
            onToggleSound={() => {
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
            onExitToLobby={() => {
              setMiniChessActive(false);
              onClearMiniChessRoom();
            }}
            onClearRoom={onClearMiniChessRoom}
            onAwardCoins={awardPetCoins}
            onGameplayActive={() => recordArenaGamePlayed('minichess')}
          />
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