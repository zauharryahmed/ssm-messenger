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
let bgmInterval: number | null = null;
let bgmStep = 0;

export function createUnitUid(prefix = 'mc'): string {
  uidSeq += 1;
  return `${prefix}_${Date.now().toString(36)}_${uidSeq}_${Math.random()
    .toString(36)
    .slice(2, 6)}`;
}

// ==========================================
// Web Audio API Synthesized SFX & BGM Loop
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

export function startMiniChessBgm(enabled: boolean, isBattlePhase: boolean): void {
  stopMiniChessBgm();
  if (!enabled) return;

  try {
    const ctx = getOrCreateAudioContext();
    if (!ctx) return;
    if (ctx.state === 'suspended') {
      void ctx.resume().catch(() => {});
    }

    // Gentle strategic fantasy looping arpeggios
    // Prep = calm chords (tempo ~1400ms); Battle = energetic rhythm (tempo ~750ms)
    const intervalMs = isBattlePhase ? 750 : 1400;
    const chordNotes = isBattlePhase
      ? [220, 261.63, 329.63, 392, 440, 523.25, 440, 329.63]
      : [196, 246.94, 293.66, 349.23, 392, 329.63, 293.66, 246.94];

    bgmStep = 0;
    bgmInterval = window.setInterval(() => {
      try {
        const c = getOrCreateAudioContext();
        if (!c || c.state !== 'running') return;
        const freq = chordNotes[bgmStep % chordNotes.length];
        bgmStep += 1;

        const osc = c.createOscillator();
        const gain = c.createGain();
        osc.type = isBattlePhase ? 'triangle' : 'sine';
        osc.frequency.setValueAtTime(freq, c.currentTime);

        const peak = isBattlePhase ? 0.024 : 0.018;
        gain.gain.setValueAtTime(0.0001, c.currentTime);
        gain.gain.exponentialRampToValueAtTime(peak, c.currentTime + 0.04);
        gain.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + (isBattlePhase ? 0.55 : 0.95));

        osc.connect(gain);
        gain.connect(c.destination);
        osc.start(c.currentTime);
        osc.stop(c.currentTime + 1.05);
      } catch {
        // Ignore loop tick errors
      }
    }, intervalMs);
  } catch {
    // Ignore BGM start errors
  }
}

export function stopMiniChessBgm(): void {
  if (bgmInterval !== null) {
    window.clearInterval(bgmInterval);
    bgmInterval = null;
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
      count,
      maxCount: 3,
      tier,
      colorHex: def.colorHex,
      activeText: lang === 'en' ? def.bonus3DescEn : def.bonus3Desc,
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
      count,
      maxCount: 3,
      tier,
      colorHex: def.colorHex,
      activeText: lang === 'en' ? def.bonus3DescEn : def.bonus3Desc,
    });
  });

  return entries;
}

// ==========================================
// Unit Stat Preview & Team Combat Factory
// ==========================================

export interface TeamPermanentBuffs {
  hpPct: number;
  atkPct: number;
  flatShield: number;
}

export function previewUnitCombatStats(
  heroId: HeroId,
  star: StarLevel,
  buffs: TeamPermanentBuffs
): { maxHp: number; atk: number } {
  const def = HERO_BY_ID[heroId];
  const starMultiplier = star === 3 ? 3.0 : star === 2 ? 1.8 : 1.0;
  const rawHp = Math.round(def.baseHp * starMultiplier * (1 + buffs.hpPct));
  const rawAtk = Math.round(def.baseAtk * starMultiplier * (1 + buffs.atkPct));
  return { maxHp: rawHp, atk: rawAtk };
}

export function createBattleUnitsFromTeam(
  teamUnits: Array<{ uid: string; heroId: HeroId; star: StarLevel; row: number; col: number }>,
  team: UnitTeam,
  buffs: TeamPermanentBuffs
): BattleUnit[] {
  const squadDetails = teamUnits.map((u) => ({ heroId: u.heroId }));
  const { factions: activeFactions, roles: activeRoles } = getActiveCountsForUnits(squadDetails);

  return teamUnits.map((u) => {
    const def = HERO_BY_ID[u.heroId];
    const stats = previewUnitCombatStats(u.heroId, u.star, buffs);
    const maxHp = stats.maxHp;
    const atk = stats.atk;

    // Karang Batu synergy shield bonus (2/3: +120, 3/3: +260)
    const karangTier = activeFactions.karang_batu ?? 0;
    const synergyShield = karangTier >= 3 ? 260 : karangTier >= 2 ? 120 : 0;
    const totalShield = synergyShield + buffs.flatShield;

    // Rim Rimba Max HP synergy bonus
    const rimTier = activeFactions.rim_rimba ?? 0;
    const rimHpBonus = rimTier >= 3 ? 0.32 : rimTier >= 2 ? 0.18 : 0;
    const finalHp = Math.round(maxHp * (1 + rimHpBonus));

    return {
      uid: u.uid,
      heroId: u.heroId,
      team,
      star: u.star,
      row: u.row,
      col: u.col,
      maxHp: finalHp,
      currentHp: finalHp,
      shield: totalShield,
      atk,
      range: def.range,
      attackCooldownTicks: def.attackCooldownTicks,
      ticksUntilAction: 1,
      attackCount: 0,
      firstStrikeUsed: false,
      bruiserStacks: 0,
      bleedTicks: 0,
      bleedDamage: 0,
      isHitFlash: false,
      lastActionTick: 0,
      activeFactions,
      activeRoles,
    };
  });
}

// ==========================================
// Bot Army Generators
// ==========================================

export function generateBotArmy(
  round: number,
  botIndex: number
): Array<{ uid: string; heroId: HeroId; star: StarLevel; row: number; col: number }> {
  const army: Array<{ uid: string; heroId: HeroId; star: StarLevel; row: number; col: number }> = [];
  const rosterPool = [...HERO_ROSTER];
  // Seed pseudo-random roster selection per round and bot
  const count = Math.min(6, Math.max(2, 2 + Math.floor(round / 2)));

  for (let i = 0; i < count; i++) {
    const hero = rosterPool[(round * 3 + botIndex * 5 + i * 7) % rosterPool.length];
    const star: StarLevel = round >= 5 && i === 0 ? 2 : 1;
    const row = i < 3 ? 0 : 1;
    const col = i % BOARD_SIZE;
    army.push({
      uid: `bot_u_${botIndex}_${round}_${i}`,
      heroId: hero.id,
      star,
      row,
      col,
    });
  }
  return army;
}

export function tryBuyHeroFromShop(params: {
  ownedUnits: OwnedUnit[];
  heroId: HeroId;
  gold: number;
}): {
  ok: boolean;
  reason?: 'no_gold' | 'bench_full';
  units: OwnedUnit[];
  gold: number;
  boughtUid: string | null;
  mergedStar?: StarLevel;
  mergedUnitUids: string[];
} {
  const { ownedUnits, heroId, gold } = params;
  const cost = HERO_BY_ID[heroId].cost;
  if (gold < cost) {
    return { ok: false, reason: 'no_gold', units: ownedUnits, gold, boughtUid: null, mergedUnitUids: [] };
  }

  const benchUnits = ownedUnits.filter((u) => u.location === 'bench');
  if (benchUnits.length >= BENCH_CAPACITY) {
    return { ok: false, reason: 'bench_full', units: ownedUnits, gold, boughtUid: null, mergedUnitUids: [] };
  }

  // Find first free bench index (0..3)
  const occupiedBenchIndices = new Set(benchUnits.map((u) => u.benchIndex));
  let freeBenchIdx = -1;
  for (let i = 0; i < BENCH_CAPACITY; i++) {
    if (!occupiedBenchIndices.has(i)) {
      freeBenchIdx = i;
      break;
    }
  }

  const newUnitUid = createUnitUid('bought');
  const newUnit: OwnedUnit = {
    uid: newUnitUid,
    heroId,
    star: 1,
    location: 'bench',
    row: -1,
    col: -1,
    benchIndex: freeBenchIdx,
  };

  const nextUnits = [...ownedUnits, newUnit];
  const nextGold = gold - cost;

  // Check auto-merge (3 units of same heroId and star level -> 1 unit of star + 1)
  const sameHeroUnits = nextUnits.filter((u) => u.heroId === heroId && u.star === 1);
  if (sameHeroUnits.length >= 3) {
    const [u1, u2, u3] = sameHeroUnits;
    const mergedUids = [u1.uid, u2.uid, u3.uid];
    const filtered = nextUnits.filter((u) => !mergedUids.includes(u.uid));

    // Place upgraded unit in u1's location/benchIndex
    const upgradedUnit: OwnedUnit = {
      uid: createUnitUid('merged'),
      heroId,
      star: 2,
      location: u1.location,
      row: u1.row,
      col: u1.col,
      benchIndex: u1.benchIndex,
    };
    return {
      ok: true,
      units: [...filtered, upgradedUnit],
      gold: nextGold,
      boughtUid: null,
      mergedStar: 2,
      mergedUnitUids: mergedUids,
    };
  }

  // Check 3x Star 2 merge -> Star 3
  const sameHeroStar2 = nextUnits.filter((u) => u.heroId === heroId && u.star === 2);
  if (sameHeroStar2.length >= 3) {
    const [u1, u2, u3] = sameHeroStar2;
    const mergedUids = [u1.uid, u2.uid, u3.uid];
    const filtered = nextUnits.filter((u) => !mergedUids.includes(u.uid));
    const upgradedUnit: OwnedUnit = {
      uid: createUnitUid('merged3'),
      heroId,
      star: 3,
      location: u1.location,
      row: u1.row,
      col: u1.col,
      benchIndex: u1.benchIndex,
    };
    return {
      ok: true,
      units: [...filtered, upgradedUnit],
      gold: nextGold,
      boughtUid: null,
      mergedStar: 3,
      mergedUnitUids: mergedUids,
    };
  }

  return {
    ok: true,
    units: nextUnits,
    gold: nextGold,
    boughtUid: newUnitUid,
    mergedUnitUids: [],
  };
}

export function findFreeBenchIndex(ownedUnits: OwnedUnit[]): number {
  const benchUnits = ownedUnits.filter((u) => u.location === 'bench');
  if (benchUnits.length >= BENCH_CAPACITY) return -1;
  const occupied = new Set(benchUnits.map((u) => u.benchIndex));
  for (let i = 0; i < BENCH_CAPACITY; i++) {
    if (!occupied.has(i)) return i;
  }
  return -1;
}

// ==========================================
// Tactical Combat Tick Engine
// ==========================================

function chebyshevDist(a: { row: number; col: number }, b: { row: number; col: number }): number {
  return Math.max(Math.abs(a.row - b.row), Math.abs(a.col - b.col));
}

export function stepBattleTick(
  units: BattleUnit[],
  tickNumber: number,
  lang: 'id' | 'en' = 'id'
): BattleTickOutcome {
  const popups: FloatingCombatPopup[] = [];
  const logs: string[] = [];
  const sfxEvents: MiniChessSfxKind[] = [];

  const appendPopup = (
    list: FloatingCombatPopup[],
    row: number,
    col: number,
    text: string,
    tone: 'damage' | 'crit' | 'heal' | 'shield' | 'dodge' | 'arcane'
  ) => {
    list.push({
      id: `pop_${tickNumber}_${Math.random().toString(36).slice(2, 6)}`,
      row,
      col,
      text,
      tone,
      createdAt: Date.now(),
    });
  };

  const checkWinner = (): UnitTeam | null => {
    const alivePlayer = units.some((u) => u.team === 'player' && u.currentHp > 0);
    const aliveBot = units.some((u) => u.team === 'bot' && u.currentHp > 0);
    if (alivePlayer && !aliveBot) return 'player';
    if (!alivePlayer && aliveBot) return 'bot';
    if (!alivePlayer && !aliveBot) return 'bot'; // tie breaker favors defense/bot
    return null;
  };

  // Bleed tick processing at start of round turn
  for (const u of units) {
    if (u.currentHp > 0 && u.bleedTicks > 0) {
      u.bleedTicks -= 1;
      const bDmg = u.bleedDamage;
      u.currentHp = Math.max(0, u.currentHp - bDmg);
      appendPopup(popups, u.row, u.col, `-${bDmg} 🩸`, 'damage');
    }
  }

  // Sort units for action order (lowest ticksUntilAction first)
  const activeUnits = units
    .filter((u) => u.currentHp > 0)
    .sort((a, b) => a.ticksUntilAction - b.ticksUntilAction);

  if (activeUnits.length === 0) {
    return { units, popups, logs, sfxEvents, winner: checkWinner() };
  }

  const actor = activeUnits[0];
  actor.ticksUntilAction += actor.attackCooldownTicks;

  const enemies = units.filter((u) => u.team !== actor.team && u.currentHp > 0);
  if (enemies.length === 0) {
    return { units, popups, logs, sfxEvents, winner: checkWinner() };
  }

  // Find target in range (Marksman 3/3 prioritizes lowest HP target)
  const marksmanTier = actor.activeRoles.marksman ?? 0;
  const actorDef = HERO_BY_ID[actor.heroId];

  let target: BattleUnit | null = null;
  const inRangeEnemies = enemies.filter((e) => chebyshevDist(actor, e) <= actor.range);

  if (inRangeEnemies.length > 0) {
    if (actorDef.role === 'marksman' && marksmanTier >= 3) {
      inRangeEnemies.sort((a, b) => a.currentHp - b.currentHp);
    } else {
      inRangeEnemies.sort((a, b) => chebyshevDist(actor, a) - chebyshevDist(actor, b));
    }
    target = inRangeEnemies[0];
  } else {
    // Move 1 step towards closest enemy
    enemies.sort((a, b) => chebyshevDist(actor, a) - chebyshevDist(actor, b));
    const nearest = enemies[0];
    const rDiff = Math.sign(nearest.row - actor.row);
    const cDiff = Math.sign(nearest.col - actor.col);
    const nextR = Math.min(4, Math.max(0, actor.row + rDiff));
    const nextC = Math.min(4, Math.max(0, actor.col + cDiff));

    const occupied = units.some((u) => u.currentHp > 0 && u.row === nextR && u.col === nextC);
    if (!occupied) {
      actor.row = nextR;
      actor.col = nextC;
    }
  }

  const targetDefFactionMatch = (u: BattleUnit, fid: FactionId) =>
    HERO_BY_ID[u.heroId].faction === fid;

  if (target && chebyshevDist(actor, target) <= actor.range) {
    actor.attackCount += 1;

    // Check Bayu Angin 3/3 evasion (20% dodge chance)
    const targetWindTier = target.activeFactions.bayu_angin ?? 0;
    if (targetDefFactionMatch(target, 'bayu_angin') && targetWindTier >= 3 && Math.random() < 0.20) {
      appendPopup(popups, target.row, target.col, 'DODGE', 'dodge');
      return { units, popups, logs, sfxEvents, winner: checkWinner() };
    }

    const applyDamageToUnit = (
      t: BattleUnit,
      rawDmg: number,
      opts: { isMelee: boolean },
      popList: FloatingCombatPopup[],
      sfxList: MiniChessSfxKind[],
      popupTone: 'damage' | 'crit' | 'arcane' = 'damage'
    ) => {
      let finalDmg = rawDmg;
      const isPiercing = actorDef.role === 'marksman' && marksmanTier >= 3;
      if (t.shield > 0 && !isPiercing) {
        if (t.shield >= finalDmg) {
          t.shield -= finalDmg;
          appendPopup(popList, t.row, t.col, `-${finalDmg} 🛡`, 'shield');
          return;
        } else {
          finalDmg -= t.shield;
          t.shield = 0;
        }
      }

      // Defender role damage reduction (2/3: -15%, 3/3: -30% team-wide)
      const defDefenderTier = t.activeRoles.defender ?? 0;
      if (defDefenderTier >= 3) {
        finalDmg = Math.round(finalDmg * 0.70);
      } else if (defDefenderTier >= 2 && HERO_BY_ID[t.heroId].role === 'defender') {
        finalDmg = Math.round(finalDmg * 0.85);
      }

      t.currentHp = Math.max(0, t.currentHp - finalDmg);
      t.isHitFlash = true;
      t.lastActionTick = tickNumber;

      appendPopup(popList, t.row, t.col, `-${finalDmg}`, popupTone);
      sfxList.push(popupTone === 'crit' ? 'crit' : 'attack');

      if (t.currentHp === 0) {
        sfxList.push('ko');
      }

      // Karang Batu 3/3 melee reflect (25% DMG)
      const karangTier = t.activeFactions.karang_batu ?? 0;
      if (opts.isMelee && karangTier >= 3 && actor.currentHp > 0) {
        const reflectDmg = Math.max(4, Math.round(finalDmg * 0.25));
        actor.currentHp = Math.max(0, actor.currentHp - reflectDmg);
        appendPopup(popList, actor.row, actor.col, `-${reflectDmg} ↩`, 'shield');
      }

      // Bruiser role stack when hit (+HP & +ATK)
      if (HERO_BY_ID[t.heroId].role === 'bruiser') {
        t.bruiserStacks += 1;
        const bruiserTier = t.activeRoles.bruiser ?? 0;
        const hpBoost = bruiserTier >= 3 ? 24 : 14;
        t.maxHp += hpBoost;
        t.currentHp = Math.min(t.maxHp, t.currentHp + hpBoost);
        t.atk = Math.round(t.atk * (bruiserTier >= 3 ? 1.04 : 1.02));
      }
    };

    const performSingleHit = (dmgMultiplier: number) => {
      if (!target || target.currentHp <= 0 || actor.currentHp <= 0) return;

      // Taring Liar crit calculation (2/3: +20% crit, 3/3: +30% crit + 2-tick bleed)
      const taringTier = actor.activeFactions.taring_liar ?? 0;
      const critChance = taringTier >= 3 ? 0.38 : taringTier >= 2 ? 0.28 : 0.08;
      const isCrit = Math.random() < critChance;

      let hitDmg = Math.round(actor.atk * dmgMultiplier);
      if (isCrit) {
        hitDmg = Math.round(hitDmg * 1.65);
      }

      // Bara Senja 3/3 first strike burst damage (+50%)
      const baraTier = actor.activeFactions.bara_senja ?? 0;
      if (actorDef.faction === 'bara_senja' && baraTier >= 3 && !actor.firstStrikeUsed) {
        actor.firstStrikeUsed = true;
        hitDmg = Math.round(hitDmg * 1.50);
      }

      const isMelee = actor.range <= 1;
      applyDamageToUnit(
        target,
        hitDmg,
        { isMelee },
        popups,
        sfxEvents,
        isCrit ? 'crit' : 'damage'
      );

      // Taring Liar 3/3 Bleed infliction
      if (isCrit && taringTier >= 3 && target.currentHp > 0) {
        target.bleedTicks = 2;
        target.bleedDamage = Math.max(8, Math.round(hitDmg * 0.20));
      }

      // Embunnusa lifesteal (2/3: +18%, 3/3: +25% + overheal to shield)
      const embunCount = actor.activeFactions.embunnusa ?? 0;
      if (embunCount >= 2 && actor.currentHp > 0) {
        const lifestealPct = embunCount >= 3 ? 0.25 : 0.18;
        const healAmt = Math.round(hitDmg * lifestealPct);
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
