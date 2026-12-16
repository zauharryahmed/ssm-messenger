import type {
  EggPetSpecies,
  PetAccessoryId,
  PetCompanion,
  PetSpecies,
  StarterPetSpecies,
  UserPet,
} from '../types/chat';
import type { AppLanguage } from '../i18n/translations';

export interface PetSpeciesOption {
  id: PetSpecies;
  label: string;
  labelEn: string;
  baseEmoji: string;
  obtainedFrom: 'starter' | 'egg';
}

export const STARTER_PET_SPECIES: readonly StarterPetSpecies[] = [
  'cat',
  'dog',
  'chick',
  'dragon',
];

export const PET_SPECIES_OPTIONS: readonly {
  id: StarterPetSpecies;
  label: string;
  labelEn: string;
  baseEmoji: string;
}[] = [
  { id: 'cat', label: 'Kucing', labelEn: 'Cat', baseEmoji: '🐱' },
  { id: 'dog', label: 'Anjing', labelEn: 'Dog', baseEmoji: '🐶' },
  { id: 'chick', label: 'Ayam / Elang', labelEn: 'Chick / Eagle', baseEmoji: '🐣' },
  { id: 'dragon', label: 'Naga', labelEn: 'Dragon', baseEmoji: '🐲' },
];

export const EGG_PET_SPECIES_OPTIONS: readonly {
  id: EggPetSpecies;
  label: string;
  labelEn: string;
  baseEmoji: string;
  defaultName: string;
}[] = [
  { id: 'fox', label: 'Rubah Api', labelEn: 'Flame Fox', baseEmoji: '🦊', defaultName: 'Kitsune' },
  { id: 'panda', label: 'Panda Bambu', labelEn: 'Bamboo Panda', baseEmoji: '🐼', defaultName: 'Bambo' },
  { id: 'owl', label: 'Burung Hantu', labelEn: 'Moon Owl', baseEmoji: '🦉', defaultName: 'Hoot' },
  { id: 'bunny', label: 'Kelinci Awan', labelEn: 'Cloud Bunny', baseEmoji: '🐰', defaultName: 'Boba' },
  { id: 'penguin', label: 'Penguin Es', labelEn: 'Frost Penguin', baseEmoji: '🐧', defaultName: 'Pingu' },
  { id: 'koala', label: 'Koala Hutan', labelEn: 'Forest Koala', baseEmoji: '🐨', defaultName: 'Koko' },
  { id: 'lion', label: 'Singa Emas', labelEn: 'Golden Lion', baseEmoji: '🦁', defaultName: 'Leo' },
  { id: 'unicorn', label: 'Unicorn Pelangi', labelEn: 'Star Unicorn', baseEmoji: '🦄', defaultName: 'Lumi' },
  { id: 'turtle', label: 'Penyu Samudra', labelEn: 'Ocean Turtle', baseEmoji: '🐢', defaultName: 'Shelly' },
  { id: 'phoenix', label: 'Burung Phoenix', labelEn: 'Solar Phoenix', baseEmoji: '🔥', defaultName: 'Blaze' },
];

export const ALL_PET_SPECIES_OPTIONS: readonly PetSpeciesOption[] = [
  ...PET_SPECIES_OPTIONS.map((item) => ({ ...item, obtainedFrom: 'starter' as const })),
  ...EGG_PET_SPECIES_OPTIONS.map((item) => ({
    id: item.id,
    label: item.label,
    labelEn: item.labelEn,
    baseEmoji: item.baseEmoji,
    obtainedFrom: 'egg' as const,
  })),
];

const VALID_PET_SPECIES_SET = new Set<string>(
  ALL_PET_SPECIES_OPTIONS.map((item) => item.id)
);

export function isStarterPetSpecies(species: PetSpecies): species is StarterPetSpecies {
  return (
    species === 'cat' ||
    species === 'dog' ||
    species === 'chick' ||
    species === 'dragon'
  );
}

export function getPetSpeciesMeta(species: PetSpecies): PetSpeciesOption {
  return (
    ALL_PET_SPECIES_OPTIONS.find((item) => item.id === species) ??
    ALL_PET_SPECIES_OPTIONS[0]
  );
}

export function rollRandomEggSpecies(): EggPetSpecies {
  const idx = Math.floor(Math.random() * EGG_PET_SPECIES_OPTIONS.length);
  return EGG_PET_SPECIES_OPTIONS[idx]?.id ?? 'fox';
}

export function getDefaultNameForEggSpecies(species: EggPetSpecies): string {
  return (
    EGG_PET_SPECIES_OPTIONS.find((item) => item.id === species)?.defaultName ??
    'Nova'
  );
}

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
export const DAILY_TEAM_BATTLE_LIMIT = 5;
export const DAILY_MEMORY_LIMIT = 5;
export const DAILY_SL_BOT_LIMIT = 10;
export const DAILY_TRAINING_LIMIT = 3;
export const TRAINING_COOLDOWN_MS = 15 * 60 * 1000;
export const EXPEDITION_DURATION_MS = 30 * 60 * 1000;
export const PET_EGG_PRICE = 500;
export const PET_EGG_INCUBATION_MS = 24 * 60 * 60 * 1000;

export type DailyMissionId = 'feed' | 'play' | 'train' | 'monster' | 'arena';
export type DailyMissionClaimKey = DailyMissionId | 'bonus';
export type ArenaMissionGameId = 'minichess' | 'snakesladders' | 'tictactoe' | 'memory';

export const VALID_ARENA_MISSION_GAMES: readonly ArenaMissionGameId[] = [
  'minichess',
  'snakesladders',
  'tictactoe',
  'memory',
];

const VALID_ARENA_MISSION_GAME_SET = new Set<string>(VALID_ARENA_MISSION_GAMES);

export function isValidArenaMissionGameId(val: unknown): val is ArenaMissionGameId {
  return typeof val === 'string' && VALID_ARENA_MISSION_GAME_SET.has(val);
}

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
  {
    id: 'arena',
    title: 'Mainkan 3 game berbeda di SSM Game Arena',
    titleEn: 'Play 3 different games in SSM Game Arena',
    target: 3,
    xpReward: 20,
    coinReward: 20,
  },
];

export const DAILY_MISSION_BONUS_XP = 50;
export const DAILY_MISSION_BONUS_COINS = 50;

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

export function formatCountdownHhMmSs(remainingMs: number): string {
  const totalSec = Math.max(0, Math.ceil(remainingMs / 1000));
  const hours = Math.floor(totalSec / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = totalSec % 60;
  return `${String(hours).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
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

export function getEffectiveDailyTeamBattleCount(
  pet: Pick<UserPet, 'teamBattleCount' | 'teamBattleDate'>,
  todayStr: string = getTodayLocalDateStr()
): number {
  if (pet.teamBattleDate !== todayStr) return 0;
  const raw = pet.teamBattleCount ?? 0;
  if (!Number.isFinite(raw)) return 0;
  return clampInt(raw, 0, DAILY_TEAM_BATTLE_LIMIT);
}

export function getEffectiveDailyMemoryCount(
  pet: Pick<UserPet, 'memoryDailyCount' | 'memoryDailyDate'>,
  todayStr: string = getTodayLocalDateStr()
): number {
  if (pet.memoryDailyDate !== todayStr) return 0;
  const raw = pet.memoryDailyCount ?? 0;
  if (!Number.isFinite(raw)) return 0;
  return clampInt(raw, 0, DAILY_MEMORY_LIMIT);
}

export function getEffectiveDailySlBotCount(
  pet: Pick<UserPet, 'slBotDailyCount' | 'slBotDailyDate'>,
  todayStr: string = getTodayLocalDateStr()
): number {
  if (pet.slBotDailyDate !== todayStr) return 0;
  const raw = pet.slBotDailyCount ?? 0;
  if (!Number.isFinite(raw)) return 0;
  return clampInt(raw, 0, DAILY_SL_BOT_LIMIT);
}

function parseSpeciesString(rawSpeciesStr: string): PetSpecies | null {
  if (VALID_PET_SPECIES_SET.has(rawSpeciesStr)) {
    return rawSpeciesStr as PetSpecies;
  }
  if (rawSpeciesStr === 'kucing') return 'cat';
  if (rawSpeciesStr === 'anjing') return 'dog';
  if (rawSpeciesStr === 'ayam' || rawSpeciesStr === 'elang') return 'chick';
  if (rawSpeciesStr === 'naga') return 'dragon';
  return null;
}

export function createDefaultPet(
  now: number = Date.now(),
  options?: { randomStarter?: boolean }
): UserPet {
  const todayStr = getTodayLocalDateStr(new Date(now));
  const wibTodayStr = getWibDateAndHour(now).dateStr;
  // Strictly limit new accounts to the original 4 starter species (never the 10 egg-exclusive animals)
  const initialSpecies: StarterPetSpecies = options?.randomStarter
    ? STARTER_PET_SPECIES[Math.floor(Math.random() * STARTER_PET_SPECIES.length)]
    : 'cat';
  const starterPet: PetCompanion = {
    id: 'starter',
    name: 'Mochi',
    species: initialSpecies,
    level: 1,
    xp: 0,
    hunger: 80,
    happiness: 80,
    equippedAccessory: null,
    obtainedFrom: 'starter',
    hatchedAt: Math.floor(now),
  };
  return {
    name: starterPet.name,
    species: starterPet.species,
    level: starterPet.level,
    xp: starterPet.xp,
    hunger: starterPet.hunger,
    happiness: starterPet.happiness,
    coins: 50,
    lastUpdated: Math.floor(now),
    ownedAccessories: [],
    equippedAccessory: null,
    ownedEggs: 0,
    incubatingEggStartedAt: null,
    incubatingEggEndsAt: null,
    activePetId: starterPet.id,
    pets: [starterPet],
    teamBattleDate: todayStr,
    teamBattleCount: 0,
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
    missionArenaGames: [],
    missionClaimed: [],
    expeditionDate: wibTodayStr,
    expeditionMorningUsed: false,
    expeditionAfternoonUsed: false,
    expeditionEnd: null,
    expeditionClaimed: true,
    visitedFriendsDate: todayStr,
    visitedFriendsToday: [],
    memoryUnlockedLevel: 1,
    memoryDailyDate: todayStr,
    memoryDailyCount: 0,
    slBotDailyDate: todayStr,
    slBotDailyCount: 0,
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
  const validSpecies: PetSpecies = parseSpeciesString(rawSpeciesStr) ?? def.species;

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
  const validMissionKeys = new Set<string>(['feed', 'play', 'train', 'monster', 'arena', 'bonus']);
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
  const missionArenaGames =
    isTodayMission && Array.isArray(raw.missionArenaGames)
      ? Array.from(
          new Set(raw.missionArenaGames.filter(isValidArenaMissionGameId))
        ).slice(0, 4)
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

  const topLevelLevel =
    typeof raw.level === 'number' && Number.isFinite(raw.level) ? clampInt(raw.level, 1, 999) : 1;
  const topLevelXp =
    typeof raw.xp === 'number' && Number.isFinite(raw.xp) ? Math.max(0, Math.floor(raw.xp)) : 0;
  const topLevelHunger =
    typeof raw.hunger === 'number' && Number.isFinite(raw.hunger)
      ? clampInt(raw.hunger, 0, 100)
      : def.hunger;
  const topLevelHappiness =
    typeof raw.happiness === 'number' && Number.isFinite(raw.happiness)
      ? clampInt(raw.happiness, 0, 100)
      : def.happiness;

  const ownedEggs =
    typeof raw.ownedEggs === 'number' && Number.isFinite(raw.ownedEggs)
      ? clampInt(raw.ownedEggs, 0, 99)
      : 0;
  const incubatingEggEndsAt =
    typeof raw.incubatingEggEndsAt === 'number' &&
    Number.isFinite(raw.incubatingEggEndsAt) &&
    raw.incubatingEggEndsAt > 0
      ? Math.floor(raw.incubatingEggEndsAt)
      : null;
  const incubatingEggStartedAt =
    incubatingEggEndsAt !== null &&
    typeof raw.incubatingEggStartedAt === 'number' &&
    Number.isFinite(raw.incubatingEggStartedAt) &&
    raw.incubatingEggStartedAt > 0
      ? Math.floor(raw.incubatingEggStartedAt)
      : incubatingEggEndsAt !== null
        ? Math.max(1, incubatingEggEndsAt - PET_EGG_INCUBATION_MS)
        : null;

  const isTodayTeamBattle = isDateStr(raw.teamBattleDate) && raw.teamBattleDate === todayStr;
  const teamBattleCount =
    isTodayTeamBattle &&
    typeof raw.teamBattleCount === 'number' &&
    Number.isFinite(raw.teamBattleCount)
      ? clampInt(raw.teamBattleCount, 0, DAILY_TEAM_BATTLE_LIMIT)
      : 0;

  const memoryUnlockedLevel =
    typeof raw.memoryUnlockedLevel === 'number' && Number.isFinite(raw.memoryUnlockedLevel)
      ? clampInt(raw.memoryUnlockedLevel, 1, 5)
      : 1;
  const isTodayMemory = isDateStr(raw.memoryDailyDate) && raw.memoryDailyDate === todayStr;
  const memoryDailyCount =
    isTodayMemory &&
    typeof raw.memoryDailyCount === 'number' &&
    Number.isFinite(raw.memoryDailyCount)
      ? clampInt(raw.memoryDailyCount, 0, DAILY_MEMORY_LIMIT)
      : 0;

  const isTodaySlBot = isDateStr(raw.slBotDailyDate) && raw.slBotDailyDate === todayStr;
  const slBotDailyCount =
    isTodaySlBot &&
    typeof raw.slBotDailyCount === 'number' &&
    Number.isFinite(raw.slBotDailyCount)
      ? clampInt(raw.slBotDailyCount, 0, DAILY_SL_BOT_LIMIT)
      : 0;

  const rawPetsList = Array.isArray(raw.pets) ? raw.pets : [];
  const seenPetIds = new Set<string>();
  const normalizedPets: PetCompanion[] = [];
  for (const item of rawPetsList) {
    if (!item || typeof item !== 'object') continue;
    const rawId =
      typeof item.id === 'string' && item.id.trim().length > 0
        ? item.id.trim().slice(0, 64)
        : `pet_${normalizedPets.length + 1}`;
    if (seenPetIds.has(rawId)) continue;
    seenPetIds.add(rawId);
    const parsedSp =
      typeof item.species === 'string'
        ? parseSpeciesString(item.species.toLowerCase())
        : null;
    const sp: PetSpecies = parsedSp ?? 'cat';
    const petEquipped =
      isValidPetAccessoryId(item.equippedAccessory) &&
      ownedAccessories.includes(item.equippedAccessory)
        ? item.equippedAccessory
        : null;
    normalizedPets.push({
      id: rawId,
      name:
        typeof item.name === 'string' && item.name.trim().length > 0
          ? item.name.trim().slice(0, 30)
          : cleanName,
      species: sp,
      level:
        typeof item.level === 'number' && Number.isFinite(item.level)
          ? clampInt(item.level, 1, 999)
          : 1,
      xp:
        typeof item.xp === 'number' && Number.isFinite(item.xp)
          ? Math.max(0, Math.floor(item.xp))
          : 0,
      hunger:
        typeof item.hunger === 'number' && Number.isFinite(item.hunger)
          ? clampInt(item.hunger, 0, 100)
          : 80,
      happiness:
        typeof item.happiness === 'number' && Number.isFinite(item.happiness)
          ? clampInt(item.happiness, 0, 100)
          : 80,
      equippedAccessory: petEquipped,
      obtainedFrom:
        item.obtainedFrom === 'egg' || !isStarterPetSpecies(sp) ? 'egg' : 'starter',
      hatchedAt:
        typeof item.hatchedAt === 'number' && Number.isFinite(item.hatchedAt)
          ? Math.floor(item.hatchedAt)
          : Math.floor(now),
    });
  }

  if (normalizedPets.length === 0) {
    normalizedPets.push({
      id: 'starter',
      name: cleanName,
      species: validSpecies,
      level: topLevelLevel,
      xp: topLevelXp,
      hunger: topLevelHunger,
      happiness: topLevelHappiness,
      equippedAccessory,
      obtainedFrom: isStarterPetSpecies(validSpecies) ? 'starter' : 'egg',
      hatchedAt: Math.floor(now),
    });
  }

  const requestedActiveId =
    typeof raw.activePetId === 'string' ? raw.activePetId.trim() : '';
  const activeIdxRaw = normalizedPets.findIndex((p) => p.id === requestedActiveId);
  const activeIdx = activeIdxRaw >= 0 ? activeIdxRaw : 0;
  const activePetId = normalizedPets[activeIdx].id;

  // Keep active Pet Utama entry inside pets[] synchronized with top-level active pet stats
  normalizedPets[activeIdx] = {
    ...normalizedPets[activeIdx],
    name: cleanName,
    species: validSpecies,
    level: topLevelLevel,
    xp: topLevelXp,
    hunger: topLevelHunger,
    happiness: topLevelHappiness,
    equippedAccessory,
  };

  return {
    name: cleanName,
    species: validSpecies,
    level: topLevelLevel,
    xp: topLevelXp,
    hunger: topLevelHunger,
    happiness: topLevelHappiness,
    coins: typeof raw.coins === 'number' && Number.isFinite(raw.coins) ? Math.max(0, Math.floor(raw.coins)) : def.coins,
    lastUpdated:
      typeof raw.lastUpdated === 'number' && Number.isFinite(raw.lastUpdated)
        ? Math.floor(raw.lastUpdated)
        : Math.floor(now),
    ownedAccessories,
    equippedAccessory,
    ownedEggs,
    incubatingEggStartedAt,
    incubatingEggEndsAt,
    activePetId,
    pets: normalizedPets.slice(0, 30),
    teamBattleDate: todayStr,
    teamBattleCount,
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
    missionArenaGames,
    missionClaimed,
    expeditionDate: wibTodayStr,
    expeditionMorningUsed: isTodayExpedition ? Boolean(raw.expeditionMorningUsed) : false,
    expeditionAfternoonUsed: isTodayExpedition ? Boolean(raw.expeditionAfternoonUsed) : false,
    expeditionEnd: rawExpeditionClaimed ? null : rawExpeditionEnd,
    expeditionClaimed: rawExpeditionClaimed,
    visitedFriendsDate: todayStr,
    visitedFriendsToday,
    ...(isDateStr(raw.bossRaidDate) ? { bossRaidDate: raw.bossRaidDate } : {}),
    memoryUnlockedLevel,
    memoryDailyDate: todayStr,
    memoryDailyCount,
    slBotDailyDate: todayStr,
    slBotDailyCount,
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

export function recordArenaMissionGame(
  pet: UserPet,
  gameId: ArenaMissionGameId,
  now: number = Date.now()
): { pet: UserPet; changed: boolean } {
  const safeNow = Math.floor(now);
  const normalized = normalizePet(pet, safeNow);
  const currentGames = normalized.missionArenaGames ?? [];
  if (currentGames.includes(gameId) || currentGames.length >= 3) {
    return { pet: normalized, changed: false };
  }

  const nextPet = normalizePet(
    {
      ...normalized,
      missionDate: getTodayLocalDateStr(new Date(safeNow)),
      missionArenaGames: [...currentGames, gameId],
      lastUpdated: Math.max(safeNow, normalized.lastUpdated + 1),
    },
    safeNow
  );
  return { pet: nextPet, changed: true };
}

export interface PetEvolutionStage {
  tier: 1 | 2 | 3;
  emoji: string;
  stageTitle: string;
}

export function buyPetEgg(
  pet: UserPet,
  now: number = Date.now()
): { pet: UserPet; ok: boolean; error?: 'coins' } {
  if (pet.coins < PET_EGG_PRICE) {
    return { pet, ok: false, error: 'coins' };
  }
  const hasActiveIncubation =
    typeof pet.incubatingEggEndsAt === 'number' && pet.incubatingEggEndsAt > 0;
  // Auto-start 24h incubation immediately if incubator is currently empty; otherwise store in egg bag
  if (!hasActiveIncubation) {
    const startAt = Math.floor(now);
    return {
      ok: true,
      pet: normalizePet(
        {
          ...pet,
          coins: Math.max(0, pet.coins - PET_EGG_PRICE),
          incubatingEggStartedAt: startAt,
          incubatingEggEndsAt: startAt + PET_EGG_INCUBATION_MS,
          lastUpdated: startAt,
        },
        now
      ),
    };
  }
  return {
    ok: true,
    pet: normalizePet(
      {
        ...pet,
        coins: Math.max(0, pet.coins - PET_EGG_PRICE),
        ownedEggs: (pet.ownedEggs ?? 0) + 1,
        lastUpdated: Math.floor(now),
      },
      now
    ),
  };
}

export function startEggIncubation(
  pet: UserPet,
  now: number = Date.now()
): { pet: UserPet; ok: boolean; error?: 'no_egg' | 'already_incubating' } {
  if (typeof pet.incubatingEggEndsAt === 'number' && pet.incubatingEggEndsAt > 0) {
    return { pet, ok: false, error: 'already_incubating' };
  }
  if ((pet.ownedEggs ?? 0) <= 0) {
    return { pet, ok: false, error: 'no_egg' };
  }
  const startAt = Math.floor(now);
  return {
    ok: true,
    pet: normalizePet(
      {
        ...pet,
        ownedEggs: Math.max(0, (pet.ownedEggs ?? 0) - 1),
        incubatingEggStartedAt: startAt,
        incubatingEggEndsAt: startAt + PET_EGG_INCUBATION_MS,
        lastUpdated: startAt,
      },
      now
    ),
  };
}

export function hatchCompletedEgg(
  pet: UserPet,
  now: number = Date.now()
): { pet: UserPet; hatchedPet: PetCompanion | null; ok: boolean; error?: 'none' | 'not_ready' } {
  if (typeof pet.incubatingEggEndsAt !== 'number' || pet.incubatingEggEndsAt <= 0) {
    return { pet, hatchedPet: null, ok: false, error: 'none' };
  }
  if (now < pet.incubatingEggEndsAt) {
    return { pet, hatchedPet: null, ok: false, error: 'not_ready' };
  }
  const normalized = normalizePet(pet, now);
  const existingSpecies = new Set((normalized.pets ?? []).map((p) => p.species));
  const unseenEggPool = EGG_PET_SPECIES_OPTIONS.filter(
    (opt) => !existingSpecies.has(opt.id)
  );
  const chosenSpecies =
    unseenEggPool.length > 0
      ? unseenEggPool[Math.floor(Math.random() * unseenEggPool.length)].id
      : rollRandomEggSpecies();
  const baseName = getDefaultNameForEggSpecies(chosenSpecies);
  const hatchedPet: PetCompanion = {
    id: `egg_${Math.floor(now)}_${Math.random().toString(36).slice(2, 6)}`,
    name: baseName,
    species: chosenSpecies,
    level: 1,
    xp: 0,
    hunger: 90,
    happiness: 90,
    equippedAccessory: null,
    obtainedFrom: 'egg',
    hatchedAt: Math.floor(now),
  };

  return {
    ok: true,
    hatchedPet,
    pet: normalizePet(
      {
        ...normalized,
        incubatingEggStartedAt: null,
        incubatingEggEndsAt: null,
        pets: [...(normalized.pets ?? []), hatchedPet],
        lastUpdated: Math.floor(now),
      },
      now
    ),
  };
}

export function switchMainPet(
  pet: UserPet,
  targetPetId: string,
  now: number = Date.now()
): { pet: UserPet; switchedTo: PetCompanion | null; ok: boolean } {
  const normalized = normalizePet(pet, now);
  const list = normalized.pets ?? [];
  if (list.length < 2) {
    return { pet: normalized, switchedTo: null, ok: false };
  }
  const target = list.find((p) => p.id === targetPetId);
  if (!target || target.id === normalized.activePetId) {
    return { pet: normalized, switchedTo: null, ok: false };
  }
  return {
    ok: true,
    switchedTo: target,
    pet: normalizePet(
      {
        ...normalized,
        activePetId: target.id,
        name: target.name,
        species: target.species,
        level: target.level,
        xp: target.xp,
        hunger: target.hunger,
        happiness: target.happiness,
        equippedAccessory: target.equippedAccessory ?? null,
        lastUpdated: Math.floor(now),
      },
      now
    ),
  };
}

export function getPetEvolutionStage(
  species: PetSpecies,
  level: number,
  lang: AppLanguage = 'id'
): PetEvolutionStage {
  const tier: 1 | 2 | 3 = level <= 2 ? 1 : level <= 4 ? 2 : 3;
  const isEn = lang === 'en';

  switch (species) {
    case 'chick':
      if (tier === 1) return { tier, emoji: '🐣', stageTitle: isEn ? 'Baby Chick' : 'Bayi Anak Ayam' };
      if (tier === 2) return { tier, emoji: '🐤', stageTitle: isEn ? 'Teen Bird' : 'Ayam Remaja' };
      return { tier, emoji: '🦅', stageTitle: isEn ? 'Crowned Eagle' : 'Elang Bermahkota' };
    case 'cat':
      if (tier === 1) return { tier, emoji: '🐱', stageTitle: isEn ? 'Kitten' : 'Bayi Kucing' };
      if (tier === 2) return { tier, emoji: '😺', stageTitle: isEn ? 'Young Cat' : 'Kucing Remaja' };
      return { tier, emoji: '🦁', stageTitle: isEn ? 'Lion King Cat' : 'Kucing Raja' };
    case 'dog':
      if (tier === 1) return { tier, emoji: '🐶', stageTitle: isEn ? 'Puppy' : 'Bayi Anjing' };
      if (tier === 2) return { tier, emoji: '🐕', stageTitle: isEn ? 'Young Hound' : 'Anjing Remaja' };
      return { tier, emoji: '🐺', stageTitle: isEn ? 'Guardian Wolfhound' : 'Anjing Pengawal' };
    case 'dragon':
      if (tier === 1) return { tier, emoji: '🦎', stageTitle: isEn ? 'Baby Dragon' : 'Bayi Naga' };
      if (tier === 2) return { tier, emoji: '🐲', stageTitle: isEn ? 'Young Dragon' : 'Naga Remaja' };
      return { tier, emoji: '🐉', stageTitle: isEn ? 'Legend Dragon' : 'Naga Legenda' };
    case 'fox':
      if (tier === 1) return { tier, emoji: '🦊', stageTitle: isEn ? 'Fox Kit' : 'Bayi Rubah' };
      if (tier === 2) return { tier, emoji: '🦊', stageTitle: isEn ? 'Swift Fox' : 'Rubah Lincah' };
      return { tier, emoji: '🦊', stageTitle: isEn ? 'Nine-Tail Spirit' : 'Rubah Api Legenda' };
    case 'panda':
      if (tier === 1) return { tier, emoji: '🐼', stageTitle: isEn ? 'Panda Cub' : 'Bayi Panda' };
      if (tier === 2) return { tier, emoji: '🐼', stageTitle: isEn ? 'Bamboo Panda' : 'Panda Bambu' };
      return { tier, emoji: '🐼', stageTitle: isEn ? 'Zen Master Panda' : 'Master Panda' };
    case 'owl':
      if (tier === 1) return { tier, emoji: '🦉', stageTitle: isEn ? 'Owlet' : 'Bayi Burung Hantu' };
      if (tier === 2) return { tier, emoji: '🦉', stageTitle: isEn ? 'Night Owl' : 'Burung Hantu Malam' };
      return { tier, emoji: '🦉', stageTitle: isEn ? 'Astral Sage Owl' : 'Sage Burung Hantu' };
    case 'bunny':
      if (tier === 1) return { tier, emoji: '🐰', stageTitle: isEn ? 'Baby Bunny' : 'Bayi Kelinci' };
      if (tier === 2) return { tier, emoji: '🐰', stageTitle: isEn ? 'Spring Hare' : 'Kelinci Lincah' };
      return { tier, emoji: '🐰', stageTitle: isEn ? 'Moon Guardian Hare' : 'Kelinci Rembulan' };
    case 'penguin':
      if (tier === 1) return { tier, emoji: '🐧', stageTitle: isEn ? 'Penguin Chick' : 'Bayi Penguin' };
      if (tier === 2) return { tier, emoji: '🐧', stageTitle: isEn ? 'Frost Penguin' : 'Penguin Salju' };
      return { tier, emoji: '🐧', stageTitle: isEn ? 'Emperor Penguin' : 'Kaisar Penguin' };
    case 'koala':
      if (tier === 1) return { tier, emoji: '🐨', stageTitle: isEn ? 'Koala Joey' : 'Bayi Koala' };
      if (tier === 2) return { tier, emoji: '🐨', stageTitle: isEn ? 'Leaf Koala' : 'Koala Hutan' };
      return { tier, emoji: '🐨', stageTitle: isEn ? 'Emerald Elder Koala' : 'Koala Agung' };
    case 'lion':
      if (tier === 1) return { tier, emoji: '🦁', stageTitle: isEn ? 'Lion Cub' : 'Anak Singa' };
      if (tier === 2) return { tier, emoji: '🦁', stageTitle: isEn ? 'Savanna Lion' : 'Singa Muda' };
      return { tier, emoji: '🦁', stageTitle: isEn ? 'Solar King Lion' : 'Raja Singa Emas' };
    case 'unicorn':
      if (tier === 1) return { tier, emoji: '🦄', stageTitle: isEn ? 'Star Foal' : 'Bayi Unicorn' };
      if (tier === 2) return { tier, emoji: '🦄', stageTitle: isEn ? 'Prism Unicorn' : 'Unicorn Pelangi' };
      return { tier, emoji: '🦄', stageTitle: isEn ? 'Celestial Alicorn' : 'Unicorn Kahyangan' };
    case 'turtle':
      if (tier === 1) return { tier, emoji: '🐢', stageTitle: isEn ? 'Hatchling Turtle' : 'Tukik Penyu' };
      if (tier === 2) return { tier, emoji: '🐢', stageTitle: isEn ? 'Reef Guardian' : 'Penyu Karang' };
      return { tier, emoji: '🐢', stageTitle: isEn ? 'Abyssal Titan' : 'Penyu Samudra' };
    case 'phoenix':
      if (tier === 1) return { tier, emoji: '🔥', stageTitle: isEn ? 'Ember Chick' : 'Anak Phoenix' };
      if (tier === 2) return { tier, emoji: '🔥', stageTitle: isEn ? 'Flame Phoenix' : 'Phoenix Bara' };
      return { tier, emoji: '🔥', stageTitle: isEn ? 'Immortal Sunbird' : 'Phoenix Abadi' };
  }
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