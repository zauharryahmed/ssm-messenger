import type {
  BattlePetSnapshot,
  BattlePetSpecies,
  BossMonsterSpecies,
  PetAccessoryId,
  PetBattleActionType,
  PetBattleLastAction,
  PetCompanion,
  UserPet,
  WildMonsterSpecies,
} from '../types/chat';
import type { AppLanguage } from '../i18n/translations';
import { applyPetDecay, createDefaultPet, normalizePet } from './petUtils';

export function buildBattlePetSnapshot(
  rawPet: Partial<UserPet> | null | undefined,
  now: number = Date.now()
): BattlePetSnapshot {
  const normalized = rawPet ? normalizePet(rawPet, now) : createDefaultPet(now);
  const current = applyPetDecay(normalized, now).pet;
  const maxHp = 100 + current.level * 20;
  const baseAtk = 15 + current.level * 4;
  const isFitBonus = current.hunger >= 70 && current.happiness >= 70;
  const effectiveAtk = isFitBonus ? Math.round(baseAtk * 1.15) : baseAtk;

  return {
    name: current.name,
    species: current.species,
    level: current.level,
    hunger: current.hunger,
    happiness: current.happiness,
    maxHp,
    baseAtk,
    isFitBonus,
    effectiveAtk,
    critBuffPct: current.critBuff ?? 0,
  };
}

export interface WildMonsterMeta {
  species: WildMonsterSpecies;
  name: string;
  nameEn: string;
  emoji: string;
  specialName: string;
  specialNameEn: string;
  specialEmoji: string;
}

export const WILD_MONSTER_ROSTER: readonly WildMonsterMeta[] = [
  {
    species: 'wolf',
    name: 'Serigala Rimba',
    nameEn: 'Forest Wolf',
    emoji: '🐺',
    specialName: 'Taring Angin',
    specialNameEn: 'Wind Fang',
    specialEmoji: '💨',
  },
  {
    species: 'scorpion',
    name: 'Kalajengking Gurun',
    nameEn: 'Desert Scorpion',
    emoji: '🦂',
    specialName: 'Sengatan Racun',
    specialNameEn: 'Venom Sting',
    specialEmoji: '☠️',
  },
  {
    species: 'bat',
    name: 'Kelelawar Gua',
    nameEn: 'Cave Bat',
    emoji: '🦇',
    specialName: 'Gelombang Malam',
    specialNameEn: 'Night Wave',
    specialEmoji: '🌙',
  },
  {
    species: 'croc',
    name: 'Buaya Rawa',
    nameEn: 'Swamp Croc',
    emoji: '🐊',
    specialName: 'Rahang Lumpur',
    specialNameEn: 'Mud Jaws',
    specialEmoji: '🌊',
  },
  {
    species: 'gorilla',
    name: 'Gorilla Batu',
    nameEn: 'Stone Gorilla',
    emoji: '🦍',
    specialName: 'Hantaman Gempa',
    specialNameEn: 'Quake Slam',
    specialEmoji: '🪨',
  },
];

export function isWildMonsterSpecies(
  species: BattlePetSpecies
): species is BossMonsterSpecies | 'monster' {
  return (
    species === 'wolf' ||
    species === 'scorpion' ||
    species === 'bat' ||
    species === 'croc' ||
    species === 'gorilla' ||
    species === 'kraken' ||
    species === 'wyvern' ||
    species === 'monster'
  );
}

export function getWildMonsterDisplayName(
  species: BattlePetSpecies,
  fallbackName: string,
  lang: AppLanguage = 'id'
): string {
  const meta = WILD_MONSTER_ROSTER.find((m) => m.species === species);
  if (!meta) return fallbackName;
  return `${meta.emoji} ${lang === 'en' ? meta.nameEn : meta.name}`;
}

export function createWildMonster(
  playerLevel: number,
  playerMaxHp?: number,
  excludeSpecies?: BattlePetSpecies | null,
  lang: AppLanguage = 'id'
): BattlePetSnapshot {
  const level = Math.max(1, Math.floor(playerLevel));
  const pool = excludeSpecies
    ? WILD_MONSTER_ROSTER.filter((m) => m.species !== excludeSpecies)
    : WILD_MONSTER_ROSTER;
  const candidates = pool.length > 0 ? pool : WILD_MONSTER_ROSTER;
  const chosen = candidates[Math.floor(Math.random() * candidates.length)];

  const referencePlayerMaxHp =
    typeof playerMaxHp === 'number' && Number.isFinite(playerMaxHp) && playerMaxHp > 0
      ? playerMaxHp
      : 100 + level * 20;
  // Wild monster always has +10% higher Max HP than the player's pet
  const maxHp = Math.round(referencePlayerMaxHp * 1.1);
  const baseAtk = 15 + level * 4;
  const displayName = lang === 'en' ? chosen.nameEn : chosen.name;

  return {
    name: `${chosen.emoji} ${displayName}`,
    species: chosen.species,
    level,
    hunger: 80,
    happiness: 80,
    maxHp,
    baseAtk,
    isFitBonus: false,
    effectiveAtk: baseAtk,
  };
}

export interface SpecialMoveMeta {
  name: string;
  emoji: string;
}

export function getSpecialMoveInfo(
  species: BattlePetSpecies,
  lang: AppLanguage = 'id'
): SpecialMoveMeta {
  const isEn = lang === 'en';
  switch (species) {
    case 'cat':
      return { name: isEn ? 'Lightning Claw' : 'Cakar Kilat', emoji: '⚡' };
    case 'dog':
      return { name: isEn ? 'Sonic Bark' : 'Gonggongan Sonik', emoji: '🔊' };
    case 'chick':
      return { name: isEn ? 'Tempest Wind' : 'Angin Topan', emoji: '🌪️' };
    case 'dragon':
      return { name: isEn ? 'Fire Breath' : 'Semburan Api', emoji: '🔥' };
    case 'fox':
      return { name: isEn ? 'Ember Dash' : 'Tarian Bara', emoji: '🦊' };
    case 'panda':
      return { name: isEn ? 'Bamboo Palm' : 'Tapak Bambu', emoji: '🎋' };
    case 'owl':
      return { name: isEn ? 'Astral Gust' : 'Hembusan Bintang', emoji: '✨' };
    case 'bunny':
      return { name: isEn ? 'Moon Hop' : 'Lompatan Bulan', emoji: '🌙' };
    case 'penguin':
      return { name: isEn ? 'Glacier Slide' : 'Seluncur Es', emoji: '❄️' };
    case 'koala':
      return { name: isEn ? 'Eucalyptus Slam' : 'Hantaman Daun', emoji: '🌿' };
    case 'lion':
      return { name: isEn ? 'Solar Roar' : 'Auman Surya', emoji: '☀️' };
    case 'unicorn':
      return { name: isEn ? 'Rainbow Horn' : 'Tanduk Pelangi', emoji: '🌈' };
    case 'turtle':
      return { name: isEn ? 'Tidal Shell' : 'Cangkang Ombak', emoji: '🌊' };
    case 'phoenix':
      return { name: isEn ? 'Solar Flare' : 'Ledakan Surya', emoji: '☄️' };
    case 'wolf':
      return { name: isEn ? 'Wind Fang' : 'Taring Angin', emoji: '💨' };
    case 'scorpion':
      return { name: isEn ? 'Venom Sting' : 'Sengatan Racun', emoji: '☠️' };
    case 'bat':
      return { name: isEn ? 'Night Wave' : 'Gelombang Malam', emoji: '🌙' };
    case 'croc':
      return { name: isEn ? 'Mud Jaws' : 'Rahang Lumpur', emoji: '🌊' };
    case 'gorilla':
      return { name: isEn ? 'Quake Slam' : 'Hantaman Gempa', emoji: '🪨' };
    default:
      return { name: isEn ? 'Shadow Claw' : 'Cakar Bayangan', emoji: '🌑' };
  }
}

export interface TurnResolutionParams {
  attacker: BattlePetSnapshot;
  defender: BattlePetSnapshot;
  attackerHp: number;
  defenderHp: number;
  attackerCooldown: number;
  defenderDefending: boolean;
  action: PetBattleActionType;
  actorUid: string;
  actorSide: 'left' | 'right';
  seq: number;
  lang?: AppLanguage;
}

export interface TurnResolutionResult {
  nextAttackerHp: number;
  nextDefenderHp: number;
  nextAttackerCooldown: number;
  nextAttackerDefending: boolean;
  nextDefenderDefending: boolean;
  lastAction: PetBattleLastAction;
  logText: string;
  attackerWon: boolean;
}

export function resolveBattleTurn(
  params: TurnResolutionParams
): TurnResolutionResult {
  const {
    attacker,
    defender,
    attackerHp,
    defenderHp,
    attackerCooldown,
    defenderDefending,
    action,
    actorUid,
    actorSide,
    seq,
    lang = 'id',
  } = params;
  const isEn = lang === 'en';
  const attackerDisplayName = isWildMonsterSpecies(attacker.species)
    ? getWildMonsterDisplayName(attacker.species, attacker.name, lang)
    : attacker.name;
  const defenderDisplayName = isWildMonsterSpecies(defender.species)
    ? getWildMonsterDisplayName(defender.species, defender.name, lang)
    : defender.name;

  if (action === 'defend') {
    const healAmount = Math.max(1, Math.round(attacker.maxHp * 0.15));
    const nextAttackerHp = Math.min(attacker.maxHp, attackerHp + healAmount);
    const actualHeal = nextAttackerHp - attackerHp;
    const nextCooldown = Math.max(0, attackerCooldown - 1);

    return {
      nextAttackerHp,
      nextDefenderHp: defenderHp,
      nextAttackerCooldown: nextCooldown,
      nextAttackerDefending: true,
      nextDefenderDefending: defenderDefending,
      lastAction: {
        actorUid,
        actorSide,
        type: 'defend',
        species: attacker.species,
        damage: 0,
        heal: actualHeal,
        isCritical: false,
        wasBlocked: false,
        moveName: isEn ? 'Defend & Heal' : 'Bertahan & Pulih',
        seq,
      },
      logText: isEn
        ? `${attackerDisplayName} raised a shield 🛡️ & healed +${actualHeal} HP!`
        : `${attackerDisplayName} memasang perisai 🛡️ & memulihkan +${actualHeal} HP!`,
      attackerWon: false,
    };
  }

  if (action === 'special') {
    const move = getSpecialMoveInfo(attacker.species, lang);
    let rawDamage = attacker.effectiveAtk * 1.6;
    if (defenderDefending) {
      rawDamage *= 0.5;
    }
    const damage = Math.max(1, Math.round(rawDamage));
    const nextDefenderHp = Math.max(0, defenderHp - damage);

    return {
      nextAttackerHp: attackerHp,
      nextDefenderHp,
      nextAttackerCooldown: 2,
      nextAttackerDefending: false,
      nextDefenderDefending: false,
      lastAction: {
        actorUid,
        actorSide,
        type: 'special',
        species: attacker.species,
        damage,
        heal: 0,
        isCritical: false,
        wasBlocked: defenderDefending,
        moveName: `${move.name} ${move.emoji}`,
        seq,
      },
      logText: defenderDefending
        ? isEn
          ? `${attackerDisplayName} used ${move.name} ${move.emoji}! ${defenderDisplayName}'s shield blocked half the hit (-${damage} HP).`
          : `${attackerDisplayName} memakai ${move.name} ${move.emoji}! Perisai ${defenderDisplayName} menahan separuh serangan (-${damage} HP).`
        : isEn
          ? `${attackerDisplayName} unleashed ${move.name} ${move.emoji} on ${defenderDisplayName} (-${damage} HP)!`
          : `${attackerDisplayName} melancarkan ${move.name} ${move.emoji} ke ${defenderDisplayName} (-${damage} HP)!`,
      attackerWon: nextDefenderHp <= 0,
    };
  }

  // Standard Attack: ±10% variance + 12% base Critical Hit (+ training buff) (1.5x)
  const variance = 0.9 + Math.random() * 0.2;
  const critChance = 0.12 + (attacker.critBuffPct ?? 0) / 100;
  const isCritical = Math.random() < critChance;
  let rawDamage = attacker.effectiveAtk * variance * (isCritical ? 1.5 : 1);
  if (defenderDefending) {
    rawDamage *= 0.5;
  }
  const damage = Math.max(1, Math.round(rawDamage));
  const nextDefenderHp = Math.max(0, defenderHp - damage);
  const nextCooldown = Math.max(0, attackerCooldown - 1);

  return {
    nextAttackerHp: attackerHp,
    nextDefenderHp,
    nextAttackerCooldown: nextCooldown,
    nextAttackerDefending: false,
    nextDefenderDefending: false,
    lastAction: {
      actorUid,
      actorSide,
      type: 'attack',
      species: attacker.species,
      damage,
      heal: 0,
      isCritical,
      wasBlocked: defenderDefending,
      moveName: isEn ? 'Standard Attack' : 'Serang Biasa',
      seq,
    },
    logText: isEn
      ? `${attackerDisplayName} attacked ${defenderDisplayName}${
          isCritical ? ' (CRITICAL!)' : ''
        }${defenderDefending ? ' through shield' : ''} (-${damage} HP)!`
      : `${attackerDisplayName} menyerang ${defenderDisplayName}${
          isCritical ? ' (CRITICAL!)' : ''
        }${defenderDefending ? ' meski ditahan perisai' : ''} (-${damage} HP)!`,
    attackerWon: nextDefenderHp <= 0,
  };
}

export function chooseMonsterBotAction(params: {
  botHp: number;
  botMaxHp: number;
  botCooldown: number;
  playerCooldown: number;
}): PetBattleActionType {
  const { botHp, botMaxHp, botCooldown, playerCooldown } = params;
  const hpRatio = botMaxHp > 0 ? botHp / botMaxHp : 1;

  if (hpRatio < 0.35 && Math.random() < 0.68) {
    return 'defend';
  }
  if (playerCooldown === 0 && hpRatio < 0.78 && Math.random() < 0.52) {
    return 'defend';
  }
  if (botCooldown === 0 && Math.random() < 0.65) {
    return 'special';
  }
  return 'attack';
}

// --- Team Battle (2–3 Pets) Action Queue Engine ---

export interface TeamBattleUnit {
  id: string;
  side: 'ally' | 'enemy';
  slotIndex: number;
  name: string;
  species: BattlePetSpecies;
  level: number;
  maxHp: number;
  hp: number;
  effectiveAtk: number;
  critBuffPct: number;
  cooldown: number;
  defending: boolean;
  isFitBonus: boolean;
  equippedAccessory?: PetAccessoryId | null;
}

export interface TeamQueuedAction {
  actorId: string;
  action: PetBattleActionType;
  targetId?: string;
}

export interface TeamRoundExecutionStep {
  actorId: string;
  actorSide: 'ally' | 'enemy';
  targetId: string | null;
  action: PetBattleActionType;
  damage: number;
  heal: number;
  isCritical: boolean;
  wasBlocked: boolean;
  redirected: boolean;
  skippedDead: boolean;
  moveName: string;
  logText: string;
  alliesSnapshot: TeamBattleUnit[];
  enemiesSnapshot: TeamBattleUnit[];
  winner: 'ally' | 'enemy' | null;
}

export function buildTeamBattleUnits(
  petState: UserPet,
  selectedPetIds: string[],
  now: number = Date.now()
): TeamBattleUnit[] {
  const normalized = applyPetDecay(normalizePet(petState, now), now).pet;
  const roster = normalized.pets ?? [];
  const chosen: PetCompanion[] = [];

  for (const id of selectedPetIds) {
    const found = roster.find((p) => p.id === id);
    if (found && !chosen.some((c) => c.id === found.id)) {
      chosen.push(found);
    }
    if (chosen.length >= 3) break;
  }

  return chosen.map((p, idx) => {
    const isMain = p.id === normalized.activePetId;
    const maxHp = 100 + p.level * 20;
    const baseAtk = 15 + p.level * 4;
    const isFitBonus = p.hunger >= 70 && p.happiness >= 70;
    const effectiveAtk = isFitBonus ? Math.round(baseAtk * 1.15) : baseAtk;
    return {
      id: p.id,
      side: 'ally',
      slotIndex: idx,
      name: p.name,
      species: p.species,
      level: p.level,
      maxHp,
      hp: maxHp,
      effectiveAtk,
      critBuffPct: isMain ? normalized.critBuff ?? 0 : 0,
      cooldown: 0,
      defending: false,
      isFitBonus,
      equippedAccessory: p.equippedAccessory ?? null,
    };
  });
}

export function createTeamWildMonsters(
  allies: TeamBattleUnit[],
  lang: AppLanguage = 'id'
): TeamBattleUnit[] {
  const count = Math.min(3, Math.max(2, allies.length));
  const avgLevel =
    allies.length > 0
      ? Math.max(
          1,
          Math.round(allies.reduce((sum, u) => sum + u.level, 0) / allies.length)
        )
      : 1;
  const shuffled = [...WILD_MONSTER_ROSTER].sort(() => Math.random() - 0.5);

  return Array.from({ length: count }).map((_, idx) => {
    const meta = shuffled[idx % shuffled.length];
    const refAllyHp = allies[idx]?.maxHp ?? 100 + avgLevel * 20;
    // Slight boss-squad HP balance so 2v2 / 3v3 is tactical and rewarding
    const maxHp = Math.round(refAllyHp * 1.05);
    const effectiveAtk = Math.round((14 + avgLevel * 4) * 0.96);
    const displayName = lang === 'en' ? meta.nameEn : meta.name;
    return {
      id: `enemy_${idx}_${meta.species}`,
      side: 'enemy',
      slotIndex: idx,
      name: `${meta.emoji} ${displayName}`,
      species: meta.species,
      level: avgLevel,
      maxHp,
      hp: maxHp,
      effectiveAtk,
      critBuffPct: 0,
      cooldown: 0,
      defending: false,
      isFitBonus: false,
      equippedAccessory: null,
    };
  });
}

export function generateEnemyTeamPlans(
  enemies: TeamBattleUnit[],
  allies: TeamBattleUnit[]
): Record<string, TeamQueuedAction> {
  const livingAllies = allies.filter((a) => a.hp > 0);
  const plans: Record<string, TeamQueuedAction> = {};
  if (livingAllies.length === 0) return plans;

  // Prefer lower-HP ally slightly, with randomness so all slots can be targeted
  const sortedTargets = [...livingAllies].sort((a, b) => a.hp - b.hp);

  for (const enemy of enemies) {
    if (enemy.hp <= 0) continue;
    const hpRatio = enemy.maxHp > 0 ? enemy.hp / enemy.maxHp : 1;
    let action: PetBattleActionType = 'attack';
    if (hpRatio < 0.35 && Math.random() < 0.55) {
      action = 'defend';
    } else if (enemy.cooldown === 0 && Math.random() < 0.48) {
      action = 'special';
    }
    const targetPool = Math.random() < 0.55 ? sortedTargets[0] : livingAllies[Math.floor(Math.random() * livingAllies.length)];
    plans[enemy.id] = {
      actorId: enemy.id,
      action,
      targetId: action === 'defend' ? undefined : targetPool?.id ?? livingAllies[0].id,
    };
  }

  return plans;
}

export function buildTeamRoundExecutionQueue(params: {
  allies: TeamBattleUnit[];
  enemies: TeamBattleUnit[];
  allyPlans: Record<string, TeamQueuedAction>;
  enemyPlans: Record<string, TeamQueuedAction>;
  lang?: AppLanguage;
}): TeamRoundExecutionStep[] {
  const { allyPlans, enemyPlans, lang = 'id' } = params;
  const isEn = lang === 'en';

  const nextAllies: TeamBattleUnit[] = params.allies.map((u) => ({
    ...u,
    defending: false,
  }));
  const nextEnemies: TeamBattleUnit[] = params.enemies.map((u) => ({
    ...u,
    defending: false,
  }));

  const cloneUnits = (arr: TeamBattleUnit[]): TeamBattleUnit[] =>
    arr.map((u) => ({ ...u }));

  const findUnit = (id: string): TeamBattleUnit | undefined =>
    nextAllies.find((u) => u.id === id) ?? nextEnemies.find((u) => u.id === id);

  // Ordered Queue Rule:
  // Priority 1: All Defend actions (Allies then Enemies) execute first so shields mitigate incoming hits this round.
  // Priority 2: Offensive moves (Attack & Special) interleave Ally #1 -> Enemy #1 -> Ally #2 -> Enemy #2 -> Ally #3 -> Enemy #3.
  const defendQueue: TeamQueuedAction[] = [];
  for (const a of nextAllies) {
    if (a.hp > 0 && allyPlans[a.id]?.action === 'defend') {
      defendQueue.push(allyPlans[a.id]);
    }
  }
  for (const e of nextEnemies) {
    if (e.hp > 0 && enemyPlans[e.id]?.action === 'defend') {
      defendQueue.push(enemyPlans[e.id]);
    }
  }

  const offenseQueue: TeamQueuedAction[] = [];
  const maxSlots = Math.max(nextAllies.length, nextEnemies.length);
  for (let i = 0; i < maxSlots; i += 1) {
    const a = nextAllies[i];
    if (a && a.hp > 0) {
      const plan = allyPlans[a.id];
      if (plan && plan.action !== 'defend') {
        offenseQueue.push(plan);
      }
    }
    const e = nextEnemies[i];
    if (e && e.hp > 0) {
      const plan = enemyPlans[e.id];
      if (plan && plan.action !== 'defend') {
        offenseQueue.push(plan);
      }
    }
  }

  const fullQueue = [...defendQueue, ...offenseQueue];
  const steps: TeamRoundExecutionStep[] = [];

  for (const queued of fullQueue) {
    const actor = findUnit(queued.actorId);
    if (!actor || actor.hp <= 0) {
      // Actor fainted earlier during this round's execution queue
      if (actor) {
        steps.push({
          actorId: actor.id,
          actorSide: actor.side,
          targetId: null,
          action: queued.action,
          damage: 0,
          heal: 0,
          isCritical: false,
          wasBlocked: false,
          redirected: false,
          skippedDead: true,
          moveName: 'KO',
          logText: isEn
            ? `💀 ${actor.name} fainted before acting!`
            : `💀 ${actor.name} tumbang sebelum sempat beraksi!`,
          alliesSnapshot: cloneUnits(nextAllies),
          enemiesSnapshot: cloneUnits(nextEnemies),
          winner: null,
        });
      }
      continue;
    }

    const opponents = actor.side === 'ally' ? nextEnemies : nextAllies;
    const livingOpponents = opponents.filter((o) => o.hp > 0);
    if (livingOpponents.length === 0) break;

    if (queued.action === 'defend') {
      const healAmount = Math.max(1, Math.round(actor.maxHp * 0.15));
      const beforeHp = actor.hp;
      actor.hp = Math.min(actor.maxHp, actor.hp + healAmount);
      const actualHeal = actor.hp - beforeHp;
      actor.defending = true;
      actor.cooldown = Math.max(0, actor.cooldown - 1);

      steps.push({
        actorId: actor.id,
        actorSide: actor.side,
        targetId: null,
        action: 'defend',
        damage: 0,
        heal: actualHeal,
        isCritical: false,
        wasBlocked: false,
        redirected: false,
        skippedDead: false,
        moveName: isEn ? 'Defend & Heal' : 'Bertahan & Pulih',
        logText: isEn
          ? `🛡️ ${actor.name} raised a round shield (-50% DMG) & healed +${actualHeal} HP!`
          : `🛡️ ${actor.name} memasang perisai ronde (-50% DMG) & pulih +${actualHeal} HP!`,
        alliesSnapshot: cloneUnits(nextAllies),
        enemiesSnapshot: cloneUnits(nextEnemies),
        winner: null,
      });
      continue;
    }

    const intendedTarget = queued.targetId
      ? opponents.find((o) => o.id === queued.targetId && o.hp > 0)
      : undefined;
    const target = intendedTarget ?? livingOpponents[0];
    const redirected = Boolean(queued.targetId && (!intendedTarget || intendedTarget.id !== target.id));

    const effectiveAction: PetBattleActionType =
      queued.action === 'special' && actor.cooldown === 0 ? 'special' : 'attack';

    let damage = 0;
    let isCritical = false;
    const wasBlocked = target.defending;
    let moveName = isEn ? 'Strike' : 'Serang';

    if (effectiveAction === 'special') {
      const move = getSpecialMoveInfo(actor.species, lang);
      moveName = `${move.name} ${move.emoji}`;
      let raw = actor.effectiveAtk * 1.6;
      if (wasBlocked) raw *= 0.5;
      damage = Math.max(1, Math.round(raw));
      actor.cooldown = 2;
    } else {
      const variance = 0.9 + Math.random() * 0.2;
      const critChance = 0.12 + actor.critBuffPct / 100;
      isCritical = Math.random() < critChance;
      let raw = actor.effectiveAtk * variance * (isCritical ? 1.5 : 1);
      if (wasBlocked) raw *= 0.5;
      damage = Math.max(1, Math.round(raw));
      actor.cooldown = Math.max(0, actor.cooldown - 1);
    }

    target.hp = Math.max(0, target.hp - damage);

    const anyAllyAlive = nextAllies.some((u) => u.hp > 0);
    const anyEnemyAlive = nextEnemies.some((u) => u.hp > 0);
    const winner: 'ally' | 'enemy' | null = !anyEnemyAlive
      ? 'ally'
      : !anyAllyAlive
        ? 'enemy'
        : null;

    const logText =
      effectiveAction === 'special'
        ? isEn
          ? `${actor.name} used ${moveName} on ${target.name}${wasBlocked ? ' (shielded)' : ''} (-${damage} HP)!`
          : `${actor.name} memakai ${moveName} ke ${target.name}${wasBlocked ? ' (ditahan perisai)' : ''} (-${damage} HP)!`
        : isEn
          ? `${actor.name} attacked ${target.name}${isCritical ? ' (CRIT!)' : ''}${wasBlocked ? ' (shielded)' : ''} (-${damage} HP)!`
          : `${actor.name} menyerang ${target.name}${isCritical ? ' (CRIT!)' : ''}${wasBlocked ? ' (ditahan perisai)' : ''} (-${damage} HP)!`;

    steps.push({
      actorId: actor.id,
      actorSide: actor.side,
      targetId: target.id,
      action: effectiveAction,
      damage,
      heal: 0,
      isCritical,
      wasBlocked,
      redirected,
      skippedDead: false,
      moveName,
      logText,
      alliesSnapshot: cloneUnits(nextAllies),
      enemiesSnapshot: cloneUnits(nextEnemies),
      winner,
    });

    if (winner !== null) break;
  }

  return steps;
}
