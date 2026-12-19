import {
  ARCHER_TOWER_BASE_ATK,
  ARCHER_TOWER_BASE_COOLDOWN_TICKS,
  ARCHER_TOWER_BASE_HP,
  ARCHER_TOWER_RANGE,
  ARENA_CREEP_THEMES,
  ARENA_PEAK_THEMES,
  ARENA_STANDARD_THEMES,
  BENCH_CAPACITY,
  BOARD_SIZE,
  BOSS_CREEP_ROUNDS,
  FACTIONS,
  GOLD_INTEREST_PER_STEP,
  GOLD_INTEREST_STEP,
  GO_GO_CARDS,
  HERO_BY_ID,
  HERO_ROSTER,
  LOVELY_MAX_GOLD_ROUND,
  MAX_ACTIVE_POPUPS,
  MID_CREEP_ROUNDS,
  NORMAL_CREEP_ROUNDS,
  ROLES,
  SHOP_ODDS_BY_ROUND,
  SHOP_SIZE,
  SUMMON_ACTION_INTERVAL,
  SUMMON_INHERIT_RATIO,
  SUMMON_STAR2_MULT,
  TOWER_CREEP_ROUNDS,
  type ShopOddsTier,
} from './constants';
import type {
  ArenaRoundTheme,
  BattleTickOutcome,
  BattleUnit,
  CombatVisualEffect,
  CommanderId,
  CreepRoundKind,
  FactionId,
  FloatingCombatPopup,
  GoGoCardDef,
  GoGoCardId,
  HeroDef,
  HeroId,
  MiniChessSfxKind,
  OwnedUnit,
  ParticipantState,
  RoleId,
  ShopSlot,
  StarLevel,
  SummonedTower,
  SynergyEntry,
  TargetPriorityMode,
  TeamCreepBuffs,
  UnitTeam,
} from './types';

export function getHeroFactions(def: HeroDef): FactionId[] {
  return def.extraFaction && def.extraFaction !== def.faction
    ? [def.faction, def.extraFaction]
    : [def.faction];
}

export function getHeroRoles(def: HeroDef): RoleId[] {
  return def.extraRole && def.extraRole !== def.role
    ? [def.role, def.extraRole]
    : [def.role];
}

export function heroHasFaction(def: HeroDef, factionId: FactionId): boolean {
  return def.faction === factionId || def.extraFaction === factionId;
}

export function heroHasRole(def: HeroDef, roleId: RoleId): boolean {
  return def.role === roleId || def.extraRole === roleId;
}

function getBattleUnitFactions(unit: BattleUnit): FactionId[] {
  if (unit.customFactions) return unit.customFactions;
  return getHeroFactions(HERO_BY_ID[unit.heroId]);
}

function getBattleUnitRoles(unit: BattleUnit): RoleId[] {
  if (unit.customRoles) return unit.customRoles;
  return getHeroRoles(HERO_BY_ID[unit.heroId]);
}

function getBattleUnitName(unit: BattleUnit): string {
  return unit.customName ?? HERO_BY_ID[unit.heroId].name;
}

export function getCreepRoundKind(round: number): CreepRoundKind | null {
  if ((BOSS_CREEP_ROUNDS as readonly number[]).includes(round)) return 'boss';
  if ((TOWER_CREEP_ROUNDS as readonly number[]).includes(round)) return 'tower';
  if ((MID_CREEP_ROUNDS as readonly number[]).includes(round)) return 'mid_gold_hp';
  if ((NORMAL_CREEP_ROUNDS as readonly number[]).includes(round)) return 'normal';
  return null;
}

export function getArenaRoundTheme(
  round: number,
  creepKind?: CreepRoundKind | null
): ArenaRoundTheme {
  const safeRound = Math.max(1, Math.floor(round));
  const resolvedCreep = creepKind === undefined ? getCreepRoundKind(safeRound) : creepKind;
  if (resolvedCreep) {
    return ARENA_CREEP_THEMES[resolvedCreep];
  }
  if (safeRound >= 14) {
    return ARENA_PEAK_THEMES[(safeRound - 14) % ARENA_PEAK_THEMES.length];
  }
  return ARENA_STANDARD_THEMES[(safeRound - 1) % ARENA_STANDARD_THEMES.length];
}

export function createRandomSummonedTower(): SummonedTower {
  const factionIds = Object.keys(FACTIONS) as FactionId[];
  const roleIds = Object.keys(ROLES) as RoleId[];
  return {
    id: createUnitUid('tower'),
    faction: factionIds[Math.floor(Math.random() * factionIds.length)],
    role: roleIds[Math.floor(Math.random() * roleIds.length)],
  };
}

export function getTowerPositions(
  towers: SummonedTower[],
  occupiedCells: Array<{ row: number; col: number }>,
  team: UnitTeam = 'player'
): Array<{ tower: SummonedTower; row: number; col: number }> {
  const occupied = new Set(occupiedCells.map((c) => `${c.row},${c.col}`));
  const candidates: Array<[number, number]> =
    team === 'bot'
      ? [
          [0, 0],
          [0, 5],
          [0, 1],
          [0, 4],
          [0, 2],
          [0, 3],
          [1, 0],
          [1, 5],
          [1, 1],
          [1, 4],
          [1, 2],
          [1, 3],
          [2, 0],
          [2, 5],
          [2, 2],
          [2, 3],
        ]
      : [
          [5, 0],
          [5, 5],
          [5, 1],
          [5, 4],
          [5, 2],
          [5, 3],
          [4, 0],
          [4, 5],
          [4, 1],
          [4, 4],
          [4, 2],
          [4, 3],
          [3, 0],
          [3, 5],
          [3, 2],
          [3, 3],
        ];
  const minRow = team === 'bot' ? 0 : 3;
  const maxRow = team === 'bot' ? 2 : 5;
  const result: Array<{ tower: SummonedTower; row: number; col: number }> = [];
  for (const tower of towers.slice(0, 1)) {
    let placed: [number, number] | null = null;
    if (
      typeof tower.row === 'number' &&
      typeof tower.col === 'number' &&
      tower.row >= minRow &&
      tower.row <= maxRow &&
      tower.col >= 0 &&
      tower.col < BOARD_SIZE &&
      !occupied.has(`${tower.row},${tower.col}`)
    ) {
      placed = [tower.row, tower.col];
      occupied.add(`${tower.row},${tower.col}`);
    } else {
      for (const [r, c] of candidates) {
        if (!occupied.has(`${r},${c}`)) {
          placed = [r, c];
          occupied.add(`${r},${c}`);
          break;
        }
      }
    }
    const [row, col] = placed ?? [team === 'bot' ? 0 : 5, result.length % BOARD_SIZE];
    result.push({ tower, row, col });
  }
  return result;
}

let uidSeq = 0;
let audioCtx: AudioContext | null = null;
let bgmTimer: number | null = null;
let bgmGainNode: GainNode | null = null;
let bgmStep = 0;
let bgmBattleMode: boolean | null = null;
let bgmShouldPlay = false;
let bgmTickFn: (() => void) | null = null;
let bgmUnlockBufferPlayed = false;

export function createUnitUid(prefix = 'mc'): string {
  uidSeq += 1;
  return `${prefix}_${Date.now().toString(36)}_${uidSeq}_${Math.random()
    .toString(36)
    .slice(2, 6)}`;
}

// ==========================================
// Web Audio API Synthesized SFX (Code-Only)
// ==========================================

function getOrCreateAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  try {
    if (!audioCtx || audioCtx.state === 'closed') {
      const Ctx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (!Ctx) return null;
      audioCtx = new Ctx();
      bgmGainNode = null;
      bgmUnlockBufferPlayed = false;
    }
    return audioCtx;
  } catch {
    return null;
  }
}

export function unlockMiniChessAudio(): void {
  try {
    const ctx = getOrCreateAudioContext();
    if (!ctx) return;

    if (!bgmUnlockBufferPlayed) {
      try {
        const silentBuf = ctx.createBuffer(1, 1, 22050);
        const src = ctx.createBufferSource();
        src.buffer = silentBuf;
        src.connect(ctx.destination);
        src.start(0);
        bgmUnlockBufferPlayed = true;
      } catch {
        // Ignore silent unlock buffer errors
      }
    }

    if (ctx.state === 'suspended') {
      void ctx
        .resume()
        .then(() => {
          if (
            bgmShouldPlay &&
            bgmTickFn &&
            bgmTimer !== null &&
            audioCtx?.state === 'running'
          ) {
            bgmTickFn();
          }
        })
        .catch(() => {});
    }
  } catch {
    // Ignore audio context errors on restricted browsers
  }
}

function scheduleTone(
  ctx: AudioContext,
  freqStart: number,
  freqEnd: number,
  durationSec: number,
  type: OscillatorType,
  gainPeak: number,
  delaySec = 0
): void {
  try {
    const startAt = ctx.currentTime + delaySec;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, startAt);
    if (freqEnd !== freqStart) {
      osc.frequency.exponentialRampToValueAtTime(
        Math.max(40, freqEnd),
        startAt + durationSec
      );
    }
    gain.gain.setValueAtTime(0.0001, startAt);
    gain.gain.exponentialRampToValueAtTime(gainPeak, startAt + 0.014);
    gain.gain.exponentialRampToValueAtTime(0.0001, startAt + durationSec);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(startAt);
    osc.stop(startAt + durationSec + 0.02);
  } catch {
    // Ignore oscillator scheduling failures
  }
}

function scheduleBgmVoice(
  ctx: AudioContext,
  destination: AudioNode,
  freq: number,
  startAt: number,
  durationSec: number,
  type: OscillatorType,
  peakGain: number
): void {
  const osc = ctx.createOscillator();
  const env = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, startAt);

  env.gain.setValueAtTime(0.0001, startAt);
  env.gain.linearRampToValueAtTime(peakGain, startAt + 0.015);
  env.gain.exponentialRampToValueAtTime(0.0001, startAt + durationSec);

  osc.connect(env);
  env.connect(destination);
  osc.start(startAt);
  osc.stop(startAt + durationSec + 0.03);
}

function clearBgmTimerOnly(): void {
  if (bgmTimer !== null) {
    window.clearInterval(bgmTimer);
    bgmTimer = null;
  }
}

export function stopMiniChessBgm(): void {
  bgmShouldPlay = false;
  bgmBattleMode = null;
  bgmTickFn = null;
  clearBgmTimerOnly();

  if (bgmGainNode && audioCtx && audioCtx.state !== 'closed') {
    try {
      const now = audioCtx.currentTime;
      bgmGainNode.gain.cancelScheduledValues(now);
      bgmGainNode.gain.setTargetAtTime(0.0001, now, 0.03);
    } catch {
      // Ignore gain cleanup error
    }
  }
}

const DEFAULT_BGM_GAIN = 0.78;

export function startMiniChessBgm(enabled: boolean, isBattlePhase: boolean): void {
  if (!enabled) {
    stopMiniChessBgm();
    return;
  }

  bgmShouldPlay = true;

  try {
    const ctx = getOrCreateAudioContext();
    if (!ctx) return;

    if (!bgmGainNode || bgmGainNode.context !== ctx) {
      bgmGainNode = ctx.createGain();
      bgmGainNode.gain.setValueAtTime(DEFAULT_BGM_GAIN, ctx.currentTime);
      bgmGainNode.connect(ctx.destination);
    } else {
      const now = ctx.currentTime;
      bgmGainNode.gain.cancelScheduledValues(now);
      bgmGainNode.gain.setTargetAtTime(DEFAULT_BGM_GAIN, now, 0.04);
    }

    if (bgmTimer !== null && bgmBattleMode === isBattlePhase) {
      if (ctx.state === 'suspended') {
        void ctx
          .resume()
          .then(() => {
            if (bgmShouldPlay && bgmTickFn && audioCtx?.state === 'running') {
              bgmTickFn();
            }
          })
          .catch(() => {});
      }
      return;
    }

    clearBgmTimerOnly();
    bgmBattleMode = isBattlePhase;

    // Strategic fantasy marimba/lute BGM: calm progression during Prep, upbeat tactical pulse during Battle
    const intervalMs = isBattlePhase ? 240 : 380;
    const melodyNotes = isBattlePhase
      ? [
          440.0, 523.25, 659.25, 523.25,
          587.33, 659.25, 783.99, 659.25,
          698.46, 659.25, 587.33, 523.25,
          587.33, 523.25, 493.88, 392.0,
        ]
      : [
          392.0, 493.88, 587.33, 659.25,
          587.33, 493.88, 440.0, 523.25,
          349.23, 440.0, 523.25, 659.25,
          587.33, 523.25, 493.88, 392.0,
        ];
    const bassNotes = isBattlePhase
      ? [
          220.0, 0, 329.63, 220.0,
          196.0, 0, 293.66, 196.0,
          174.61, 0, 261.63, 174.61,
          196.0, 246.94, 293.66, 0,
        ]
      : [
          196.0, 0, 293.66, 0,
          220.0, 0, 261.63, 0,
          174.61, 0, 261.63, 0,
          196.0, 0, 246.94, 0,
        ];

    const playTick = () => {
      try {
        const c = getOrCreateAudioContext();
        if (!c || c.state !== 'running' || !bgmGainNode || !bgmShouldPlay) return;
        const idx = bgmStep % melodyNotes.length;
        bgmStep += 1;

        const now = c.currentTime + 0.015;
        const melFreq = melodyNotes[idx];
        const bassFreq = bassNotes[idx];

        if (melFreq > 0) {
          scheduleBgmVoice(
            c,
            bgmGainNode,
            melFreq,
            now,
            isBattlePhase ? 0.21 : 0.34,
            'triangle',
            isBattlePhase ? 0.19 : 0.17
          );
          if (!isBattlePhase) {
            scheduleBgmVoice(
              c,
              bgmGainNode,
              melFreq * 2,
              now,
              0.14,
              'sine',
              0.045
            );
          }
        }

        if (bassFreq > 0) {
          scheduleBgmVoice(
            c,
            bgmGainNode,
            bassFreq,
            now,
            isBattlePhase ? 0.22 : 0.48,
            'triangle',
            isBattlePhase ? 0.15 : 0.13
          );
        }
      } catch {
        // Ignore BGM tick errors
      }
    };

    bgmStep = 0;
    bgmTickFn = playTick;

    if (ctx.state === 'suspended') {
      void ctx
        .resume()
        .then(() => {
          if (bgmShouldPlay && bgmTickFn === playTick && audioCtx?.state === 'running') {
            playTick();
          }
        })
        .catch(() => {});
    } else {
      playTick();
    }

    bgmTimer = window.setInterval(playTick, intervalMs);
  } catch {
    // Ignore BGM initialization errors
  }
}

export function playMiniChessSfx(kind: MiniChessSfxKind, enabled: boolean): void {
  if (!enabled) return;
  try {
    const ctx = getOrCreateAudioContext();
    if (!ctx) return;
    if (ctx.state === 'suspended') {
      void ctx.resume().catch(() => {});
    }

    switch (kind) {
      case 'buy':
        scheduleTone(ctx, 520, 740, 0.09, 'triangle', 0.07);
        break;
      case 'sell':
        scheduleTone(ctx, 640, 880, 0.08, 'sine', 0.06);
        scheduleTone(ctx, 880, 1040, 0.08, 'sine', 0.05, 0.05);
        break;
      case 'place':
        scheduleTone(ctx, 320, 420, 0.06, 'sine', 0.06);
        break;
      case 'merge':
        scheduleTone(ctx, 523.25, 587.33, 0.09, 'triangle', 0.08, 0);
        scheduleTone(ctx, 659.25, 783.99, 0.1, 'triangle', 0.08, 0.07);
        scheduleTone(ctx, 1046.5, 1174.66, 0.16, 'sine', 0.09, 0.14);
        break;
      case 'attack':
        scheduleTone(ctx, 250, 130, 0.07, 'square', 0.032);
        break;
      case 'crit':
        scheduleTone(ctx, 440, 190, 0.11, 'sawtooth', 0.045);
        scheduleTone(ctx, 880, 620, 0.08, 'triangle', 0.05, 0.02);
        break;
      case 'skill':
        scheduleTone(ctx, 560, 880, 0.09, 'triangle', 0.045);
        break;
      case 'ko':
        scheduleTone(ctx, 210, 85, 0.16, 'sawtooth', 0.05);
        break;
      case 'cardPick':
        scheduleTone(ctx, 587.33, 880, 0.11, 'triangle', 0.07);
        scheduleTone(ctx, 880, 1174.66, 0.14, 'sine', 0.06, 0.08);
        break;
      case 'roundWin':
        scheduleTone(ctx, 523.25, 659.25, 0.11, 'triangle', 0.08, 0);
        scheduleTone(ctx, 659.25, 783.99, 0.15, 'triangle', 0.08, 0.1);
        break;
      case 'roundLose':
        scheduleTone(ctx, 310, 210, 0.16, 'sine', 0.07, 0);
        scheduleTone(ctx, 210, 155, 0.2, 'sine', 0.06, 0.13);
        break;
      case 'victory':
        scheduleTone(ctx, 523.25, 523.25, 0.1, 'triangle', 0.08, 0);
        scheduleTone(ctx, 659.25, 659.25, 0.1, 'triangle', 0.08, 0.09);
        scheduleTone(ctx, 783.99, 783.99, 0.1, 'triangle', 0.08, 0.18);
        scheduleTone(ctx, 1046.5, 1046.5, 0.25, 'triangle', 0.1, 0.27);
        break;
      case 'defeat':
        scheduleTone(ctx, 330, 260, 0.16, 'sawtooth', 0.045, 0);
        scheduleTone(ctx, 260, 175, 0.28, 'sawtooth', 0.04, 0.15);
        break;
    }
  } catch {
    // Ignore audio errors
  }
}

// ==========================================
// Shop, Merge & Synergy Calculation
// ==========================================

export function getShopCostOdds(round: number): ShopOddsTier {
  const safeRound = Math.max(1, Math.floor(round));
  for (const tier of SHOP_ODDS_BY_ROUND) {
    if (safeRound >= tier.minRound && safeRound <= tier.maxRound) {
      return tier;
    }
  }
  return SHOP_ODDS_BY_ROUND[SHOP_ODDS_BY_ROUND.length - 1];
}

function pickRandomHeroByRoundOdds(round: number): HeroDef {
  const odds = getShopCostOdds(round);
  const roll = Math.random() * 100;
  const targetCost: 1 | 2 | 3 =
    roll < odds.cost1 ? 1 : roll < odds.cost1 + odds.cost2 ? 2 : 3;
  const candidates = HERO_ROSTER.filter((h) => h.cost === targetCost);
  const pool = candidates.length > 0 ? candidates : HERO_ROSTER;
  return pool[Math.floor(Math.random() * pool.length)];
}

export function rollShopSlots(round = 1): ShopSlot[] {
  const slots: ShopSlot[] = [];
  for (let i = 0; i < SHOP_SIZE; i++) {
    const hero = pickRandomHeroByRoundOdds(round);
    slots.push({
      slotId: createUnitUid('shop'),
      heroId: hero.id,
      sold: false,
    });
  }
  return slots;
}

export function rollGoGoCardOptions(excludeIds: GoGoCardId[] = []): GoGoCardDef[] {
  const excluded = new Set(excludeIds);
  const pool = GO_GO_CARDS.filter((c) => !excluded.has(c.id));
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return pool.slice(0, 3);
}

export function getUnitSellValue(unit: Pick<OwnedUnit, 'heroId' | 'star'>): number {
  const baseCost = HERO_BY_ID[unit.heroId].cost;
  if (unit.star === 1) return baseCost;
  if (unit.star === 2) return baseCost * 3 - 1;
  return baseCost * 7;
}

export function getActiveCountsForUnits(
  units: Array<{ heroId: HeroId }>,
  towers: SummonedTower[] = []
): {
  factions: Record<FactionId, number>;
  roles: Record<RoleId, number>;
} {
  const factions: Record<FactionId, number> = {
    rim_rimba: 0,
    bara_senja: 0,
    bayu_angin: 0,
    karang_batu: 0,
    taring_liar: 0,
    embunnusa: 0,
    kilau_fajar: 0,
    summoner: 0,
  };
  const roles: Record<RoleId, number> = {
    defender: 0,
    bruiser: 0,
    swordsman: 0,
    marksman: 0,
    mage: 0,
    assassin: 0,
  };

  const uniqueHeroes = new Set<HeroId>();
  for (const unit of units) {
    uniqueHeroes.add(unit.heroId);
  }
  for (const heroId of uniqueHeroes) {
    const def = HERO_BY_ID[heroId];
    for (const fid of getHeroFactions(def)) {
      factions[fid] += 1;
    }
    for (const rid of getHeroRoles(def)) {
      roles[rid] += 1;
    }
  }
  for (const tower of towers) {
    factions[tower.faction] += 1;
    roles[tower.role] += 1;
  }

  return { factions, roles };
}

export function computeSynergies(
  boardUnits: OwnedUnit[],
  lang: 'id' | 'en' = 'id',
  towers: SummonedTower[] = []
): SynergyEntry[] {
  const { factions, roles } = getActiveCountsForUnits(boardUnits, towers);
  const entries: SynergyEntry[] = [];

  (Object.keys(FACTIONS) as FactionId[]).forEach((fid) => {
    const count = factions[fid];
    if (count <= 0) return;
    const def = FACTIONS[fid];
    const maxCount = def.maxThreshold ?? 3;
    const thresholds = maxCount === 2 ? [2] : [2, 3];
    const tier =
      maxCount === 2
        ? count >= 2
          ? 2
          : 0
        : count >= 3
          ? 3
          : count >= 2
            ? 2
            : 0;
    const nextThreshold = thresholds.find((t) => count < t) ?? null;
    entries.push({
      id: `f_${fid}`,
      kind: 'faction',
      name: def.name,
      count: Math.min(maxCount, count),
      maxCount,
      tier,
      nextThreshold,
      thresholds,
      colorHex: def.colorHex,
      activeText:
        tier === 3
          ? lang === 'en'
            ? def.bonus3DescEn
            : def.bonus3Desc
          : lang === 'en'
            ? def.bonus2DescEn
            : def.bonus2Desc,
    });
  });

  (Object.keys(ROLES) as RoleId[]).forEach((rid) => {
    const count = roles[rid];
    if (count <= 0) return;
    const def = ROLES[rid];
    const maxCount = def.maxThreshold;
    const sortedThresholds = [...def.thresholds].sort((a, b) => a - b);
    let activeTier = 0;
    for (const th of sortedThresholds) {
      if (count >= th) activeTier = th;
    }
    const nextThreshold = sortedThresholds.find((t) => count < t) ?? null;
    const matchedTierDef =
      def.tierDescs.find((td) => td.threshold === activeTier) ?? def.tierDescs[0];

    entries.push({
      id: `r_${rid}`,
      kind: 'role',
      name: def.name,
      count: Math.min(maxCount, count),
      maxCount,
      tier: activeTier,
      nextThreshold,
      thresholds: sortedThresholds,
      colorHex: def.colorHex,
      activeText: lang === 'en' ? matchedTierDef.descEn : matchedTierDef.desc,
    });
  });

  entries.sort((a, b) => {
    const aActive = a.tier > 0 ? 1 : 0;
    const bActive = b.tier > 0 ? 1 : 0;
    if (bActive !== aActive) return bActive - aActive;
    if (b.tier !== a.tier) return b.tier - a.tier;
    if (b.count !== a.count) return b.count - a.count;
    return a.name.localeCompare(b.name);
  });

  return entries;
}

export function findFreeBenchIndex(units: OwnedUnit[]): number {
  const used = new Set(
    units.filter((u) => u.location === 'bench').map((u) => u.benchIndex)
  );
  for (let i = 0; i < BENCH_CAPACITY; i++) {
    if (!used.has(i)) return i;
  }
  return -1;
}

export function resolveAutoMerges(initialUnits: OwnedUnit[]): {
  units: OwnedUnit[];
  highestMergedStar: StarLevel | null;
  mergedUnitUids: string[];
} {
  let current = initialUnits.map((u) => ({ ...u }));
  let highestMergedStar: StarLevel | null = null;
  const mergedUnitUids: string[] = [];

  let mergedInPass = true;
  while (mergedInPass) {
    mergedInPass = false;
    for (const star of [1, 2] as const) {
      const grouped = new Map<HeroId, OwnedUnit[]>();
      for (const u of current) {
        if (u.star !== star) continue;
        const list = grouped.get(u.heroId) ?? [];
        list.push(u);
        grouped.set(u.heroId, list);
      }

      for (const [, group] of grouped.entries()) {
        if (group.length >= 3) {
          const sorted = [...group].sort((a, b) => {
            if (a.location !== b.location) {
              return a.location === 'board' ? -1 : 1;
            }
            return a.benchIndex - b.benchIndex;
          });
          const survivor = sorted[0];
          const consumedIds = new Set([sorted[1].uid, sorted[2].uid]);
          const nextStar = (star + 1) as StarLevel;
          const newUid = createUnitUid('mrg');

          current = current
            .filter((u) => !consumedIds.has(u.uid))
            .map((u) =>
              u.uid === survivor.uid
                ? {
                    ...u,
                    uid: newUid,
                    star: nextStar,
                  }
                : u
            );

          if (!highestMergedStar || nextStar > highestMergedStar) {
            highestMergedStar = nextStar;
          }
          mergedUnitUids.push(newUid);
          mergedInPass = true;
          break;
        }
      }
      if (mergedInPass) break;
    }
  }

  return { units: current, highestMergedStar, mergedUnitUids };
}

export function normalizeBenchSlots(units: OwnedUnit[]): OwnedUnit[] {
  const usedBench = new Set<number>();
  const assignedUids = new Set<string>();
  const normalized = units.map((u) => ({ ...u }));

  for (const u of normalized) {
    if (
      u.location === 'bench' &&
      u.benchIndex >= 0 &&
      u.benchIndex < BENCH_CAPACITY &&
      !usedBench.has(u.benchIndex)
    ) {
      usedBench.add(u.benchIndex);
      assignedUids.add(u.uid);
    }
  }

  for (const u of normalized) {
    if (u.location === 'bench' && !assignedUids.has(u.uid)) {
      for (let i = 0; i < BENCH_CAPACITY; i++) {
        if (!usedBench.has(i)) {
          u.benchIndex = i;
          usedBench.add(i);
          assignedUids.add(u.uid);
          break;
        }
      }
    }
  }

  return normalized;
}

export function tryBuyHeroFromShop(params: {
  ownedUnits: OwnedUnit[];
  heroId: HeroId;
  gold: number;
  deferMerge?: boolean;
}):
  | {
      ok: true;
      units: OwnedUnit[];
      gold: number;
      mergedStar: StarLevel | null;
      mergedUnitUids: string[];
      boughtUid: string;
      pendingMergeReady: boolean;
    }
  | {
      ok: false;
      reason: 'no_gold' | 'bench_full';
    } {
  const { ownedUnits, heroId, gold, deferMerge = false } = params;
  const hero = HERO_BY_ID[heroId];
  if (gold < hero.cost) {
    return { ok: false, reason: 'no_gold' };
  }

  const freeBench = findFreeBenchIndex(ownedUnits);
  const boughtUid = createUnitUid('unit');
  const candidateUnit: OwnedUnit = {
    uid: boughtUid,
    heroId,
    star: 1,
    location: 'bench',
    row: -1,
    col: -1,
    benchIndex: freeBench >= 0 ? freeBench : BENCH_CAPACITY,
  };

  if (deferMerge) {
    if (freeBench < 0) {
      return { ok: false, reason: 'bench_full' };
    }
    const nextUnits = normalizeBenchSlots([...ownedUnits, candidateUnit]);
    const deferredCheck = resolveAutoMerges(nextUnits);
    return {
      ok: true,
      units: nextUnits,
      gold: gold - hero.cost,
      mergedStar: null,
      mergedUnitUids: [],
      boughtUid,
      pendingMergeReady: deferredCheck.mergedUnitUids.length > 0,
    };
  }

  const mergeAttempt = resolveAutoMerges([...ownedUnits, candidateUnit]);

  if (mergeAttempt.mergedUnitUids.length === 0 && freeBench < 0) {
    return { ok: false, reason: 'bench_full' };
  }

  const normalized = normalizeBenchSlots(mergeAttempt.units);

  return {
    ok: true,
    units: normalized,
    gold: gold - hero.cost,
    mergedStar: mergeAttempt.highestMergedStar,
    mergedUnitUids: mergeAttempt.mergedUnitUids,
    boughtUid,
    pendingMergeReady: false,
  };
}

export function calculateGoldInterest(currentGold: number): number {
  if (!Number.isFinite(currentGold) || currentGold < GOLD_INTEREST_STEP) {
    return 0;
  }
  return Math.floor(currentGold / GOLD_INTEREST_STEP) * GOLD_INTEREST_PER_STEP;
}

export function rollOneCostHeroRewardChoices(count = 3): HeroDef[] {
  const pool = HERO_ROSTER.filter((h) => h.cost === 1);
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return pool.slice(0, count);
}

export function findFreePlayerBoardCell(
  ownedUnits: OwnedUnit[],
  summonedTowers: SummonedTower[] = []
): { row: number; col: number } | null {
  const occupied = new Set<string>();
  const boardUnits = ownedUnits.filter((u) => u.location === 'board');
  for (const u of boardUnits) {
    occupied.add(`${u.row},${u.col}`);
  }
  if (summonedTowers.length > 0) {
    const towerPlacements = getTowerPositions(summonedTowers, boardUnits, 'player');
    for (const tp of towerPlacements) {
      occupied.add(`${tp.row},${tp.col}`);
    }
  }
  for (let r = 3; r < BOARD_SIZE; r++) {
    for (let c = 0; c < BOARD_SIZE; c++) {
      if (!occupied.has(`${r},${c}`)) {
        return { row: r, col: c };
      }
    }
  }
  return null;
}

export function grantTwoStarHeroReward(
  ownedUnits: OwnedUnit[],
  chosenHeroId?: HeroId,
  summonedTowers: SummonedTower[] = []
): {
  hero: HeroDef;
  granted: boolean;
  placedOnBoardTemporarily: boolean;
  fallbackGold: number;
  units: OwnedUnit[];
  mergedStar: StarLevel | null;
  mergedUnitUids: string[];
  grantedUid: string | null;
} {
  const oneCostPool = HERO_ROSTER.filter((h) => h.cost === 1);
  const pool = oneCostPool.length > 0 ? oneCostPool : HERO_ROSTER;
  const hero = chosenHeroId
    ? HERO_BY_ID[chosenHeroId]
    : pool[Math.floor(Math.random() * pool.length)];
  const freeBench = findFreeBenchIndex(ownedUnits);
  const candidateUid = createUnitUid('r5_hero');
  const candidateUnit: OwnedUnit = {
    uid: candidateUid,
    heroId: hero.id,
    star: 2,
    location: 'bench',
    row: -1,
    col: -1,
    benchIndex: freeBench >= 0 ? freeBench : BENCH_CAPACITY,
  };

  const mergeAttempt = resolveAutoMerges([...ownedUnits, candidateUnit]);

  if (mergeAttempt.mergedUnitUids.length === 0 && freeBench < 0) {
    const freeBoardCell = findFreePlayerBoardCell(ownedUnits, summonedTowers);
    if (freeBoardCell) {
      const boardCandidate: OwnedUnit = {
        uid: candidateUid,
        heroId: hero.id,
        star: 2,
        location: 'board',
        row: freeBoardCell.row,
        col: freeBoardCell.col,
        benchIndex: -1,
      };
      return {
        hero,
        granted: true,
        placedOnBoardTemporarily: true,
        fallbackGold: 0,
        units: [...ownedUnits, boardCandidate],
        mergedStar: null,
        mergedUnitUids: [],
        grantedUid: candidateUid,
      };
    }

    const fallbackGold = Math.max(3, getUnitSellValue({ heroId: hero.id, star: 2 }));
    return {
      hero,
      granted: false,
      placedOnBoardTemporarily: false,
      fallbackGold,
      units: ownedUnits,
      mergedStar: null,
      mergedUnitUids: [],
      grantedUid: null,
    };
  }

  const normalized = normalizeBenchSlots(mergeAttempt.units);
  return {
    hero,
    granted: true,
    placedOnBoardTemporarily: false,
    fallbackGold: 0,
    units: normalized,
    mergedStar: mergeAttempt.highestMergedStar,
    mergedUnitUids: mergeAttempt.mergedUnitUids,
    grantedUid: mergeAttempt.mergedUnitUids[0] ?? candidateUid,
  };
}

export function trimExcessBoardUnitsForBattle(
  ownedUnits: OwnedUnit[],
  deployCap: number
): {
  units: OwnedUnit[];
  removedUnits: OwnedUnit[];
  goldGained: number;
} {
  const boardUnits = ownedUnits.filter((u) => u.location === 'board');
  const safeCap = Math.max(1, deployCap);
  if (boardUnits.length <= safeCap) {
    return {
      units: ownedUnits,
      removedUnits: [],
      goldGained: 0,
    };
  }

  const excessCount = boardUnits.length - safeCap;
  const sortedCheapest = [...boardUnits].sort((a, b) => {
    const valDiff = getUnitSellValue(a) - getUnitSellValue(b);
    if (valDiff !== 0) return valDiff;
    const costDiff = HERO_BY_ID[a.heroId].cost - HERO_BY_ID[b.heroId].cost;
    if (costDiff !== 0) return costDiff;
    const starDiff = a.star - b.star;
    if (starDiff !== 0) return starDiff;
    if (a.row !== b.row) return a.row - b.row;
    return a.col - b.col;
  });

  const removedUnits = sortedCheapest.slice(0, excessCount);
  const removedUids = new Set(removedUnits.map((u) => u.uid));
  const goldGained = removedUnits.reduce((sum, u) => sum + getUnitSellValue(u), 0);

  return {
    units: ownedUnits.filter((u) => !removedUids.has(u.uid)),
    removedUnits,
    goldGained,
  };
}

// ==========================================
// Stat Computation & Bot Army Builder
// ==========================================

export interface TeamPermanentBuffs {
  hpPct: number;
  atkPct: number;
  flatShield: number;
}

export interface CommanderPassiveEffects {
  atkPct: number;
  atkSpeedPct: number;
  hpPct: number;
  flatShield: number;
  startingGold: number;
  roundGoldBonus: number;
  cooldownHasteChance: number;
  skillBurstInterval: number;
  skillBurstBonusPct: number;
  startingMana: number;
  manaGainBonusPct: number;
}

export function getCommanderEffects(
  commanderId?: CommanderId,
  round?: number
): CommanderPassiveEffects {
  switch (commanderId) {
    case 'brave':
      return {
        atkPct: 0.12,
        atkSpeedPct: 0.12,
        hpPct: 0,
        flatShield: 0,
        startingGold: 0,
        roundGoldBonus: 0,
        cooldownHasteChance: 0,
        skillBurstInterval: 0,
        skillBurstBonusPct: 0,
        startingMana: 0,
        manaGainBonusPct: 0,
      };
    case 'lovely': {
      const bonusActive = round === undefined || round <= LOVELY_MAX_GOLD_ROUND;
      return {
        atkPct: 0,
        atkSpeedPct: 0,
        hpPct: 0,
        flatShield: 0,
        startingGold: 2,
        roundGoldBonus: bonusActive ? 1 : 0,
        cooldownHasteChance: 0,
        skillBurstInterval: 0,
        skillBurstBonusPct: 0,
        startingMana: 0,
        manaGainBonusPct: 0,
      };
    }
    case 'genius':
      return {
        atkPct: 0,
        atkSpeedPct: 0,
        hpPct: 0,
        flatShield: 0,
        startingGold: 0,
        roundGoldBonus: 0,
        cooldownHasteChance: 0.25,
        skillBurstInterval: 3,
        skillBurstBonusPct: 0.22,
        startingMana: 30,
        manaGainBonusPct: 0.35,
      };
    case 'hardy':
      return {
        atkPct: 0,
        atkSpeedPct: 0,
        hpPct: 0.12,
        flatShield: 65,
        startingGold: 0,
        roundGoldBonus: 0,
        cooldownHasteChance: 0,
        skillBurstInterval: 0,
        skillBurstBonusPct: 0,
        startingMana: 0,
        manaGainBonusPct: 0,
      };
    default:
      return {
        atkPct: 0,
        atkSpeedPct: 0,
        hpPct: 0,
        flatShield: 0,
        startingGold: 0,
        roundGoldBonus: 0,
        cooldownHasteChance: 0,
        skillBurstInterval: 0,
        skillBurstBonusPct: 0,
        startingMana: 0,
        manaGainBonusPct: 0,
      };
  }
}

export function previewUnitCombatStats(
  unit: { heroId: HeroId; star: StarLevel },
  factions: Record<FactionId, number>,
  roles: Record<RoleId, number>,
  buffs: TeamPermanentBuffs,
  creepBuffs?: TeamCreepBuffs,
  commanderId?: CommanderId
): { maxHp: number; atk: number; shield: number; range: number } {
  const def = HERO_BY_ID[unit.heroId];
  const cmdEffects = getCommanderEffects(commanderId);
  const hpStarMult = unit.star === 1 ? 1 : unit.star === 2 ? 1.75 : 3.0;
  const atkStarMult = unit.star === 1 ? 1 : unit.star === 2 ? 1.65 : 2.75;

  let hpMult = 1 + buffs.hpPct + (creepBuffs?.hpPct ?? 0) + cmdEffects.hpPct;
  let atkMult = 1 + buffs.atkPct + (creepBuffs?.atkPct ?? 0) + cmdEffects.atkPct;
  let shield = buffs.flatShield + cmdEffects.flatShield;

  // Check all factions possessed by this hero (supports Hybrid 2-Faction heroes)
  for (const fid of getHeroFactions(def)) {
    const factionCount = factions[fid] ?? 0;
    if (fid === 'rim_rimba') {
      if (factionCount >= 3) hpMult += 0.24;
      else if (factionCount >= 2) hpMult += 0.135;
    }
    if (fid === 'bara_senja') {
      if (factionCount >= 3) atkMult += 0.225;
      else if (factionCount >= 2) atkMult += 0.135;
    }
    if (fid === 'karang_batu') {
      if (factionCount >= 3) shield += 195;
      else if (factionCount >= 2) shield += 90;
    }
    if (fid === 'kilau_fajar' && factionCount >= 2) {
      atkMult += 0.18;
      shield += 100;
    }
    if (fid === 'summoner') {
      if (factionCount >= 3) atkMult += 0.18;
      else if (factionCount >= 2) atkMult += 0.12;
    }
  }

  // Check all roles possessed by this hero (supports Hybrid 2-Role heroes)
  for (const rid of getHeroRoles(def)) {
    const roleCount = roles[rid] ?? 0;
    if (rid === 'bruiser') {
      if (roleCount >= 5) hpMult += 0.3;
      else if (roleCount >= 3) hpMult += 0.18;
      else if (roleCount >= 2) hpMult += 0.1;
    }
    if (rid === 'marksman' && roleCount >= 3) {
      atkMult += 0.2;
    }
    if (rid === 'mage') {
      if (roleCount >= 6) atkMult += 0.38;
      else if (roleCount >= 4) atkMult += 0.24;
      else if (roleCount >= 2) atkMult += 0.14;
    }
  }
  if ((roles.defender ?? 0) >= 4) {
    shield += 90;
  }

  return {
    maxHp: Math.round(def.baseHp * hpStarMult * hpMult),
    atk: Math.round(def.baseAtk * atkStarMult * atkMult),
    shield,
    range: def.range,
  };
}

export function createBattleUnitsFromTeam(
  units: Array<{ uid: string; heroId: HeroId; star: StarLevel; row: number; col: number }>,
  team: UnitTeam,
  buffs: TeamPermanentBuffs,
  creepBuffs?: TeamCreepBuffs,
  towers: SummonedTower[] = [],
  commanderId?: CommanderId,
  targetPriority: TargetPriorityMode = 'nearest'
): BattleUnit[] {
  const { factions, roles } = getActiveCountsForUnits(units, towers);
  const cmdEffects = getCommanderEffects(commanderId);
  const atkSpeedPct = (creepBuffs?.atkSpeedPct ?? 0) + cmdEffects.atkSpeedPct;

  const battleHeroes: BattleUnit[] = units.map((u) => {
    const def = HERO_BY_ID[u.heroId];
    const stats = previewUnitCombatStats(
      u,
      factions,
      roles,
      buffs,
      creepBuffs,
      commanderId
    );
    const windTier = factions.bayu_angin ?? 0;
    const speedReduction =
      heroHasFaction(def, 'bayu_angin') && windTier >= 2 ? 1 : 0;
    const cd = Math.max(1, def.attackCooldownTicks - speedReduction);

    return {
      uid: u.uid,
      heroId: u.heroId,
      team,
      star: u.star,
      row: u.row,
      col: u.col,
      maxHp: stats.maxHp,
      currentHp: stats.maxHp,
      shield: stats.shield,
      atk: stats.atk,
      range: stats.range,
      attackCooldownTicks: cd,
      ticksUntilAction: commanderId === 'genius' ? 0 : Math.floor(Math.random() * 2),
      attackCount: 0,
      firstStrikeUsed: false,
      bruiserStacks: 0,
      bleedTicks: 0,
      bleedDamage: 0,
      isHitFlash: false,
      lastActionTick: -1,
      lastSkillTick: -1,
      mana: cmdEffects.startingMana,
      maxMana: def.combatKit.maxMana,
      atkSpeedBonusPct: atkSpeedPct,
      ownerCommanderId: commanderId,
      targetPriority,
      summonActionCount: 0,
      activeFactions: factions,
      activeRoles: roles,
    };
  });

  const cappedTowers = towers.slice(0, 1);
  if (cappedTowers.length > 0) {
    const placements = getTowerPositions(
      cappedTowers,
      units.map((u) => ({ row: u.row, col: u.col })),
      team
    );
    const hpMult = 1 + buffs.hpPct + (creepBuffs?.hpPct ?? 0) + cmdEffects.hpPct;
    const atkMult = 1 + buffs.atkPct + (creepBuffs?.atkPct ?? 0) + cmdEffects.atkPct;
    for (const { tower, row, col } of placements) {
      let tHpMult = hpMult;
      let tAtkMult = atkMult;
      let tShield = buffs.flatShield + cmdEffects.flatShield;
      const fCnt = factions[tower.faction] ?? 0;
      const rCnt = roles[tower.role] ?? 0;
      if (tower.faction === 'rim_rimba') {
        tHpMult += fCnt >= 3 ? 0.24 : fCnt >= 2 ? 0.135 : 0;
      }
      if (tower.faction === 'bara_senja') {
        tAtkMult += fCnt >= 3 ? 0.225 : fCnt >= 2 ? 0.135 : 0;
      }
      if (tower.faction === 'karang_batu') {
        tShield += fCnt >= 3 ? 195 : fCnt >= 2 ? 90 : 0;
      }
      if (tower.faction === 'kilau_fajar' && fCnt >= 2) {
        tAtkMult += 0.18;
        tShield += 100;
      }
      if (tower.role === 'bruiser') {
        tHpMult += rCnt >= 5 ? 0.3 : rCnt >= 3 ? 0.18 : rCnt >= 2 ? 0.1 : 0;
      }
      if ((roles.defender ?? 0) >= 4) {
        tShield += 90;
      }
      if (tower.role === 'marksman' && rCnt >= 3) {
        tAtkMult += 0.2;
      }
      if (tower.role === 'mage') {
        tAtkMult += rCnt >= 6 ? 0.38 : rCnt >= 4 ? 0.24 : rCnt >= 2 ? 0.14 : 0;
      }

      const windTier = factions.bayu_angin ?? 0;
      const speedReduction = tower.faction === 'bayu_angin' && windTier >= 2 ? 1 : 0;
      const towerHp = Math.round(ARCHER_TOWER_BASE_HP * tHpMult);
      const towerAtk = Math.round(ARCHER_TOWER_BASE_ATK * tAtkMult);

      battleHeroes.push({
        uid: tower.id,
        heroId: 'falcon',
        specialKind: 'archer_tower',
        customName: 'Archer Tower',
        customFactions: [tower.faction],
        customRoles: [tower.role],
        isStationary: true,
        team,
        star: 2,
        row,
        col,
        maxHp: towerHp,
        currentHp: towerHp,
        shield: tShield,
        atk: towerAtk,
        range: ARCHER_TOWER_RANGE,
        attackCooldownTicks: Math.max(2, ARCHER_TOWER_BASE_COOLDOWN_TICKS - speedReduction),
        ticksUntilAction: 0,
        attackCount: 0,
        firstStrikeUsed: false,
        bruiserStacks: 0,
        bleedTicks: 0,
        bleedDamage: 0,
        isHitFlash: false,
        lastActionTick: -1,
        lastSkillTick: -1,
        mana: 0,
        maxMana: 100,
        atkSpeedBonusPct: atkSpeedPct,
        ownerCommanderId: commanderId,
        targetPriority,
        activeFactions: factions,
        activeRoles: roles,
      });
    }
  }

  return battleHeroes;
}

export function generateCreepWave(
  kind: CreepRoundKind,
  round: number,
  lang: 'id' | 'en' = 'id'
): BattleUnit[] {
  const emptyFactions: Record<FactionId, number> = {
    rim_rimba: 0,
    bara_senja: 0,
    bayu_angin: 0,
    karang_batu: 0,
    taring_liar: 0,
    embunnusa: 0,
    kilau_fajar: 0,
    summoner: 0,
  };
  const emptyRoles: Record<RoleId, number> = {
    defender: 0,
    bruiser: 0,
    swordsman: 0,
    marksman: 0,
    mage: 0,
    assassin: 0,
  };

  if (kind === 'normal') {
    const impHp = 185 + (round - 1) * 40;
    const boarHp = 215 + (round - 1) * 45;
    return [
      {
        uid: createUnitUid('creep_imp'),
        heroId: 'gorilla',
        specialKind: 'creep_imp',
        customName: lang === 'en' ? 'Forest Imp' : 'Imp Hutan',
        customFactions: [],
        customRoles: [],
        team: 'bot',
        star: 1,
        row: 1,
        col: 1,
        maxHp: impHp,
        currentHp: impHp,
        shield: 0,
        atk: 19 + (round - 1) * 4,
        range: 1,
        attackCooldownTicks: 3,
        ticksUntilAction: 1,
        attackCount: 0,
        firstStrikeUsed: false,
        bruiserStacks: 0,
        bleedTicks: 0,
        bleedDamage: 0,
        isHitFlash: false,
        lastActionTick: -1,
        mana: 0,
        maxMana: 100,
        activeFactions: emptyFactions,
        activeRoles: emptyRoles,
      },
      {
        uid: createUnitUid('creep_boar'),
        heroId: 'gorilla',
        specialKind: 'creep_boar',
        customName: lang === 'en' ? 'Wild Boar' : 'Babi Hutan',
        customFactions: [],
        customRoles: [],
        team: 'bot',
        star: 1,
        row: 1,
        col: 4,
        maxHp: boarHp,
        currentHp: boarHp,
        shield: 0,
        atk: 18 + (round - 1) * 4,
        range: 1,
        attackCooldownTicks: 3,
        ticksUntilAction: 0,
        attackCount: 0,
        firstStrikeUsed: false,
        bruiserStacks: 0,
        bleedTicks: 0,
        bleedDamage: 0,
        isHitFlash: false,
        lastActionTick: -1,
        mana: 0,
        maxMana: 100,
        activeFactions: emptyFactions,
        activeRoles: emptyRoles,
      },
    ];
  }

  if (kind === 'mid_gold_hp') {
    const leaderHp = 520;
    const beastHp = 320;
    return [
      {
        uid: createUnitUid('creep_mid_alpha'),
        heroId: 'golem',
        specialKind: 'creep_boss',
        customName: lang === 'en' ? 'Timber Alpha' : 'Monster Rimba',
        customFactions: [],
        customRoles: [],
        team: 'bot',
        star: 2,
        row: 0,
        col: 2,
        maxHp: leaderHp,
        currentHp: leaderHp,
        shield: 60,
        atk: 42,
        range: 1,
        attackCooldownTicks: 3,
        ticksUntilAction: 1,
        attackCount: 0,
        firstStrikeUsed: false,
        bruiserStacks: 0,
        bleedTicks: 0,
        bleedDamage: 0,
        isHitFlash: false,
        lastActionTick: -1,
        mana: 0,
        maxMana: 100,
        activeFactions: emptyFactions,
        activeRoles: emptyRoles,
      },
      {
        uid: createUnitUid('creep_mid_imp'),
        heroId: 'gorilla',
        specialKind: 'creep_imp',
        customName: lang === 'en' ? 'Moss Imp' : 'Imp Lumut',
        customFactions: [],
        customRoles: [],
        team: 'bot',
        star: 1,
        row: 1,
        col: 1,
        maxHp: beastHp,
        currentHp: beastHp,
        shield: 0,
        atk: 30,
        range: 1,
        attackCooldownTicks: 3,
        ticksUntilAction: 0,
        attackCount: 0,
        firstStrikeUsed: false,
        bruiserStacks: 0,
        bleedTicks: 0,
        bleedDamage: 0,
        isHitFlash: false,
        lastActionTick: -1,
        mana: 0,
        maxMana: 100,
        activeFactions: emptyFactions,
        activeRoles: emptyRoles,
      },
      {
        uid: createUnitUid('creep_mid_boar'),
        heroId: 'gorilla',
        specialKind: 'creep_boar',
        customName: lang === 'en' ? 'Feral Boar' : 'Babi Rimba',
        customFactions: [],
        customRoles: [],
        team: 'bot',
        star: 1,
        row: 1,
        col: 4,
        maxHp: beastHp,
        currentHp: beastHp,
        shield: 0,
        atk: 30,
        range: 1,
        attackCooldownTicks: 3,
        ticksUntilAction: 1,
        attackCount: 0,
        firstStrikeUsed: false,
        bruiserStacks: 0,
        bleedTicks: 0,
        bleedDamage: 0,
        isHitFlash: false,
        lastActionTick: -1,
        mana: 0,
        maxMana: 100,
        activeFactions: emptyFactions,
        activeRoles: emptyRoles,
      },
    ];
  }

  if (kind === 'tower') {
    const guardianHp = 1040;
    const guardHp = 410;
    return [
      {
        uid: createUnitUid('creep_tower_warden'),
        heroId: 'golem',
        specialKind: 'creep_boss',
        customName: lang === 'en' ? 'Tower Guardian' : 'Penjaga Menara',
        customFactions: [],
        customRoles: [],
        isBoss: true,
        team: 'bot',
        star: 2,
        row: 0,
        col: 2,
        maxHp: guardianHp,
        currentHp: guardianHp,
        shield: 120,
        atk: 68,
        range: 1,
        attackCooldownTicks: 3,
        ticksUntilAction: 1,
        attackCount: 0,
        firstStrikeUsed: false,
        bruiserStacks: 0,
        bleedTicks: 0,
        bleedDamage: 0,
        isHitFlash: false,
        lastActionTick: -1,
        mana: 0,
        maxMana: 100,
        activeFactions: emptyFactions,
        activeRoles: emptyRoles,
      },
      {
        uid: createUnitUid('creep_tower_guard_l'),
        heroId: 'gorilla',
        specialKind: 'creep_imp',
        customName: lang === 'en' ? 'Tower Sentinel' : 'Pengawal Menara',
        customFactions: [],
        customRoles: [],
        team: 'bot',
        star: 2,
        row: 1,
        col: 1,
        maxHp: guardHp,
        currentHp: guardHp,
        shield: 0,
        atk: 42,
        range: 1,
        attackCooldownTicks: 3,
        ticksUntilAction: 0,
        attackCount: 0,
        firstStrikeUsed: false,
        bruiserStacks: 0,
        bleedTicks: 0,
        bleedDamage: 0,
        isHitFlash: false,
        lastActionTick: -1,
        mana: 0,
        maxMana: 100,
        activeFactions: emptyFactions,
        activeRoles: emptyRoles,
      },
      {
        uid: createUnitUid('creep_tower_guard_r'),
        heroId: 'gorilla',
        specialKind: 'creep_boar',
        customName: lang === 'en' ? 'Tower Sentinel' : 'Pengawal Menara',
        customFactions: [],
        customRoles: [],
        team: 'bot',
        star: 2,
        row: 1,
        col: 4,
        maxHp: guardHp,
        currentHp: guardHp,
        shield: 0,
        atk: 42,
        range: 1,
        attackCooldownTicks: 3,
        ticksUntilAction: 1,
        attackCount: 0,
        firstStrikeUsed: false,
        bruiserStacks: 0,
        bleedTicks: 0,
        bleedDamage: 0,
        isHitFlash: false,
        lastActionTick: -1,
        mana: 0,
        maxMana: 100,
        activeFactions: emptyFactions,
        activeRoles: emptyRoles,
      },
    ];
  }

  // Round 13+ Boss Creep Wave (Monster Boss + 2 Elite Guards)
  const bossHp = 1350 + Math.max(0, round - 9) * 110;
  const guardHp = 480 + Math.max(0, round - 9) * 35;
  return [
    {
      uid: createUnitUid('creep_boss'),
      heroId: 'golem',
      specialKind: 'creep_boss',
      customName: lang === 'en' ? 'Monster Boss' : 'Raja Monster',
      customFactions: [],
      customRoles: [],
      isBoss: true,
      team: 'bot',
      star: 3,
      row: 0,
      col: 2,
      maxHp: bossHp,
      currentHp: bossHp,
      shield: 200,
      atk: 86 + Math.max(0, round - 9) * 4,
      range: 1,
      attackCooldownTicks: 3,
      ticksUntilAction: 1,
      attackCount: 0,
      firstStrikeUsed: false,
      bruiserStacks: 0,
      bleedTicks: 0,
      bleedDamage: 0,
      isHitFlash: false,
      lastActionTick: -1,
      mana: 0,
      maxMana: 100,
      activeFactions: emptyFactions,
      activeRoles: emptyRoles,
    },
    {
      uid: createUnitUid('creep_guard_l'),
      heroId: 'gorilla',
      specialKind: 'creep_imp',
      customName: lang === 'en' ? 'Elite Guard' : 'Pengawal Elite',
      customFactions: [],
      customRoles: [],
      team: 'bot',
      star: 2,
      row: 1,
      col: 1,
      maxHp: guardHp,
      currentHp: guardHp,
      shield: 0,
      atk: 52,
      range: 1,
      attackCooldownTicks: 3,
      ticksUntilAction: 0,
      attackCount: 0,
      firstStrikeUsed: false,
      bruiserStacks: 0,
      bleedTicks: 0,
      bleedDamage: 0,
      isHitFlash: false,
      lastActionTick: -1,
      mana: 0,
      maxMana: 100,
      activeFactions: emptyFactions,
      activeRoles: emptyRoles,
    },
    {
      uid: createUnitUid('creep_guard_r'),
      heroId: 'gorilla',
      specialKind: 'creep_boar',
      customName: lang === 'en' ? 'Elite Guard' : 'Pengawal Elite',
      customFactions: [],
      customRoles: [],
      team: 'bot',
      star: 2,
      row: 1,
      col: 4,
      maxHp: guardHp,
      currentHp: guardHp,
      shield: 0,
      atk: 52,
      range: 1,
      attackCooldownTicks: 3,
      ticksUntilAction: 1,
      attackCount: 0,
      firstStrikeUsed: false,
      bruiserStacks: 0,
      bleedTicks: 0,
      bleedDamage: 0,
      isHitFlash: false,
      lastActionTick: -1,
      mana: 0,
      maxMana: 100,
      activeFactions: emptyFactions,
      activeRoles: emptyRoles,
    },
  ];
}

export function generateBotArmy(
  round: number,
  _botIndex: number
): Array<{ uid: string; heroId: HeroId; star: StarLevel; row: number; col: number }> {
  const count = Math.min(6, 2 + Math.floor((round + 1) / 2));

  const pickedIds = new Set<HeroId>();
  const pickedHeroes: HeroDef[] = [];
  let safety = 0;
  while (pickedHeroes.length < count && safety < 60) {
    safety += 1;
    const candidate = pickRandomHeroByRoundOdds(round);
    if (!pickedIds.has(candidate.id)) {
      pickedIds.add(candidate.id);
      pickedHeroes.push(candidate);
    }
  }
  if (pickedHeroes.length < count) {
    for (const h of HERO_ROSTER) {
      if (!pickedIds.has(h.id)) {
        pickedIds.add(h.id);
        pickedHeroes.push(h);
      }
      if (pickedHeroes.length >= count) break;
    }
  }

  const allBotSlots: Array<[number, number]> = [];
  for (let r = 0; r <= 2; r++) {
    for (let c = 0; c < BOARD_SIZE; c++) {
      allBotSlots.push([r, c]);
    }
  }
  const shuffledSlots = allBotSlots.sort(() => Math.random() - 0.5);

  const army: Array<{ uid: string; heroId: HeroId; star: StarLevel; row: number; col: number }> = [];

  for (let i = 0; i < pickedHeroes.length; i++) {
    const def = pickedHeroes[i];
    const [row, col] = shuffledSlots[i] ?? [0, i % BOARD_SIZE];

    let star: StarLevel = 1;
    if (round >= 6 && i === 0 && Math.random() < 0.45) {
      star = 3;
    } else if (round >= 3 && Math.random() < Math.min(0.65, 0.2 + (round - 2) * 0.1)) {
      star = 2;
    }

    army.push({
      uid: createUnitUid('bot'),
      heroId: def.id,
      star,
      row,
      col,
    });
  }

  return army;
}

// ==========================================
// 6x6 Auto-Battle Tick Simulation Engine
// ==========================================

function chebyshevDist(
  a: { row: number; col: number },
  b: { row: number; col: number }
): number {
  return Math.max(Math.abs(a.row - b.row), Math.abs(a.col - b.col));
}

function appendPopup(
  popups: FloatingCombatPopup[],
  row: number,
  col: number,
  text: string,
  tone: FloatingCombatPopup['tone']
): void {
  popups.push({
    id: createUnitUid('pop'),
    row,
    col,
    text,
    tone,
    createdAt: Date.now(),
  });
  if (popups.length > MAX_ACTIVE_POPUPS) {
    popups.splice(0, popups.length - MAX_ACTIVE_POPUPS);
  }
}

function applyDamageToUnit(
  defender: BattleUnit,
  rawDamage: number,
  options: { bypassShield?: boolean; isMelee?: boolean; attacker?: BattleUnit },
  popups: FloatingCombatPopup[],
  sfxEvents: MiniChessSfxKind[],
  tone: FloatingCombatPopup['tone'] = 'damage'
): number {
  if (defender.currentHp <= 0) return 0;

  const defenderFactions = getBattleUnitFactions(defender);
  const defenderRoles = getBattleUnitRoles(defender);
  const defRoleCount = defender.activeRoles.defender ?? 0;
  const windCount = defender.activeFactions.bayu_angin ?? 0;

  // Bayu Angin 3/3: 15% dodge (3/4 of 20%)
  if (defenderFactions.includes('bayu_angin') && windCount >= 3 && Math.random() < 0.15) {
    appendPopup(popups, defender.row, defender.col, 'DODGE', 'dodge');
    return 0;
  }

  let dmg = rawDamage;

  // Defender Role damage reduction (2/4 Defenders -12%, 4/4 Team-wide -25%)
  if (defRoleCount >= 4) {
    dmg *= 0.75;
  } else if (defRoleCount >= 2 && defenderRoles.includes('defender')) {
    dmg *= 0.88;
  }

  // Bruiser Role stack ATK & sustain on hit (2/5, 3/5, 5/5)
  const bruiserCount = defender.activeRoles.bruiser ?? 0;
  if (defenderRoles.includes('bruiser') && bruiserCount >= 2) {
    const maxStacks = bruiserCount >= 5 ? 6 : bruiserCount >= 3 ? 5 : 4;
    if (defender.bruiserStacks < maxStacks) {
      defender.bruiserStacks += 1;
      defender.atk +=
        bruiserCount >= 5
          ? Math.max(4, Math.round(defender.atk * 0.12))
          : bruiserCount >= 3
            ? Math.max(3, Math.round(defender.atk * 0.07))
            : 4;
    }
  }

  const finalDmg = Math.max(3, Math.round(dmg));
  let remaining = finalDmg;

  if (!options.bypassShield && defender.shield > 0) {
    const absorbed = Math.min(defender.shield, remaining);
    defender.shield -= absorbed;
    remaining -= absorbed;
  }

  defender.currentHp = Math.max(0, defender.currentHp - remaining);
  defender.isHitFlash = true;
  appendPopup(
    popups,
    defender.row,
    defender.col,
    tone === 'crit' ? `CRIT -${finalDmg}` : `-${finalDmg}`,
    tone
  );

  // Bruiser 5/5 sustain: heal +2% Max HP when surviving a hit
  if (
    defender.currentHp > 0 &&
    defenderRoles.includes('bruiser') &&
    bruiserCount >= 5 &&
    defender.currentHp < defender.maxHp
  ) {
    const healAmt = Math.max(3, Math.round(defender.maxHp * 0.02));
    defender.currentHp = Math.min(defender.maxHp, defender.currentHp + healAmt);
    appendPopup(popups, defender.row, defender.col, `+${healAmt}`, 'heal');
  }

  // Karang Batu 3/3: 18.75% melee damage reflection (3/4 of 25%)
  if (
    options.isMelee &&
    options.attacker &&
    options.attacker.currentHp > 0 &&
    defenderFactions.includes('karang_batu') &&
    (defender.activeFactions.karang_batu ?? 0) >= 3
  ) {
    const reflectDmg = Math.max(3, Math.round(finalDmg * 0.1875));
    let reflectLeft = reflectDmg;
    if (options.attacker.shield > 0) {
      const abs = Math.min(options.attacker.shield, reflectLeft);
      options.attacker.shield -= abs;
      reflectLeft -= abs;
    }
    options.attacker.currentHp = Math.max(
      0,
      options.attacker.currentHp - reflectLeft
    );
    appendPopup(
      popups,
      options.attacker.row,
      options.attacker.col,
      `-${reflectDmg} 🛡`,
      'shield'
    );
    if (options.attacker.currentHp <= 0) {
      sfxEvents.push('ko');
    }
  }

  if (defender.currentHp > 0 && !defender.specialKind) {
    const defCmd = getCommanderEffects(defender.ownerCommanderId);
    const hitMana = Math.round(8 * (1 + defCmd.manaGainBonusPct));
    defender.mana = Math.min(defender.maxMana, defender.mana + hitMana);
  }

  if (defender.currentHp <= 0) {
    sfxEvents.push('ko');
  }

  return finalDmg;
}

export function stepBattleTick(
  prevUnits: BattleUnit[],
  tickIndex: number,
  lang: 'id' | 'en' = 'id'
): BattleTickOutcome {
  const units: BattleUnit[] = prevUnits.map((u) => ({
    ...u,
    isHitFlash: false,
  }));
  const popups: FloatingCombatPopup[] = [];
  const effects: CombatVisualEffect[] = [];
  const logs: string[] = [];
  const sfxEvents: MiniChessSfxKind[] = [];

  const pushEffect = (effect: Omit<CombatVisualEffect, 'id'>) => {
    if (effects.length >= 10) return;
    effects.push({
      id: createUnitUid('fx'),
      ...effect,
    });
  };

  // 1. Periodic start-of-tick effects ONLY for alive units
  for (const unit of units) {
    if (unit.currentHp <= 0) continue;
    const unitFactions = getBattleUnitFactions(unit);
    const unitName = getBattleUnitName(unit);

    // Rim Rimba 3/3: +3% Max HP/tick regen (3/4 of 4%)
    if (unitFactions.includes('rim_rimba') && (unit.activeFactions.rim_rimba ?? 0) >= 3) {
      if (unit.currentHp < unit.maxHp) {
        const healAmt = Math.max(4, Math.round(unit.maxHp * 0.03));
        unit.currentHp = Math.min(unit.maxHp, unit.currentHp + healAmt);
        appendPopup(popups, unit.row, unit.col, `+${healAmt}`, 'heal');
      }
    }

    // Taring Liar 3/3: Bleed ticks
    if (unit.bleedTicks > 0 && unit.currentHp > 0) {
      unit.bleedTicks -= 1;
      const bleedDmg = Math.max(3, unit.bleedDamage);
      unit.currentHp = Math.max(0, unit.currentHp - bleedDmg);
      unit.isHitFlash = true;
      appendPopup(popups, unit.row, unit.col, `-${bleedDmg}`, 'damage');
      if (unit.currentHp <= 0) {
        sfxEvents.push('ko');
        logs.push(
          lang === 'en'
            ? `${unitName} fell to Bleed.`
            : `${unitName} tumbang akibat Bleed.`
        );
      }
    }
  }

  const checkWinner = (): UnitTeam | null => {
    const playerAlive = units.some((u) => u.team === 'player' && u.currentHp > 0);
    const botAlive = units.some((u) => u.team === 'bot' && u.currentHp > 0);
    if (!playerAlive) return 'bot';
    if (!botAlive) return 'player';
    return null;
  };

  const earlyWinner = checkWinner();
  if (earlyWinner) {
    return { units, popups, effects, logs, sfxEvents, winner: earlyWinner };
  }

  // Assassin 2/2 opening backline leap on tick 1
  if (tickIndex === 1) {
    for (const actor of units) {
      if (actor.currentHp <= 0 || actor.isStationary) continue;
      const actorRoles = getBattleUnitRoles(actor);
      if (!actorRoles.includes('assassin') || (actor.activeRoles.assassin ?? 0) < 2) {
        continue;
      }
      const occupied = new Set(
        units
          .filter((u) => u.currentHp > 0 && u.uid !== actor.uid)
          .map((u) => `${u.row},${u.col}`)
      );
      const targetRows = actor.team === 'player' ? [0, 1, 2] : [5, 4, 3];
      let leaped = false;
      for (const r of targetRows) {
        const cols = [actor.col, 0, 1, 2, 3, 4, 5];
        for (const c of cols) {
          if (!occupied.has(`${r},${c}`)) {
            actor.row = r;
            actor.col = c;
            leaped = true;
            break;
          }
        }
        if (leaped) break;
      }
    }
  }

  const findNearestEmptyTile = (
    originRow: number,
    originCol: number,
    occupied: Set<string>
  ): { row: number; col: number } | null => {
    const candidates: Array<{ row: number; col: number; cheb: number; manh: number }> = [];
    for (let r = 0; r < BOARD_SIZE; r++) {
      for (let c = 0; c < BOARD_SIZE; c++) {
        if (occupied.has(`${r},${c}`)) continue;
        const dr = Math.abs(r - originRow);
        const dc = Math.abs(c - originCol);
        candidates.push({ row: r, col: c, cheb: Math.max(dr, dc), manh: dr + dc });
      }
    }
    if (candidates.length === 0) return null;
    candidates.sort((a, b) => a.cheb - b.cheb || a.manh - b.manh);
    return { row: candidates[0].row, col: candidates[0].col };
  };

  const trySummonMinion = (actor: BattleUnit): void => {
    if (actor.currentHp <= 0 || actor.isSummonedMinion || actor.specialKind) return;
    const def = HERO_BY_ID[actor.heroId];
    const summonKind = def?.summonKind;
    if (!summonKind) return;

    const baseAtk = Math.max(1, Math.round(actor.atk * SUMMON_INHERIT_RATIO));
    const baseHp = Math.max(10, Math.round(actor.maxHp * SUMMON_INHERIT_RATIO));
    const summonerTier = actor.activeFactions.summoner ?? 0;

    // Same-battle ★2 auto-merge: when 2 alive ★1 minions of the same type already exist,
    // the 3rd summon merges them into 1 stronger ★2 minion (frees 1 tile and never touches Archer Tower).
    const existingStar1 = units.filter(
      (u) =>
        u.currentHp > 0 &&
        u.isSummonedMinion &&
        u.team === actor.team &&
        u.specialKind === summonKind &&
        u.star === 1
    );

    if (existingStar1.length >= 2) {
      const keeper = existingStar1[0];
      const sacrifice = existingStar1[1];
      const sacIdx = units.findIndex((u) => u.uid === sacrifice.uid);
      if (sacIdx !== -1) {
        units.splice(sacIdx, 1);
      }

      const upgradedHp = Math.max(
        keeper.maxHp + 10,
        Math.round(baseHp * SUMMON_STAR2_MULT)
      );
      const upgradedAtk = Math.max(
        keeper.atk + 2,
        Math.round(baseAtk * SUMMON_STAR2_MULT)
      );
      keeper.star = 2;
      keeper.maxHp = upgradedHp;
      keeper.currentHp = upgradedHp;
      keeper.atk = upgradedAtk;
      if (summonerTier >= 3) {
        keeper.shield += Math.max(18, Math.round(upgradedHp * 0.25));
      }

      pushEffect({
        kind: 'skill',
        fromRow: actor.row,
        fromCol: actor.col,
        toRow: keeper.row,
        toCol: keeper.col,
        team: actor.team,
        accentHex: '#9333EA',
      });
      appendPopup(popups, keeper.row, keeper.col, '★2 MERGE!', 'arcane');
      sfxEvents.push('merge');
      const minionLabel = keeper.customName ?? (lang === 'en' ? 'Mini Summon' : 'Monster Mini');
      logs.push(
        lang === 'en'
          ? `${minionLabel} merged into ★2!`
          : `${minionLabel} merge menjadi ★2!`
      );
      return;
    }

    // Never overwrite any alive hero, creep, minion, or Archer Tower
    const occupied = new Set(
      units.filter((u) => u.currentHp > 0).map((u) => `${u.row},${u.col}`)
    );
    const spot = findNearestEmptyTile(actor.row, actor.col, occupied);
    if (!spot) return;

    const emptyFactions: Record<FactionId, number> = {
      rim_rimba: 0,
      bara_senja: 0,
      bayu_angin: 0,
      karang_batu: 0,
      taring_liar: 0,
      embunnusa: 0,
      kilau_fajar: 0,
      summoner: 0,
    };
    const emptyRoles: Record<RoleId, number> = {
      defender: 0,
      bruiser: 0,
      swordsman: 0,
      marksman: 0,
      mage: 0,
      assassin: 0,
    };

    const minionName =
      summonKind === 'summon_beetle'
        ? lang === 'en'
          ? 'Mini Beetle'
          : 'Kumbang Mini'
        : summonKind === 'summon_tadpole'
          ? lang === 'en'
            ? 'Mini Tadpole'
            : 'Berudu Mini'
          : lang === 'en'
            ? 'Mini Crow'
            : 'Gagak Mini';

    units.push({
      uid: createUnitUid('minion'),
      heroId: actor.heroId,
      specialKind: summonKind,
      customName: minionName,
      customFactions: [],
      customRoles: [],
      isSummonedMinion: true,
      summonParentUid: actor.uid,
      team: actor.team,
      star: 1,
      row: spot.row,
      col: spot.col,
      maxHp: baseHp,
      currentHp: baseHp,
      shield: 0,
      atk: baseAtk,
      range: summonKind === 'summon_beetle' ? 1 : 2,
      attackCooldownTicks: 3,
      ticksUntilAction: 1,
      attackCount: 0,
      firstStrikeUsed: false,
      bruiserStacks: 0,
      bleedTicks: 0,
      bleedDamage: 0,
      isHitFlash: false,
      lastActionTick: -1,
      mana: 0,
      maxMana: 100,
      targetPriority: actor.targetPriority,
      activeFactions: emptyFactions,
      activeRoles: emptyRoles,
    });

    pushEffect({
      kind: 'skill',
      fromRow: actor.row,
      fromCol: actor.col,
      toRow: spot.row,
      toCol: spot.col,
      team: actor.team,
      accentHex: '#9333EA',
    });
    appendPopup(popups, spot.row, spot.col, '+1 Summon', 'arcane');
    logs.push(
      lang === 'en'
        ? `${getBattleUnitName(actor)} summoned ${minionName}!`
        : `${getBattleUnitName(actor)} memanggil ${minionName}!`
    );
  };

  // 2. Unit movement & combat actions (iterate snapshot so ★2 minion merge splice is safe)
  const turnOrder = [...units];
  for (const actor of turnOrder) {
    if (!units.includes(actor) || actor.currentHp <= 0) continue;

    const enemies = units.filter((u) => u.team !== actor.team && u.currentHp > 0);
    if (enemies.length === 0) break;

    const actorFactions = getBattleUnitFactions(actor);
    const actorRoles = getBattleUnitRoles(actor);
    const actorName = getBattleUnitName(actor);
    const marksmanCount = actor.activeRoles.marksman ?? 0;
    const assassinCount = actor.activeRoles.assassin ?? 0;

    const prefersLowestByRole =
      (actorRoles.includes('marksman') && marksmanCount >= 3) ||
      (actorRoles.includes('assassin') && assassinCount >= 2);
    const effectiveMode: TargetPriorityMode =
      actor.targetPriority === 'lowest_hp' || prefersLowestByRole
        ? 'lowest_hp'
        : 'nearest';

    // Stationary units (e.g., Archer Tower) prioritize enemies inside their range first
    // so choosing Lowest HP never stalls them on an out-of-range target.
    const targetPool = actor.isStationary
      ? (() => {
          const inRange = enemies.filter((u) => chebyshevDist(actor, u) <= actor.range);
          return inRange.length > 0 ? inRange : enemies;
        })()
      : enemies;

    let target = targetPool[0];
    if (effectiveMode === 'lowest_hp') {
      target = [...targetPool].sort((a, b) => {
        const hpDiff = a.currentHp - b.currentHp;
        if (hpDiff !== 0) return hpDiff;
        return chebyshevDist(actor, a) - chebyshevDist(actor, b);
      })[0];
    } else {
      target = [...targetPool].sort((a, b) => {
        const distDiff = chebyshevDist(actor, a) - chebyshevDist(actor, b);
        if (distDiff !== 0) return distDiff;
        return a.currentHp - b.currentHp;
      })[0];
    }

    const dist = chebyshevDist(actor, target);

    if (dist > actor.range) {
      if (!actor.isStationary) {
        const occupied = new Set(
          units
            .filter((u) => u.currentHp > 0 && u.uid !== actor.uid)
            .map((u) => `${u.row},${u.col}`)
        );
        let bestRow = actor.row;
        let bestCol = actor.col;
        let bestDist = dist;

        for (let dr = -1; dr <= 1; dr++) {
          for (let dc = -1; dc <= 1; dc++) {
            if (dr === 0 && dc === 0) continue;
            const nr = actor.row + dr;
            const nc = actor.col + dc;
            if (nr < 0 || nr >= BOARD_SIZE || nc < 0 || nc >= BOARD_SIZE) continue;
            if (occupied.has(`${nr},${nc}`)) continue;
            const nextDist = chebyshevDist({ row: nr, col: nc }, target);
            if (nextDist < bestDist) {
              bestDist = nextDist;
              bestRow = nr;
              bestCol = nc;
            }
          }
        }

        if (bestRow !== actor.row || bestCol !== actor.col) {
          actor.row = bestRow;
          actor.col = bestCol;
        }
      }
      if (actor.ticksUntilAction > 0) {
        actor.ticksUntilAction -= 1;
      }
      continue;
    }

    if (actor.ticksUntilAction > 0) {
      actor.ticksUntilAction -= 1;
      continue;
    }

    const actorCmdEffects = getCommanderEffects(actor.ownerCommanderId);
    const actorDef = HERO_BY_ID[actor.heroId];
    const primaryRole = actorRoles[0] ?? actorDef.role;
    const roleAccent = ROLES[primaryRole]?.colorHex ?? '#008069';

    const performSingleHit = (
      damageScale: number,
      options: {
        isSkillAction?: boolean;
        forceCrit?: boolean;
        forceBypassShield?: boolean;
        extraLifestealPct?: number;
        inflictBurn?: boolean;
      } = {}
    ): number => {
      if (actor.currentHp <= 0 || target.currentHp <= 0) return 0;

      actor.attackCount += 1;
      actor.lastActionTick = tickIndex;

      let dmg = actor.atk * damageScale;
      let isCrit = Boolean(options.forceCrit);

      // Bara Senja 3/3: First strike +37.5% burst (3/4 of 50%)
      if (
        actorFactions.includes('bara_senja') &&
        (actor.activeFactions.bara_senja ?? 0) >= 3 &&
        !actor.firstStrikeUsed
      ) {
        actor.firstStrikeUsed = true;
        dmg *= 1.375;
        isCrit = true;
      }

      // Marksman 3/3: +25% focus dmg vs lowest HP + bypass shield
      const bypassShield =
        Boolean(options.forceBypassShield) ||
        (actorRoles.includes('marksman') && marksmanCount >= 3);
      if (actorRoles.includes('marksman') && marksmanCount >= 3) {
        dmg *= 1.25;
      }

      // Taring Liar + Assassin 2/2 crit chance & crit damage
      const taringCount = actor.activeFactions.taring_liar ?? 0;
      const assassinBonusCrit =
        actorRoles.includes('assassin') && assassinCount >= 2 ? 0.2 : 0;
      const baseCritChance =
        actorFactions.includes('taring_liar')
          ? taringCount >= 3
            ? 0.225
            : taringCount >= 2
              ? 0.15
              : 0.06
          : 0.06;
      const critChance = baseCritChance + assassinBonusCrit;
      if (isCrit || Math.random() < critChance) {
        const critMult =
          actorRoles.includes('assassin') && assassinCount >= 2 ? 1.6625 : 1.4125;
        dmg *= critMult;
        isCrit = true;
        if (actorFactions.includes('taring_liar') && taringCount >= 3) {
          target.bleedTicks = 2;
          target.bleedDamage = Math.max(5, Math.round(actor.atk * 0.165));
        }
      }

      if (options.inflictBurn) {
        target.bleedTicks = Math.max(target.bleedTicks, 2);
        target.bleedDamage = Math.max(
          target.bleedDamage,
          Math.max(6, Math.round(actor.atk * 0.2))
        );
      }

      let isSkillBurst = Boolean(options.isSkillAction);
      if (
        actorCmdEffects.skillBurstInterval > 0 &&
        actor.attackCount % actorCmdEffects.skillBurstInterval === 0
      ) {
        dmg *= 1 + actorCmdEffects.skillBurstBonusPct;
        isSkillBurst = true;
      }

      sfxEvents.push(options.isSkillAction ? 'skill' : isCrit ? 'crit' : 'attack');
      const dealt = applyDamageToUnit(
        target,
        dmg,
        {
          bypassShield,
          isMelee: actor.range <= 1,
          attacker: actor,
        },
        popups,
        sfxEvents,
        options.isSkillAction || isSkillBurst ? 'arcane' : isCrit ? 'crit' : 'damage'
      );

      // Embunnusa + skill lifesteal
      const embunCount = actor.activeFactions.embunnusa ?? 0;
      const embunRatio =
        actorFactions.includes('embunnusa') && embunCount >= 2
          ? embunCount >= 3
            ? 0.1875
            : 0.135
          : 0;
      const totalLifestealRatio = embunRatio + (options.extraLifestealPct ?? 0);
      if (totalLifestealRatio > 0 && dealt > 0 && actor.currentHp > 0) {
        const healAmt = Math.max(3, Math.round(dealt * totalLifestealRatio));
        const missing = actor.maxHp - actor.currentHp;
        const actualHeal = Math.min(missing, healAmt);
        const overheal = healAmt - actualHeal;
        actor.currentHp += actualHeal;
        if (actualHeal > 0) {
          appendPopup(popups, actor.row, actor.col, `+${actualHeal}`, 'heal');
        }
        if (embunCount >= 3 && overheal > 0) {
          const maxRoundShield = Math.round(actor.maxHp * 0.3375);
          actor.shield = Math.min(maxRoundShield, actor.shield + overheal);
          appendPopup(popups, actor.row, actor.col, `+${overheal} 🛡`, 'shield');
        }
      }

      // Mage 4/6 & 6/6 synergy passive: Arcane AoE explosion
      const mageCount = actor.activeRoles.mage ?? 0;
      const baseMageInterval = mageCount >= 6 ? 2 : mageCount >= 4 ? 3 : 0;
      const mageProcInterval =
        baseMageInterval > 0
          ? Math.max(1, baseMageInterval - (actor.ownerCommanderId === 'genius' ? 1 : 0))
          : 0;
      if (
        actorRoles.includes('mage') &&
        mageProcInterval > 0 &&
        actor.attackCount % mageProcInterval === 0
      ) {
        const splashScale = mageCount >= 6 ? 0.52 : 0.34;
        const splashDmg = Math.max(9, Math.round(actor.atk * splashScale));
        for (const splashTarget of enemies) {
          if (splashTarget.currentHp <= 0) continue;
          if (chebyshevDist(target, splashTarget) <= 1) {
            applyDamageToUnit(
              splashTarget,
              splashDmg,
              { isMelee: false },
              popups,
              sfxEvents,
              'arcane'
            );
          }
        }
        pushEffect({
          kind: 'aoe_splash',
          fromRow: actor.row,
          fromCol: actor.col,
          toRow: target.row,
          toCol: target.col,
          team: actor.team,
          accentHex: '#7C3AED',
        });
        logs.push(
          lang === 'en'
            ? `${actorName} triggered Arcane Blast!`
            : `${actorName} memicu Ledakan Arcane!`
        );
      }

      return dealt;
    };

    let skillCooldownBonus = 0;
    const canCastHeroSkill = !actor.specialKind && actor.mana >= actor.maxMana;

    if (canCastHeroSkill) {
      actor.mana = 0;
      actor.lastSkillTick = tickIndex;
      const kit = actorDef.combatKit;
      const skillTitle = lang === 'en' ? kit.nameEn : kit.name;

      if (kit.kind === 'aoe_splash') {
        const primaryScale = actor.heroId === 'drake' ? 1.45 : 1.35;
        const splashScale = actor.heroId === 'drake' ? 0.75 : 0.65;
        performSingleHit(primaryScale, { isSkillAction: true });
        const splashDmg = Math.max(10, Math.round(actor.atk * splashScale));
        for (const splashTarget of enemies) {
          if (splashTarget.uid === target.uid || splashTarget.currentHp <= 0) continue;
          if (chebyshevDist(target, splashTarget) <= 1) {
            applyDamageToUnit(
              splashTarget,
              splashDmg,
              { isMelee: false },
              popups,
              sfxEvents,
              'arcane'
            );
          }
        }
        pushEffect({
          kind: 'aoe_splash',
          fromRow: actor.row,
          fromCol: actor.col,
          toRow: target.row,
          toCol: target.col,
          team: actor.team,
          accentHex: actor.heroId === 'phoenix' ? '#EA580C' : '#7C3AED',
        });
        appendPopup(popups, actor.row, actor.col, `${skillTitle} [AoE]`, 'arcane');
        logs.push(
          lang === 'en'
            ? `${actorName} cast ${skillTitle} (AoE)!`
            : `${actorName} memakai ${skillTitle} (AoE)!`
        );
      } else {
        pushEffect({
          kind: 'skill',
          fromRow: actor.row,
          fromCol: actor.col,
          toRow: target.row,
          toCol: target.col,
          team: actor.team,
          accentHex: roleAccent,
        });

        switch (kit.kind) {
          case 'shield_bash': {
            const scale =
              actor.heroId === 'armadillo'
                ? 1.4
                : actor.heroId === 'turtle'
                  ? 1.25
                  : 1.35;
            const shieldRatio =
              actor.heroId === 'turtle'
                ? 0.22
                : actor.heroId === 'gorilla' || actor.heroId === 'armadillo'
                  ? 0.2
                  : 0.18;
            performSingleHit(scale, { isSkillAction: true });
            const gainShield = Math.max(24, Math.round(actor.maxHp * shieldRatio));
            actor.shield += gainShield;
            appendPopup(popups, actor.row, actor.col, `+${gainShield} 🛡`, 'shield');
            break;
          }
          case 'heal_self': {
            const scale = actor.heroId === 'orangutan' ? 1.45 : 1.25;
            const healRatio = actor.heroId === 'axolotl' ? 0.13 : 0.12;
            performSingleHit(scale, { isSkillAction: true });
            const healAmt = Math.max(16, Math.round(actor.maxHp * healRatio));
            actor.currentHp = Math.min(actor.maxHp, actor.currentHp + healAmt);
            appendPopup(popups, actor.row, actor.col, `+${healAmt}`, 'heal');
            break;
          }
          case 'heal_ally': {
            performSingleHit(1.4, { isSkillAction: true });
            const allies = units
              .filter((u) => u.team === actor.team && u.currentHp > 0)
              .sort((a, b) => a.currentHp / a.maxHp - b.currentHp / b.maxHp);
            const lowestAlly = allies[0] ?? actor;
            const healAmt = Math.max(18, Math.round(lowestAlly.maxHp * 0.12));
            lowestAlly.currentHp = Math.min(
              lowestAlly.maxHp,
              lowestAlly.currentHp + healAmt
            );
            appendPopup(
              popups,
              lowestAlly.row,
              lowestAlly.col,
              `+${healAmt}`,
              'heal'
            );
            break;
          }
          case 'heavy_strike': {
            performSingleHit(actor.heroId === 'salamander' ? 1.6 : 1.5, {
              isSkillAction: true,
            });
            if (actor.heroId === 'badger') {
              const bonusAtk = Math.max(4, Math.round(actor.atk * 0.1));
              actor.atk += bonusAtk;
              appendPopup(popups, actor.row, actor.col, `+${bonusAtk} ATK`, 'crit');
            }
            break;
          }
          case 'double_flurry': {
            performSingleHit(0.95, { isSkillAction: true });
            if (actor.currentHp > 0 && target.currentHp > 0) {
              performSingleHit(0.85, { isSkillAction: true });
            }
            break;
          }
          case 'burn_strike': {
            performSingleHit(actor.heroId === 'wolf' ? 1.55 : 1.5, {
              isSkillAction: true,
              inflictBurn: true,
            });
            break;
          }
          case 'lifesteal_strike': {
            performSingleHit(1.5, {
              isSkillAction: true,
              extraLifestealPct: 0.35,
            });
            break;
          }
          case 'pierce_shot': {
            performSingleHit(1.6, {
              isSkillAction: true,
              forceBypassShield: true,
            });
            break;
          }
          case 'haste_bolt': {
            performSingleHit(actor.heroId === 'falcon' ? 1.6 : 1.5, {
              isSkillAction: true,
              forceBypassShield: actor.heroId === 'falcon',
            });
            skillCooldownBonus = 1;
            break;
          }
          case 'crit_shot': {
            performSingleHit(1.65, {
              isSkillAction: true,
              forceCrit: true,
            });
            if (actor.heroId === 'kitsune') {
              const gainShield = Math.max(20, Math.round(actor.maxHp * 0.12));
              actor.shield += gainShield;
              appendPopup(popups, actor.row, actor.col, `+${gainShield} 🛡`, 'shield');
            }
            break;
          }
          case 'execute_strike': {
            const lowTarget = target.currentHp <= target.maxHp * 0.5;
            performSingleHit(lowTarget ? 1.85 : 1.6, {
              isSkillAction: true,
              forceCrit: lowTarget,
            });
            break;
          }
        }
      }
    } else {
      performSingleHit(1);
      pushEffect({
        kind: 'basic',
        fromRow: actor.row,
        fromCol: actor.col,
        toRow: target.row,
        toCol: target.col,
        team: actor.team,
        accentHex: actor.team === 'player' ? '#059669' : '#DC2626',
      });
      if (!actor.specialKind && actor.currentHp > 0) {
        const gainMana = Math.round(34 * (1 + actorCmdEffects.manaGainBonusPct));
        actor.mana = Math.min(actor.maxMana, actor.mana + gainMana);
      }

      // Swordsman: Double Strike (2/4: 14% w/ 55% dmg · 4/4: 32% w/ 75% dmg)
      const swordsmanCount = actor.activeRoles.swordsman ?? 0;
      if (
        actor.currentHp > 0 &&
        target.currentHp > 0 &&
        actorRoles.includes('swordsman') &&
        swordsmanCount >= 2
      ) {
        const doubleChance = swordsmanCount >= 4 ? 0.32 : 0.14;
        const doubleScale = swordsmanCount >= 4 ? 0.75 : 0.55;
        if (Math.random() < doubleChance) {
          performSingleHit(doubleScale);
        }
      }
    }

    // Summoner trigger: spawn a mini monster every SUMMON_ACTION_INTERVAL (5) Basic Attack/Skill actions
    if (
      actor.currentHp > 0 &&
      !actor.isSummonedMinion &&
      !actor.specialKind &&
      actorFactions.includes('summoner')
    ) {
      const nextCount = (actor.summonActionCount ?? 0) + 1;
      if (nextCount >= SUMMON_ACTION_INTERVAL) {
        actor.summonActionCount = 0;
        trySummonMinion(actor);
      } else {
        actor.summonActionCount = nextCount;
      }
    }

    // Bayu Angin 3/3 + Summoner 3/3 + Creep Attack Speed% + Commander Haste recovery
    const windTier = actor.activeFactions.bayu_angin ?? 0;
    const windBonus =
      actorFactions.includes('bayu_angin') && windTier >= 3 && Math.random() < 0.21
        ? 1
        : 0;
    const summonerTier = actor.activeFactions.summoner ?? 0;
    const summonerBonus =
      actorFactions.includes('summoner') && summonerTier >= 3 && Math.random() < 0.18
        ? 1
        : 0;
    const creepHasteBonus =
      (actor.atkSpeedBonusPct ?? 0) > 0 &&
      Math.random() < Math.min(0.75, actor.atkSpeedBonusPct ?? 0)
        ? 1
        : 0;
    const commanderCdBonus =
      actorCmdEffects.cooldownHasteChance > 0 &&
      Math.random() < actorCmdEffects.cooldownHasteChance
        ? 1
        : 0;
    actor.ticksUntilAction = Math.max(
      0,
      actor.attackCooldownTicks -
        1 -
        windBonus -
        summonerBonus -
        creepHasteBonus -
        commanderCdBonus -
        skillCooldownBonus
    );
  }

  return {
    units,
    popups,
    effects,
    logs: logs.slice(0, 2),
    sfxEvents,
    winner: checkWinner(),
  };
}

export function resolveBotMirrorPairing(
  participants: ParticipantState[],
  round: number,
  excludeBotId: string,
  lang: 'id' | 'en' = 'id'
): string[] {
  const otherAliveBots = participants.filter(
    (p) => !p.isPlayer && !p.isHuman && !p.eliminated && p.id !== excludeBotId
  );
  const updates: string[] = [];

  if (otherAliveBots.length >= 2) {
    const a = otherAliveBots[0];
    const b = otherAliveBots[1];
    const aWins = (round + a.name.length) % 2 === 0;
    const loser = aWins ? b : a;
    const winner = aWins ? a : b;
    const dmg = 8 + Math.min(10, round * 2);
    winner.wins += 1;
    loser.losses += 1;
    loser.hp = Math.max(0, loser.hp - dmg);
    if (loser.hp === 0) {
      loser.eliminated = true;
      loser.eliminatedRound = round;
      updates.push(
        lang === 'en'
          ? `${loser.name} eliminated by ${winner.name}!`
          : `${loser.name} gugur melawan ${winner.name}!`
      );
    } else {
      updates.push(
        lang === 'en'
          ? `${winner.name} defeated ${loser.name} (-${dmg} HP)`
          : `${winner.name} mengalahkan ${loser.name} (-${dmg} HP)`
      );
    }
  } else if (otherAliveBots.length === 1) {
    const soloBot = otherAliveBots[0];
    if (round >= 3) {
      const dmg = 6 + Math.min(8, round);
      soloBot.hp = Math.max(0, soloBot.hp - dmg);
      if (soloBot.hp === 0) {
        soloBot.eliminated = true;
        soloBot.eliminatedRound = round;
        updates.push(
          lang === 'en'
            ? `${soloBot.name} fell in shadow duel!`
            : `${soloBot.name} gugur di duel bayangan!`
        );
      }
    }
  }

  return updates;
}