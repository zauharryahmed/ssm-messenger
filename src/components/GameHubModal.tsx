import React, { useEffect, useMemo, useRef, useState } from 'react';
import { doc, onSnapshot } from 'firebase/firestore';
import {
  AlertCircle,
  ArrowLeft,
  Bot,
  Check,
  Clock,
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
  PetSpecies,
  PinDirectoryEntry,
  TicTacToeCell,
  UserPet,
  UserProfile,
} from '../types/chat';
import {
  acceptGameInvite,
  cancelGameInvite,
  createGameInvite,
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
  clampInt,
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
import { Avatar } from './Avatar';
import { MyPetPanel, type PetMood } from './MyPetPanel';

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
  // Solo Bot State
  const [soloActive, setSoloActive] = useState(false);
  const [botDifficulty, setBotDifficulty] = useState<BotDifficulty>('hard');
  const [soloBoard, setSoloBoard] = useState<TicTacToeCell[]>(EMPTY_TICTACTOE_BOARD);
  const [soloTurn, setSoloTurn] = useState<'X' | 'O'>('X');
  const [soloScores, setSoloScores] = useState({ win: 0, draw: 0, lose: 0 });
  const soloLastScoredRef = useRef<string | null>(null);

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

  // My Pet (Tamagotchi) State
  const [petState, setPetState] = useState<UserPet>(() =>
    currentUser.pet ? normalizePet(currentUser.pet) : createDefaultPet()
  );
  const petStateRef = useRef<UserPet>(petState);
  petStateRef.current = petState;
  const [savingPet, setSavingPet] = useState(false);
  const [petReaction, setPetReaction] = useState<{
    mood: PetMood;
    text: string | null;
  }>({ mood: 'idle', text: null });
  const petReactionTimerRef = useRef<number | null>(null);
  const petDecayInitializedRef = useRef(false);

  const soloEvaluation = useMemo(() => evaluateTicTacToe(soloBoard), [soloBoard]);
  const multiEvaluation = useMemo(
    () =>
      activeGame
        ? evaluateTicTacToe(activeGame.board)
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

  const clearPetReactionTimer = () => {
    if (petReactionTimerRef.current !== null) {
      window.clearTimeout(petReactionTimerRef.current);
      petReactionTimerRef.current = null;
    }
  };

  const triggerPetReaction = (mood: PetMood, text: string) => {
    clearPetReactionTimer();
    setPetReaction({ mood, text });
    petReactionTimerRef.current = window.setTimeout(() => {
      setPetReaction({ mood: 'idle', text: null });
      petReactionTimerRef.current = null;
    }, 2800);
  };

  const commitPetUpdate = (updater: (prev: UserPet, now: number) => UserPet) => {
    const prev = petStateRef.current;
    const nextNow = Math.max(Date.now(), prev.lastUpdated + 1);
    const nextPet = normalizePet(updater(prev, nextNow), nextNow);
    petStateRef.current = nextPet;
    setPetState(nextPet);
    setSavingPet(true);
    void saveUserPet(currentUser.uid, nextPet).finally(() => {
      setSavingPet(false);
    });
  };

  // Initialize My Pet + apply hourly decay when Arena Game opens
  useEffect(() => {
    if (!isOpen) {
      petDecayInitializedRef.current = false;
      clearPetReactionTimer();
      setPetReaction({ mood: 'idle', text: null });
      return;
    }
    if (petDecayInitializedRef.current) return;
    petDecayInitializedRef.current = true;

    const now = Date.now();
    const hasExisting = Boolean(currentUser.pet);
    const basePet = currentUser.pet
      ? normalizePet(currentUser.pet, now)
      : createDefaultPet(now);
    const decayed = applyPetDecay(basePet, now);

    petStateRef.current = decayed.pet;
    setPetState(decayed.pet);

    if (!hasExisting || decayed.changed) {
      void saveUserPet(currentUser.uid, decayed.pet);
    }
  }, [isOpen, currentUser.uid, currentUser.pet]);

  // Keep petState synced if newer data arrives from Firestore (e.g. another tab/device)
  useEffect(() => {
    if (!isOpen || !currentUser.pet) return;
    const incoming = normalizePet(currentUser.pet);
    if (incoming.lastUpdated > petStateRef.current.lastUpdated) {
      petStateRef.current = incoming;
      setPetState(incoming);
    }
  }, [isOpen, currentUser.pet]);

  // Reset error & solo arena state when closing modal
  useEffect(() => {
    if (!isOpen) {
      clearMismatchTimer();
      setLobbyError(null);
      setSoloActive(false);
      setMemoryActive(false);
      setIsCheckingMismatch(false);
      stopGameBgm();
    }
  }, [isOpen]);

  // Manage background music while inside an active Arena (Tic-Tac-Toe or Tebak Gambar)
  const isInArena =
    isOpen &&
    (soloActive || memoryActive || Boolean(activeGame && activeGame.status !== 'finished'));

  useEffect(() => {
    if (isInArena && isSoundEnabled && document.visibilityState === 'visible') {
      startGameBgm();
    } else {
      stopGameBgm();
    }

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'hidden') {
        stopGameBgm();
      } else if (isInArena && isSoundEnabled) {
        unlockGameAudio();
        startGameBgm();
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [isInArena, isSoundEnabled]);

  useEffect(() => {
    if (activeGame) {
      clearMismatchTimer();
      setMemoryActive(false);
      setSoloActive(false);
      setIsCheckingMismatch(false);
    }
  }, [activeGame]);

  useEffect(() => {
    return () => {
      clearMismatchTimer();
      clearPetReactionTimer();
      stopGameBgm();
    };
  }, []);

  // Bot turn timer (~400ms delay)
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

  // Solo match end sound, score update & My Pet reaction/reward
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
      commitPetUpdate((prev, now) => applyPetXpAndCoins(prev, 25, 20, now).pet);
      triggerPetReaction('cheer', 'Hore! Hebat! 🎉');
    } else if (soloEvaluation.winner === 'O') {
      setSoloScores((prev) => ({ ...prev, lose: prev.lose + 1 }));
      if (isSoundEnabled) playGameTone('lose');
      triggerPetReaction('encourage', 'Ayo fokus lagi! 💪');
    } else {
      setSoloScores((prev) => ({ ...prev, draw: prev.draw + 1 }));
      if (isSoundEnabled) playGameTone('draw');
    }
  }, [soloActive, soloBoard, soloEvaluation.winner, isSoundEnabled]);

  // Multiplayer opponent move SFX & match end fanfare
  useEffect(() => {
    if (!activeGame) {
      lastMultiWinnerRef.current = null;
      prevMultiBoardRef.current = null;
      lastLocalBoardSigRef.current = null;
      return;
    }

    const prev = prevMultiBoardRef.current;
    const currentSig = `${activeGame.id}:${activeGame.board.join(',')}`;
    if (prev && prev.id === activeGame.id) {
      let changedSymbol: 'X' | 'O' | null = null;
      let diffCount = 0;
      for (let i = 0; i < 9; i++) {
        if (prev.board[i] === '' && activeGame.board[i] !== '') {
          diffCount += 1;
          changedSymbol = activeGame.board[i] as 'X' | 'O';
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
    prevMultiBoardRef.current = { id: activeGame.id, board: [...activeGame.board] };

    if (!activeGame.winner) {
      lastMultiWinnerRef.current = null;
      return;
    }

    const sig = `${activeGame.id}:${activeGame.board.join(',')}:${activeGame.winner}`;
    if (lastMultiWinnerRef.current === sig) return;
    lastMultiWinnerRef.current = sig;

    const mySymbol: 'X' | 'O' = activeGame.playerX === currentUser.uid ? 'X' : 'O';
    if (activeGame.winner === 'draw') {
      if (isSoundEnabled) playGameTone('draw');
    } else if (activeGame.winner === mySymbol) {
      if (isSoundEnabled) playGameTone('win');
      commitPetUpdate((prev, now) => applyPetXpAndCoins(prev, 25, 20, now).pet);
      triggerPetReaction('cheer', 'Hore! Hebat! 🎉');
    } else {
      if (isSoundEnabled) playGameTone('lose');
      triggerPetReaction('encourage', 'Ayo fokus lagi! 💪');
    }
  }, [activeGame, currentUser.uid, isSoundEnabled]);

  if (!isOpen) return null;

  const startSoloGame = () => {
    unlockGameAudio();
    setSoloBoard([...EMPTY_TICTACTOE_BOARD]);
    setSoloTurn('X');
    soloLastScoredRef.current = null;
    setSoloActive(true);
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
        if (isFinalClear) {
          commitPetUpdate((prev, now) => applyPetXpAndCoins(prev, 100, 50, now).pet);
        } else {
          commitPetUpdate((prev, now) => applyPetXpAndCoins(prev, 25, 20, now).pet);
        }
        triggerPetReaction('cheer', 'Hore! Hebat! 🎉');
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
    triggerPetReaction('encourage', 'Ayo fokus lagi! 💪');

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

  const handleInviteFriend = async (target: {
    uid: string;
    displayName: string;
    photoURL?: string | null;
  }) => {
    unlockGameAudio();
    setLobbyError(null);
    setInvitingUid(target.uid);
    try {
      await createGameInvite(currentUser, target);
    } catch (err) {
      setLobbyError(err instanceof Error ? err.message : 'Gagal mengirim undangan.');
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
      setLobbyError(err instanceof Error ? err.message : 'Gagal membatalkan undangan.');
    } finally {
      setProcessingInviteId(null);
    }
  };

  const handleAcceptInvite = async (inviteId: string) => {
    unlockGameAudio();
    setProcessingInviteId(inviteId);
    setLobbyError(null);
    try {
      await acceptGameInvite(inviteId);
      if (isSoundEnabled) {
        startGameBgm();
      }
    } catch (err) {
      setLobbyError(err instanceof Error ? err.message : 'Gagal menerima undangan.');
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
      setLobbyError(err instanceof Error ? err.message : 'Gagal menolak undangan.');
    } finally {
      setProcessingInviteId(null);
    }
  };

  const handleMultiCellClick = async (index: number) => {
    if (!activeGame || submittingMove) return;
    if (activeGame.status !== 'playing' || activeGame.winner !== null) return;
    if (activeGame.turn !== currentUser.uid) return;
    if (activeGame.board[index] !== '') return;

    unlockGameAudio();
    if (isSoundEnabled) {
      startGameBgm();
    }

    const mySymbol: 'X' | 'O' = activeGame.playerX === currentUser.uid ? 'X' : 'O';
    const opponentUid =
      activeGame.playerX === currentUser.uid ? activeGame.playerO : activeGame.playerX;

    const nextBoard: TicTacToeCell[] = [...activeGame.board];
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
      setLobbyError(err instanceof Error ? err.message : 'Gagal mengirim langkah.');
    } finally {
      setSubmittingMove(false);
    }
  };

  const handleMultiRematch = async () => {
    if (!activeGame || submittingMove) return;
    unlockGameAudio();
    setSubmittingMove(true);
    try {
      // Alternate or start with current winner's opponent / playerX
      const nextStarter =
        activeGame.winner === 'X' ? activeGame.playerO : activeGame.playerX;
      await rematchTicTacToeGame(activeGame, nextStarter);
    } catch (err) {
      setLobbyError(err instanceof Error ? err.message : 'Gagal memulai ulang.');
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
      setLobbyError(err instanceof Error ? err.message : 'Gagal keluar dari arena.');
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
      statusHeadline = `${opponentName} telah keluar dari permainan`;
    } else if (game.winner === 'draw') {
      statusHeadline = 'Hasil Seri!';
    } else if (game.winner === mySymbol) {
      statusHeadline = 'Kamu Menang!';
    } else if (game.winner) {
      statusHeadline = `${opponentName} Menang!`;
    } else if (isMyTurn) {
      statusHeadline = `Giliran Kamu (${mySymbol})`;
    } else {
      statusHeadline = `Giliran ${opponentName}`;
    }

    return (
      <div className="p-5 space-y-5">
        {/* Players Header */}
        <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3 bg-[#F8FAFB] border border-[#E6ECE9] rounded-xl p-3">
          {/* Player X */}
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
                {game.playerX === currentUser.uid ? 'Kamu' : game.fromName}
              </p>
              <div className="flex items-center gap-1 text-[11px] font-semibold text-[#008069]">
                <SymbolGlyph symbol="X" size="sm" />
                <span>Pemain X</span>
              </div>
            </div>
          </div>

          <span className="text-xs font-bold text-[#667781] px-1">VS</span>

          {/* Player O */}
          <div
            className={`flex items-center justify-end gap-2.5 min-w-0 rounded-lg p-2 transition-colors ${
              !game.winner && !isFinishedByExit && game.turn === game.playerO
                ? 'bg-white shadow-xs ring-1 ring-[#D97706]/40'
                : ''
            }`}
          >
            <div className="min-w-0 text-right">
              <p className="text-xs font-bold text-[#111B21] truncate">
                {game.playerO === currentUser.uid ? 'Kamu' : game.toName}
              </p>
              <div className="flex items-center justify-end gap-1 text-[11px] font-semibold text-[#D97706]">
                <span>Pemain O</span>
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

        {/* Turn / Winner Status Strip */}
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

        {/* 3x3 Interactive Board */}
        <div className="max-w-[300px] mx-auto grid grid-cols-3 gap-2.5 bg-[#E6ECE9] p-2.5 rounded-2xl">
          {game.board.map((cell, idx) => {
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
                aria-label={`Kotak ${idx + 1}: ${cell || 'Kosong'}`}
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

        {/* Post-Match / Exit Controls */}
        <div className="flex items-center justify-center gap-3 pt-1">
          {game.winner && !isFinishedByExit && (
            <button
              type="button"
              onClick={() => void handleMultiRematch()}
              disabled={submittingMove}
              className="flex-1 py-2.5 px-4 rounded-xl bg-[#008069] hover:bg-[#006B57] disabled:opacity-60 text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
            >
              <RotateCcw className="w-4 h-4 shrink-0" />
              <span>Main Lagi</span>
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
            <span>{isFinishedByExit ? 'Kembali ke Lobby' : 'Keluar'}</span>
          </button>
        </div>
      </div>
    );
  };

  const renderSoloArena = () => {
    const botLabel = botDifficulty === 'hard' ? 'Bot Sulit' : 'Bot Mudah';
    let statusHeadline = '';
    if (soloEvaluation.winner === 'X') {
      statusHeadline = 'Kamu Menang!';
    } else if (soloEvaluation.winner === 'O') {
      statusHeadline = `${botLabel} Menang!`;
    } else if (soloEvaluation.winner === 'draw') {
      statusHeadline = 'Hasil Seri!';
    } else if (soloTurn === 'X') {
      statusHeadline = 'Giliran Kamu (X)';
    } else {
      statusHeadline = `${botLabel} sedang melangkah...`;
    }

    return (
      <div className="p-5 space-y-5">
        {/* Top Bar with Back & Scoreboard */}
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
            <span className="text-[#008069]">Menang {soloScores.win}</span>
            <span aria-hidden="true" className="text-[#8696A0]">·</span>
            <span>Seri {soloScores.draw}</span>
            <span aria-hidden="true" className="text-[#8696A0]">·</span>
            <span className="text-[#D97706]">Kalah {soloScores.lose}</span>
          </div>
        </div>

        {/* Turn / Result Banner */}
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

        {/* 3x3 Board */}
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
                aria-label={`Kotak ${idx + 1}: ${cell || 'Kosong'}`}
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

        {/* Action Buttons */}
        <div className="flex items-center justify-center gap-3 pt-1">
          <button
            type="button"
            onClick={resetSoloGame}
            className="flex-1 py-2.5 px-4 rounded-xl bg-[#008069] hover:bg-[#006B57] text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
          >
            <RotateCcw className="w-4 h-4 shrink-0" />
            <span>Main Lagi</span>
          </button>
          <button
            type="button"
            onClick={() => setSoloActive(false)}
            className="flex-1 py-2.5 px-4 rounded-xl border border-[#D1D7DB] bg-white hover:bg-[#F0F2F5] text-[#111B21] text-sm font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
          >
            <span>Keluar</span>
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
        {/* Top HUD Bar */}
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
              Salah: {wrongCount} / {levelConfig.maxWrong}
            </span>
            <span aria-hidden="true" className="text-[#8696A0]">·</span>
            <span className="text-[#111B21]">
              {matchedPairs} / {levelConfig.totalPairs} Pasang
            </span>
          </div>
        </div>

        {/* Status Banner */}
        {memoryStatus === 'game_over' ? (
          <div className="rounded-xl px-4 py-2.5 text-center text-sm font-semibold border bg-red-50 border-red-200 text-red-700">
            Yah, Jatah Salah Habis! (Game Over)
          </div>
        ) : memoryStatus === 'level_won' ? (
          <div className="rounded-xl px-4 py-2.5 text-center text-sm font-semibold border bg-[#D9FDD3] border-[#008069]/30 text-[#005C4B]">
            Level Selesai!
          </div>
        ) : memoryStatus === 'all_cleared' ? (
          <div className="rounded-xl px-4 py-2.5 text-center text-sm font-semibold border bg-[#D9FDD3] border-[#008069]/35 text-[#005C4B]">
            🎉 Selamat! Semua 5 Level Tamat!
          </div>
        ) : (
          <div className="rounded-xl px-4 py-2 text-center text-xs font-medium border bg-[#E7F8F2] border-[#008069]/20 text-[#008069]">
            Cocokkan {levelConfig.totalPairs} pasang gambar (maks. {levelConfig.maxWrong} kali salah)
          </div>
        )}

        {/* Memory Cards Grid */}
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
                    ? `Kartu ${idx + 1}: ${card.symbol}`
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

        {/* Bottom Controls */}
        {memoryStatus === 'game_over' ? (
          <div className="flex items-center justify-center gap-3 pt-1">
            <button
              type="button"
              onClick={() => startMemoryLevel(memoryLevel)}
              className="flex-1 py-2.5 px-4 rounded-xl bg-[#008069] hover:bg-[#006B57] text-white text-xs sm:text-sm font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
            >
              <RotateCcw className="w-4 h-4 shrink-0" />
              <span>Ulangi Level Ini</span>
            </button>
            <button
              type="button"
              onClick={exitMemoryToLobby}
              className="flex-1 py-2.5 px-4 rounded-xl border border-[#D1D7DB] bg-white hover:bg-[#F0F2F5] text-[#111B21] text-xs sm:text-sm font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
            >
              <span>Kembali ke Lobby</span>
            </button>
          </div>
        ) : memoryStatus === 'level_won' ? (
          <div className="flex items-center justify-center gap-3 pt-1">
            <button
              type="button"
              onClick={() => startMemoryLevel(memoryLevel + 1)}
              className="flex-1 py-2.5 px-4 rounded-xl bg-[#008069] hover:bg-[#006B57] text-white text-xs sm:text-sm font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
            >
              <span>Lanjut Level Berikutnya</span>
            </button>
            <button
              type="button"
              onClick={exitMemoryToLobby}
              className="flex-1 py-2.5 px-4 rounded-xl border border-[#D1D7DB] bg-white hover:bg-[#F0F2F5] text-[#111B21] text-xs sm:text-sm font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
            >
              <span>Kembali ke Lobby</span>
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
              <span>Main Ulang dari Level 1</span>
            </button>
            <button
              type="button"
              onClick={exitMemoryToLobby}
              className="flex-1 py-2.5 px-4 rounded-xl border border-[#D1D7DB] bg-white hover:bg-[#F0F2F5] text-[#111B21] text-xs sm:text-sm font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
            >
              <span>Kembali ke Lobby</span>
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
              <span>Ulangi Level Ini</span>
            </button>
            <button
              type="button"
              onClick={exitMemoryToLobby}
              className="flex-1 py-2.5 px-4 rounded-xl border border-[#D1D7DB] bg-white hover:bg-[#F0F2F5] text-[#111B21] text-xs sm:text-sm font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
            >
              <span>Kembali ke Lobby</span>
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

        {/* Incoming Pending Game Invites */}
        {incomingGameInvites.length > 0 && (
          <section className="space-y-2">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#008069]">
              Undangan Bermain Masuk ({incomingGameInvites.length})
            </h3>
            <div className="space-y-2">
              {incomingGameInvites.map((invite) => {
                const isBusy = processingInviteId === invite.id;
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
                          Undangan Bermain Tic-Tac-Toe dari {invite.fromName}
                        </p>
                        <p className="text-[11px] text-[#54656F] mt-0.5">
                          Tic-Tac-Toe 3x3 Real-Time
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => void handleAcceptInvite(invite.id)}
                        className="px-3 py-2 rounded-xl bg-[#25D366] hover:bg-[#1FB858] disabled:opacity-60 text-white text-xs font-semibold flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap"
                      >
                        <Check className="w-3.5 h-3.5" />
                        <span>Terima</span>
                      </button>
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => void handleDeclineInvite(invite.id)}
                        className="px-3 py-2 rounded-xl border border-[#D1D7DB] bg-white hover:bg-red-50 hover:border-red-200 hover:text-red-600 disabled:opacity-60 text-[#54656F] text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
                      >
                        Tolak
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* Waiting for Friend Response */}
        {outgoingPendingInvite && (
          <section className="rounded-xl border border-amber-200 bg-amber-50 p-3.5 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <Clock className="w-5 h-5 text-amber-700 shrink-0" />
              <p className="text-xs font-semibold text-amber-950 truncate">
                Menunggu {outgoingPendingInvite.toName} menerima undangan...
              </p>
            </div>
            <button
              type="button"
              disabled={processingInviteId === outgoingPendingInvite.id}
              onClick={() => void handleCancelPendingInvite()}
              className="px-3 py-1.5 rounded-lg bg-white border border-amber-300 hover:bg-amber-100 text-xs font-semibold text-amber-900 shrink-0 transition-colors cursor-pointer whitespace-nowrap"
            >
              Batalkan
            </button>
          </section>
        )}

        {/* Game 1: Tic-Tac-Toe */}
        <div className="space-y-3">
          <h3 className="text-xs font-bold text-[#54656F]">
            01. Tic-Tac-Toe
          </h3>

          {/* Option A: Solo Mode vs Bot */}
          <section className="rounded-2xl border border-[#E6ECE9] bg-[#F8FAFB] p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-[#008069]/10 text-[#008069] flex items-center justify-center shrink-0">
                  <Bot className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="font-display text-sm font-bold text-[#111B21]">
                    Lawan Bot (Solo Mode)
                  </h4>
                  <p className="text-xs text-[#54656F]">
                    Main offline cepat melawan AI SSM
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
                  Mudah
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
                  Sulit
                </button>
              </div>

              <button
                type="button"
                onClick={startSoloGame}
                className="flex-1 py-2.5 px-4 rounded-xl bg-[#008069] hover:bg-[#006B57] text-white text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap min-h-[40px]"
              >
                Mulai Main
              </button>
            </div>
          </section>

          {/* Option B: Multiplayer Invite Friend */}
          <section className="rounded-2xl border border-[#E6ECE9] bg-white p-4 space-y-3.5">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-[#008069]/10 text-[#008069] flex items-center justify-center shrink-0">
                <Users className="w-5 h-5" />
              </div>
              <div>
                <h4 className="font-display text-sm font-bold text-[#111B21]">
                  Main Berdua (Undang Teman)
                </h4>
                <p className="text-xs text-[#54656F]">
                  Pilih teman yang sedang online untuk diajak bermain
                </p>
              </div>
            </div>

            {(sortedFriendsWithPresence.length === 0 || onlineFriendsCount === 0) && (
              <div className="rounded-xl bg-[#F8FAFB] border border-[#E6ECE9] px-3.5 py-3 text-xs text-[#54656F] leading-relaxed text-center">
                Belum ada teman yang sedang online saat ini. Ajak temanmu online atau main Lawan Bot dulu!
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
                              {isOnline ? 'Online' : 'Offline'}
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
                          ? 'Offline'
                          : isWaitingThisFriend
                            ? 'Menunggu...'
                            : isInviting
                              ? 'Mengundang...'
                              : 'Undang Main'}
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>

        {/* Game 2: Tebak Gambar / Pairing (Solo Mode) */}
        <div className="space-y-3">
          <h3 className="text-xs font-bold text-[#54656F]">
            02. Tebak Gambar (Memory Pairing)
          </h3>

          <section className="rounded-2xl border border-[#E6ECE9] bg-[#F8FAFB] p-4 space-y-3">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-[#008069]/10 text-[#008069] flex items-center justify-center shrink-0">
                  <LayoutGrid className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <h4 className="font-display text-sm font-bold text-[#111B21]">
                    Tebak Gambar / Pairing (Solo Mode)
                  </h4>
                  <p className="text-xs text-[#54656F] tabular-nums">
                    Progres saat ini: Level {memoryLevel} / 5 · Maks. salah 30%
                  </p>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => startMemoryLevel(memoryLevel)}
              className="w-full py-2.5 px-4 rounded-xl bg-[#008069] hover:bg-[#006B57] text-white text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap min-h-[40px]"
            >
              Mulai Tebak Gambar
            </button>
          </section>
        </div>
      </div>
    );
  };

  const handleFeedPet = () => {
    if (petStateRef.current.coins < 10) return;
    unlockGameAudio();
    if (isSoundEnabled) playGameTone('match');
    commitPetUpdate((prev, now) => {
      const fed: UserPet = {
        ...prev,
        hunger: clampInt(prev.hunger + 25, 0, 100),
      };
      return applyPetXpAndCoins(fed, 10, -10, now).pet;
    });
    triggerPetReaction('cheer', 'Nyam nyam! Enak! 🍖');
  };

  const handlePlayWithPet = () => {
    if (petStateRef.current.coins < 5) return;
    unlockGameAudio();
    if (isSoundEnabled) playGameTone('match');
    commitPetUpdate((prev, now) => {
      const played: UserPet = {
        ...prev,
        happiness: clampInt(prev.happiness + 20, 0, 100),
      };
      return applyPetXpAndCoins(played, 10, -5, now).pet;
    });
    triggerPetReaction('cheer', 'Asyik! Seru banget! 🎾');
  };

  const handleCustomizePet = (name: string, species: PetSpecies) => {
    commitPetUpdate((prev, now) => ({
      ...prev,
      name,
      species,
      lastUpdated: now,
    }));
    triggerPetReaction('cheer', `Halo! Aku ${name}! 🎉`);
  };

  const memoryCols =
    (MEMORY_LEVELS.find((l) => l.level === memoryLevel) || MEMORY_LEVELS[0]).cols;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="ssm-game-hub-title"
    >
      <div
        className="fixed inset-0 bg-black/45 backdrop-blur-[1px]"
        onClick={activeGame ? undefined : onClose}
        aria-hidden="true"
      />

      <div className="relative z-10 w-full max-w-4xl flex flex-col md:flex-row items-center md:items-stretch justify-center gap-3 my-auto">
        <div
          className={`w-full ${
            memoryActive && !activeGame && !soloActive && memoryCols >= 5
              ? 'max-w-lg'
              : 'max-w-md'
          } bg-white rounded-2xl shadow-2xl border border-black/5 overflow-hidden flex flex-col`}
        >
          {/* Header */}
          <header className="bg-[#008069] text-white px-5 py-4 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <Gamepad2 className="w-5 h-5 shrink-0" />
              <h2
                id="ssm-game-hub-title"
                className="font-display text-base font-semibold truncate"
              >
                {activeGame
                  ? 'Arena Tic-Tac-Toe'
                  : soloActive
                    ? 'Tic-Tac-Toe Solo'
                    : memoryActive
                      ? 'Tebak Gambar Solo'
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
                aria-label={isSoundEnabled ? 'Matikan suara game' : 'Nyalakan suara game'}
                title={isSoundEnabled ? 'Suara Aktif' : 'Suara Mati'}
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
                  stopGameBgm();
                  if (activeGame) {
                    if (activeGame.status === 'playing') {
                      void handleMultiExit();
                    } else {
                      onClearFinishedGame();
                    }
                  }
                  setSoloActive(false);
                  setMemoryActive(false);
                  onClose();
                }}
                aria-label="Tutup Arena Game"
                className="w-9 h-9 -mr-1.5 rounded-full flex items-center justify-center hover:bg-white/15 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </header>

          {activeGame
            ? renderMultiplayerArena(activeGame)
            : soloActive
              ? renderSoloArena()
              : memoryActive
                ? renderMemoryArena()
                : renderLobby()}
        </div>

        {/* Tamagotchi My Pet Companion (Mobile Mini-Bar + Desktop Side Panel) */}
        <MyPetPanel
          pet={petState}
          mood={petReaction.mood}
          bubbleText={petReaction.text}
          saving={savingPet}
          onFeed={handleFeedPet}
          onPlay={handlePlayWithPet}
          onCustomize={handleCustomizePet}
        />
      </div>
    </div>
  );
};
