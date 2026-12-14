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

export const PET_DECAY_INTERVAL_MS = 3 * 60 * 1000; // 1% every 3 minutes = 5% per 15 minutes

export function applyPetDecay(
  pet: UserPet,
  now: number = Date.now()
): { pet: UserPet; changed: boolean } {
  const safeNow = Math.floor(now);
  const elapsedMs = Math.max(0, safeNow - pet.lastUpdated);
  const decay = Math.floor(elapsedMs / PET_DECAY_INTERVAL_MS);

  if (decay <= 0) {
    return { pet, changed: false };
  }

  const nextHunger = pet.hunger <= 10 ? pet.hunger : Math.max(10, pet.hunger - decay);
  const nextHappiness =
    pet.happiness <= 10 ? pet.happiness : Math.max(10, pet.happiness - decay);
  const changed = nextHunger !== pet.hunger || nextHappiness !== pet.happiness;

  if (!changed) {
    return { pet, changed: false };
  }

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

export function getRequiredXpForLevel(level: number): number {
  const safeLevel = Number.isFinite(level) ? Math.max(1, Math.floor(level)) : 1;
  return safeLevel * 250;
}

export function applyPetXpAndCoins(
  pet: UserPet,
  xpGain: number,
  coinsDelta: number,
  now: number = Date.now()
): { pet: UserPet; leveledUp: boolean } {
  let nextLevel = clampInt(pet.level, 1, 999);
  let nextXp = Math.max(0, Math.floor(pet.xp)) + Math.max(0, Math.floor(xpGain));
  let leveledUp = false;

  while (nextLevel < 999) {
    const requiredXp = getRequiredXpForLevel(nextLevel);
    if (nextXp < requiredXp) break;
    nextXp -= requiredXp;
    nextLevel += 1;
    leveledUp = true;
  }

  return {
    pet: {
      ...pet,
      level: nextLevel,
      xp: nextXp,
      coins: Math.max(0, pet.coins + Math.round(coinsDelta)),
      lastUpdated: Math.floor(now),
    },
    leveledUp,
  };
}

export interface PetEvolutionStage {
  tier: 1 | 2 | 3;
  emoji: string;
  stageTitle: string;
}

export function getPetEvolutionStage(species: PetSpecies, level: number): PetEvolutionStage {
  const tier: 1 | 2 | 3 = level <= 2 ? 1 : level <= 4 ? 2 : 3;

  if (species === 'chick') {
    if (tier === 1) return { tier, emoji: '🐣', stageTitle: 'Bayi Anak Ayam' };
    if (tier === 2) return { tier, emoji: '🐤', stageTitle: 'Ayam Remaja' };
    return { tier, emoji: '🦅', stageTitle: 'Elang Bermahkota' };
  }

  if (species === 'cat') {
    if (tier === 1) return { tier, emoji: '🐱', stageTitle: 'Bayi Kucing' };
    if (tier === 2) return { tier, emoji: '😺', stageTitle: 'Kucing Remaja' };
    return { tier, emoji: '🦁', stageTitle: 'Kucing Raja' };
  }

  if (species === 'dog') {
    if (tier === 1) return { tier, emoji: '🐶', stageTitle: 'Bayi Anjing' };
    if (tier === 2) return { tier, emoji: '🐕', stageTitle: 'Anjing Remaja' };
    return { tier, emoji: '🐺', stageTitle: 'Anjing Pengawal' };
  }

  // dragon
  if (tier === 1) return { tier, emoji: '🦎', stageTitle: 'Bayi Naga' };
  if (tier === 2) return { tier, emoji: '🐲', stageTitle: 'Naga Remaja' };
  return { tier, emoji: '🐉', stageTitle: 'Naga Legenda' };
}

export type PetTimeOfDay = 'morning' | 'day' | 'sunset' | 'night';

export interface PetTimeOfDayInfo {
  id: PetTimeOfDay;
  label: string;
  badgeText: string;
}

export function getPetTimeOfDayInfo(date: Date = new Date()): PetTimeOfDayInfo {
  const hour = date.getHours();
  if (hour >= 5 && hour <= 10) {
    return { id: 'morning', label: 'Pagi', badgeText: '☀️ Pagi' };
  }
  if (hour >= 11 && hour <= 14) {
    return { id: 'day', label: 'Siang', badgeText: '🌤️ Siang' };
  }
  if (hour >= 15 && hour <= 17) {
    return { id: 'sunset', label: 'Sore', badgeText: '🌅 Sore' };
  }
  return { id: 'night', label: 'Malam', badgeText: '🌙 Malam' };
}

export type PetSceneId = 'indoor' | 'yard' | 'picnic';

export const PET_SCENE_STORAGE_KEY = 'ssm_pet_scene';

export const PET_SCENE_OPTIONS: readonly {
  id: PetSceneId;
  shortLabel: string;
  fullLabel: string;
  emoji: string;
}[] = [
  { id: 'indoor', shortLabel: 'Rumah', fullLabel: 'Dalam Rumah', emoji: '🏠' },
  { id: 'yard', shortLabel: 'Halaman', fullLabel: 'Halaman Rumah', emoji: '🌳' },
  { id: 'picnic', shortLabel: 'Pantai', fullLabel: 'Taman Piknik / Pantai', emoji: '🏖️' },
];

export function loadSavedPetScene(): PetSceneId {
  if (typeof window === 'undefined') return 'indoor';
  try {
    const raw = window.localStorage.getItem(PET_SCENE_STORAGE_KEY);
    if (raw === 'indoor' || raw === 'yard' || raw === 'picnic') {
      return raw;
    }
  } catch {
    // Ignore storage errors
  }
  return 'indoor';
}

export function savePetScene(scene: PetSceneId): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(PET_SCENE_STORAGE_KEY, scene);
  } catch {
    // Ignore storage errors
  }
}
