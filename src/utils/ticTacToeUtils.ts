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

export type GameSoundType =
  | 'moveX'
  | 'moveO'
  | 'move'
  | 'win'
  | 'lose'
  | 'draw'
  | 'match'
  | 'mismatch'
  | 'attackHit'
  | 'slashCat'
  | 'sonicDog'
  | 'windChick'
  | 'fireDragon'
  | 'shadowMonster'
  | 'shieldHeal'
  | 'jump'
  | 'claim';

export interface MemoryLevelConfig {
  level: number;
  cols: 3 | 4 | 5 | 6;
  rows: 2 | 3 | 4;
  totalCards: number;
  totalPairs: number;
  maxWrong: number;
  rewardCoins: number;
}

export const MEMORY_LEVELS: readonly MemoryLevelConfig[] = [
  { level: 1, cols: 3, rows: 2, totalCards: 6, totalPairs: 3, maxWrong: Math.ceil(6 * 0.3), rewardCoins: 10 },
  { level: 2, cols: 4, rows: 3, totalCards: 12, totalPairs: 6, maxWrong: Math.ceil(12 * 0.3), rewardCoins: 15 },
  { level: 3, cols: 4, rows: 4, totalCards: 16, totalPairs: 8, maxWrong: Math.round(16 * 0.3), rewardCoins: 20 },
  { level: 4, cols: 5, rows: 4, totalCards: 20, totalPairs: 10, maxWrong: Math.round(20 * 0.3), rewardCoins: 30 },
  { level: 5, cols: 6, rows: 4, totalCards: 24, totalPairs: 12, maxWrong: Math.floor(24 * 0.3), rewardCoins: 45 },
];

export const MEMORY_EMOJI_POOL: readonly string[] = [
  '🐶', '🐱', '🐼', '🦊', '🐸', '🦁',
  '🐵', '🐯', '🐨', '🐷', '🐰', '🐙',
];

export interface MemoryCardItem {
  id: number;
  symbol: string;
  isFlipped: boolean;
  isMatched: boolean;
}

function shuffleArray<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function createMemoryDeck(level: number): MemoryCardItem[] {
  const config = MEMORY_LEVELS.find((l) => l.level === level) || MEMORY_LEVELS[0];
  const chosenEmojis = shuffleArray([...MEMORY_EMOJI_POOL]).slice(0, config.totalPairs);
  const doubled = shuffleArray([...chosenEmojis, ...chosenEmojis]);
  return doubled.map((symbol, idx) => ({
    id: idx,
    symbol,
    isFlipped: false,
    isMatched: false,
  }));
}

type BgmMode = 'calm' | 'battle';

interface GameAudioEngine {
  ctx: AudioContext | null;
  bgmMaster: GainNode | null;
  sfxMaster: GainNode | null;
  bgmTimer: number | null;
  stepIndex: number;
  isPlayingBgm: boolean;
  bgmMode: BgmMode;
}

const audioEngine: GameAudioEngine = {
  ctx: null,
  bgmMaster: null,
  sfxMaster: null,
  bgmTimer: null,
  stepIndex: 0,
  isPlayingBgm: false,
  bgmMode: 'calm',
};

// Relaxed, cheerful pentatonic marimba loop (Hz, 0 = rest)
const BGM_MELODY_STEPS: readonly number[] = [
  523.25, // C5
  0,
  659.25, // E5
  783.99, // G5
  659.25, // E5
  0,
  880.0,  // A5
  783.99, // G5
  659.25, // E5
  587.33, // D5
  523.25, // C5
  0,
  587.33, // D5
  659.25, // E5
  783.99, // G5
  0,
  523.25, // C5
  0,
  659.25, // E5
  783.99, // G5
  1046.5, // C6
  0,
  880.0,  // A5
  783.99, // G5
  659.25, // E5
  587.33, // D5
  523.25, // C5
  659.25, // E5
  587.33, // D5
  0,
  523.25, // C5
  0,
];

const BGM_BASS_STEPS: readonly number[] = [
  130.81, 0, 0, 0, 196.0, 0, 0, 0, // C3 ... G3 ...
  110.0,  0, 0, 0, 164.81, 0, 0, 0, // A2 ... E3 ...
  174.61, 0, 0, 0, 130.81, 0, 0, 0, // F3 ... C3 ...
  196.0,  0, 0, 0, 146.83, 0, 0, 0, // G3 ... D3 ...
];

const BGM_STEP_MS = 270;

// Energetic, upbeat chiptune battle loop (A minor / C major heroic pulse)
const BATTLE_MELODY_STEPS: readonly number[] = [
  440.0,  // A4
  0,
  523.25, // C5
  659.25, // E5
  587.33, // D5
  659.25, // E5
  783.99, // G5
  0,
  880.0,  // A5
  783.99, // G5
  659.25, // E5
  587.33, // D5
  659.25, // E5
  0,
  523.25, // C5
  493.88, // B4
  440.0,  // A4
  0,
  523.25, // C5
  659.25, // E5
  783.99, // G5
  880.0,  // A5
  987.77, // B5
  0,
  1046.5, // C6
  987.77, // B5
  880.0,  // A5
  783.99, // G5
  659.25, // E5
  783.99, // G5
  880.0,  // A5
  0,
];

const BATTLE_BASS_STEPS: readonly number[] = [
  110.0, 110.0, 220.0, 110.0, 146.83, 146.83, 293.66, 146.83,
  130.81, 130.81, 261.63, 130.81, 164.81, 164.81, 196.0, 164.81,
  110.0, 110.0, 220.0, 110.0, 174.61, 174.61, 349.23, 174.61,
  196.0, 196.0, 392.0, 196.0, 164.81, 196.0, 220.0, 0,
];

const BATTLE_BGM_STEP_MS = 160;

function ensureAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext })
      .webkitAudioContext;
  if (!AudioCtx) return null;

  try {
    if (!audioEngine.ctx || audioEngine.ctx.state === 'closed') {
      const ctx = new AudioCtx();
      const bgmMaster = ctx.createGain();
      bgmMaster.gain.setValueAtTime(0.28, ctx.currentTime);
      bgmMaster.connect(ctx.destination);

      const sfxMaster = ctx.createGain();
      sfxMaster.gain.setValueAtTime(0.75, ctx.currentTime);
      sfxMaster.connect(ctx.destination);

      audioEngine.ctx = ctx;
      audioEngine.bgmMaster = bgmMaster;
      audioEngine.sfxMaster = sfxMaster;
    }

    if (audioEngine.ctx.state === 'suspended') {
      void audioEngine.ctx.resume().catch(() => {});
    }

    return audioEngine.ctx;
  } catch {
    return null;
  }
}

export function unlockGameAudio(): void {
  const ctx = ensureAudioContext();
  if (!ctx) return;
  if (ctx.state === 'suspended') {
    void ctx.resume().catch(() => {});
  }
}

function playMarimbaNote(
  ctx: AudioContext,
  destination: AudioNode,
  freq: number,
  startTime: number,
  duration: number,
  peakGain: number,
  wave: OscillatorType = 'triangle'
): void {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = wave;
  osc.frequency.setValueAtTime(freq, startTime);

  gain.gain.setValueAtTime(0.0001, startTime);
  gain.gain.linearRampToValueAtTime(peakGain, startTime + 0.014);
  gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

  osc.connect(gain);
  gain.connect(destination);

  osc.start(startTime);
  osc.stop(startTime + duration + 0.03);
}

function playNoiseBurst(
  ctx: AudioContext,
  destination: AudioNode,
  startTime: number,
  duration: number,
  filterType: BiquadFilterType,
  startFreq: number,
  endFreq: number,
  peakGain: number
): void {
  const sampleCount = Math.max(1, Math.floor(ctx.sampleRate * duration));
  const buffer = ctx.createBuffer(1, sampleCount, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < sampleCount; i++) {
    data[i] = Math.random() * 2 - 1;
  }

  const source = ctx.createBufferSource();
  source.buffer = buffer;

  const filter = ctx.createBiquadFilter();
  filter.type = filterType;
  filter.frequency.setValueAtTime(startFreq, startTime);
  filter.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), startTime + duration);
  filter.Q.setValueAtTime(2.5, startTime);

  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.0001, startTime);
  gain.gain.linearRampToValueAtTime(peakGain, startTime + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

  source.connect(filter);
  filter.connect(gain);
  gain.connect(destination);

  source.start(startTime);
  source.stop(startTime + duration + 0.02);
}

function tickBgmStep(): void {
  const ctx = audioEngine.ctx;
  const bgmMaster = audioEngine.bgmMaster;
  if (!ctx || !bgmMaster || !audioEngine.isPlayingBgm) return;
  if (ctx.state !== 'running') return;

  const isBattle = audioEngine.bgmMode === 'battle';
  const melody = isBattle ? BATTLE_MELODY_STEPS : BGM_MELODY_STEPS;
  const bass = isBattle ? BATTLE_BASS_STEPS : BGM_BASS_STEPS;

  const idx = audioEngine.stepIndex % melody.length;
  audioEngine.stepIndex = (idx + 1) % melody.length;

  const melodyFreq = melody[idx];
  const bassFreq = bass[idx];
  const t = ctx.currentTime + 0.02;

  if (isBattle) {
    if (melodyFreq > 0) {
      playMarimbaNote(ctx, bgmMaster, melodyFreq, t, 0.13, 0.09, 'square');
    }
    if (bassFreq > 0) {
      playMarimbaNote(ctx, bgmMaster, bassFreq, t, 0.12, 0.11, 'triangle');
    }
  } else {
    if (melodyFreq > 0) {
      playMarimbaNote(ctx, bgmMaster, melodyFreq, t, 0.24, 0.14, 'sine');
      // Soft harmonic overtone for warm marimba timber
      playMarimbaNote(ctx, bgmMaster, melodyFreq * 2, t, 0.09, 0.025, 'sine');
    }
    if (bassFreq > 0) {
      playMarimbaNote(ctx, bgmMaster, bassFreq, t, 0.45, 0.09, 'triangle');
    }
  }
}

function startBgmLoop(mode: BgmMode): void {
  const ctx = ensureAudioContext();
  if (!ctx || !audioEngine.bgmMaster) return;

  try {
    audioEngine.bgmMaster.gain.cancelScheduledValues(ctx.currentTime);
    audioEngine.bgmMaster.gain.setTargetAtTime(
      mode === 'battle' ? 0.24 : 0.28,
      ctx.currentTime,
      0.05
    );
  } catch {
    // Ignore gain ramp errors
  }

  if (audioEngine.isPlayingBgm && audioEngine.bgmMode === mode) {
    return;
  }

  if (audioEngine.bgmTimer !== null) {
    window.clearInterval(audioEngine.bgmTimer);
    audioEngine.bgmTimer = null;
  }

  audioEngine.bgmMode = mode;
  audioEngine.stepIndex = 0;
  audioEngine.isPlayingBgm = true;

  tickBgmStep();
  const intervalMs = mode === 'battle' ? BATTLE_BGM_STEP_MS : BGM_STEP_MS;
  audioEngine.bgmTimer = window.setInterval(() => {
    tickBgmStep();
  }, intervalMs);
}

export function startGameBgm(): void {
  startBgmLoop('calm');
}

export function startBattleBgm(): void {
  startBgmLoop('battle');
}

export function stopGameBgm(): void {
  audioEngine.isPlayingBgm = false;
  if (audioEngine.bgmTimer !== null) {
    window.clearInterval(audioEngine.bgmTimer);
    audioEngine.bgmTimer = null;
  }

  const ctx = audioEngine.ctx;
  const bgmMaster = audioEngine.bgmMaster;
  if (ctx && bgmMaster) {
    try {
      bgmMaster.gain.cancelScheduledValues(ctx.currentTime);
      bgmMaster.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.04);
    } catch {
      // Ignore gain ramp errors
    }
  }
}

export function playGameTone(type: GameSoundType): void {
  const ctx = ensureAudioContext();
  const sfxMaster = audioEngine.sfxMaster;
  if (!ctx || !sfxMaster) return;

  try {
    const now = ctx.currentTime + 0.01;

    const schedulePop = (
      startFreq: number,
      endFreq: number,
      duration: number,
      peak: number,
      wave: OscillatorType = 'sine',
      offsetSec = 0
    ) => {
      const t = now + offsetSec;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = wave;
      osc.frequency.setValueAtTime(startFreq, t);
      osc.frequency.exponentialRampToValueAtTime(Math.max(30, endFreq), t + duration * 0.78);

      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.linearRampToValueAtTime(peak, t + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + duration);

      osc.connect(gain);
      gain.connect(sfxMaster);
      osc.start(t);
      osc.stop(t + duration + 0.025);
    };

    const scheduleTone = (
      freq: number,
      offsetSec: number,
      duration: number,
      peak: number,
      wave: OscillatorType = 'triangle'
    ) => {
      playMarimbaNote(ctx, sfxMaster, freq, now + offsetSec, duration, peak, wave);
    };

    if (type === 'moveX' || type === 'move') {
      schedulePop(620, 860, 0.085, 0.22);
    } else if (type === 'moveO') {
      schedulePop(410, 560, 0.09, 0.22);
    } else if (type === 'match') {
      scheduleTone(880.0, 0, 0.11, 0.2, 'sine');
      scheduleTone(1318.51, 0.075, 0.22, 0.24, 'sine');
    } else if (type === 'mismatch') {
      scheduleTone(310.0, 0, 0.1, 0.15, 'triangle');
      scheduleTone(235.0, 0.08, 0.16, 0.14, 'triangle');
    } else if (type === 'attackHit') {
      // Crisp punch impact + low thump
      playNoiseBurst(ctx, sfxMaster, now, 0.11, 'bandpass', 1200, 320, 0.26);
      schedulePop(260, 72, 0.14, 0.3, 'triangle');
    } else if (type === 'slashCat') {
      // Sharp lightning triple-claw slash
      schedulePop(1600, 480, 0.085, 0.24, 'sawtooth', 0);
      schedulePop(1950, 620, 0.085, 0.22, 'sawtooth', 0.075);
      schedulePop(2200, 740, 0.1, 0.24, 'square', 0.15);
    } else if (type === 'sonicDog') {
      // Deep resonant sonic bark + rippling pulse
      schedulePop(240, 82, 0.22, 0.34, 'sawtooth', 0);
      schedulePop(480, 140, 0.18, 0.24, 'triangle', 0.06);
      scheduleTone(196.0, 0.12, 0.2, 0.2, 'sine');
    } else if (type === 'windChick') {
      // Swirling wind whoosh
      playNoiseBurst(ctx, sfxMaster, now, 0.34, 'bandpass', 420, 2400, 0.3);
      schedulePop(480, 1080, 0.26, 0.16, 'sine', 0.04);
    } else if (type === 'fireDragon') {
      // Blazing fire roar + crackle sweep
      playNoiseBurst(ctx, sfxMaster, now, 0.36, 'lowpass', 1600, 220, 0.36);
      schedulePop(320, 95, 0.28, 0.26, 'sawtooth', 0.02);
    } else if (type === 'shadowMonster') {
      // Dark eerie descending slash
      schedulePop(520, 90, 0.22, 0.28, 'sawtooth', 0);
      playNoiseBurst(ctx, sfxMaster, now + 0.04, 0.18, 'bandpass', 900, 240, 0.24);
    } else if (type === 'shieldHeal') {
      // Protective shimmer + gentle healing arpeggio
      scheduleTone(523.25, 0, 0.14, 0.18, 'sine');
      scheduleTone(659.25, 0.06, 0.15, 0.2, 'sine');
      scheduleTone(783.99, 0.12, 0.22, 0.22, 'triangle');
      scheduleTone(1046.5, 0.18, 0.28, 0.22, 'sine');
    } else if (type === 'win') {
      scheduleTone(523.25, 0, 0.14, 0.22, 'triangle');
      scheduleTone(659.25, 0.09, 0.14, 0.22, 'triangle');
      scheduleTone(783.99, 0.18, 0.16, 0.24, 'triangle');
      scheduleTone(1046.5, 0.28, 0.34, 0.26, 'sine');
    } else if (type === 'lose') {
      scheduleTone(392.0, 0, 0.15, 0.18, 'triangle');
      scheduleTone(349.23, 0.12, 0.16, 0.17, 'triangle');
      scheduleTone(293.66, 0.24, 0.28, 0.16, 'sine');
    } else if (type === 'jump') {
      schedulePop(280, 680, 0.11, 0.2, 'sine');
    } else if (type === 'claim') {
      scheduleTone(659.25, 0, 0.1, 0.2, 'sine');
      scheduleTone(880.0, 0.07, 0.12, 0.22, 'sine');
      scheduleTone(1318.51, 0.15, 0.24, 0.24, 'triangle');
    } else {
      scheduleTone(440.0, 0, 0.12, 0.16, 'sine');
      scheduleTone(440.0, 0.14, 0.18, 0.15, 'sine');
    }
  } catch {
    // Ignore audio context restrictions
  }
}
