import type { PetSpecies, UserPet } from '../types/chat';

export const PET_SPECIES_OPTIONS: readonly {
  id: PetSpecies;
  label: string;
  baseEmoji: string;
}[] = [
  { id: 'cat', label: 'Kucing', baseEmoji: '🐱' },
  { id: 'dog', label: 'Anjing', baseEmoji: '🐶' },
  { id: 'chick', label: 'Ayam / Elang', baseEmoji: '🐣' },
  { id: 'dragon', label: 'Naga', baseEmoji: '🐲' },
];

export function createDefaultPet(now: number = Date.now()): UserPet {
  return {
    name: 'Mochi',
    species: 'cat',
    level: 1,
    xp: 0,
    hunger: 80,
    happiness: 80,
    coins: 50,
    lastUpdated: Math.floor(now),
  };
}

export function clampInt(val: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, Math.round(val)));
}

export function normalizePet(raw: Partial<UserPet> | null | undefined, now: number = Date.now()): UserPet {
  const def = createDefaultPet(now);
  if (!raw || typeof raw !== 'object') return def;

  const validSpecies: PetSpecies =
    raw.species === 'cat' ||
    raw.species === 'dog' ||
    raw.species === 'chick' ||
    raw.species === 'dragon'
      ? raw.species
      : def.species;

  const cleanName =
    typeof raw.name === 'string' && raw.name.trim().length > 0
      ? raw.name.trim().slice(0, 30)
      : def.name;

  return {
    name: cleanName,
    species: validSpecies,
    level: typeof raw.level === 'number' && Number.isFinite(raw.level) ? clampInt(raw.level, 1, 999) : 1,
    xp: typeof raw.xp === 'number' && Number.isFinite(raw.xp) ? Math.max(0, Math.floor(raw.xp)) : 0,
    hunger: typeof raw.hunger === 'number' && Number.isFinite(raw.hunger) ? clampInt(raw.hunger, 0, 100) : def.hunger,
    happiness: typeof raw.happiness === 'number' && Number.isFinite(raw.happiness) ? clampInt(raw.happiness, 0, 100) : def.happiness,
    coins: typeof raw.coins === 'number' && Number.isFinite(raw.coins) ? Math.max(0, Math.floor(raw.coins)) : def.coins,
    lastUpdated:
      typeof raw.lastUpdated === 'number' && Number.isFinite(raw.lastUpdated)
        ? Math.floor(raw.lastUpdated)
        : Math.floor(now),
  };
}

export function applyPetDecay(
  pet: UserPet,
  now: number = Date.now()
): { pet: UserPet; changed: boolean } {
  const safeNow = Math.floor(now);
  const elapsedMs = Math.max(0, safeNow - pet.lastUpdated);
  const elapsedHours = elapsedMs / (1000 * 60 * 60);
  const decay = Math.floor(elapsedHours * 2);

  if (decay <= 0) {
    return { pet, changed: false };
  }

  const nextHunger = pet.hunger <= 10 ? pet.hunger : Math.max(10, pet.hunger - decay);
  const nextHappiness =
    pet.happiness <= 10 ? pet.happiness : Math.max(10, pet.happiness - decay);

  return {
    pet: {
      ...pet,
      hunger: nextHunger,
      happiness: nextHappiness,
      lastUpdated: safeNow,
    },
    changed: true,
  };
}

export function applyPetXpAndCoins(
  pet: UserPet,
  xpGain: number,
  coinsDelta: number,
  now: number = Date.now()
): { pet: UserPet; leveledUp: boolean } {
  const totalXp = (pet.level - 1) * 100 + pet.xp + Math.max(0, Math.floor(xpGain));
  const nextLevel = Math.floor(totalXp / 100) + 1;
  const nextXp = totalXp % 100;

  return {
    pet: {
      ...pet,
      level: nextLevel,
      xp: nextXp,
      coins: Math.max(0, pet.coins + Math.round(coinsDelta)),
      lastUpdated: Math.floor(now),
    },
    leveledUp: nextLevel > pet.level,
  };
}

export interface PetEvolutionStage {
  emoji: string;
  stageTitle: string;
}

export function getPetEvolutionStage(species: PetSpecies, level: number): PetEvolutionStage {
  if (species === 'chick') {
    if (level <= 2) return { emoji: '🥚', stageTitle: 'Telur Misterius' };
    if (level <= 4) return { emoji: '🐣', stageTitle: 'Anak Ayam' };
    return { emoji: '🦅', stageTitle: 'Elang Keren' };
  }

  if (species === 'cat') {
    if (level <= 2) return { emoji: '🐱', stageTitle: 'Kucing Mungil' };
    if (level <= 4) return { emoji: '😺', stageTitle: 'Kucing Lincah' };
    return { emoji: '🦁', stageTitle: 'Singa Raja' };
  }

  if (species === 'dog') {
    if (level <= 2) return { emoji: '🐶', stageTitle: 'Anak Anjing' };
    if (level <= 4) return { emoji: '🐕', stageTitle: 'Anjing Setia' };
    return { emoji: '🐺', stageTitle: 'Serigala Tangguh' };
  }

  // dragon
  if (level <= 2) return { emoji: '🦎', stageTitle: 'Naga Mini' };
  if (level <= 4) return { emoji: '🐲', stageTitle: 'Naga Muda' };
  return { emoji: '🐉', stageTitle: 'Naga Legenda' };
}
