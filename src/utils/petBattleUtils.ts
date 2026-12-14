import type {
  BattlePetSnapshot,
  BattlePetSpecies,
  PetBattleActionType,
  PetBattleLastAction,
  UserPet,
} from '../types/chat';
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
  };
}

const WILD_MONSTER_NAMES: readonly string[] = [
  'Serigala Bayangan',
  'Monster Rimba',
  'Naga Gelap',
  'Golem Malam',
];

export function createWildMonster(playerLevel: number): BattlePetSnapshot {
  const level = Math.max(1, Math.floor(playerLevel));
  const name =
    WILD_MONSTER_NAMES[Math.floor(Math.random() * WILD_MONSTER_NAMES.length)];
  const maxHp = 100 + level * 20;
  const baseAtk = 15 + level * 4;

  return {
    name,
    species: 'monster',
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

export function getSpecialMoveInfo(species: BattlePetSpecies): SpecialMoveMeta {
  switch (species) {
    case 'cat':
      return { name: 'Cakar Kilat', emoji: '⚡' };
    case 'dog':
      return { name: 'Gonggongan Sonik', emoji: '🔊' };
    case 'chick':
      return { name: 'Angin Topan', emoji: '🌪️' };
    case 'dragon':
      return { name: 'Semburan Api', emoji: '🔥' };
    default:
      return { name: 'Cakar Bayangan', emoji: '🌑' };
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
  } = params;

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
        moveName: 'Bertahan & Pulih',
        seq,
      },
      logText: `${attacker.name} memasang perisai 🛡️ & memulihkan +${actualHeal} HP!`,
      attackerWon: false,
    };
  }

  if (action === 'special') {
    const move = getSpecialMoveInfo(attacker.species);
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
        ? `${attacker.name} memakai ${move.name} ${move.emoji}! Perisai ${defender.name} menahan separuh serangan (-${damage} HP).`
        : `${attacker.name} melancarkan ${move.name} ${move.emoji} ke ${defender.name} (-${damage} HP)!`,
      attackerWon: nextDefenderHp <= 0,
    };
  }

  // Standard Attack: ±10% variance + 12% Critical Hit (1.5x)
  const variance = 0.9 + Math.random() * 0.2;
  const isCritical = Math.random() < 0.12;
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
      moveName: 'Serang Biasa',
      seq,
    },
    logText: `${attacker.name} menyerang ${defender.name}${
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
