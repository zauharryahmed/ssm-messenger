import type { PetAccessoryId, PetSpecies, UserPet } from '../types/chat';
import type { AppLanguage } from '../i18n/translations';

export const PET_SPECIES_OPTIONS: readonly {
  id: PetSpecies;
  label: string;
  labelEn: string;
  baseEmoji: string;
}[] = [
  { id: 'cat', label: 'Kucing', labelEn: 'Cat', baseEmoji: '🐱' },
  { id: 'dog', label: 'Anjing', labelEn: 'Dog', baseEmoji: '🐶' },
  { id: 'chick', label: 'Ayam / Elang', labelEn: 'Chick / Eagle', baseEmoji: '🐣' },
  { id: 'dragon', label: 'Naga', labelEn: 'Dragon', baseEmoji: '🐲' },
];

export interface PetAccessoryOption {
  id: PetAccessoryId;
  name: string;
  nameEn: string;
  emoji: string;
  price: number;
  description: string;
  descriptionEn: string;
}

export const PET_ACCESSORY_OPTIONS: readonly PetAccessoryOption[] = [
  {
    id: 'bow_red',
    name: 'Pita Merah',
    nameEn: 'Red Bow',
    emoji: '🎀',
    price: 100,
    description: 'Pita manis di atas kepala pet.',
    descriptionEn: 'Cute ribbon bow on top of your pet’s head.',
  },
  {
    id: 'cowboy_hat',
    name: 'Topi Koboi',
    nameEn: 'Cowboy Hat',
    emoji: '🤠',
    price: 140,
    description: 'Topi koboi cokelat bergaya petualang.',
    descriptionEn: 'Adventurous brown cowboy hat.',
  },
  {
    id: 'sunglasses',
    name: 'Kacamata Hitam',
    nameEn: 'Sunglasses',
    emoji: '😎',
    price: 180,
    description: 'Kacamata hitam keren biar makin kece.',
    descriptionEn: 'Cool dark shades for extra style.',
  },
  {
    id: 'hero_scarf',
    name: 'Syal Pahlawan',
    nameEn: 'Hero Scarf',
    emoji: '🧣',
    price: 220,
    description: 'Syal merah berkibar di leher pet.',
    descriptionEn: 'Flowing red scarf around your pet’s neck.',
  },
  {
    id: 'headset',
    name: 'Headset Gamer',
    nameEn: 'Gamer Headset',
    emoji: '🎧',
    price: 280,
    description: 'Headset neon siap menemani latihan.',
    descriptionEn: 'Neon headset ready for training sessions.',
  },
  {
    id: 'royal_crown',
    name: 'Mahkota Raja',
    nameEn: 'Royal Crown',
    emoji: '👑',
    price: 500,
    description: 'Mahkota emas berkilau penuh wibawa.',
    descriptionEn: 'Shining golden crown fit for royalty.',
  },
];

const VALID_ACCESSORY_IDS = new Set<PetAccessoryId>(
  PET_ACCESSORY_OPTIONS.map((item) => item.id)
);

export function isValidPetAccessoryId(val: unknown): val is PetAccessoryId {
  return typeof val === 'string' && VALID_ACCESSORY_IDS.has(val as PetAccessoryId);
}

export const DAILY_MONSTER_LIMIT = 5;
export const DAILY_TRAINING_LIMIT = 3;
export const TRAINING_COOLDOWN_MS = 15 * 60 * 1000;
export const EXPEDITION_DURATION_MS = 30 * 60 * 1000;

export type DailyMissionId = 'feed' | 'play' | 'train' | 'monster';
export type DailyMissionClaimKey = DailyMissionId | 'bonus';

export interface DailyMissionDef {
  id: DailyMissionId;
  title: string;
  titleEn: string;
  target: number;
  xpReward: number;
  coinReward: number;
}

export const DAILY_MISSIONS: readonly DailyMissionDef[] = [
  {
    id: 'feed',
    title: 'Beri makan pet 2x hari ini',
    titleEn: 'Feed your pet 2x today',
    target: 2,
    xpReward: 15,
    coinReward: 10,
  },
  {
    id: 'play',
    title: 'Elus / main dengan pet 2x hari ini',
    titleEn: 'Pet / play with your pet 2x today',
    target: 2,
    xpReward: 15,
    coinReward: 10,
  },
  {
    id: 'train',
    title: 'Selesaikan 1x Latihan Pet',
    titleEn: 'Complete 1x Pet Training',
    target: 1,
    xpReward: 15,
    coinReward: 10,
  },
  {
    id: 'monster',
    title: 'Menang 1x Lawan Monster Liar',
    titleEn: 'Win 1x vs Wild Monster',
    target: 1,
    xpReward: 20,
    coinReward: 15,
  },
];

export const DAILY_MISSION_BONUS_XP = 30;

export function getTodayLocalDateStr(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getWibDateAndHour(now: number = Date.now()): { dateStr: string; hour: number } {
  const wibDate = new Date(now + 7 * 60 * 60 * 1000);
  const year = wibDate.getUTCFullYear();
  const month = String(wibDate.getUTCMonth() + 1).padStart(2, '0');
  const day = String(wibDate.getUTCDate()).padStart(2, '0');
  const hour = wibDate.getUTCHours();
  return {
    dateStr: `${year}-${month}-${day}`,
    hour,
  };
}

export type ExpeditionSession = 'morning' | 'afternoon' | 'closed';

export function getExpeditionSession(hourWib: number): ExpeditionSession {
  if (hourWib >= 5 && hourWib <= 14) return 'morning';
  if (hourWib >= 15 && hourWib <= 23) return 'afternoon';
  return 'closed';
}

export function formatCountdownMmSs(remainingMs: number): string {
  const totalSec = Math.max(0, Math.ceil(remainingMs / 1000));
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function getEffectiveDailyMonsterCount(
  pet: Pick<UserPet, 'dailyMonsterCount' | 'dailyMonsterDate'>,
  todayStr: string = getTodayLocalDateStr()
): number {
  if (pet.dailyMonsterDate !== todayStr) return 0;
  const raw = pet.dailyMonsterCount ?? 0;
  if (!Number.isFinite(raw)) return 0;
  return clampInt(raw, 0, DAILY_MONSTER_LIMIT);
}

export function createDefaultPet(now: number = Date.now()): UserPet {
  const todayStr = getTodayLocalDateStr(new Date(now));
  const wibTodayStr = getWibDateAndHour(now).dateStr;
  return {
    name: 'Mochi',
    species: 'cat',
    level: 1,
    xp: 0,
    hunger: 80,
    happiness: 80,
    coins: 50,
    lastUpdated: Math.floor(now),
    ownedAccessories: [],
    equippedAccessory: null,
    dailyMonsterCount: 0,
    dailyMonsterDate: todayStr,
    critBuff: 0,
    trainingDate: todayStr,
    runnerCount: 0,
    runnerCooldownUntil: 0,
    timingCount: 0,
    timingCooldownUntil: 0,
    missionDate: todayStr,
    missionFeedCount: 0,
    missionPlayCount: 0,
    missionTrainCount: 0,
    missionMonsterWinCount: 0,
    missionClaimed: [],
    expeditionDate: wibTodayStr,
    expeditionMorningUsed: false,
    expeditionAfternoonUsed: false,
    expeditionEnd: null,
    expeditionClaimed: true,
    visitedFriendsDate: todayStr,
    visitedFriendsToday: [],
  };
}

export function clampInt(val: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, Math.round(val)));
}

export function normalizePet(raw: Partial<UserPet> | null | undefined, now: number = Date.now()): UserPet {
  const def = createDefaultPet(now);
  const todayStr = getTodayLocalDateStr(new Date(now));
  const wibTodayStr = getWibDateAndHour(now).dateStr;
  if (!raw || typeof raw !== 'object') return def;

  const rawSpeciesStr =
    typeof raw.species === 'string'
      ? raw.species.toLowerCase()
      : typeof (raw as { type?: string }).type === 'string'
      ? (raw as { type?: string }).type!.toLowerCase()
      : '';
  const validSpecies: PetSpecies =
    rawSpeciesStr === 'cat' || rawSpeciesStr === 'kucing'
      ? 'cat'
      : rawSpeciesStr === 'dog' || rawSpeciesStr === 'anjing'
      ? 'dog'
      : rawSpeciesStr === 'chick' || rawSpeciesStr === 'ayam' || rawSpeciesStr === 'elang'
      ? 'chick'
      : rawSpeciesStr === 'dragon' || rawSpeciesStr === 'naga'
      ? 'dragon'
      : def.species;

  const cleanName =
    typeof raw.name === 'string' && raw.name.trim().length > 0
      ? raw.name.trim().slice(0, 30)
      : def.name;

  const ownedAccessories: PetAccessoryId[] = Array.isArray(raw.ownedAccessories)
    ? Array.from(new Set(raw.ownedAccessories.filter(isValidPetAccessoryId)))
    : [];

  const equippedAccessory: PetAccessoryId | null =
    isValidPetAccessoryId(raw.equippedAccessory) &&
    ownedAccessories.includes(raw.equippedAccessory)
      ? raw.equippedAccessory
      : null;

  const isDateStr = (val: unknown): val is string =>
    typeof val === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(val);

  const isTodayMonster = isDateStr(raw.dailyMonsterDate) && raw.dailyMonsterDate === todayStr;
  const normalizedMonsterCount =
    isTodayMonster && typeof raw.dailyMonsterCount === 'number' && Number.isFinite(raw.dailyMonsterCount)
      ? clampInt(raw.dailyMonsterCount, 0, DAILY_MONSTER_LIMIT)
      : 0;

  const isTodayTraining = isDateStr(raw.trainingDate) && raw.trainingDate === todayStr;
  const runnerCount =
    isTodayTraining && typeof raw.runnerCount === 'number' && Number.isFinite(raw.runnerCount)
      ? clampInt(raw.runnerCount, 0, DAILY_TRAINING_LIMIT)
      : 0;
  const timingCount =
    isTodayTraining && typeof raw.timingCount === 'number' && Number.isFinite(raw.timingCount)
      ? clampInt(raw.timingCount, 0, DAILY_TRAINING_LIMIT)
      : 0;
  const runnerCooldownUntil =
    isTodayTraining && typeof raw.runnerCooldownUntil === 'number' && Number.isFinite(raw.runnerCooldownUntil)
      ? Math.max(0, Math.floor(raw.runnerCooldownUntil))
      : 0;
  const timingCooldownUntil =
    isTodayTraining && typeof raw.timingCooldownUntil === 'number' && Number.isFinite(raw.timingCooldownUntil)
      ? Math.max(0, Math.floor(raw.timingCooldownUntil))
      : 0;

  const isTodayMission = isDateStr(raw.missionDate) && raw.missionDate === todayStr;
  const validMissionKeys = new Set<string>(['feed', 'play', 'train', 'monster', 'bonus']);
  const missionClaimed =
    isTodayMission && Array.isArray(raw.missionClaimed)
      ? Array.from(
          new Set(
            raw.missionClaimed.filter(
              (item): item is string => typeof item === 'string' && validMissionKeys.has(item)
            )
          )
        ).slice(0, 10)
      : [];

  const isTodayExpedition = isDateStr(raw.expeditionDate) && raw.expeditionDate === wibTodayStr;
  const rawExpeditionEnd =
    typeof raw.expeditionEnd === 'number' && Number.isFinite(raw.expeditionEnd) && raw.expeditionEnd > 0
      ? Math.floor(raw.expeditionEnd)
      : null;
  const rawExpeditionClaimed =
    typeof raw.expeditionClaimed === 'boolean' ? raw.expeditionClaimed : rawExpeditionEnd === null;

  const isTodayVisited = isDateStr(raw.visitedFriendsDate) && raw.visitedFriendsDate === todayStr;
  const visitedFriendsToday =
    isTodayVisited && Array.isArray(raw.visitedFriendsToday)
      ? Array.from(
          new Set(
            raw.visitedFriendsToday.filter(
              (uid): uid is string => typeof uid === 'string' && uid.trim().length > 0 && uid.length <= 128
            )
          )
        ).slice(0, 500)
      : [];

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
    ownedAccessories,
    equippedAccessory,
    dailyMonsterCount: normalizedMonsterCount,
    dailyMonsterDate: todayStr,
    critBuff:
      typeof raw.critBuff === 'number' && Number.isFinite(raw.critBuff)
        ? clampInt(raw.critBuff, 0, 25)
        : 0,
    trainingDate: todayStr,
    runnerCount,
    runnerCooldownUntil,
    timingCount,
    timingCooldownUntil,
    missionDate: todayStr,
    missionFeedCount:
      isTodayMission && typeof raw.missionFeedCount === 'number' && Number.isFinite(raw.missionFeedCount)
        ? clampInt(raw.missionFeedCount, 0, 1000)
        : 0,
    missionPlayCount:
      isTodayMission && typeof raw.missionPlayCount === 'number' && Number.isFinite(raw.missionPlayCount)
        ? clampInt(raw.missionPlayCount, 0, 1000)
        : 0,
    missionTrainCount:
      isTodayMission && typeof raw.missionTrainCount === 'number' && Number.isFinite(raw.missionTrainCount)
        ? clampInt(raw.missionTrainCount, 0, 1000)
        : 0,
    missionMonsterWinCount:
      isTodayMission && typeof raw.missionMonsterWinCount === 'number' && Number.isFinite(raw.missionMonsterWinCount)
        ? clampInt(raw.missionMonsterWinCount, 0, 1000)
        : 0,
    missionClaimed,
    expeditionDate: wibTodayStr,
    expeditionMorningUsed: isTodayExpedition ? Boolean(raw.expeditionMorningUsed) : false,
    expeditionAfternoonUsed: isTodayExpedition ? Boolean(raw.expeditionAfternoonUsed) : false,
    expeditionEnd: rawExpeditionClaimed ? null : rawExpeditionEnd,
    expeditionClaimed: rawExpeditionClaimed,
    visitedFriendsDate: todayStr,
    visitedFriendsToday,
    bossRaidDate: isDateStr(raw.bossRaidDate) ? raw.bossRaidDate : undefined,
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

export function getPetEvolutionStage(
  species: PetSpecies,
  level: number,
  lang: AppLanguage = 'id'
): PetEvolutionStage {
  const tier: 1 | 2 | 3 = level <= 2 ? 1 : level <= 4 ? 2 : 3;
  const isEn = lang === 'en';

  if (species === 'chick') {
    if (tier === 1) return { tier, emoji: '🐣', stageTitle: isEn ? 'Baby Chick' : 'Bayi Anak Ayam' };
    if (tier === 2) return { tier, emoji: '🐤', stageTitle: isEn ? 'Teen Bird' : 'Ayam Remaja' };
    return { tier, emoji: '🦅', stageTitle: isEn ? 'Crowned Eagle' : 'Elang Bermahkota' };
  }

  if (species === 'cat') {
    if (tier === 1) return { tier, emoji: '🐱', stageTitle: isEn ? 'Kitten' : 'Bayi Kucing' };
    if (tier === 2) return { tier, emoji: '😺', stageTitle: isEn ? 'Young Cat' : 'Kucing Remaja' };
    return { tier, emoji: '🦁', stageTitle: isEn ? 'Lion King Cat' : 'Kucing Raja' };
  }

  if (species === 'dog') {
    if (tier === 1) return { tier, emoji: '🐶', stageTitle: isEn ? 'Puppy' : 'Bayi Anjing' };
    if (tier === 2) return { tier, emoji: '🐕', stageTitle: isEn ? 'Young Hound' : 'Anjing Remaja' };
    return { tier, emoji: '🐺', stageTitle: isEn ? 'Guardian Wolfhound' : 'Anjing Pengawal' };
  }

  // dragon
  if (tier === 1) return { tier, emoji: '🦎', stageTitle: isEn ? 'Baby Dragon' : 'Bayi Naga' };
  if (tier === 2) return { tier, emoji: '🐲', stageTitle: isEn ? 'Young Dragon' : 'Naga Remaja' };
  return { tier, emoji: '🐉', stageTitle: isEn ? 'Legend Dragon' : 'Naga Legenda' };
}

export type PetTimeOfDay = 'morning' | 'day' | 'sunset' | 'night';

export interface PetTimeOfDayInfo {
  id: PetTimeOfDay;
  label: string;
  badgeText: string;
}

export function getPetTimeOfDayInfo(
  date: Date = new Date(),
  lang: AppLanguage = 'id'
): PetTimeOfDayInfo {
  const hour = date.getHours();
  const isEn = lang === 'en';
  if (hour >= 5 && hour <= 10) {
    return {
      id: 'morning',
      label: isEn ? 'Morning' : 'Pagi',
      badgeText: isEn ? '☀️ Morning' : '☀️ Pagi',
    };
  }
  if (hour >= 11 && hour <= 14) {
    return {
      id: 'day',
      label: isEn ? 'Day' : 'Siang',
      badgeText: isEn ? '🌤️ Day' : '🌤️ Siang',
    };
  }
  if (hour >= 15 && hour <= 17) {
    return {
      id: 'sunset',
      label: isEn ? 'Sunset' : 'Sore',
      badgeText: isEn ? '🌅 Sunset' : '🌅 Sore',
    };
  }
  return {
    id: 'night',
    label: isEn ? 'Night' : 'Malam',
    badgeText: isEn ? '🌙 Night' : '🌙 Malam',
  };
}

export type PetSceneId = 'indoor' | 'yard' | 'picnic';

export const PET_SCENE_STORAGE_KEY = 'ssm_pet_scene';

export const PET_SCENE_OPTIONS: readonly {
  id: PetSceneId;
  shortLabel: string;
  shortLabelEn: string;
  fullLabel: string;
  fullLabelEn: string;
  emoji: string;
}[] = [
  { id: 'indoor', shortLabel: 'Rumah', shortLabelEn: 'Home', fullLabel: 'Dalam Rumah', fullLabelEn: 'Inside Home', emoji: '🏠' },
  { id: 'yard', shortLabel: 'Halaman', shortLabelEn: 'Yard', fullLabel: 'Halaman Rumah', fullLabelEn: 'Front Yard', emoji: '🌳' },
  { id: 'picnic', shortLabel: 'Pantai', shortLabelEn: 'Beach', fullLabel: 'Taman Piknik / Pantai', fullLabelEn: 'Picnic Park / Beach', emoji: '🏖️' },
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