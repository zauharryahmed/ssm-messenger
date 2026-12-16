export interface BoardJump {
  from: number;
  to: number;
  type: 'ladder' | 'snake';
}

export const SNAKES_AND_LADDERS_JUMPS: BoardJump[] = [
  // 7 Tangga (Ladders)
  { from: 4, to: 25, type: 'ladder' },
  { from: 13, to: 46, type: 'ladder' },
  { from: 22, to: 58, type: 'ladder' },
  { from: 33, to: 67, type: 'ladder' },
  { from: 42, to: 80, type: 'ladder' },
  { from: 62, to: 84, type: 'ladder' },
  { from: 71, to: 92, type: 'ladder' },
  // 7 Ular (Snakes)
  { from: 27, to: 6, type: 'snake' },
  { from: 40, to: 18, type: 'snake' },
  { from: 54, to: 31, type: 'snake' },
  { from: 66, to: 45, type: 'snake' },
  { from: 76, to: 49, type: 'snake' },
  { from: 89, to: 53, type: 'snake' },
  { from: 98, to: 29, type: 'snake' },
];

export const JUMP_BY_START: Record<number, BoardJump> = Object.fromEntries(
  SNAKES_AND_LADDERS_JUMPS.map((jump) => [jump.from, jump])
);

export interface CellCoord {
  cell: number;
  row: number; // 0 = top row (91..100), 9 = bottom row (1..10)
  col: number; // 0..9 left to right
  cx: number; // 0..1000 SVG center X
  cy: number; // 0..1000 SVG center Y
}

/**
 * Mengembalikan posisi grid & pusat koordinat SVG (viewBox 0..1000) untuk kotak 1..100
 * Pola zig-zag (boustrophedon):
 * - Baris paling bawah (row 9): 1 -> 10 (kiri ke kanan)
 * - Baris atasnya (row 8): 20 <- 11 (kanan ke kiri)
 * - ...
 * - Baris paling atas (row 0): 100 <- 91 (kanan ke kiri, jadi 100 ada di pojok kiri atas)
 */
export function getCellCoord(cell: number): CellCoord {
  const safeCell = Math.max(1, Math.min(100, Math.floor(cell)));
  const zeroBased = safeCell - 1;
  const rowFromBottom = Math.floor(zeroBased / 10);
  const posInRow = zeroBased % 10;
  const col = rowFromBottom % 2 === 0 ? posInRow : 9 - posInRow;
  const row = 9 - rowFromBottom;

  return {
    cell: safeCell,
    row,
    col,
    cx: col * 100 + 50,
    cy: row * 100 + 50,
  };
}

/** Urutan 100 sel untuk render CSS Grid dari atas-kiri (row 0, col 0) ke bawah-kanan (row 9, col 9) */
export const BOARD_CELLS_GRID: CellCoord[] = (() => {
  const cells: CellCoord[] = [];
  for (let r = 0; r < 10; r++) {
    const rowFromBottom = 9 - r;
    for (let c = 0; c < 10; c++) {
      const offsetInRow = rowFromBottom % 2 === 0 ? c : 9 - c;
      const cellNum = rowFromBottom * 10 + offsetInRow + 1;
      cells.push(getCellCoord(cellNum));
    }
  }
  return cells;
})();

export interface SnakesAndLaddersStepResult {
  steps: number[];
  landedCell: number;
  bounced: boolean;
  jump: BoardJump | null;
  finalCell: number;
  won: boolean;
}

/**
 * Menghitung langkah satu demi satu, aturan pantulan di kotak 100, serta tangga/ular.
 */
export function computeSnakesAndLaddersMove(
  currentPos: number,
  dice: number
): SnakesAndLaddersStepResult {
  const start = Math.max(1, Math.min(100, Math.floor(currentPos)));
  const steps: number[] = [];
  let cursor = start;
  let dir = 1;
  let bounced = false;

  for (let i = 0; i < dice; i++) {
    if (cursor === 100 && dir === 1) {
      dir = -1;
      bounced = true;
    }
    cursor += dir;
    if (cursor < 1) {
      cursor = 1;
    }
    steps.push(cursor);
  }

  const landedCell = steps.length > 0 ? steps[steps.length - 1] : start;
  const jump = JUMP_BY_START[landedCell] ?? null;
  const finalCell = jump ? jump.to : landedCell;

  return {
    steps,
    landedCell,
    bounced,
    jump,
    finalCell,
    won: finalCell === 100,
  };
}

export function rollDiceValue(): number {
  return Math.floor(Math.random() * 6) + 1;
}

export interface SnakesDailyTheme {
  id: 'meadow' | 'lagoon' | 'sakura' | 'canyon' | 'bamboo' | 'lavender' | 'alpine';
  nameId: string;
  nameEn: string;
  tileAltBg: string;
  hillBackHex: string;
  hillFrontHex: string;
  accentHex: string;
}

export const SNAKES_DAILY_THEMES: SnakesDailyTheme[] = [
  {
    id: 'meadow',
    nameId: 'Padang Zamrud',
    nameEn: 'Emerald Meadow',
    tileAltBg: 'rgba(209, 250, 229, 0.72)',
    hillBackHex: '#6EE7B7',
    hillFrontHex: '#34D399',
    accentHex: '#059669',
  },
  {
    id: 'lagoon',
    nameId: 'Laguna Biru',
    nameEn: 'Azure Lagoon',
    tileAltBg: 'rgba(224, 242, 254, 0.75)',
    hillBackHex: '#7DD3FC',
    hillFrontHex: '#38BDF8',
    accentHex: '#0284C7',
  },
  {
    id: 'sakura',
    nameId: 'Taman Sakura',
    nameEn: 'Sakura Garden',
    tileAltBg: 'rgba(252, 231, 243, 0.75)',
    hillBackHex: '#F9A8D4',
    hillFrontHex: '#F472B6',
    accentHex: '#DB2777',
  },
  {
    id: 'canyon',
    nameId: 'Ngarai Senja',
    nameEn: 'Amber Canyon',
    tileAltBg: 'rgba(254, 243, 199, 0.75)',
    hillBackHex: '#FCD34D',
    hillFrontHex: '#F59E0B',
    accentHex: '#D97706',
  },
  {
    id: 'bamboo',
    nameId: 'Hutan Bambu',
    nameEn: 'Bamboo Grove',
    tileAltBg: 'rgba(220, 252, 231, 0.74)',
    hillBackHex: '#86EFAC',
    hillFrontHex: '#4ADE80',
    accentHex: '#15803D',
  },
  {
    id: 'lavender',
    nameId: 'Lembah Lavender',
    nameEn: 'Lavender Valley',
    tileAltBg: 'rgba(237, 233, 254, 0.75)',
    hillBackHex: '#C4B5FD',
    hillFrontHex: '#A78BFA',
    accentHex: '#7C3AED',
  },
  {
    id: 'alpine',
    nameId: 'Puncak Salju',
    nameEn: 'Alpine Peaks',
    tileAltBg: 'rgba(226, 232, 240, 0.75)',
    hillBackHex: '#94A3B8',
    hillFrontHex: '#64748B',
    accentHex: '#334155',
  },
];

export const SL_BOT_ENTRY_FEE = 10;
export const SL_BOT_WIN_REWARD = 50;
export const SL_TREASURE_VALUES = [5, 10, 25, 30, 40, 50] as const;
export const SL_BOMB_VALUES = [-5, -10, -15] as const;
export const SL_TREASURE_COUNT = 10;
export const SL_BOMB_COUNT = 5;

export interface SnakesBoardHiddenItem {
  cell: number;
  kind: 'treasure' | 'bomb';
  coinsDelta: number;
  consumed: boolean;
}

/**
 * Mengacak 10 item koin berharga & 5 bom/ranjau di kotak 2..99 untuk mode Bot.
 * Setiap item hanya bisa dipicu 1x dalam 1 ronde permainan.
 */
export function generateSnakesBoardItems(): Record<number, SnakesBoardHiddenItem> {
  const candidates: number[] = [];
  for (let c = 2; c <= 99; c++) {
    candidates.push(c);
  }
  // Fisher-Yates shuffle
  for (let i = candidates.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [candidates[i], candidates[j]] = [candidates[j], candidates[i]];
  }

  const chosenCells = candidates.slice(0, SL_TREASURE_COUNT + SL_BOMB_COUNT);
  const items: Record<number, SnakesBoardHiddenItem> = {};

  for (let i = 0; i < SL_TREASURE_COUNT; i++) {
    const cell = chosenCells[i];
    const val = SL_TREASURE_VALUES[Math.floor(Math.random() * SL_TREASURE_VALUES.length)];
    items[cell] = {
      cell,
      kind: 'treasure',
      coinsDelta: val,
      consumed: false,
    };
  }

  for (let i = 0; i < SL_BOMB_COUNT; i++) {
    const cell = chosenCells[SL_TREASURE_COUNT + i];
    const val = SL_BOMB_VALUES[Math.floor(Math.random() * SL_BOMB_VALUES.length)];
    items[cell] = {
      cell,
      kind: 'bomb',
      coinsDelta: val,
      consumed: false,
    };
  }

  return items;
}

/**
 * Memilih tema background papan harian berdasarkan tanggal lokal (berubah tiap hari).
 */
export function getDailySnakesTheme(date: Date = new Date()): SnakesDailyTheme {
  const dayEpoch = Math.floor(
    new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime() / 86_400_000
  );
  const idx = ((dayEpoch % SNAKES_DAILY_THEMES.length) + SNAKES_DAILY_THEMES.length) % SNAKES_DAILY_THEMES.length;
  return SNAKES_DAILY_THEMES[idx];
}
