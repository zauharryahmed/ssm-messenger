import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  Bot,
  Check,
  Clock,
  Gamepad2,
  RotateCcw,
  Search,
  Send,
  Users,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import type { GameInvite, PinDirectoryEntry, TicTacToeCell, UserProfile } from '../types/chat';
import {
  acceptGameInvite,
  cancelGameInvite,
  createGameInvite,
  declineGameInvite,
  finishGameInvite,
  makeTicTacToeMove,
  rematchTicTacToeGame,
  searchUserByPin,
} from '../services/ssmService';
import { isValidPinFormat, normalizePinInput } from '../utils/pinUtils';
import {
  EMPTY_TICTACTOE_BOARD,
  chooseBotMove,
  evaluateTicTacToe,
  playGameTone,
  type BotDifficulty,
} from '../utils/ticTacToeUtils';
import { Avatar } from './Avatar';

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

  // Lobby Invite / Search State
  const [pinQuery, setPinQuery] = useState('');
  const [searchingPin, setSearchingPin] = useState(false);
  const [foundPinUser, setFoundPinUser] = useState<PinDirectoryEntry | null>(null);
  const [lobbyError, setLobbyError] = useState<string | null>(null);
  const [invitingUid, setInvitingUid] = useState<string | null>(null);
  const [processingInviteId, setProcessingInviteId] = useState<string | null>(null);

  // Multiplayer Move / Sound State
  const [submittingMove, setSubmittingMove] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const lastMultiWinnerRef = useRef<string | null>(null);

  const soloEvaluation = useMemo(() => evaluateTicTacToe(soloBoard), [soloBoard]);
  const multiEvaluation = useMemo(
    () =>
      activeGame
        ? evaluateTicTacToe(activeGame.board)
        : { winner: null, line: null },
    [activeGame]
  );

  // Reset solo state cleanly when closing modal
  useEffect(() => {
    if (!isOpen) {
      setLobbyError(null);
      setFoundPinUser(null);
      setPinQuery('');
    }
  }, [isOpen]);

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
      if (soundEnabled) {
        const nextEval = evaluateTicTacToe(nextBoard);
        if (!nextEval.winner) {
          playGameTone('move');
        }
      }
    }, 400);

    return () => window.clearTimeout(timerId);
  }, [isOpen, soloActive, activeGame, soloTurn, soloBoard, botDifficulty, soloEvaluation.winner, soundEnabled]);

  // Solo match end sound & score update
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
      if (soundEnabled) playGameTone('win');
    } else if (soloEvaluation.winner === 'O') {
      setSoloScores((prev) => ({ ...prev, lose: prev.lose + 1 }));
      if (soundEnabled) playGameTone('lose');
    } else {
      setSoloScores((prev) => ({ ...prev, draw: prev.draw + 1 }));
      if (soundEnabled) playGameTone('draw');
    }
  }, [soloActive, soloBoard, soloEvaluation.winner, soundEnabled]);

  // Multiplayer match end sound notification
  useEffect(() => {
    if (!activeGame) {
      lastMultiWinnerRef.current = null;
      return;
    }
    if (!activeGame.winner) {
      lastMultiWinnerRef.current = null;
      return;
    }

    const sig = `${activeGame.id}:${activeGame.board.join(',')}:${activeGame.winner}`;
    if (lastMultiWinnerRef.current === sig) return;
    lastMultiWinnerRef.current = sig;

    if (!soundEnabled) return;
    const mySymbol: 'X' | 'O' = activeGame.playerX === currentUser.uid ? 'X' : 'O';
    if (activeGame.winner === 'draw') {
      playGameTone('draw');
    } else if (activeGame.winner === mySymbol) {
      playGameTone('win');
    } else {
      playGameTone('lose');
    }
  }, [activeGame, currentUser.uid, soundEnabled]);

  if (!isOpen) return null;

  const startSoloGame = () => {
    setSoloBoard([...EMPTY_TICTACTOE_BOARD]);
    setSoloTurn('X');
    soloLastScoredRef.current = null;
    setSoloActive(true);
    setLobbyError(null);
  };

  const resetSoloGame = () => {
    setSoloBoard([...EMPTY_TICTACTOE_BOARD]);
    setSoloTurn('X');
    soloLastScoredRef.current = null;
  };

  const handleSoloCellClick = (index: number) => {
    if (!soloActive || soloTurn !== 'X' || soloEvaluation.winner !== null) return;
    if (soloBoard[index] !== '') return;

    const nextBoard = [...soloBoard];
    nextBoard[index] = 'X';
    setSoloBoard(nextBoard);
    setSoloTurn('O');

    if (soundEnabled) {
      const nextEval = evaluateTicTacToe(nextBoard);
      if (!nextEval.winner) {
        playGameTone('move');
      }
    }
  };

  const handlePinSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = normalizePinInput(pinQuery);
    setLobbyError(null);
    setFoundPinUser(null);

    if (!isValidPinFormat(cleaned)) {
      setLobbyError('PIN harus terdiri dari 10 karakter huruf/angka yang valid.');
      return;
    }
    if (cleaned === currentUser.pin) {
      setLobbyError('Tidak bisa mengundang PIN Anda sendiri.');
      return;
    }

    setSearchingPin(true);
    try {
      const res = await searchUserByPin(cleaned);
      if (!res) {
        setLobbyError(`Pengguna dengan PIN ${cleaned} tidak ditemukan.`);
      } else {
        setFoundPinUser(res);
      }
    } catch (err) {
      setLobbyError(err instanceof Error ? err.message : 'Gagal mencari PIN.');
    } finally {
      setSearchingPin(false);
    }
  };

  const handleInviteFriend = async (target: {
    uid: string;
    displayName: string;
    photoURL?: string | null;
  }) => {
    setLobbyError(null);
    setInvitingUid(target.uid);
    try {
      await createGameInvite(currentUser, target);
      setFoundPinUser(null);
      setPinQuery('');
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
    setProcessingInviteId(inviteId);
    setLobbyError(null);
    try {
      await acceptGameInvite(inviteId);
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

    const mySymbol: 'X' | 'O' = activeGame.playerX === currentUser.uid ? 'X' : 'O';
    const opponentUid =
      activeGame.playerX === currentUser.uid ? activeGame.playerO : activeGame.playerX;

    const nextBoard: TicTacToeCell[] = [...activeGame.board];
    nextBoard[index] = mySymbol;

    const evalResult = evaluateTicTacToe(nextBoard);
    const nextTurnUid = opponentUid;

    setSubmittingMove(true);
    try {
      if (soundEnabled && !evalResult.winner) {
        playGameTone('move');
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

  const renderLobby = () => {
    const friends = currentUser.friends || [];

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

        {/* Option A: Solo Mode vs Bot */}
        <section className="rounded-2xl border border-[#E6ECE9] bg-[#F8FAFB] p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-[#008069]/10 text-[#008069] flex items-center justify-center shrink-0">
                <Bot className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-display text-sm font-bold text-[#111B21]">
                  Lawan Bot (Solo Mode)
                </h3>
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
              <h3 className="font-display text-sm font-bold text-[#111B21]">
                Main Berdua (Undang Teman)
              </h3>
              <p className="text-xs text-[#54656F]">
                Pilih teman tersimpan atau masukkan PIN SSM
              </p>
            </div>
          </div>

          {/* Search by PIN */}
          <form onSubmit={handlePinSearch} className="flex gap-2">
            <input
              type="text"
              value={pinQuery}
              onChange={(e) => setPinQuery(normalizePinInput(e.target.value))}
              maxLength={10}
              placeholder="Undang via 10-digit PIN..."
              aria-label="Undang via PIN"
              className="flex-1 px-3 py-2 rounded-xl border border-[#D1D7DB] font-mono-pin text-xs uppercase text-[#111B21] placeholder:text-[#8696A0] focus:outline-none focus:border-[#008069] min-h-[40px]"
            />
            <button
              type="submit"
              disabled={searchingPin || pinQuery.length < 10}
              className="px-3.5 py-2 rounded-xl bg-[#F0F2F5] hover:bg-[#E2E6E9] disabled:opacity-50 text-[#111B21] text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap min-h-[40px]"
            >
              <Search className="w-3.5 h-3.5" />
              <span>{searchingPin ? 'Cari...' : 'Cari PIN'}</span>
            </button>
          </form>

          {foundPinUser && (
            <div className="rounded-xl border border-[#D1E7DD] bg-[#F4FBF7] p-3 flex items-center justify-between gap-2.5">
              <div className="flex items-center gap-2.5 min-w-0">
                <Avatar
                  name={foundPinUser.displayName}
                  color={foundPinUser.avatarColor}
                  photoURL={foundPinUser.photoURL}
                  size="sm"
                />
                <div className="min-w-0">
                  <p className="text-xs font-bold text-[#111B21] truncate">
                    {foundPinUser.displayName}
                  </p>
                  <p className="font-mono-pin text-[11px] text-[#008069] font-semibold">
                    {foundPinUser.pin}
                  </p>
                </div>
              </div>
              <button
                type="button"
                disabled={Boolean(outgoingPendingInvite) || invitingUid === foundPinUser.uid}
                onClick={() =>
                  void handleInviteFriend({
                    uid: foundPinUser.uid,
                    displayName: foundPinUser.displayName,
                    photoURL: foundPinUser.photoURL ?? null,
                  })
                }
                className="px-3 py-2 rounded-xl bg-[#008069] hover:bg-[#006B57] disabled:opacity-50 text-white text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <Send className="w-3.5 h-3.5" />
                <span>{invitingUid === foundPinUser.uid ? 'Mengundang...' : 'Undang Main'}</span>
              </button>
            </div>
          )}

          {/* Friends List */}
          {friends.length === 0 ? (
            <p className="text-xs text-[#667781] text-center py-3">
              Belum ada teman tersimpan. Gunakan kolom PIN di atas untuk mengundang lawan bermain.
            </p>
          ) : (
            <div className="divide-y divide-[#F0F2F5] max-h-56 overflow-y-auto ssm-scroll">
              {friends.map((friend) => {
                const isWaitingThisFriend = outgoingPendingInvite?.toUid === friend.uid;
                const isInviting = invitingUid === friend.uid;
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
                      />
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-[#111B21] truncate">
                          {friend.displayName}
                        </p>
                        <p className="font-mono-pin text-[11px] text-[#667781] truncate">
                          {friend.pin}
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={Boolean(outgoingPendingInvite) || isInviting}
                      onClick={() =>
                        void handleInviteFriend({
                          uid: friend.uid,
                          displayName: friend.displayName,
                          photoURL: friend.photoURL ?? null,
                        })
                      }
                      className="px-3 py-1.5 rounded-xl bg-[#008069] hover:bg-[#006B57] disabled:opacity-50 text-white text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 min-h-[36px]"
                    >
                      {isWaitingThisFriend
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
    );
  };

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

      <div className="relative z-10 w-full max-w-md bg-white rounded-2xl shadow-2xl border border-black/5 overflow-hidden">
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
                  : 'Arena Game SSM'}
            </h2>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() => setSoundEnabled((v) => !v)}
              aria-label={soundEnabled ? 'Matikan suara game' : 'Nyalakan suara game'}
              title={soundEnabled ? 'Suara Aktif' : 'Suara Mati'}
              className="w-9 h-9 rounded-full flex items-center justify-center hover:bg-white/15 transition-colors cursor-pointer"
            >
              {soundEnabled ? (
                <Volume2 className="w-4 h-4" />
              ) : (
                <VolumeX className="w-4 h-4" />
              )}
            </button>
            <button
              type="button"
              onClick={() => {
                if (activeGame) {
                  if (activeGame.status === 'playing') {
                    void handleMultiExit();
                  } else {
                    onClearFinishedGame();
                  }
                }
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
            : renderLobby()}
      </div>
    </div>
  );
};
