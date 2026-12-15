import type {
  BattlePetSnapshot,
  BattlePetSpecies,
  PetBattleActionType,
  PetBattleLastAction,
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

export function isWildMonsterSpecies(species: BattlePetSpecies): boolean {
  return (
    species === 'wolf' ||
    species === 'scorpion' ||
    species === 'bat' ||
    species === 'croc' ||
    species === 'gorilla' ||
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
