import {
  BENCH_CAPACITY,
  BOARD_SIZE,
  FACTIONS,
  GO_GO_CARDS,
  HERO_BY_ID,
  HERO_ROSTER,
  MAX_ACTIVE_POPUPS,
  ROLES,
  SHOP_SIZE,
} from './constants';
import type {
  BattleTickOutcome,
  BattleUnit,
  FactionId,
  FloatingCombatPopup,
  GoGoCardDef,
  HeroId,
  MiniChessSfxKind,
  OwnedUnit,
  ParticipantState,
  RoleId,
  ShopSlot,
  StarLevel,
  SynergyEntry,
  UnitTeam,
} from './types';

let uidSeq = 0;
let audioCtx: AudioContext | null = null;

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
    if (!audioCtx) {
      const Ctx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (!Ctx) return null;
      audioCtx = new Ctx();
    }
    return audioCtx;
  } catch {
    return null;
  }
}

export function unlockMiniChessAudio(): void {
  try {
    const ctx = getOrCreateAudioContext();
    if (ctx && ctx.state === 'suspended') {
      void ctx.resume().catch(() => {});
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

export function rollShopSlots(): ShopSlot[] {
  const slots: ShopSlot[] = [];
  for (let i = 0; i < SHOP_SIZE; i++) {
    const hero = HERO_ROSTER[Math.floor(Math.random() * HERO_ROSTER.length)];
    slots.push({
      slotId: createUnitUid('shop'),
      heroId: hero.id,
      sold: false,
    });
  }
  return slots;
}

export function rollGoGoCardOptions(): GoGoCardDef[] {
  const pool = [...GO_GO_CARDS];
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
  units: Array<{ heroId: HeroId }>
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
  };
  const roles: Record<RoleId, number> = {
    defender: 0,
    bruiser: 0,
    swordsman: 0,
    marksman: 0,
    mage: 0,
  };

  const uniqueHeroes = new Set<HeroId>();
  for (const unit of units) {
    uniqueHeroes.add(unit.heroId);
  }
  for (const heroId of uniqueHeroes) {
    const def = HERO_BY_ID[heroId];
    factions[def.faction] += 1;
    roles[def.role] += 1;
  }

  return { factions, roles };
}

export function computeSynergies(
  boardUnits: OwnedUnit[],
  lang: 'id' | 'en' = 'id'
): SynergyEntry[] {
  const { factions, roles } = getActiveCountsForUnits(boardUnits);
  const entries: SynergyEntry[] = [];

  (Object.keys(FACTIONS) as FactionId[]).forEach((fid) => {
    const count = factions[fid];
    if (count <= 0) return;
    const def = FACTIONS[fid];
    const tier: 0 | 2 | 3 = count >= 3 ? 3 : count >= 2 ? 2 : 0;
    entries.push({
      id: `f_${fid}`,
      kind: 'faction',
      name: def.name,
      count: Math.min(3, count),
      maxCount: 3,
      tier,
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
    const tier: 0 | 2 | 3 = count >= 3 ? 3 : count >= 2 ? 2 : 0;
    entries.push({
      id: `r_${rid}`,
      kind: 'role',
      name: def.name,
      count: Math.min(3, count),
      maxCount: 3,
      tier,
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

  entries.sort((a, b) => {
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

/**
 * Menjalankan cascade auto-merge (3x ★1 -> ★2, 3x ★2 -> ★3).
 * Mengutamakan survivor yang sudah berada di papan (board).
 */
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
          // Prefer keeping a board unit as survivor, otherwise lowest benchIndex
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

/**
 * Membeli hero dari toko.
 * PENTING: Menjalankan cek auto-merge SEBELUM menolak karena bench penuh!
 */
export function tryBuyHeroFromShop(params: {
  ownedUnits: OwnedUnit[];
  heroId: HeroId;
  gold: number;
}):
  | {
      ok: true;
      units: OwnedUnit[];
      gold: number;
      mergedStar: StarLevel | null;
      mergedUnitUids: string[];
      boughtUid: string;
    }
  | {
      ok: false;
      reason: 'no_gold' | 'bench_full';
    } {
  const { ownedUnits, heroId, gold } = params;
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
    benchIndex: freeBench >= 0 ? freeBench : BENCH_CAPACITY, // temporary slot for merge check
  };

  const mergeAttempt = resolveAutoMerges([...ownedUnits, candidateUnit]);

  // If no merge occurred and bench was full, reject cleanly
  if (mergeAttempt.mergedUnitUids.length === 0 && freeBench < 0) {
    return { ok: false, reason: 'bench_full' };
  }

  // Normalize bench indices so all bench units sit cleanly in 0..3
  const usedBench = new Set<number>();
  const normalized = mergeAttempt.units.map((u) => ({ ...u }));
  for (const u of normalized) {
    if (u.location === 'bench' && u.benchIndex >= 0 && u.benchIndex < BENCH_CAPACITY && !usedBench.has(u.benchIndex)) {
      usedBench.add(u.benchIndex);
    }
  }
  for (const u of normalized) {
    if (u.location === 'bench' && (u.benchIndex < 0 || u.benchIndex >= BENCH_CAPACITY || !usedBench.has(u.benchIndex))) {
      for (let i = 0; i < BENCH_CAPACITY; i++) {
        if (!usedBench.has(i)) {
          u.benchIndex = i;
          usedBench.add(i);
          break;
        }
      }
    }
  }

  return {
    ok: true,
    units: normalized,
    gold: gold - hero.cost,
    mergedStar: mergeAttempt.highestMergedStar,
    mergedUnitUids: mergeAttempt.mergedUnitUids,
    boughtUid,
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

export function previewUnitCombatStats(
  unit: { heroId: HeroId; star: StarLevel },
  factions: Record<FactionId, number>,
  roles: Record<RoleId, number>,
  buffs: TeamPermanentBuffs
): { maxHp: number; atk: number; shield: number; range: number } {
  const def = HERO_BY_ID[unit.heroId];
  const hpStarMult = unit.star === 1 ? 1 : unit.star === 2 ? 1.75 : 3.0;
  const atkStarMult = unit.star === 1 ? 1 : unit.star === 2 ? 1.65 : 2.75;

  let hpMult = 1 + buffs.hpPct;
  let atkMult = 1 + buffs.atkPct;
  let shield = buffs.flatShield;

  const factionCount = factions[def.faction] ?? 0;
  const roleCount = roles[def.role] ?? 0;

  if (def.faction === 'rim_rimba') {
    if (factionCount >= 3) hpMult += 0.32;
    else if (factionCount >= 2) hpMult += 0.18;
  }
  if (def.faction === 'bara_senja') {
    if (factionCount >= 3) atkMult += 0.3;
    else if (factionCount >= 2) atkMult += 0.18;
  }
  if (def.faction === 'karang_batu') {
    if (factionCount >= 3) shield += 260;
    else if (factionCount >= 2) shield += 120;
  }

  if (def.role === 'bruiser') {
    if (roleCount >= 3) hpMult += 0.25;
    else if (roleCount >= 2) hpMult += 0.15;
  }
  if (def.role === 'defender' && roleCount >= 3) {
    shield += 100;
  }
  if (def.role === 'marksman' && roleCount >= 2) {
    atkMult += 0.2;
  }
  if (def.role === 'mage' && roleCount >= 2) {
    atkMult += 0.2;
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
  buffs: TeamPermanentBuffs
): BattleUnit[] {
  const { factions, roles } = getActiveCountsForUnits(units);

  return units.map((u) => {
    const def = HERO_BY_ID[u.heroId];
    const stats = previewUnitCombatStats(u, factions, roles, buffs);
    const windTier = factions.bayu_angin ?? 0;
    const speedReduction =
      def.faction === 'bayu_angin' && windTier >= 2 ? 1 : 0;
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
      ticksUntilAction: Math.floor(Math.random() * 2),
      attackCount: 0,
      firstStrikeUsed: false,
      bruiserStacks: 0,
      bleedTicks: 0,
      bleedDamage: 0,
      isHitFlash: false,
      lastActionTick: -1,
      activeFactions: factions,
      activeRoles: roles,
    };
  });
}

export function generateBotArmy(
  round: number,
  botIndex: number
): Array<{ uid: string; heroId: HeroId; star: StarLevel; row: number; col: number }> {
  const count = Math.min(6, 2 + Math.floor((round + 1) / 2));
  const preferredFactions: FactionId[] = [
    'rim_rimba',
    'bara_senja',
    'bayu_angin',
    'karang_batu',
    'taring_liar',
    'embunnusa',
  ];
  const primaryFaction = preferredFactions[(botIndex + round) % preferredFactions.length];
  const primaryHeroes = HERO_ROSTER.filter((h) => h.faction === primaryFaction);
  const otherHeroes = HERO_ROSTER.filter((h) => h.faction !== primaryFaction);

  const meleeSlots: Array<[number, number]> = [
    [1, 2],
    [1, 1],
    [1, 3],
    [1, 0],
    [1, 4],
    [0, 2],
  ];
  const rangedSlots: Array<[number, number]> = [
    [0, 1],
    [0, 3],
    [0, 0],
    [0, 4],
    [0, 2],
    [1, 2],
  ];

  const occupied = new Set<string>();
  const army: Array<{ uid: string; heroId: HeroId; star: StarLevel; row: number; col: number }> = [];

  for (let i = 0; i < count; i++) {
    const pool = i < 3 ? primaryHeroes : otherHeroes;
    const def = pool[(i + round) % pool.length];
    const preferredPositions = def.range <= 1 ? meleeSlots : rangedSlots;
    let chosenPos: [number, number] = [0, 0];
    for (const pos of [...preferredPositions, ...meleeSlots, ...rangedSlots]) {
      const key = `${pos[0]},${pos[1]}`;
      if (!occupied.has(key)) {
        occupied.add(key);
        chosenPos = pos;
        break;
      }
    }

    let star: StarLevel = 1;
    if (round >= 6 && i === 0) {
      star = 3;
    } else if (round >= 3 && i < Math.floor(round / 2)) {
      star = 2;
    }

    army.push({
      uid: createUnitUid('bot'),
      heroId: def.id,
      star,
      row: chosenPos[0],
      col: chosenPos[1],
    });
  }

  return army;
}

// ==========================================
// 5x5 Auto-Battle Tick Simulation Engine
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

  const defHero = HERO_BY_ID[defender.heroId];
  const defRoleCount = defender.activeRoles.defender ?? 0;
  const windCount = defender.activeFactions.bayu_angin ?? 0;

  // Bayu Angin 3/3: 20% dodge
  if (defHero.faction === 'bayu_angin' && windCount >= 3 && Math.random() < 0.2) {
    appendPopup(popups, defender.row, defender.col, 'DODGE', 'dodge');
    return 0;
  }

  let dmg = rawDamage;

  // Defender Role damage reduction
  if (defRoleCount >= 3) {
    dmg *= 0.7;
  } else if (defRoleCount >= 2 && defHero.role === 'defender') {
    dmg *= 0.85;
  }

  // Bruiser Role stack ATK on hit
  const bruiserCount = defender.activeRoles.bruiser ?? 0;
  if (defHero.role === 'bruiser' && bruiserCount >= 2) {
    const maxStacks = bruiserCount >= 3 ? 6 : 4;
    if (defender.bruiserStacks < maxStacks) {
      defender.bruiserStacks += 1;
      defender.atk +=
        bruiserCount >= 3 ? Math.max(4, Math.round(defender.atk * 0.1)) : 5;
    }
  }

  const finalDmg = Math.max(4, Math.round(dmg));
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

  // Karang Batu 3/3: 25% melee damage reflection
  if (
    options.isMelee &&
    options.attacker &&
    options.attacker.currentHp > 0 &&
    defHero.faction === 'karang_batu' &&
    (defender.activeFactions.karang_batu ?? 0) >= 3
  ) {
    const reflectDmg = Math.max(4, Math.round(finalDmg * 0.25));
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
  const logs: string[] = [];
  const sfxEvents: MiniChessSfxKind[] = [];

  // 1. Periodic start-of-tick effects ONLY for alive units
  for (const unit of units) {
    if (unit.currentHp <= 0) continue;
    const def = HERO_BY_ID[unit.heroId];

    // Rim Rimba 3/3: +4% Max HP/tick regen
    if (def.faction === 'rim_rimba' && (unit.activeFactions.rim_rimba ?? 0) >= 3) {
      if (unit.currentHp < unit.maxHp) {
        const healAmt = Math.max(6, Math.round(unit.maxHp * 0.04));
        unit.currentHp = Math.min(unit.maxHp, unit.currentHp + healAmt);
        appendPopup(popups, unit.row, unit.col, `+${healAmt}`, 'heal');
      }
    }

    // Taring Liar 3/3: Bleed ticks
    if (unit.bleedTicks > 0 && unit.currentHp > 0) {
      unit.bleedTicks -= 1;
      const bleedDmg = Math.max(4, unit.bleedDamage);
      unit.currentHp = Math.max(0, unit.currentHp - bleedDmg);
      unit.isHitFlash = true;
      appendPopup(popups, unit.row, unit.col, `-${bleedDmg}`, 'damage');
      if (unit.currentHp <= 0) {
        sfxEvents.push('ko');
        logs.push(
          lang === 'en'
            ? `${def.name} fell to Bleed.`
            : `${def.name} tumbang akibat Bleed.`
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
    return { units, popups, logs, sfxEvents, winner: earlyWinner };
  }

  // 2. Unit movement & combat actions
  for (const actor of units) {
    if (actor.currentHp <= 0) continue;

    const enemies = units.filter((u) => u.team !== actor.team && u.currentHp > 0);
    if (enemies.length === 0) break;

    const actorDef = HERO_BY_ID[actor.heroId];
    const marksmanCount = actor.activeRoles.marksman ?? 0;

    // Target selection: Marksman 3/3 focuses lowest-HP enemy; otherwise nearest enemy
    let target = enemies[0];
    if (actorDef.role === 'marksman' && marksmanCount >= 3) {
      target = [...enemies].sort((a, b) => a.currentHp - b.currentHp)[0];
    } else {
      target = [...enemies].sort(
        (a, b) => chebyshevDist(actor, a) - chebyshevDist(actor, b)
      )[0];
    }

    const dist = chebyshevDist(actor, target);

    if (dist > actor.range) {
      // Move 1 step closer to target onto an unoccupied tile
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
      if (actor.ticksUntilAction > 0) {
        actor.ticksUntilAction -= 1;
      }
      continue;
    }

    // In attack range
    if (actor.ticksUntilAction > 0) {
      actor.ticksUntilAction -= 1;
      continue;
    }

    const performSingleHit = (damageScale: number) => {
      if (actor.currentHp <= 0 || target.currentHp <= 0) return;

      actor.attackCount += 1;
      actor.lastActionTick = tickIndex;

      let dmg = actor.atk * damageScale;
      let isCrit = false;

      // Bara Senja 3/3: First strike +50% burst
      if (
        actorDef.faction === 'bara_senja' &&
        (actor.activeFactions.bara_senja ?? 0) >= 3 &&
        !actor.firstStrikeUsed
      ) {
        actor.firstStrikeUsed = true;
        dmg *= 1.5;
        isCrit = true;
      }

      // Marksman 3/3: +35% focus dmg vs lowest HP + bypass shield
      const bypassShield =
        actorDef.role === 'marksman' && marksmanCount >= 3;
      if (bypassShield) {
        dmg *= 1.35;
      }

      // Taring Liar crit chance
      const taringCount = actor.activeFactions.taring_liar ?? 0;
      const critChance =
        actorDef.faction === 'taring_liar'
          ? taringCount >= 3
            ? 0.3
            : taringCount >= 2
              ? 0.2
              : 0.08
          : 0.08;
      if (Math.random() < critChance) {
        dmg *= 1.55;
        isCrit = true;
        // Taring Liar 3/3: Crit triggers 2-tick bleed
        if (actorDef.faction === 'taring_liar' && taringCount >= 3) {
          target.bleedTicks = 2;
          target.bleedDamage = Math.max(6, Math.round(actor.atk * 0.22));
        }
      }

      sfxEvents.push(isCrit ? 'crit' : 'attack');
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
        isCrit ? 'crit' : 'damage'
      );

      // Embunnusa: Lifesteal + 3/3 overheal -> Shield
      const embunCount = actor.activeFactions.embunnusa ?? 0;
      if (
        actorDef.faction === 'embunnusa' &&
        embunCount >= 2 &&
        dealt > 0 &&
        actor.currentHp > 0
      ) {
        const healAmt = Math.max(
          4,
          Math.round(dealt * (embunCount >= 3 ? 0.25 : 0.18))
        );
        const missing = actor.maxHp - actor.currentHp;
        const actualHeal = Math.min(missing, healAmt);
        const overheal = healAmt - actualHeal;
        actor.currentHp += actualHeal;
        if (actualHeal > 0) {
          appendPopup(popups, actor.row, actor.col, `+${actualHeal}`, 'heal');
        }
        if (embunCount >= 3 && overheal > 0) {
          const maxRoundShield = Math.round(actor.maxHp * 0.45);
          actor.shield = Math.min(maxRoundShield, actor.shield + overheal);
          appendPopup(popups, actor.row, actor.col, `+${overheal} 🛡`, 'shield');
        }
      }

      // Mage 3/3: Arcane AoE explosion every 3rd attack
      const mageCount = actor.activeRoles.mage ?? 0;
      if (
        actorDef.role === 'mage' &&
        mageCount >= 3 &&
        actor.attackCount % 3 === 0
      ) {
        const splashDmg = Math.max(12, Math.round(actor.atk * 0.45));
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
        logs.push(
          lang === 'en'
            ? `${actorDef.name} triggered Arcane Blast!`
            : `${actorDef.name} memicu Ledakan Arcane!`
        );
      }
    };

    performSingleHit(1);

    // Swordsman: Double Strike chance (15% at 2/3, 35% at 3/3)
    const swordsmanCount = actor.activeRoles.swordsman ?? 0;
    if (
      actor.currentHp > 0 &&
      target.currentHp > 0 &&
      actorDef.role === 'swordsman' &&
      swordsmanCount >= 2
    ) {
      const doubleChance = swordsmanCount >= 3 ? 0.35 : 0.15;
      if (Math.random() < doubleChance) {
        performSingleHit(0.75);
      }
    }

    // Bayu Angin 3/3 occasional quick follow-up recovery
    const windTier = actor.activeFactions.bayu_angin ?? 0;
    const bonusReady =
      actorDef.faction === 'bayu_angin' && windTier >= 3 && Math.random() < 0.28
        ? 1
        : 0;
    actor.ticksUntilAction = Math.max(0, actor.attackCooldownTicks - 1 - bonusReady);
  }

  return {
    units,
    popups,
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
