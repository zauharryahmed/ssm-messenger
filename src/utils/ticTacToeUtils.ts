import type { TicTacToeCell, TicTacToeWinner } from '../types/chat';

export const EMPTY_TICTACTOE_BOARD: TicTacToeCell[] = [
  '', '', '',
  '', '', '',
  '', '', '',
];

export const WINNING_LINES: readonly [number, number, number][] = [
  [0, 1, 2],
  [3, 4, 5],
  [6, 7, 8],
  [0, 3, 6],
  [1, 4, 7],
  [2, 5, 8],
  [0, 4, 8],
  [2, 4, 6],
];

export interface TicTacToeEvaluation {
  winner: TicTacToeWinner;
  line: readonly [number, number, number] | null;
}

export function evaluateTicTacToe(board: TicTacToeCell[]): TicTacToeEvaluation {
  for (const line of WINNING_LINES) {
    const [a, b, c] = line;
    if (board[a] && board[a] === board[b] && board[a] === board[c]) {
      return {
        winner: board[a],
        line,
      };
    }
  }

  if (board.every((cell) => cell !== '')) {
    return { winner: 'draw', line: null };
  }

  return { winner: null, line: null };
}

function minimax(
  board: TicTacToeCell[],
  depth: number,
  isMaximizing: boolean
): number {
  const { winner } = evaluateTicTacToe(board);
  if (winner === 'O') return 10 - depth;
  if (winner === 'X') return depth - 10;
  if (winner === 'draw') return 0;

  if (isMaximizing) {
    let bestScore = -Infinity;
    for (let i = 0; i < 9; i++) {
      if (board[i] === '') {
        board[i] = 'O';
        const score = minimax(board, depth + 1, false);
        board[i] = '';
        if (score > bestScore) bestScore = score;
      }
    }
    return bestScore;
  } else {
    let bestScore = Infinity;
    for (let i = 0; i < 9; i++) {
      if (board[i] === '') {
        board[i] = 'X';
        const score = minimax(board, depth + 1, true);
        board[i] = '';
        if (score < bestScore) bestScore = score;
      }
    }
    return bestScore;
  }
}

export type BotDifficulty = 'easy' | 'hard';

export function chooseBotMove(
  board: TicTacToeCell[],
  difficulty: BotDifficulty
): number | null {
  const emptyIndices: number[] = [];
  for (let i = 0; i < 9; i++) {
    if (board[i] === '') emptyIndices.push(i);
  }
  if (emptyIndices.length === 0) return null;

  if (difficulty === 'easy') {
    // Take immediate win if spotted 50% of the time, otherwise random square
    if (Math.random() < 0.5) {
      for (const idx of emptyIndices) {
        const copy = [...board];
        copy[idx] = 'O';
        if (evaluateTicTacToe(copy).winner === 'O') return idx;
      }
    }
    return emptyIndices[Math.floor(Math.random() * emptyIndices.length)];
  }

  // Hard mode: minimax optimal move (with randomized tie-breaking)
  let bestScore = -Infinity;
  let bestMoves: number[] = [];
  const copy = [...board];

  for (const idx of emptyIndices) {
    copy[idx] = 'O';
    const score = minimax(copy, 0, false);
    copy[idx] = '';

    if (score > bestScore) {
      bestScore = score;
      bestMoves = [idx];
    } else if (score === bestScore) {
      bestMoves.push(idx);
    }
  }

  return bestMoves[Math.floor(Math.random() * bestMoves.length)];
}

export function playGameTone(type: 'move' | 'win' | 'lose' | 'draw'): void {
  if (typeof window === 'undefined') return;
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext })
      .webkitAudioContext;
  if (!AudioCtx) return;

  try {
    const ctx = new AudioCtx();
    const now = ctx.currentTime;

    const scheduleNote = (freq: number, start: number, duration: number, gainVal = 0.08) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.exponentialRampToValueAtTime(gainVal, start + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, start + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + duration + 0.02);
    };

    if (type === 'move') {
      scheduleNote(520, now, 0.08, 0.06);
    } else if (type === 'win') {
      scheduleNote(523.25, now, 0.12, 0.08);
      scheduleNote(659.25, now + 0.09, 0.12, 0.08);
      scheduleNote(783.99, now + 0.18, 0.24, 0.09);
    } else if (type === 'lose') {
      scheduleNote(392.0, now, 0.14, 0.07);
      scheduleNote(329.63, now + 0.12, 0.22, 0.07);
    } else {
      scheduleNote(440, now, 0.1, 0.06);
      scheduleNote(440, now + 0.12, 0.14, 0.06);
    }

    window.setTimeout(() => {
      void ctx.close().catch(() => {});
    }, 650);
  } catch {
    // Ignore audio context restrictions
  }
}
