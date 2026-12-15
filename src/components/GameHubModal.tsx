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
  applyPetDecay,
  applyPetXpAndCoins,
  createDefaultPet,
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
import { useTranslation } from '../i18n/LanguageContext';
import { Avatar } from './Avatar';
import { SnakesAndLaddersArena } from './SnakesAndLaddersArena';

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

  // Solo Bot State (Tic-Tac-Toe)
  const [soloActive, setSoloActive] = useState(false);
  const [botDifficulty, setBotDifficulty] = useState<BotDifficulty>('hard');
  const [soloBoard, setSoloBoard] = useState<TicTacToeCell[]>(EMPTY_TICTACTOE_BOARD);
  const [soloTurn, setSoloTurn] = useState<'X' | 'O'>('X');
  const [soloScores, setSoloScores] = useState({ win: 0, lose: 0, draw: 0 });
  const soloRoundScoredRef = useRef(false);

  // Solo Snakes & Ladders State
  const [snakesSoloActive, setSnakesSoloActive] = useState(false);

  // Memory / Tebak Gambar State (Solo)
  const [memoryActive, setMemoryActive] = useState(false);
  const [memoryLevel, setMemoryLevel] = useState(1);
  const [memoryCards, setMemoryCards] = useState<MemoryCardItem[]>(() =>
    createMemoryDeck(1)
  );
  const [flippedIndices, setFlippedIndices] = useState<number[]>([]);
  const [wrongCount, setWrongCount] = useState(0);
  const [isCheckingMismatch, setIsCheckingMismatch] = useState(false);
  const [memoryStatus, setMemoryStatus] = useState<
    'playing' | 'level_won' | 'all_cleared' | 'game_over'
  >('playing');
  const mismatchTimerRef = useRef<number | null>(null);
  const memoryRewardedLevelRef = useRef<number>(0);

  // Sound toggle (default ON)
  const [isSoundEnabled, setIsSoundEnabled] = useState(true);

  // Pet Coin reward state
  const initialPet = useMemo(
    () => (currentUser.pet ? normalizePet(currentUser.pet) : createDefaultPet()),
    [currentUser.pet]
  );
  const [petState, setPetState] = useState<UserPet>(initialPet);
  const petStateRef = useRef<UserPet>(initialPet);
  petStateRef.current = petState;
  const [rewardToast, setRewardToast] = useState<string | null>(null);
  const rewardToastTimerRef = useRef<number | null>(null);

  // Multiplayer Lobby & Presence State
  const [inviteGameMode, setInviteGameMode] = useState<'tictactoe' | 'snakesladders'>(
    'snakesladders'
  );
  const [presenceByPin, setPresenceByPin] = useState<
    Record<string, PinDirectoryEntry>
  >({});
  const [invitingUid, setInvitingUid] = useState<string | null>(null);
  const [processingInviteId, setProcessingInviteId] = useState<string | null>(null);
  const [submittingMove, setSubmittingMove] = useState(false);
  const [lobbyError, setLobbyError] = useState<string | null>(null);
  const [nowTick, setNowTick] = useState(() => Date.now());

  const prevActiveGameIdRef = useRef<string | null>(null);
  const prevActiveStatusRef = useRef<string | null>(null);
  const prevActiveTurnRef = useRef<string | null>(null);
  const prevActiveWinnerRef = useRef<string | null | undefined>(undefined);
  const lastLocalBoardSigRef = useRef<string | null>(null);
  const scoredMultiGameRef = useRef<string | null>(null);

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

  const awardPetCoins = (coinsGain: number) => {
    const fromUser = currentUser.pet ? normalizePet(currentUser.pet) : null;
    const prev =
      fromUser && fromUser.lastUpdated > petStateRef.current.lastUpdated
        ? fromUser
        : petStateRef.current;
    const nextNow = Math.max(Date.now(), prev.lastUpdated + 1);
    const decayedBase = applyPetDecay(prev, nextNow).pet;
    const nextPet = normalizePet(
      applyPetXpAndCoins(decayedBase, 0, coinsGain, nextNow).pet,
      nextNow
    );
    petStateRef.current = nextPet;
    setPetState(nextPet);
    void saveUserPet(currentUser.uid, nextPet);

    clearRewardToastTimer();
    setRewardToast(
      isEn
        ? `+${coinsGain} Coins for ${nextPet.name}!`
        : `+${coinsGain} Koin untuk ${nextPet.name}!`
    );
    rewardToastTimerRef.current = window.setTimeout(() => {
      setRewardToast(null);
      rewardToastTimerRef.current = null;
    }, 3000);
  };

  useEffect(() => {
    if (!currentUser.pet) return;
    const incoming = normalizePet(currentUser.pet);
    if (incoming.lastUpdated > petStateRef.current.lastUpdated) {
      petStateRef.current = incoming;
      setPetState(incoming);
    }
  }, [currentUser.pet]);

  useEffect(() => {
    if (!isOpen) {
      clearMismatchTimer();
      clearRewardToastTimer();
      setRewardToast(null);
      setLobbyError(null);
      setSoloActive(false);
      setSnakesSoloActive(false);
      setMemoryActive(false);
      setIsCheckingMismatch(false);
      stopGameBgm();
    }
  }, [isOpen]);

  useEffect(() => {
    return () => {
      clearMismatchTimer();
      clearRewardToastTimer();
      stopGameBgm();
    };
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    const interval = window.setInterval(() => setNowTick(Date.now()), 20_000);
    return () => window.clearInterval(interval);
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen || !isFirebaseConfigured) {
      setPresenceByPin({});
      return;
    }

    const friends = currentUser.friends || [];
    const pins = Array.from(
      new Set(friends.map((f) => f.pin).filter((pin): pin is string => Boolean(pin)))
    );

    if (pins.length === 0) {
      setPresenceByPin({});
      return;
    }

    const unsubscribers = pins.map((pin) => {
      const ref = doc(db, 'pinDirectory', pin);
      return onSnapshot(ref, (snap) => {
        setPresenceByPin((prev) => {
          if (!snap.exists()) {
            const next = { ...prev };
            delete next[pin];
            return next;
          }
          return {
            ...prev,
            [pin]: snap.data() as PinDirectoryEntry,
          };
        });
      });
    });

    return () => {
      unsubscribers.forEach((unsub) => unsub());
    };
  }, [isOpen, currentUser.friends]);

  const soloEvaluation = useMemo(() => evaluateTicTacToe(soloBoard), [soloBoard]);

  const multiEvaluation = useMemo(() => {
    if (!activeGame || activeGame.gameType !== 'tictactoe') {
      return { winner: null, line: null };
    }
    return evaluateTicTacToe(activeGame.board ?? EMPTY_TICTACTOE_BOARD);
  }, [activeGame]);

  useEffect(() => {
    if (!activeGame || activeGame.gameType !== 'tictactoe') {
      prevActiveGameIdRef.current = null;
      prevActiveStatusRef.current = null;
      prevActiveTurnRef.current = null;
      prevActiveWinnerRef.current = undefined;
      scoredMultiGameRef.current = null;
      return;
    }

    const boardSig = `${activeGame.id}:${(activeGame.board ?? EMPTY_TICTACTOE_BOARD).join(',')}`;
    const isSameGame = prevActiveGameIdRef.current === activeGame.id;
    const boardChanged = lastLocalBoardSigRef.current !== boardSig;
    const turnChangedToMe =
      isSameGame &&
      activeGame.status === 'playing' &&
      !activeGame.winner &&
      activeGame.turn === currentUser.uid &&
      prevActiveTurnRef.current !== currentUser.uid;

    if (
      isSameGame &&
      activeGame.status === 'playing' &&
      !activeGame.winner &&
      boardChanged &&
      (prevActiveTurnRef.current !== activeGame.turn || turnChangedToMe) &&
      isSoundEnabled
    ) {
      const playerX = activeGame.playerX ?? activeGame.fromUid;
      const movedSymbol: 'X' | 'O' =
        activeGame.turn === currentUser.uid
          ? playerX === currentUser.uid
            ? 'O'
            : 'X'
          : playerX === currentUser.uid
            ? 'X'
            : 'O';
      playGameTone(movedSymbol === 'X' ? 'moveX' : 'moveO');
    }

    const playerX = activeGame.playerX ?? activeGame.fromUid;
    const mySymbol: 'X' | 'O' = playerX === currentUser.uid ? 'X' : 'O';
    const winnerChanged =
      isSameGame &&
      activeGame.winner !== null &&
      activeGame.winner !== undefined &&
      activeGame.winner !== prevActiveWinnerRef.current;

    if (winnerChanged) {
      if (activeGame.winner === 'draw') {
        if (isSoundEnabled) playGameTone('draw');
      } else if (activeGame.winner === mySymbol) {
        if (isSoundEnabled) playGameTone('win');
        const scoreKey = `${activeGame.id}:${(activeGame.board ?? []).join(',')}:${activeGame.winner}`;
        if (scoredMultiGameRef.current !== scoreKey) {
          scoredMultiGameRef.current = scoreKey;
          awardPetCoins(20);
        }
      } else {
        if (isSoundEnabled) playGameTone('lose');
      }
    }

    if (
      isSameGame &&
      prevActiveStatusRef.current === 'playing' &&
      activeGame.status === 'finished' &&
      isSoundEnabled
    ) {
      playGameTone('draw');
    }

    lastLocalBoardSigRef.current = boardSig;
    prevActiveGameIdRef.current = activeGame.id;
    prevActiveStatusRef.current = activeGame.status;
    prevActiveTurnRef.current = activeGame.turn;
    prevActiveWinnerRef.current = activeGame.winner;
  }, [activeGame, currentUser.uid, isSoundEnabled]);

  useEffect(() => {
    if (!soloActive || soloEvaluation.winner === null) return;
    if (soloRoundScoredRef.current) return;
    soloRoundScoredRef.current = true;

    if (soloEvaluation.winner === 'X') {
      setSoloScores((prev) => ({ ...prev, win: prev.win + 1 }));
      if (isSoundEnabled) playGameTone('win');
      awardPetCoins(10);
    } else if (soloEvaluation.winner === 'O') {
      setSoloScores((prev) => ({ ...prev, lose: prev.lose + 1 }));
      if (isSoundEnabled) playGameTone('lose');
    } else if (soloEvaluation.winner === 'draw') {
      setSoloScores((prev) => ({ ...prev, draw: prev.draw + 1 }));
      if (isSoundEnabled) playGameTone('draw');
    }
  }, [soloActive, soloEvaluation.winner, isSoundEnabled]);

  useEffect(() => {
    if (!soloActive) return;
    if (soloEvaluation.winner !== null) return;
    if (soloTurn !== 'O') return;

    const timer = window.setTimeout(() => {
      const botIdx = chooseBotMove(soloBoard, botDifficulty);
      if (botIdx === null) return;
      setSoloBoard((prev) => {
        if (prev[botIdx] !== '') return prev;
        const evalNow = evaluateTicTacToe(prev);
        if (evalNow.winner !== null) return prev;
        const next = [...prev];
        next[botIdx] = 'O';
        if (isSoundEnabled && evaluateTicTacToe(next).winner === null) {
          playGameTone('moveO');
        }
        return next;
      });
      setSoloTurn('X');
    }, 340);

    return () => window.clearTimeout(timer);
  }, [soloActive, soloTurn, soloBoard, soloEvaluation.winner, botDifficulty, isSoundEnabled]);

  const sortedFriendsWithPresence = useMemo(() => {
    const friends = currentUser.friends || [];
    return friends
      .map((friend) => {
        const dirEntry = friend.pin ? presenceByPin[friend.pin] : undefined;
        const isOnline = isContactEffectivelyOnline(
          {
            isOnline: dirEntry?.isOnline ?? friend.isOnline,
            lastSeen: dirEntry?.lastSeen ?? friend.lastSeen,
          },
          nowTick
        );
        return { friend, isOnline };
      })
      .sort((a, b) => {
        if (a.isOnline !== b.isOnline) return a.isOnline ? -1 : 1;
        return a.friend.displayName.localeCompare(b.friend.displayName, isEn ? 'en' : 'id');
      });
  }, [currentUser.friends, presenceByPin, nowTick, isEn]);

  const onlineFriendsCount = useMemo(
    () => sortedFriendsWithPresence.filter((item) => item.isOnline).length,
    [sortedFriendsWithPresence]
  );

  if (!isOpen) return null;

  const startSoloGame = () => {
    unlockGameAudio();
    if (isSoundEnabled) {
      startGameBgm();
      playGameTone('click');
    }
    clearMismatchTimer();
    setMemoryActive(false);
    setSnakesSoloActive(false);
    setLobbyError(null);
    setSoloBoard(EMPTY_TICTACTOE_BOARD);
    setSoloTurn('X');
    soloRoundScoredRef.current = false;
    setSoloActive(true);
  };

  const startSnakesSoloGame = () => {
    unlockGameAudio();
    if (isSoundEnabled) {
      startGameBgm();
      playGameTone('click');
    }
    clearMismatchTimer();
    setMemoryActive(false);
    setSoloActive(false);
    setLobbyError(null);
    setSnakesSoloActive(true);
  };

  const resetSoloGame = () => {
    unlockGameAudio();
    if (isSoundEnabled) {
      startGameBgm();
      playGameTone('click');
    }
    setSoloBoard(EMPTY_TICTACTOE_BOARD);
    setSoloTurn('X');
    soloRoundScoredRef.current = false;
  };

  const handleSoloCellClick = (index: number) => {
    if (!soloActive || soloTurn !== 'X' || soloEvaluation.winner !== null) return;
    if (soloBoard[index] !== '') return;
    unlockGameAudio();
    if (isSoundEnabled) {
      startGameBgm();
    }
    const next = [...soloBoard];
    next[index] = 'X';
    setSoloBoard(next);
    if (isSoundEnabled && evaluateTicTacToe(next).winner === null) {
      playGameTone('moveX');
    }
    setSoloTurn('O');
  };

  const startMemoryLevel = (levelNum: number) => {
    const clampedLevel = Math.max(1, Math.min(MEMORY_LEVELS.length, levelNum));
    unlockGameAudio();
    if (isSoundEnabled) {
      startGameBgm();
      playGameTone('click');
    }
    clearMismatchTimer();
    setSoloActive(false);
    setSnakesSoloActive(false);
    setLobbyError(null);
    setMemoryLevel(clampedLevel);
    setMemoryCards(createMemoryDeck(clampedLevel));
    setFlippedIndices([]);
    setWrongCount(0);
    setIsCheckingMismatch(false);
    setMemoryStatus('playing');
    setMemoryActive(true);
  };

  const exitMemoryToLobby = () => {
    clearMismatchTimer();
    stopGameBgm();
    setIsCheckingMismatch(false);
    setFlippedIndices([]);
    setMemoryStatus('playing');
    setMemoryActive(false);
  };

  const handleMemoryCardClick = (index: number) => {
    if (!memoryActive || memoryStatus !== 'playing' || isCheckingMismatch) return;
    if (flippedIndices.length >= 2) return;
    const targetCard = memoryCards[index];
    if (!targetCard || targetCard.isFlipped || targetCard.isMatched) return;

    unlockGameAudio();
    if (isSoundEnabled) {
      startGameBgm();
      playGameTone('flip');
    }

    const nextCards = memoryCards.map((card, idx) =>
      idx === index ? { ...card, isFlipped: true } : card
    );
    const nextFlipped = [...flippedIndices, index];

    setMemoryCards(nextCards);
    setFlippedIndices(nextFlipped);

    if (nextFlipped.length < 2) return;

    const [firstIdx, secondIdx] = nextFlipped;
    const firstCard = nextCards[firstIdx];
    const secondCard = nextCards[secondIdx];

    if (firstCard.pairId === secondCard.pairId) {
      const matchedCards = nextCards.map((card, idx) =>
        idx === firstIdx || idx === secondIdx ? { ...card, isMatched: true } : card
      );
      setMemoryCards(matchedCards);
      setFlippedIndices([]);

      const allMatched = matchedCards.every((c) => c.isMatched);
      if (allMatched) {
        if (memoryRewardedLevelRef.current < memoryLevel) {
          memoryRewardedLevelRef.current = memoryLevel;
          awardPetCoins(10);
        }
        if (memoryLevel >= MEMORY_LEVELS.length) {
          setMemoryStatus('all_cleared');
          if (isSoundEnabled) playGameTone('win');
        } else {
          setMemoryStatus('level_won');
          if (isSoundEnabled) playGameTone('levelUp');
        }
      } else if (isSoundEnabled) {
        playGameTone('match');
      }
      return;
    }

    const levelConfig =
      MEMORY_LEVELS.find((l) => l.level === memoryLevel) || MEMORY_LEVELS[0];
    const nextWrong = wrongCount + 1;
    setWrongCount(nextWrong);
    setIsCheckingMismatch(true);
    if (isSoundEnabled) playGameTone('mismatch');

    clearMismatchTimer();
    mismatchTimerRef.current = window.setTimeout(() => {
      setMemoryCards((prev) =>
        prev.map((card, idx) =>
          idx === firstIdx || idx === secondIdx ? { ...card, isFlipped: false } : card
        )
      );
      setFlippedIndices([]);
      setIsCheckingMismatch(false);

      if (nextWrong >= levelConfig.maxWrong) {
        setMemoryStatus('game_over');
        if (isSoundEnabled) playGameTone('lose');
      }
      mismatchTimerRef.current = null;
    }, 650);
  };

  const handleInviteFriend = async (target: {
    uid: string;
    displayName: string;
    photoURL?: string | null;
  }) => {
    if (invitingUid || outgoingPendingInvite) return;
    unlockGameAudio();
    setLobbyError(null);
    setInvitingUid(target.uid);
    try {
      if (inviteGameMode === 'snakesladders') {
        await createSnakesAndLaddersInvite(currentUser, target);
      } else {
        await createGameInvite(currentUser, target);
      }
    } catch (err) {
      setLobbyError(
        err instanceof Error
          ? err.message
          : isEn
            ? 'Failed to send invite.'
            : 'Gagal mengirim undangan.'
      );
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
      setLobbyError(
        err instanceof Error
          ? err.message
          : isEn
            ? 'Failed to cancel invite.'
            : 'Gagal membatalkan undangan.'
      );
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
      setLobbyError(
        err instanceof Error
          ? err.message
          : isEn
            ? 'Failed to accept invite.'
            : 'Gagal menerima undangan.'
      );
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
      setLobbyError(
        err instanceof Error
          ? err.message
          : isEn
            ? 'Failed to decline invite.'
            : 'Gagal menolak undangan.'
      );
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
      setLobbyError(
        err instanceof Error
          ? err.message
          : isEn
            ? 'Failed to submit move.'
            : 'Gagal mengirim langkah.'
      );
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
      setLobbyError(
        err instanceof Error
          ? err.message
          : isEn
            ? 'Failed to restart match.'
            : 'Gagal memulai ulang.'
      );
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
      setLobbyError(
        err instanceof Error
          ? err.message
          : isEn
            ? 'Failed to leave arena.'
            : 'Gagal keluar dari arena.'
      );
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
      statusHeadline = isEn
        ? `${opponentName} left the game`
        : `${opponentName} telah keluar dari permainan`;
    } else if (game.winner === 'draw') {
      statusHeadline = isEn ? 'Draw!' : 'Hasil Seri!';
    } else if (game.winner === mySymbol) {
      statusHeadline = isEn ? 'You Win!' : 'Kamu Menang!';
    } else if (game.winner) {
      statusHeadline = isEn ? `${opponentName} Wins!` : `${opponentName} Menang!`;
    } else if (isMyTurn) {
      statusHeadline = isEn
        ? `Your Turn (${mySymbol})`
        : `Giliran Kamu (${mySymbol})`;
    } else {
      statusHeadline = isEn
        ? `${opponentName}'s Turn`
        : `Giliran ${opponentName}`;
    }

    const youLabel = isEn ? 'You' : 'Kamu';
    const playerLabel = isEn ? 'Player' : 'Pemain';
    const cellLabel = isEn ? 'Square' : 'Kotak';
    const emptyLabel = isEn ? 'Empty' : 'Kosong';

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
                {game.playerX === currentUser.uid ? youLabel : game.fromName}
              </p>
              <div className="flex items-center gap-1 text-[11px] font-semibold text-[#008069]">
                <SymbolGlyph symbol="X" size="sm" />
                <span>{playerLabel} X</span>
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
                {game.playerO === currentUser.uid ? youLabel : game.toName}
              </p>
              <div className="flex items-center justify-end gap-1 text-[11px] font-semibold text-[#D97706]">
                <span>{playerLabel} O</span>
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
                aria-label={`${cellLabel} ${idx + 1}: ${cell || emptyLabel}`}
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
              <span>{isEn ? 'Play Again' : 'Main Lagi'}</span>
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
            <span>
              {isFinishedByExit
                ? isEn
                  ? 'Back to Lobby'
                  : 'Kembali ke Lobby'
                : isEn
                  ? 'Leave'
                  : 'Keluar'}
            </span>
          </button>
        </div>
      </div>
    );
  };

  const renderSoloArena = () => {
    const botLabel =
      botDifficulty === 'hard'
        ? isEn
          ? 'Hard Bot'
          : 'Bot Sulit'
        : isEn
          ? 'Easy Bot'
          : 'Bot Mudah';

    let statusHeadline = '';
    if (soloEvaluation.winner === 'X') {
      statusHeadline = isEn ? 'You Win!' : 'Kamu Menang!';
    } else if (soloEvaluation.winner === 'O') {
      statusHeadline = isEn ? `${botLabel} Wins!` : `${botLabel} Menang!`;
    } else if (soloEvaluation.winner === 'draw') {
      statusHeadline = isEn ? 'Draw!' : 'Hasil Seri!';
    } else if (soloTurn === 'X') {
      statusHeadline = isEn ? 'Your Turn (X)' : 'Giliran Kamu (X)';
    } else {
      statusHeadline = isEn
        ? `${botLabel} is moving...`
        : `${botLabel} sedang melangkah...`;
    }

    const cellLabel = isEn ? 'Square' : 'Kotak';
    const emptyLabel = isEn ? 'Empty' : 'Kosong';

    return (
      <div className="p-5 space-y-5">
        <div className="flex items-center justify-between gap-2 bg-[#F8FAFB] border border-[#E6ECE9] rounded-xl px-3.5 py-2.5">
          <button
            type="button"
            onClick={() => setSoloActive(false)}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#54656F] hover:text-[#111B21] cursor-pointer whitespace-nowrap shrink-0 min-h-[36px]"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Lobby</span>
          </button>

          <div className="flex items-center gap-2 text-xs text-[#3B4A54] font-semibold tabular-nums">
            <span className="text-[#008069]">
              {isEn ? 'Win' : 'Menang'} {soloScores.win}
            </span>
            <span aria-hidden="true" className="text-[#8696A0]">·</span>
            <span>
              {isEn ? 'Draw' : 'Seri'} {soloScores.draw}
            </span>
            <span aria-hidden="true" className="text-[#8696A0]">·</span>
            <span className="text-[#D97706]">
              {isEn ? 'Loss' : 'Kalah'} {soloScores.lose}
            </span>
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
                aria-label={`${cellLabel} ${idx + 1}: ${cell || emptyLabel}`}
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
            <span>{isEn ? 'Play Again' : 'Main Lagi'}</span>
          </button>
          <button
            type="button"
            onClick={() => setSoloActive(false)}
            className="flex-1 py-2.5 px-4 rounded-xl border border-[#D1D7DB] bg-white hover:bg-[#F0F2F5] text-[#111B21] text-sm font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
          >
            <span>{isEn ? 'Leave' : 'Keluar'}</span>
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
            <span>Lobby</span>
          </button>

          <div className="flex flex-wrap items-center gap-2 text-xs font-semibold tabular-nums">
            <span className="text-[#008069]">Level {memoryLevel} / 5</span>
            <span aria-hidden="true" className="text-[#8696A0]">·</span>
            <span
              className={
                isDangerWrong ? 'text-red-600 font-bold' : 'text-[#3B4A54]'
              }
            >
              {isEn ? 'Mistakes' : 'Salah'}: {wrongCount} / {levelConfig.maxWrong}
            </span>
            <span aria-hidden="true" className="text-[#8696A0]">·</span>
            <span className="text-[#111B21]">
              {matchedPairs} / {levelConfig.totalPairs}{' '}
              {isEn ? 'Pairs' : 'Pasang'}
            </span>
          </div>
        </div>

        {memoryStatus === 'game_over' ? (
          <div className="rounded-xl px-4 py-2.5 text-center text-sm font-semibold border bg-red-50 border-red-200 text-red-700">
            {isEn
              ? 'Out of mistake allowance! (Game Over)'
              : 'Yah, Jatah Salah Habis! (Game Over)'}
          </div>
        ) : memoryStatus === 'level_won' ? (
          <div className="rounded-xl px-4 py-2.5 text-center text-sm font-semibold border bg-[#D9FDD3] border-[#008069]/30 text-[#005C4B]">
            {isEn ? 'Level Cleared!' : 'Level Selesai!'}
          </div>
        ) : memoryStatus === 'all_cleared' ? (
          <div className="rounded-xl px-4 py-2.5 text-center text-sm font-semibold border bg-[#D9FDD3] border-[#008069]/35 text-[#005C4B]">
            {isEn
              ? '🎉 Congrats! All 5 Levels Completed!'
              : '🎉 Selamat! Semua 5 Level Tamat!'}
          </div>
        ) : (
          <div className="rounded-xl px-4 py-2 text-center text-xs font-medium border bg-[#E7F8F2] border-[#008069]/20 text-[#008069]">
            {isEn
              ? `Match ${levelConfig.totalPairs} image pairs (max. ${levelConfig.maxWrong} mistakes)`
              : `Cocokkan ${levelConfig.totalPairs} pasang gambar (maks. ${levelConfig.maxWrong} kali salah)`}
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
                    ? isEn
                      ? `Card ${idx + 1}: ${card.symbol}`
                      : `Kartu ${idx + 1}: ${card.symbol}`
                    : isEn
                      ? `Card ${idx + 1}: Hidden`
                      : `Kartu ${idx + 1}: Tertutup`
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
              onClick={() => startMemoryLevel(memoryLevel)}
              className="flex-1 py-2.5 px-4 rounded-xl bg-[#008069] hover:bg-[#006B57] text-white text-xs sm:text-sm font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
            >
              <RotateCcw className="w-4 h-4 shrink-0" />
              <span>{isEn ? 'Retry This Level' : 'Ulangi Level Ini'}</span>
            </button>
            <button
              type="button"
              onClick={exitMemoryToLobby}
              className="flex-1 py-2.5 px-4 rounded-xl border border-[#D1D7DB] bg-white hover:bg-[#F0F2F5] text-[#111B21] text-xs sm:text-sm font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
            >
              <span>{isEn ? 'Back to Lobby' : 'Kembali ke Lobby'}</span>
            </button>
          </div>
        ) : memoryStatus === 'level_won' ? (
          <div className="flex items-center justify-center gap-3 pt-1">
            <button
              type="button"
              onClick={() => startMemoryLevel(memoryLevel + 1)}
              className="flex-1 py-2.5 px-4 rounded-xl bg-[#008069] hover:bg-[#006B57] text-white text-xs sm:text-sm font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
            >
              <span>{isEn ? 'Next Level' : 'Lanjut Level Berikutnya'}</span>
            </button>
            <button
              type="button"
              onClick={exitMemoryToLobby}
              className="flex-1 py-2.5 px-4 rounded-xl border border-[#D1D7DB] bg-white hover:bg-[#F0F2F5] text-[#111B21] text-xs sm:text-sm font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
            >
              <span>{isEn ? 'Back to Lobby' : 'Kembali ke Lobby'}</span>
            </button>
          </div>
        ) : memoryStatus === 'all_cleared' ? (
          <div className="flex items-center justify-center gap-3 pt-1">
            <button
              type="button"
              onClick={() => startMemoryLevel(1)}
              className="flex-1 py-2.5 px-4 rounded-xl bg-[#008069] hover:bg-[#006B57] text-white text-xs sm:text-sm font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
            >
              <RotateCcw className="w-4 h-4 shrink-0" />
              <span>{isEn ? 'Restart from Level 1' : 'Main Ulang dari Level 1'}</span>
            </button>
            <button
              type="button"
              onClick={exitMemoryToLobby}
              className="flex-1 py-2.5 px-4 rounded-xl border border-[#D1D7DB] bg-white hover:bg-[#F0F2F5] text-[#111B21] text-xs sm:text-sm font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
            >
              <span>{isEn ? 'Back to Lobby' : 'Kembali ke Lobby'}</span>
            </button>
          </div>
        ) : (
          <div className="flex items-center justify-center gap-3 pt-1">
            <button
              type="button"
              onClick={() => startMemoryLevel(memoryLevel)}
              className="flex-1 py-2.5 px-4 rounded-xl bg-[#008069] hover:bg-[#006B57] text-white text-xs sm:text-sm font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
            >
              <RotateCcw className="w-4 h-4 shrink-0" />
              <span>{isEn ? 'Retry This Level' : 'Ulangi Level Ini'}</span>
            </button>
            <button
              type="button"
              onClick={exitMemoryToLobby}
              className="flex-1 py-2.5 px-4 rounded-xl border border-[#D1D7DB] bg-white hover:bg-[#F0F2F5] text-[#111B21] text-xs sm:text-sm font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
            >
              <span>{isEn ? 'Back to Lobby' : 'Kembali ke Lobby'}</span>
            </button>
          </div>
        )}
      </div>
    );
  };

  const renderLobby = () => {
    return (
      <div className="p-5 space-y-5 max-h-[78vh] overflow-y-auto ssm-scroll">
        {lobbyError && (
          <div className="rounded-xl bg-red-50 border border-red-200 p-3 text-xs text-red-700 flex items-start gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{lobbyError}</span>
          </div>
        )}

        {incomingGameInvites.length > 0 && (
          <section className="space-y-2">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#008069]">
              {isEn
                ? `Incoming Game Invites (${incomingGameInvites.length})`
                : `Undangan Bermain Masuk (${incomingGameInvites.length})`}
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
                          {isSnakes
                            ? isEn
                              ? `Snakes & Ladders Invite from ${invite.fromName}`
                              : `Undangan Ular Tangga dari ${invite.fromName}`
                            : isEn
                              ? `Tic-Tac-Toe Invite from ${invite.fromName}`
                              : `Undangan Bermain Tic-Tac-Toe dari ${invite.fromName}`}
                        </p>
                        <p className="text-[11px] text-[#54656F] mt-0.5">
                          {isSnakes
                            ? isEn
                              ? 'Real-Time 100-Square Snakes & Ladders'
                              : 'Ular Tangga 100 Kotak Real-Time'
                            : isEn
                              ? 'Real-Time 3x3 Tic-Tac-Toe'
                              : 'Tic-Tac-Toe 3x3 Real-Time'}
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
                        <span>{isEn ? 'Accept' : 'Terima'}</span>
                      </button>
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => void handleDeclineInvite(invite.id)}
                        className="px-3 py-2 rounded-xl border border-[#D1D7DB] bg-white hover:bg-red-50 hover:border-red-200 hover:text-red-600 disabled:opacity-60 text-[#54656F] text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
                      >
                        {isEn ? 'Decline' : 'Tolak'}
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
                {isEn
                  ? `Waiting for ${outgoingPendingInvite.toName} to accept ${
                      outgoingPendingInvite.gameType === 'snakesladders'
                        ? 'Snakes & Ladders'
                        : 'Tic-Tac-Toe'
                    }...`
                  : `Menunggu ${outgoingPendingInvite.toName} menerima undangan ${
                      outgoingPendingInvite.gameType === 'snakesladders'
                        ? 'Ular Tangga'
                        : 'Tic-Tac-Toe'
                    }...`}
              </p>
            </div>
            <button
              type="button"
              disabled={processingInviteId === outgoingPendingInvite.id}
              onClick={() => void handleCancelPendingInvite()}
              className="px-3 py-1.5 rounded-lg bg-white border border-amber-300 hover:bg-amber-100 text-xs font-semibold text-amber-900 shrink-0 transition-colors cursor-pointer whitespace-nowrap"
            >
              {t.cancel}
            </button>
          </section>
        )}

        {/* Game 01: Snakes & Ladders */}
        <div className="space-y-3">
          <h3 className="text-xs font-bold text-[#54656F]">
            {isEn ? '01. Snakes & Ladders (100 Squares)' : '01. Ular Tangga (100 Kotak)'}
          </h3>

          <section className="rounded-2xl border border-[#008069]/25 bg-[#F4FBF7] p-4 space-y-3">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-[#008069]/15 text-[#008069] flex items-center justify-center shrink-0">
                <Dices className="w-5 h-5" />
              </div>
              <div>
                <h4 className="font-display text-sm font-bold text-[#111B21]">
                  {isEn
                    ? 'Snakes & Ladders vs Bot (100 Squares)'
                    : 'Ular Tangga vs Bot (100 Kotak)'}
                </h4>
                <p className="text-xs text-[#54656F]">
                  {isEn
                    ? '7 Ladders & 7 Snakes · Win to earn +15 Pet Coins'
                    : '7 Tangga & 7 Ular · Menang dapat +15 Koin Pet'}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={startSnakesSoloGame}
              className="w-full py-2.5 px-4 rounded-xl bg-[#008069] hover:bg-[#006B57] text-white text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap min-h-[40px]"
            >
              {isEn ? 'Play Snakes & Ladders vs Bot' : 'Main Ular Tangga vs Bot'}
            </button>
          </section>
        </div>

        {/* Game 02: Tic-Tac-Toe */}
        <div className="space-y-3">
          <h3 className="text-xs font-bold text-[#54656F]">02. Tic-Tac-Toe</h3>

          <section className="rounded-2xl border border-[#E6ECE9] bg-[#F8FAFB] p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-[#008069]/10 text-[#008069] flex items-center justify-center shrink-0">
                  <Bot className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="font-display text-sm font-bold text-[#111B21]">
                    {isEn ? 'vs Bot (Solo Mode)' : 'Lawan Bot (Solo Mode)'}
                  </h4>
                  <p className="text-xs text-[#54656F]">
                    {isEn
                      ? 'Quick offline play against SSM AI'
                      : 'Main offline cepat melawan AI SSM'}
                  </p>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between gap-2 pt-1">
              <div className="grid grid-cols-2 p-1 bg-[#E6ECE9] rounded-xl shrink-0">
                <button
                  type="button"
                  onClick={() => setBotDifficulty('easy')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer whitespace-nowrap ${
                    botDifficulty === 'easy'
                      ? 'bg-white text-[#008069] shadow-2xs'
                      : 'text-[#54656F] hover:text-[#111B21]'
                  }`}
                >
                  {isEn ? 'Easy' : 'Mudah'}
                </button>
                <button
                  type="button"
                  onClick={() => setBotDifficulty('hard')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer whitespace-nowrap ${
                    botDifficulty === 'hard'
                      ? 'bg-white text-[#008069] shadow-2xs'
                      : 'text-[#54656F] hover:text-[#111B21]'
                  }`}
                >
                  {isEn ? 'Hard' : 'Sulit'}
                </button>
              </div>

              <button
                type="button"
                onClick={startSoloGame}
                className="flex-1 py-2.5 px-4 rounded-xl bg-[#008069] hover:bg-[#006B57] text-white text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap min-h-[40px]"
              >
                {isEn ? 'Start Game' : 'Mulai Main'}
              </button>
            </div>
          </section>
        </div>

        {/* Multiplayer Invite Friend */}
        <section className="rounded-2xl border border-[#E6ECE9] bg-white p-4 space-y-3.5">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#008069]/10 text-[#008069] flex items-center justify-center shrink-0">
              <Users className="w-5 h-5" />
            </div>
            <div>
              <h4 className="font-display text-sm font-bold text-[#111B21]">
                {isEn
                  ? '2-Player Match (Invite Online Friend)'
                  : 'Main Berdua (Undang Teman Online)'}
              </h4>
              <p className="text-xs text-[#54656F]">
                {isEn
                  ? 'Pick a game and invite a friend who is currently online'
                  : 'Pilih game lalu undang teman yang sedang online'}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 p-1 bg-[#E6ECE9] rounded-xl">
            <button
              type="button"
              onClick={() => setInviteGameMode('snakesladders')}
              className={`py-2 px-2.5 rounded-lg text-xs font-semibold transition-all cursor-pointer whitespace-nowrap ${
                inviteGameMode === 'snakesladders'
                  ? 'bg-white text-[#008069] shadow-2xs'
                  : 'text-[#54656F] hover:text-[#111B21]'
              }`}
            >
              {isEn ? '🪜 Snakes & Ladders (+30)' : '🪜 Ular Tangga (+30)'}
            </button>
            <button
              type="button"
              onClick={() => setInviteGameMode('tictactoe')}
              className={`py-2 px-2.5 rounded-lg text-xs font-semibold transition-all cursor-pointer whitespace-nowrap ${
                inviteGameMode === 'tictactoe'
                  ? 'bg-white text-[#008069] shadow-2xs'
                  : 'text-[#54656F] hover:text-[#111B21]'
              }`}
            >
              ⭕ Tic-Tac-Toe
            </button>
          </div>

          {(sortedFriendsWithPresence.length === 0 || onlineFriendsCount === 0) && (
            <div className="rounded-xl bg-[#F8FAFB] border border-[#E6ECE9] px-3.5 py-3 text-xs text-[#54656F] leading-relaxed text-center">
              {isEn
                ? 'No friends are online right now. Ask a friend to come online or play vs Bot first!'
                : 'Belum ada teman yang sedang online saat ini. Ajak temanmu online atau main Lawan Bot dulu!'}
            </div>
          )}

          {sortedFriendsWithPresence.length > 0 && (
            <div className="divide-y divide-[#F0F2F5] max-h-56 overflow-y-auto ssm-scroll">
              {sortedFriendsWithPresence.map(({ friend, isOnline }) => {
                const isWaitingThisFriend = outgoingPendingInvite?.toUid === friend.uid;
                const isInviting = invitingUid === friend.uid;
                const canInvite =
                  isOnline &&
                  !Boolean(outgoingPendingInvite) &&
                  !isInviting;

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
                        void handleInviteFriend({
                          uid: friend.uid,
                          displayName: friend.displayName,
                          photoURL: friend.photoURL ?? null,
                        })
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
                          ? isEn
                            ? 'Waiting...'
                            : 'Menunggu...'
                          : isInviting
                            ? isEn
                              ? 'Inviting...'
                              : 'Mengundang...'
                            : isEn
                              ? 'Invite to Play'
                              : 'Undang Main'}
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Game 03: Memory Pairing */}
        <div className="space-y-3">
          <h3 className="text-xs font-bold text-[#54656F]">
            {isEn ? '03. Memory Pairing' : '03. Tebak Gambar (Memory Pairing)'}
          </h3>

          <section className="rounded-2xl border border-[#E6ECE9] bg-[#F8FAFB] p-4 space-y-3">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-[#008069]/10 text-[#008069] flex items-center justify-center shrink-0">
                  <LayoutGrid className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <h4 className="font-display text-sm font-bold text-[#111B21]">
                    {isEn
                      ? 'Memory Pairing (Solo Mode)'
                      : 'Tebak Gambar / Pairing (Solo Mode)'}
                  </h4>
                  <p className="text-xs text-[#54656F] tabular-nums">
                    {isEn
                      ? `Current progress: Level ${memoryLevel} / 5 · Max mistakes 30%`
                      : `Progres saat ini: Level ${memoryLevel} / 5 · Maks. salah 30%`}
                  </p>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => startMemoryLevel(memoryLevel)}
              className="w-full py-2.5 px-4 rounded-xl bg-[#008069] hover:bg-[#006B57] text-white text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap min-h-[40px]"
            >
              {isEn ? 'Start Memory Pairing' : 'Mulai Tebak Gambar'}
            </button>
          </section>
        </div>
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
                  ? isEn
                    ? 'Snakes & Ladders Arena'
                    : 'Arena Ular Tangga'
                  : 'Tic-Tac-Toe Arena'
                : snakesSoloActive
                  ? isEn
                    ? 'Snakes & Ladders (100 Squares)'
                    : 'Ular Tangga (100 Kotak)'
                  : soloActive
                    ? 'Tic-Tac-Toe Solo'
                    : memoryActive
                      ? isEn
                        ? 'Memory Pairing Solo'
                        : 'Tebak Gambar Solo'
                      : isEn
                        ? 'SSM Game Hub'
                        : 'Arena Game SSM'}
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
              aria-label={
                isSoundEnabled
                  ? isEn
                    ? 'Mute game sound'
                    : 'Matikan suara game'
                  : isEn
                    ? 'Unmute game sound'
                    : 'Nyalakan suara game'
              }
              title={
                isSoundEnabled
                  ? isEn
                    ? 'Sound On'
                    : 'Suara Aktif'
                  : isEn
                    ? 'Sound Off'
                    : 'Suara Mati'
              }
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
                setSoloActive(false);
                setSnakesSoloActive(false);
                setMemoryActive(false);
                onClose();
              }}
              aria-label={isEn ? 'Close Game Hub' : 'Tutup Arena Game'}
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
            onExitToLobby={() => setSnakesSoloActive(false)}
            onAwardCoins={awardPetCoins}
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