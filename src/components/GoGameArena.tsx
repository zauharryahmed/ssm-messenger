import React, { useEffect, useMemo, useState } from 'react';
import { RotateCcw, SkipForward, Trophy, User, Bot, X } from 'lucide-react';
import { useTranslation } from '../i18n/LanguageContext';

export type GoStone = 'B' | 'W';
export type GoBoardSize = 9 | 13 | 19;
export type GoGameMode = 'bot' | 'local';

interface GoGameArenaProps {
  isOpen: boolean;
  onClose: () => void;
  onGameFinish?: (result: {
    winner: GoStone | 'draw';
    blackScore: number;
    whiteScore: number;
    blackCaptures: number;
    whiteCaptures: number;
    mode: GoGameMode;
    boardSize: GoBoardSize;
  }) => void;
}

type CellValue = GoStone | null;

function createEmptyBoard(size: GoBoardSize): CellValue[][] {
  return Array.from({ length: size }, () => Array<CellValue>(size).fill(null));
}

function cloneBoard(board: CellValue[][]): CellValue[][] {
  return board.map((row) => [...row]);
}

function serializeBoard(board: CellValue[][]): string {
  return board.map((row) => row.map((c) => c ?? '.').join('')).join('|');
}

function getNeighbors(r: number, c: number, size: GoBoardSize): Array<[number, number]> {
  const res: Array<[number, number]> = [];
  if (r > 0) res.push([r - 1, c]);
  if (r < size - 1) res.push([r + 1, c]);
  if (c > 0) res.push([r, c - 1]);
  if (c < size - 1) res.push([r, c + 1]);
  return res;
}

function getGroupAndLiberties(
  board: CellValue[][],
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

    for (const [nr, nc] of getNeighbors(r, c, size)) {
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

interface MoveEvalResult {
  valid: boolean;
  nextBoard?: CellValue[][];
  capturedCount: number;
  nextKey?: string;
}

function evaluateMove(
  board: CellValue[][],
  r: number,
  c: number,
  color: GoStone,
  previousBoardKey: string | null
): MoveEvalResult {
  const size = board.length as GoBoardSize;
  if (r < 0 || r >= size || c < 0 || c >= size || board[r][c] !== null) {
    return { valid: false, capturedCount: 0 };
  }

  const nextBoard = cloneBoard(board);
  nextBoard[r][c] = color;

  const opponent: GoStone = color === 'B' ? 'W' : 'B';
  let capturedCount = 0;

  for (const [nr, nc] of getNeighbors(r, c, size)) {
    if (nextBoard[nr][nc] === opponent) {
      const { group, liberties } = getGroupAndLiberties(nextBoard, nr, nc);
      if (liberties.size === 0) {
        for (const [gr, gc] of group) {
          nextBoard[gr][gc] = null;
          capturedCount += 1;
        }
      }
    }
  }

  // Suicide check: if placed group has 0 liberties and captured nothing, move is illegal
  const ownGroup = getGroupAndLiberties(nextBoard, r, c);
  if (ownGroup.liberties.size === 0 && capturedCount === 0) {
    return { valid: false, capturedCount: 0 };
  }

  const nextKey = serializeBoard(nextBoard);
  if (previousBoardKey && nextKey === previousBoardKey) {
    return { valid: false, capturedCount: 0 };
  }

  return { valid: true, nextBoard, capturedCount, nextKey };
}

function getStarPoints(size: GoBoardSize): Array<[number, number]> {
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

function computeTerritoryScore(
  board: CellValue[][],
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

        for (const [nr, nc] of getNeighbors(cr, cc, size)) {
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

function pickBotMove(
  board: CellValue[][],
  botColor: GoStone,
  previousBoardKey: string | null
): [number, number] | null {
  const size = board.length as GoBoardSize;
  const opponent: GoStone = botColor === 'B' ? 'W' : 'B';
  const candidates: Array<{ r: number; c: number; score: number }> = [];

  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      if (board[r][c] !== null) continue;
      const evalRes = evaluateMove(board, r, c, botColor, previousBoardKey);
      if (!evalRes.valid || !evalRes.nextBoard) continue;

      let score = evalRes.capturedCount * 35;

      // Slight preference toward center/star area and adjacent to friendly stones
      const center = (size - 1) / 2;
      const distCenter = Math.abs(r - center) + Math.abs(c - center);
      score += Math.max(0, size - distCenter) * 1.2;

      for (const [nr, nc] of getNeighbors(r, c, size)) {
        if (evalRes.nextBoard[nr][nc] === botColor) {
          score += 3;
        } else if (evalRes.nextBoard[nr][nc] === opponent) {
          const oppInfo = getGroupAndLiberties(evalRes.nextBoard, nr, nc);
          if (oppInfo.liberties.size === 1) {
            score += 12; // Atari pressure
          }
        }
      }

      // Avoid immediate self-atari if avoidable
      const ownInfo = getGroupAndLiberties(evalRes.nextBoard, r, c);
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

export const GoGameArena: React.FC<GoGameArenaProps> = ({
  isOpen,
  onClose,
  onGameFinish,
}) => {
  const { language } = useTranslation();
  const isEn = language === 'en';

  const [boardSize, setBoardSize] = useState<GoBoardSize>(9);
  const [mode, setMode] = useState<GoGameMode>('bot');
  const [board, setBoard] = useState<CellValue[][]>(() => createEmptyBoard(9));
  const [turn, setTurn] = useState<GoStone>('B');
  const [blackCaptures, setBlackCaptures] = useState(0);
  const [whiteCaptures, setWhiteCaptures] = useState(0);
  const [consecutivePasses, setConsecutivePasses] = useState(0);
  const [lastMove, setLastMove] = useState<[number, number] | null>(null);
  const [previousBoardKey, setPreviousBoardKey] = useState<string | null>(null);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);
  const [isGameOver, setIsGameOver] = useState(false);

  const resetGame = (nextSize: GoBoardSize = boardSize, nextMode: GoGameMode = mode) => {
    setBoardSize(nextSize);
    setMode(nextMode);
    setBoard(createEmptyBoard(nextSize));
    setTurn('B');
    setBlackCaptures(0);
    setWhiteCaptures(0);
    setConsecutivePasses(0);
    setLastMove(null);
    setPreviousBoardKey(null);
    setStatusNotice(null);
    setIsGameOver(false);
  };

  const finishMatch = (
    finalBoard: CellValue[][],
    bCap: number,
    wCap: number
  ) => {
    setIsGameOver(true);
    const scoreInfo = computeTerritoryScore(finalBoard, bCap, wCap);
    const winner: GoStone | 'draw' =
      scoreInfo.blackScore > scoreInfo.whiteScore
        ? 'B'
        : scoreInfo.whiteScore > scoreInfo.blackScore
          ? 'W'
          : 'draw';
    onGameFinish?.({
      winner,
      blackScore: scoreInfo.blackScore,
      whiteScore: scoreInfo.whiteScore,
      blackCaptures: bCap,
      whiteCaptures: wCap,
      mode,
      boardSize,
    });
  };

  const applyStoneMove = (r: number, c: number, player: GoStone) => {
    if (isGameOver) return;
    const prevKey = serializeBoard(board);
    const evalRes = evaluateMove(board, r, c, player, previousBoardKey);

    if (!evalRes.valid || !evalRes.nextBoard || !evalRes.nextKey) {
      setStatusNotice(
        isEn
          ? 'Invalid move (occupied, suicide, or Ko).'
          : 'Langkah tidak valid (terisi, bunuh diri, atau Ko).'
      );
      return;
    }

    const nextBCap = player === 'B' ? blackCaptures + evalRes.capturedCount : blackCaptures;
    const nextWCap = player === 'W' ? whiteCaptures + evalRes.capturedCount : whiteCaptures;

    setBoard(evalRes.nextBoard);
    setBlackCaptures(nextBCap);
    setWhiteCaptures(nextWCap);
    setPreviousBoardKey(prevKey);
    setLastMove([r, c]);
    setConsecutivePasses(0);
    setTurn(player === 'B' ? 'W' : 'B');

    if (evalRes.capturedCount > 0) {
      setStatusNotice(
        isEn
          ? `${player === 'B' ? 'Black' : 'White'} captured ${evalRes.capturedCount} stone(s)!`
          : `${player === 'B' ? 'Hitam' : 'Putih'} menangkap ${evalRes.capturedCount} bidak!`
      );
    } else {
      setStatusNotice(null);
    }
  };

  const handlePass = () => {
    if (isGameOver) return;
    if (mode === 'bot' && turn === 'W') return;

    const nextPasses = consecutivePasses + 1;
    setConsecutivePasses(nextPasses);
    setPreviousBoardKey(null);

    if (nextPasses >= 2) {
      setStatusNotice(
        isEn ? 'Both players passed. Game ended!' : 'Kedua pemain pass. Permainan selesai!'
      );
      finishMatch(board, blackCaptures, whiteCaptures);
      return;
    }

    setStatusNotice(
      isEn
        ? `${turn === 'B' ? 'Black' : 'White'} passed.`
        : `${turn === 'B' ? 'Hitam' : 'Putih'} memilih pass.`
    );
    setTurn(turn === 'B' ? 'W' : 'B');
  };

  // Bot turn (White) when mode === 'bot'
  useEffect(() => {
    if (!isOpen || isGameOver || mode !== 'bot' || turn !== 'W') return;

    const timer = window.setTimeout(() => {
      const botMove = pickBotMove(board, 'W', previousBoardKey);
      if (botMove) {
        applyStoneMove(botMove[0], botMove[1], 'W');
      } else {
        const nextPasses = consecutivePasses + 1;
        setConsecutivePasses(nextPasses);
        setPreviousBoardKey(null);
        if (nextPasses >= 2) {
          setStatusNotice(
            isEn ? 'White passed. Game ended!' : 'Putih pass. Permainan selesai!'
          );
          finishMatch(board, blackCaptures, whiteCaptures);
        } else {
          setStatusNotice(
            isEn ? 'White passed its turn.' : 'Putih melewatkan giliran.'
          );
          setTurn('B');
        }
      }
    }, 360);

    return () => window.clearTimeout(timer);
  });

  const scoreSummary = useMemo(
    () => computeTerritoryScore(board, blackCaptures, whiteCaptures),
    [board, blackCaptures, whiteCaptures]
  );

  if (!isOpen) return null;

  const starPoints = getStarPoints(boardSize);
  const svgSize = 420;
  const pad = 28;
  const innerSpan = svgSize - pad * 2;
  const step = innerSpan / (boardSize - 1);
  const stoneRadius = Math.min(16, Math.max(5.5, step * 0.44));

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center p-3 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="ssm-go-arena-title"
    >
      <div
        className="fixed inset-0 bg-black/50 backdrop-blur-[1px]"
        onClick={onClose}
        aria-hidden="true"
      />

      <div className="relative z-10 w-full max-w-md bg-white rounded-2xl shadow-2xl border border-black/10 overflow-hidden flex flex-col max-h-[92vh]">
        {/* Header */}
        <header className="bg-[#008069] text-white px-4 py-3 flex items-center justify-between gap-2 shrink-0">
          <div className="min-w-0">
            <h3 id="ssm-go-arena-title" className="font-display text-sm sm:text-base font-bold truncate">
              {isEn ? 'Go / Weiqi Arena' : 'Arena Go / Weiqi'}
            </h3>
            <p className="text-[11px] text-white/85 truncate">
              {isEn
                ? 'Capture stones, pass twice to score'
                : 'Tangkap bidak lawan, pass 2x untuk hitung skor'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={isEn ? 'Close' : 'Tutup'}
            className="w-8 h-8 rounded-full flex items-center justify-center hover:bg-white/15 transition-colors cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </header>

        {/* Controls: Mode & Board Size */}
        <div className="px-3.5 py-2.5 bg-[#F0F2F5] border-b border-[#E2E6E9] flex flex-wrap items-center justify-between gap-2 shrink-0">
          <div className="inline-flex rounded-xl bg-white p-0.5 border border-black/10">
            <button
              type="button"
              onClick={() => resetGame(boardSize, 'bot')}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-bold flex items-center gap-1 transition-colors cursor-pointer ${
                mode === 'bot'
                  ? 'bg-[#008069] text-white'
                  : 'text-[#54656F] hover:text-[#111B21]'
              }`}
            >
              <Bot className="w-3.5 h-3.5" />
              <span>{isEn ? 'vs Bot' : 'Lawan Bot'}</span>
            </button>
            <button
              type="button"
              onClick={() => resetGame(boardSize, 'local')}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-bold flex items-center gap-1 transition-colors cursor-pointer ${
                mode === 'local'
                  ? 'bg-[#008069] text-white'
                  : 'text-[#54656F] hover:text-[#111B21]'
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
                onClick={() => resetGame(sz, mode)}
                className={`px-2 py-1 rounded-lg text-[11px] font-bold tabular-nums transition-colors cursor-pointer ${
                  boardSize === sz
                    ? 'bg-[#008069] text-white'
                    : 'text-[#54656F] hover:text-[#111B21]'
                }`}
              >
                {sz}x{sz}
              </button>
            ))}
          </div>
        </div>

        {/* Body */}
        <div className="p-3.5 space-y-3 overflow-y-auto ssm-scroll">
          {/* Vector Wooden Bowls & Turn Bar */}
          <div className="grid grid-cols-2 gap-2.5">
            {/* Black Bowl */}
            <div
              className={`rounded-xl border px-3 py-2 flex items-center gap-2.5 transition-colors ${
                !isGameOver && turn === 'B'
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
                  {isEn ? 'Captures' : 'Tangkap'}: <strong>{blackCaptures}</strong>
                </p>
              </div>
            </div>

            {/* White Bowl */}
            <div
              className={`rounded-xl border px-3 py-2 flex items-center gap-2.5 transition-colors ${
                !isGameOver && turn === 'W'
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
                  {isEn ? 'White' : 'Putih'} {mode === 'bot' ? '(Bot)' : ''}
                </p>
                <p className="text-[11px] text-[#54656F] tabular-nums">
                  {isEn ? 'Captures' : 'Tangkap'}: <strong>{whiteCaptures}</strong>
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
                <linearGradient id="goWoodGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#E6BC7A" />
                  <stop offset="55%" stopColor="#D59F58" />
                  <stop offset="100%" stopColor="#C18740" />
                </linearGradient>
                <radialGradient id="blackStoneGrad" cx="35%" cy="30%" r="65%">
                  <stop offset="0%" stopColor="#52525B" />
                  <stop offset="55%" stopColor="#18181B" />
                  <stop offset="100%" stopColor="#09090B" />
                </radialGradient>
                <radialGradient id="whiteStoneGrad" cx="35%" cy="30%" r="65%">
                  <stop offset="0%" stopColor="#FFFFFF" />
                  <stop offset="75%" stopColor="#F1F5F9" />
                  <stop offset="100%" stopColor="#CBD5E1" />
                </radialGradient>
              </defs>

              <rect
                x="0"
                y="0"
                width={svgSize}
                height={svgSize}
                rx="12"
                fill="url(#goWoodGrad)"
              />

              {/* Grid lines */}
              {Array.from({ length: boardSize }).map((_, idx) => {
                const pos = pad + idx * step;
                const endPos = pad + (boardSize - 1) * step;
                return (
                  <g key={`grid-${idx}`} stroke="#5A3814" strokeWidth={boardSize === 19 ? 1 : 1.35}>
                    <line x1={pad} y1={pos} x2={endPos} y2={pos} />
                    <line x1={pos} y1={pad} x2={pos} y2={endPos} />
                  </g>
                );
              })}

              {/* Star points (hoshi) */}
              {starPoints.map(([sr, sc]) => (
                <circle
                  key={`star-${sr}-${sc}`}
                  cx={pad + sc * step}
                  cy={pad + sr * step}
                  r={boardSize === 19 ? 2.8 : 3.6}
                  fill="#5A3814"
                />
              ))}

              {/* Stones & interactive tap targets */}
              {board.map((row, r) =>
                row.map((cell, c) => {
                  const cx = pad + c * step;
                  const cy = pad + r * step;
                  const isLast = lastMove?.[0] === r && lastMove?.[1] === c;
                  const canTap = !isGameOver && !(mode === 'bot' && turn === 'W') && cell === null;

                  return (
                    <g
                      key={`cell-${r}-${c}`}
                      onClick={() => {
                        if (canTap) {
                          applyStoneMove(r, c, turn);
                        }
                      }}
                      className={canTap ? 'cursor-pointer' : ''}
                    >
                      <circle
                        cx={cx}
                        cy={cy}
                        r={Math.max(6, step * 0.48)}
                        fill="transparent"
                      />

                      {cell === 'B' && (
                        <g>
                          <circle
                            cx={cx + 0.8}
                            cy={cy + 1.4}
                            r={stoneRadius}
                            fill="rgba(0,0,0,0.28)"
                          />
                          <circle
                            cx={cx}
                            cy={cy}
                            r={stoneRadius}
                            fill="url(#blackStoneGrad)"
                          />
                          {isLast && (
                            <circle
                              cx={cx}
                              cy={cy}
                              r={Math.max(2, stoneRadius * 0.28)}
                              fill="#FBBF24"
                            />
                          )}
                        </g>
                      )}

                      {cell === 'W' && (
                        <g>
                          <circle
                            cx={cx + 0.8}
                            cy={cy + 1.4}
                            r={stoneRadius}
                            fill="rgba(0,0,0,0.24)"
                          />
                          <circle
                            cx={cx}
                            cy={cy}
                            r={stoneRadius}
                            fill="url(#whiteStoneGrad)"
                            stroke="#94A3B8"
                            strokeWidth="0.7"
                          />
                          {isLast && (
                            <circle
                              cx={cx}
                              cy={cy}
                              r={Math.max(2, stoneRadius * 0.28)}
                              fill="#008069"
                            />
                          )}
                        </g>
                      )}
                    </g>
                  );
                })
              )}
            </svg>
          </div>

          {/* Status / Game Over Score Banner */}
          {isGameOver ? (
            <div className="rounded-xl bg-[#E7F8F2] border border-[#008069]/30 px-3.5 py-2.5 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <Trophy className="w-4 h-4 text-[#008069] shrink-0" />
                <div className="text-xs text-[#111B21] min-w-0">
                  <p className="font-bold truncate">
                    {scoreSummary.blackScore > scoreSummary.whiteScore
                      ? isEn
                        ? 'Black Wins!'
                        : 'Hitam Menang!'
                      : scoreSummary.whiteScore > scoreSummary.blackScore
                        ? isEn
                          ? 'White Wins!'
                          : 'Putih Menang!'
                        : isEn
                          ? 'Draw!'
                          : 'Seri!'}
                  </p>
                  <p className="text-[11px] text-[#3B4A54] tabular-nums">
                    {isEn ? 'Black' : 'Hitam'} {scoreSummary.blackScore} ·{' '}
                    {isEn ? 'White' : 'Putih'} {scoreSummary.whiteScore} (Komi {scoreSummary.komi})
                  </p>
                </div>
              </div>
            </div>
          ) : (
            <div className="px-1 flex items-center justify-between gap-2 text-xs text-[#3B4A54]">
              <span className="font-semibold">
                {isEn ? 'Turn' : 'Giliran'}:{' '}
                <strong className="text-[#008069]">
                  {turn === 'B'
                    ? isEn
                      ? 'Black'
                      : 'Hitam'
                    : isEn
                      ? mode === 'bot'
                        ? 'White (Bot...)'
                        : 'White'
                      : mode === 'bot'
                        ? 'Putih (Bot...)'
                        : 'Putih'}
                </strong>
              </span>
              <span className="text-[11px] text-[#54656F] truncate">
                {statusNotice ||
                  (isEn ? 'Tap intersection to place stone' : 'Ketuk titik garis untuk menaruh bidak')}
              </span>
            </div>
          )}

          {/* Action Buttons */}
          <div className="flex items-center gap-2 pt-0.5">
            <button
              type="button"
              onClick={handlePass}
              disabled={isGameOver || (mode === 'bot' && turn === 'W')}
              className="flex-1 min-h-[40px] px-3 py-2 rounded-xl border border-[#D1D7DB] bg-white hover:bg-[#F0F2F5] disabled:opacity-50 text-xs font-bold text-[#111B21] flex items-center justify-center gap-1.5 transition-colors cursor-pointer disabled:cursor-not-allowed"
            >
              <SkipForward className="w-3.5 h-3.5 text-[#008069]" />
              <span>Pass</span>
            </button>
            <button
              type="button"
              onClick={() => resetGame(boardSize, mode)}
              className="flex-1 min-h-[40px] px-3 py-2 rounded-xl bg-[#008069] hover:bg-[#006B57] text-white text-xs font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>{isEn ? 'New Game' : 'Mulai Ulang'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};