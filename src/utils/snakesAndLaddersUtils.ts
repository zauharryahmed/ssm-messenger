export interface BoardJump {
  from: number;
  to: number;
  type: 'ladder' | 'snake';
}

// 7 Tangga (Naik) & 7 Ular (Turun) di papan 1 - 100
export const SNAKES_AND_LADDERS_JUMPS: BoardJump[] = [
  // Tangga (Naik)
  { from: 4, to: 25, type: 'ladder' },
  { from: 13, to: 46, type: 'ladder' },
  { from: 22, to: 58, type: 'ladder' },
  { from: 33, to: 67, type: 'ladder' },
  { from: 42, to: 80, type: 'ladder' },
  { from: 62, to: 84, type: 'ladder' },
  { from: 71, to: 92, type: 'ladder' },

  // Ular (Turun)
  { from: 27, to: 6, type: 'snake' },
  { from: 40, to: 18, type: 'snake' },
  { from: 54, to: 31, type: 'snake' },
  { from: 66, to: 45, type: 'snake' },
  { from: 76, to: 49, type: 'snake' },
  { from: 89, to: 53, type: 'snake' },
  { from: 98, to: 29, type: 'snake' },
];

export const JUMP_BY_START: Record<number, BoardJump> = SNAKES_AND_LADDERS_JUMPS.reduce(
  (acc, item) => {
    acc[item.from] = item;
    return acc;
  },
  {} as Record<number, BoardJump>
);

export interface CellCoord {
  cell: number;
  row: number; // 0 (top, 91-100) .. 9 (bottom, 1-10)
  col: number; // 0 (left) .. 9 (right)
  cx: number;  // center X in 0..1000 SVG viewBox
  cy: number;  // center Y in 0..1000 SVG viewBox
}

/**
 * Mengonversi nomor kotak 1..100 menjadi posisi baris/kolom zig-zag (boustrophedon)
 * Baris terbawah (row 9): 1 -> 10 (kiri ke kanan)
 * Baris di atasnya (row 8): 11 -> 20 (kanan ke kiri)
 * ...
 * Baris teratas (row 0): 91 -> 100 (kanan ke kiri)
 */
export function getCellCoord(cell: number): CellCoord {
  const clamped = Math.max(1, Math.min(100, Math.floor(cell)));
  const zeroIdx = clamped - 1;
  const rowFromBottom = Math.floor(zeroIdx / 10); // 0..9
  const offsetInRow = zeroIdx % 10; // 0..9
  const col = rowFromBottom % 2 === 0 ? offsetInRow : 9 - offsetInRow;
  const row = 9 - rowFromBottom;

  return {
    cell: clamped,
    row,
    col,
    cx: col * 100 + 50,
    cy: row * 100 + 50,
  };
}

/**
 * Daftar 100 kotak urut sesuai render grid CSS (row 0..9, col 0..9)
 */
export const BOARD_CELLS_GRID: CellCoord[] = (() => {
  const cells: CellCoord[] = [];
  for (let r = 0; r < 10; r++) {
    const rowFromBottom = 9 - r;
    for (let c = 0; c < 10; c++) {
      const offsetInRow = rowFromBottom % 2 === 0 ? c : 9 - c;
      const cellNum = rowFromBottom * 10 + offsetInRow + 1;
      cells.push({
        cell: cellNum,
        row: r,
        col: c,
        cx: c * 100 + 50,
        cy: r * 100 + 50,
      });
    }
  }
  return cells;
})();

export interface SnakesAndLaddersStepResult {
  steps: number[];
  landedCell: number;
  finalCell: number;
  bounced: boolean;
  jump: BoardJump | null;
  won: boolean;
}

/**
 * Menghitung posisi akhir dan daftar langkah demi langkah setelah melempar dadu:
 * - Berjalan satu kotak demi satu kotak
 * - Jika melebihi 100, bidak memantul mundur (misal di 98 + dadu 5 -> 99, 100, 99, 98, 97)
 * - Jika mendarat di pangkal tangga atau kepala ular, langsung naik/turun
 */
export function computeSnakesAndLaddersMove(
  currentPos: number,
  dice: number
): SnakesAndLaddersStepResult {
  const start = Math.max(1, Math.min(100, currentPos));
  const safeDice = Math.max(1, Math.min(6, Math.floor(dice)));
  const steps: number[] = [];
  let cursor = start;
  let dir = 1;
  let bounced = false;

  for (let i = 0; i < safeDice; i++) {
    if (cursor === 100 && dir === 1) {
      dir = -1;
      bounced = true;
    }
    cursor += dir;
    steps.push(cursor);
  }

  const raw = cursor;
  const jump = JUMP_BY_START[raw] ?? null;
  const finalCell = jump ? jump.to : raw;

  return {
    steps,
    landedCell: raw,
    finalCell,
    bounced,
    jump,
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
  accentHex: string;
  hillBackHex: string;
  hillFrontHex: string;
  tileAltBg: string;
}

export const SNAKES_DAILY_THEMES: readonly SnakesDailyTheme[] = [
  {
    id: 'meadow',
    nameId: 'Padang Hijau',
    nameEn: 'Emerald Meadow',
    accentHex: '#10B981',
    hillBackHex: '#6EE7B7',
    hillFrontHex: '#34D399',
    tileAltBg: 'rgba(209, 250, 229, 0.72)',
  },
  {
    id: 'lagoon',
    nameId: 'Laguna Biru',
    nameEn: 'Crystal Lagoon',
    accentHex: '#0EA5E9',
    hillBackHex: '#7DD3FC',
    hillFrontHex: '#38BDF8',
    tileAltBg: 'rgba(224, 242, 254, 0.72)',
  },
  {
    id: 'sakura',
    nameId: 'Taman Sakura',
    nameEn: 'Sakura Garden',
    accentHex: '#EC4899',
    hillBackHex: '#F9A8D4',
    hillFrontHex: '#F472B6',
    tileAltBg: 'rgba(252, 231, 243, 0.72)',
  },
  {
    id: 'canyon',
    nameId: 'Ngarai Emas',
    nameEn: 'Golden Canyon',
    accentHex: '#D97706',
    hillBackHex: '#FCD34D',
    hillFrontHex: '#F59E0B',
    tileAltBg: 'rgba(254, 243, 199, 0.72)',
  },
  {
    id: 'bamboo',
    nameId: 'Hutan Bambu',
    nameEn: 'Bamboo Forest',
    accentHex: '#0D9488',
    hillBackHex: '#5EEAD4',
    hillFrontHex: '#2DD4BF',
    tileAltBg: 'rgba(204, 251, 241, 0.72)',
  },
  {
    id: 'lavender',
    nameId: 'Lembah Lavender',
    nameEn: 'Lavender Valley',
    accentHex: '#8B5CF6',
    hillBackHex: '#C4B5FD',
    hillFrontHex: '#A78BFA',
    tileAltBg: 'rgba(237, 233, 254, 0.72)',
  },
  {
    id: 'alpine',
    nameId: 'Puncak Salju',
    nameEn: 'Alpine Peaks',
    accentHex: '#0284C7',
    hillBackHex: '#93C5FD',
    hillFrontHex: '#60A5FA',
    tileAltBg: 'rgba(219, 234, 254, 0.72)',
  },
];

export const SL_BOT_ENTRY_FEE = 10;
export const SL_BOT_WIN_REWARD = 50;
export const SL_TREASURE_VALUES: readonly number[] = [5, 10, 25, 30, 40, 50];
export const SL_BOMB_VALUES: readonly number[] = [-5, -10, -15];
export const SL_TREASURE_COUNT = 5;
export const SL_BOMB_COUNT = 3;

export interface SnakesBoardHiddenItem {
  cell: number;
  kind: 'treasure' | 'bomb';
  coinsDelta: number;
  consumed: boolean;
}

function shuffleNumbers(items: number[]): number[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function generateSnakesBoardItems(): Record<number, SnakesBoardHiddenItem> {
  const candidateCells: number[] = [];
  for (let c = 2; c <= 99; c++) {
    candidateCells.push(c);
  }
  const pickedCells = shuffleNumbers(candidateCells).slice(
    0,
    SL_TREASURE_COUNT + SL_BOMB_COUNT
  );
  const pickedTreasureValues = shuffleNumbers([...SL_TREASURE_VALUES]).slice(
    0,
    SL_TREASURE_COUNT
  );
  const pickedBombValues = shuffleNumbers([...SL_BOMB_VALUES]).slice(
    0,
    SL_BOMB_COUNT
  );

  const items: Record<number, SnakesBoardHiddenItem> = {};
  pickedTreasureValues.forEach((val, idx) => {
    const cell = pickedCells[idx];
    items[cell] = {
      cell,
      kind: 'treasure',
      coinsDelta: val,
      consumed: false,
    };
  });
  pickedBombValues.forEach((val, idx) => {
    const cell = pickedCells[SL_TREASURE_COUNT + idx];
    items[cell] = {
      cell,
      kind: 'bomb',
      coinsDelta: val,
      consumed: false,
    };
  });

  return items;
}

export function getDailySnakesTheme(date: Date = new Date()): SnakesDailyTheme {
  const dayNumber = Math.floor(
    Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86_400_000
  );
  const idx = ((dayNumber % SNAKES_DAILY_THEMES.length) + SNAKES_DAILY_THEMES.length) % SNAKES_DAILY_THEMES.length;
  return SNAKES_DAILY_THEMES[idx];
}
