import type {
  ArenaGameId,
  PetAccessoryId,
  PetCompanion,
  PetSpecies,
  UserPet,
} from '../types/chat';

export type DailyMissionId = 'feed' | 'play' | 'train' | 'monster' | 'game_arena';

export interface DailyMissionDef {
  id: DailyMissionId;
  title: string;
  titleEn: string;
  target: number;
  xpReward: number;
  coinReward: number;
}

export interface DailyBonusMissionDef {
  id: 'bonus';
  title: string;
  titleEn: string;
  requiredMissions: DailyMissionId[];
  xpReward: number;
  coinReward: number;
}

export const DAILY_MISSIONS: DailyMissionDef[] = [
  {
    id: 'feed',
    title: 'Beri makan pet 3 kali',
    titleEn: 'Feed pet 3 times',
    target: 3,
    xpReward: 15,
    coinReward: 10,
  },
  {
    id: 'play',
    title: 'Ajak pet bermain 2 kali',
    titleEn: 'Play with pet 2 times',
    target: 2,
    xpReward: 15,
    coinReward: 10,
  },
  {
    id: 'train',
    title: 'Latih pet 2 kali',
    titleEn: 'Train pet 2 times',
    target: 2,
    xpReward: 20,
    coinReward: 15,
  },
  {
    id: 'monster',
    title: 'Menang lawan monster 1 kali',
    titleEn: 'Win against monster 1 time',
    target: 1,
    xpReward: 25,
    coinReward: 20,
  },
  {
    id: 'game_arena',
    title: 'Mainkan 3 game berbeda di Game Arena',
    titleEn: 'Play 3 different games in Game Arena',
    target: 3,
    xpReward: 20,
    coinReward: 15,
  },
];

export const DAILY_BONUS_MISSION: DailyBonusMissionDef = {
  id: 'bonus',
  title: 'Bonus Harian: Selesaikan semua misi harian',
  titleEn: 'Daily Bonus: Complete all daily missions',
  requiredMissions: ['feed', 'play', 'train', 'monster', 'game_arena'],
  xpReward: 40,
  coinReward: 35,
};

const VALID_ARENA_GAMES = new Set<ArenaGameId>(['snakesladders', 'tictactoe', 'memory']);

export function getTodayLocalDateStr(now: number = Date.now()): string {
  const d = new Date(now);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getXpForNextLevel(level: number): number {
  const safeLevel = Math.max(1, Math.floor(level));
  return 100 + (safeLevel - 1) * 40;
}

export function getPetMood(
  hunger: number,
  happiness: number
): 'happy' | 'hungry' | 'sad' | 'normal' {
  if (hunger < 30) return 'hungry';
  if (happiness < 30) return 'sad';
  if (hunger >= 75 && happiness >= 75) return 'happy';
  return 'normal';
}

function clampStat(val: unknown, fallback: number): number {
  if (typeof val !== 'number' || Number.isNaN(val)) return fallback;
  return Math.max(0, Math.min(100, Math.round(val)));
}

function isDateStr(val: unknown): val is string {
  return typeof val === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(val);
}

export function normalizePet(
  raw: Partial<UserPet> | null | undefined,
  now: number = Date.now()
): UserPet {
  const safeNow = typeof now === 'number' && !Number.isNaN(now) ? now : Date.now();
  const todayStr = getTodayLocalDateStr(safeNow);

  const rawSpecies = (raw?.species || raw?.type || 'cat') as PetSpecies;
  const species: PetSpecies = rawSpecies;

  const rawName = typeof raw?.name === 'string' ? raw.name.trim() : '';
  const name = (rawName || 'Pet SSM').slice(0, 30);

  const level =
    typeof raw?.level === 'number' && !Number.isNaN(raw.level) && raw.level >= 1
      ? Math.floor(raw.level)
      : 1;

  const xp =
    typeof raw?.xp === 'number' && !Number.isNaN(raw.xp) && raw.xp >= 0
      ? Math.floor(raw.xp)
      : 0;

  const hunger = clampStat(raw?.hunger, 80);
  const happiness = clampStat(raw?.happiness, 80);

  const coins =
    typeof raw?.coins === 'number' && !Number.isNaN(raw.coins) && raw.coins >= 0
      ? Math.floor(raw.coins)
      : 50;

  const lastUpdated =
    typeof raw?.lastUpdated === 'number' && !Number.isNaN(raw.lastUpdated) && raw.lastUpdated > 0
      ? raw.lastUpdated
      : safeNow;

  const ownedAccessories: PetAccessoryId[] = Array.isArray(raw?.ownedAccessories)
    ? Array.from(new Set(raw.ownedAccessories.filter(Boolean) as PetAccessoryId[]))
    : [];

  const equippedAccessory: PetAccessoryId | null =
    raw?.equippedAccessory && ownedAccessories.includes(raw.equippedAccessory)
      ? raw.equippedAccessory
      : null;

  const ownedEggs =
    typeof raw?.ownedEggs === 'number' && !Number.isNaN(raw.ownedEggs) && raw.ownedEggs >= 0
      ? Math.floor(raw.ownedEggs)
      : 0;

  const incubatingEggStartedAt =
    typeof raw?.incubatingEggStartedAt === 'number' && raw.incubatingEggStartedAt > 0
      ? raw.incubatingEggStartedAt
      : null;

  const incubatingEggEndsAt =
    typeof raw?.incubatingEggEndsAt === 'number' && raw.incubatingEggEndsAt > 0
      ? raw.incubatingEggEndsAt
      : null;

  const isSameDay = isDateStr(raw?.missionDate) && raw?.missionDate === todayStr;

  const missionFeedCount = isSameDay
    ? Math.max(0, Math.floor(raw?.missionFeedCount ?? 0))
    : 0;
  const missionPlayCount = isSameDay
    ? Math.max(0, Math.floor(raw?.missionPlayCount ?? 0))
    : 0;
  const missionTrainCount = isSameDay
    ? Math.max(0, Math.floor(raw?.missionTrainCount ?? 0))
    : 0;
  const missionMonsterWinCount = isSameDay
    ? Math.max(0, Math.floor(raw?.missionMonsterWinCount ?? 0))
    : 0;

  const validMissionKeys = new Set<string>([
    'feed',
    'play',
    'train',
    'monster',
    'game_arena',
    'bonus',
  ]);
  const missionClaimed = isSameDay && Array.isArray(raw?.missionClaimed)
    ? Array.from(
        new Set(
          raw.missionClaimed.filter(
            (m): m is string => typeof m === 'string' && validMissionKeys.has(m)
          )
        )
      )
    : [];

  const isTodayArenaMission =
    isDateStr(raw?.missionGameArenaDate) && raw?.missionGameArenaDate === todayStr;
  const missionGameArenaGamesToday: ArenaGameId[] = isTodayArenaMission
    ? Array.from(
        new Set(
          (Array.isArray(raw?.missionGameArenaGamesToday)
            ? raw.missionGameArenaGamesToday
            : []
          ).filter((g): g is ArenaGameId =>
            typeof g === 'string' && VALID_ARENA_GAMES.has(g as ArenaGameId)
          )
        )
      ).slice(0, 3)
    : [];
  const missionGameArenaCount = isTodayArenaMission
    ? Math.max(missionGameArenaGamesToday.length, 0)
    : 0;

  const rawPets: PetCompanion[] = Array.isArray(raw?.pets)
    ? raw.pets
        .filter((p): p is PetCompanion => Boolean(p && typeof p === 'object' && p.id && p.species))
        .map((p) => {
          const pOwned = Array.isArray(p.equippedAccessory)
            ? []
            : p.equippedAccessory
            ? [p.equippedAccessory]
            : [];
          const pEquipped =
            p.equippedAccessory &&
            (ownedAccessories.includes(p.equippedAccessory) || pOwned.includes(p.equippedAccessory))
              ? p.equippedAccessory
              : null;
          return {
            id: String(p.id),
            name: (typeof p.name === 'string' && p.name.trim() ? p.name.trim() : name).slice(0, 30),
            species: p.species,
            level:
              typeof p.level === 'number' && !Number.isNaN(p.level) && p.level >= 1
                ? Math.floor(p.level)
                : 1,
            xp:
              typeof p.xp === 'number' && !Number.isNaN(p.xp) && p.xp >= 0
                ? Math.floor(p.xp)
                : 0,
            hunger: clampStat(p.hunger, 80),
            happiness: clampStat(p.happiness, 80),
            equippedAccessory: pEquipped,
            obtainedFrom: p.obtainedFrom === 'egg' ? 'egg' : 'starter',
            hatchedAt:
              typeof p.hatchedAt === 'number' && p.hatchedAt > 0 ? p.hatchedAt : safeNow,
          };
        })
    : [];

  const pets: PetCompanion[] =
    rawPets.length > 0
      ? rawPets
      : [
          {
            id: `pet_${species}_main`,
            name,
            species,
            level,
            xp,
            hunger,
            happiness,
            equippedAccessory,
            obtainedFrom: 'starter',
            hatchedAt: lastUpdated,
          },
        ];

  const activePetId =
    typeof raw?.activePetId === 'string' && pets.some((p) => p.id === raw.activePetId)
      ? raw.activePetId
      : pets[0].id;

  const activeCompanion = pets.find((p) => p.id === activePetId) || pets[0];

  const normalized: UserPet = {
    name: activeCompanion.name,
    species: activeCompanion.species,
    level: activeCompanion.level,
    xp: activeCompanion.xp,
    hunger: activeCompanion.hunger,
    happiness: activeCompanion.happiness,
    coins,
    lastUpdated,
    ownedAccessories,
    equippedAccessory: activeCompanion.equippedAccessory ?? equippedAccessory,
    ownedEggs,
    incubatingEggStartedAt,
    incubatingEggEndsAt,
    activePetId,
    pets,
    missionDate: todayStr,
    missionFeedCount,
    missionPlayCount,
    missionTrainCount,
    missionMonsterWinCount,
    missionClaimed,
    missionGameArenaDate: todayStr,
    missionGameArenaGamesToday,
    missionGameArenaCount,
  };

  if (typeof raw?.teamBattleDate === 'string') {
    normalized.teamBattleDate = raw.teamBattleDate;
  }
  if (typeof raw?.teamBattleCount === 'number' && !Number.isNaN(raw.teamBattleCount)) {
    normalized.teamBattleCount = Math.max(0, Math.floor(raw.teamBattleCount));
  }
  if (typeof raw?.dailyMonsterCount === 'number' && !Number.isNaN(raw.dailyMonsterCount)) {
    normalized.dailyMonsterCount = Math.max(0, Math.floor(raw.dailyMonsterCount));
  }
  if (typeof raw?.dailyMonsterDate === 'string') {
    normalized.dailyMonsterDate = raw.dailyMonsterDate;
  }
  if (typeof raw?.critBuff === 'number' && !Number.isNaN(raw.critBuff)) {
    normalized.critBuff = Math.max(0, Math.min(100, Math.round(raw.critBuff)));
  }
  if (typeof raw?.trainingDate === 'string') {
    normalized.trainingDate = raw.trainingDate;
  }
  if (typeof raw?.runnerCount === 'number' && !Number.isNaN(raw.runnerCount)) {
    normalized.runnerCount = Math.max(0, Math.floor(raw.runnerCount));
  }
  if (typeof raw?.runnerCooldownUntil === 'number' && !Number.isNaN(raw.runnerCooldownUntil)) {
    normalized.runnerCooldownUntil = Math.max(0, Math.floor(raw.runnerCooldownUntil));
  }
  if (typeof raw?.timingCount === 'number' && !Number.isNaN(raw.timingCount)) {
    normalized.timingCount = Math.max(0, Math.floor(raw.timingCount));
  }
  if (typeof raw?.timingCooldownUntil === 'number' && !Number.isNaN(raw.timingCooldownUntil)) {
    normalized.timingCooldownUntil = Math.max(0, Math.floor(raw.timingCooldownUntil));
  }
  if (typeof raw?.expeditionDate === 'string') {
    normalized.expeditionDate = raw.expeditionDate;
  }
  if (typeof raw?.expeditionMorningUsed === 'boolean') {
    normalized.expeditionMorningUsed = raw.expeditionMorningUsed;
  }
  if (typeof raw?.expeditionAfternoonUsed === 'boolean') {
    normalized.expeditionAfternoonUsed = raw.expeditionAfternoonUsed;
  }
  if (raw?.expeditionEnd === null || (typeof raw?.expeditionEnd === 'number' && !Number.isNaN(raw.expeditionEnd))) {
    normalized.expeditionEnd = raw.expeditionEnd;
  }
  if (typeof raw?.expeditionClaimed === 'boolean') {
    normalized.expeditionClaimed = raw.expeditionClaimed;
  }
  if (typeof raw?.visitedFriendsDate === 'string') {
    normalized.visitedFriendsDate = raw.visitedFriendsDate;
  }
  if (Array.isArray(raw?.visitedFriendsToday)) {
    normalized.visitedFriendsToday = raw.visitedFriendsToday.filter(
      (id): id is string => typeof id === 'string'
    );
  }
  if (typeof raw?.bossRaidDate === 'string') {
    normalized.bossRaidDate = raw.bossRaidDate;
  }
  if (typeof raw?.memoryUnlockedLevel === 'number' && !Number.isNaN(raw.memoryUnlockedLevel)) {
    normalized.memoryUnlockedLevel = Math.max(1, Math.min(5, Math.floor(raw.memoryUnlockedLevel)));
  }
  if (typeof raw?.memoryDailyDate === 'string') {
    normalized.memoryDailyDate = raw.memoryDailyDate;
  }
  if (typeof raw?.memoryDailyCount === 'number' && !Number.isNaN(raw.memoryDailyCount)) {
    normalized.memoryDailyCount = Math.max(0, Math.floor(raw.memoryDailyCount));
  }
  if (typeof raw?.slBotDailyDate === 'string') {
    normalized.slBotDailyDate = raw.slBotDailyDate;
  }
  if (typeof raw?.slBotDailyCount === 'number' && !Number.isNaN(raw.slBotDailyCount)) {
    normalized.slBotDailyCount = Math.max(0, Math.floor(raw.slBotDailyCount));
  }
  if (typeof raw?.type === 'string') {
    normalized.type = raw.type;
  }

  return normalized;
}

export function createDefaultPet(
  name: string,
  species: PetSpecies,
  now: number = Date.now()
): UserPet {
  const cleanName = (name.trim() || 'Pet SSM').slice(0, 30);
  const initialCompanion: PetCompanion = {
    id: `pet_${species}_${now}`,
    name: cleanName,
    species,
    level: 1,
    xp: 0,
    hunger: 85,
    happiness: 85,
    equippedAccessory: null,
    obtainedFrom: 'starter',
    hatchedAt: now,
  };
  return normalizePet(
    {
      name: cleanName,
      species,
      level: 1,
      xp: 0,
      hunger: 85,
      happiness: 85,
      coins: 50,
      lastUpdated: now,
      ownedAccessories: [],
      equippedAccessory: null,
      ownedEggs: 0,
      incubatingEggStartedAt: null,
      incubatingEggEndsAt: null,
      activePetId: initialCompanion.id,
      pets: [initialCompanion],
      missionDate: getTodayLocalDateStr(now),
      missionFeedCount: 0,
      missionPlayCount: 0,
      missionTrainCount: 0,
      missionMonsterWinCount: 0,
      missionClaimed: [],
      missionGameArenaDate: getTodayLocalDateStr(now),
      missionGameArenaGamesToday: [],
      missionGameArenaCount: 0,
    },
    now
  );
}

export function applyPetDecay(
  pet: UserPet,
  now: number = Date.now()
): { pet: UserPet; changed: boolean } {
  const normalized = normalizePet(pet, now);
  const elapsedMs = Math.max(0, now - normalized.lastUpdated);
  const intervals = Math.floor(elapsedMs / (30 * 60 * 1000));

  if (intervals <= 0) {
    return { pet: normalized, changed: false };
  }

  const nextHunger = Math.max(0, normalized.hunger - intervals * 4);
  const nextHappiness = Math.max(0, normalized.happiness - intervals * 3);
  const nextLastUpdated = normalized.lastUpdated + intervals * 30 * 60 * 1000;

  const updatedPets = (normalized.pets || []).map((p) =>
    p.id === normalized.activePetId
      ? { ...p, hunger: nextHunger, happiness: nextHappiness }
      : p
  );

  const decayed: UserPet = normalizePet(
    {
      ...normalized,
      hunger: nextHunger,
      happiness: nextHappiness,
      lastUpdated: nextLastUpdated,
      pets: updatedPets,
    },
    now
  );

  const changed =
    decayed.hunger !== normalized.hunger ||
    decayed.happiness !== normalized.happiness ||
    decayed.lastUpdated !== normalized.lastUpdated;

  return { pet: decayed, changed };
}

export function applyPetXpAndCoins(
  pet: UserPet,
  xpGain: number,
  coinGain: number,
  now: number = Date.now()
): { pet: UserPet; leveledUp: boolean; levelsGained: number } {
  const base = normalizePet(pet, now);
  let level = base.level;
  let xp = base.xp + Math.max(0, Math.floor(xpGain));
  let levelsGained = 0;

  while (xp >= getXpForNextLevel(level)) {
    xp -= getXpForNextLevel(level);
    level += 1;
    levelsGained += 1;
  }

  const coins = Math.max(0, base.coins + Math.floor(coinGain));
  const updatedPets = (base.pets || []).map((p) =>
    p.id === base.activePetId ? { ...p, level, xp } : p
  );

  const updated = normalizePet(
    {
      ...base,
      level,
      xp,
      coins,
      pets: updatedPets,
      lastUpdated: now,
    },
    now
  );

  return {
    pet: updated,
    leveledUp: levelsGained > 0,
    levelsGained,
  };
}