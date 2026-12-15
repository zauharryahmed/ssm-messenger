import type {
  BattlePetSnapshot,
  BossMonsterSpecies,
  BossRaidLeaderboardEntry,
  BossRaidStatus,
  DailyBossRaid,
} from '../types/chat';
import type { AppLanguage } from '../i18n/translations';
import { getWibDateAndHour } from './petUtils';

export const BOSS_RAID_MAX_PARTICIPANTS = 5;
export const BOSS_RAID_START_HOUR_WIB = 18;
export const BOSS_RAID_END_HOUR_WIB = 20;
export const BOSS_RAID_MAX_LEVEL = 3;

export const BOSS_RAID_HP_BY_LEVEL: Record<1 | 2 | 3, number> = {
  1: 10000,
  2: 30000,
  3: 50000,
};

export const BOSS_RAID_ATTACK_COOLDOWN_MS = 1400;
export const BOSS_RAID_SPECIAL_COOLDOWN_MS = 6000;

export interface BossMonsterArchetype {
  species: BossMonsterSpecies;
  nameId: string;
  nameEn: string;
  titleId: string;
  titleEn: string;
  emoji: string;
  accentHex: string;
}

export const BOSS_MONSTER_ARCHETYPES: readonly BossMonsterArchetype[] = [
  {
    species: 'wolf',
    nameId: 'Alpha Serigala Bayangan',
    nameEn: 'Shadow Alpha Wolf',
    titleId: 'Penguasa Rimba Kelam',
    titleEn: 'Lord of the Dark Woods',
    emoji: '🐺',
    accentHex: '#7C3AED',
  },
  {
    species: 'scorpion',
    nameId: 'Kalajengking Racun Raksasa',
    nameEn: 'Giant Venom Scorpion',
    titleId: 'Penjaga Gurun Berbisa',
    titleEn: 'Venomous Desert Warden',
    emoji: '🦂',
    accentHex: '#EA580C',
  },
  {
    species: 'bat',
    nameId: 'Kelelawar Raja Gerhana',
    nameEn: 'Eclipse King Bat',
    titleId: 'Peneror Malam Abadi',
    titleEn: 'Eternal Night Terror',
    emoji: '🦇',
    accentHex: '#4338CA',
  },
  {
    species: 'croc',
    nameId: 'Buaya Purba Rawa',
    nameEn: 'Abyssal Ancient Croc',
    titleId: 'Monster Rawa Purba',
    titleEn: 'Primeval Swamp Beast',
    emoji: '🐊',
    accentHex: '#15803D',
  },
  {
    species: 'gorilla',
    nameId: 'Gorilla Titan Batu',
    nameEn: 'Titan Stone Gorilla',
    titleId: 'Raksasa Pemecah Bumi',
    titleEn: 'Earthshaker Colossus',
    emoji: '🦍',
    accentHex: '#B91C1C',
  },
];

export const VALID_BOSS_SPECIES_SET = new Set<string>(
  BOSS_MONSTER_ARCHETYPES.map((b) => b.species)
);

export function getBossArchetype(species: BossMonsterSpecies): BossMonsterArchetype {
  return (
    BOSS_MONSTER_ARCHETYPES.find((item) => item.species === species) ||
    BOSS_MONSTER_ARCHETYPES[0]
  );
}

export function getBossDisplayName(
  species: BossMonsterSpecies,
  lang: AppLanguage = 'id'
): string {
  const meta = getBossArchetype(species);
  return `${meta.emoji} ${lang === 'en' ? meta.nameEn : meta.nameId}`;
}

export function getBossSubtitle(
  species: BossMonsterSpecies,
  lang: AppLanguage = 'id'
): string {
  const meta = getBossArchetype(species);
  return lang === 'en' ? meta.titleEn : meta.titleId;
}

export function pickRandomDailyBossRoster(): BossMonsterSpecies[] {
  const pool = BOSS_MONSTER_ARCHETYPES.map((b) => b.species);
  for (let i = pool.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = pool[i];
    pool[i] = pool[j];
    pool[j] = tmp;
  }
  return pool.slice(0, 3);
}

export interface BossRaidTimeStatus {
  dateStr: string;
  hourWib: number;
  minuteWib: number;
  secondWib: number;
  phase: 'before' | 'open' | 'ended';
  isOpen: boolean;
  msUntilOpen: number;
  msUntilClose: number;
}

export function getBossRaidTimeStatus(now: number = Date.now()): BossRaidTimeStatus {
  const wibInfo = getWibDateAndHour(now);
  const wibDate = new Date(now + 7 * 60 * 60 * 1000);
  const hourWib = wibDate.getUTCHours();
  const minuteWib = wibDate.getUTCMinutes();
  const secondWib = wibDate.getUTCSeconds();
  const msWib = wibDate.getUTCMilliseconds();

  const startOfDayUtcMs =
    Date.UTC(wibDate.getUTCFullYear(), wibDate.getUTCMonth(), wibDate.getUTCDate()) -
    7 * 60 * 60 * 1000;
  const todayStartMs = startOfDayUtcMs + BOSS_RAID_START_HOUR_WIB * 60 * 60 * 1000;
  const todayEndMs = startOfDayUtcMs + BOSS_RAID_END_HOUR_WIB * 60 * 60 * 1000;
  const tomorrowStartMs = todayStartMs + 24 * 60 * 60 * 1000;

  if (hourWib >= BOSS_RAID_START_HOUR_WIB && hourWib < BOSS_RAID_END_HOUR_WIB) {
    return {
      dateStr: wibInfo.dateStr,
      hourWib,
      minuteWib,
      secondWib,
      phase: 'open',
      isOpen: true,
      msUntilOpen: 0,
      msUntilClose: Math.max(0, todayEndMs - now),
    };
  }

  if (hourWib < BOSS_RAID_START_HOUR_WIB) {
    const fallbackMs =
      ((BOSS_RAID_START_HOUR_WIB - hourWib - 1) * 3600 +
        (59 - minuteWib) * 60 +
        (60 - secondWib)) *
        1000 -
      msWib;
    return {
      dateStr: wibInfo.dateStr,
      hourWib,
      minuteWib,
      secondWib,
      phase: 'before',
      isOpen: false,
      msUntilOpen: Math.max(0, todayStartMs - now || fallbackMs),
      msUntilClose: 0,
    };
  }

  return {
    dateStr: wibInfo.dateStr,
    hourWib,
    minuteWib,
    secondWib,
    phase: 'ended',
    isOpen: false,
    msUntilOpen: Math.max(0, tomorrowStartMs - now),
    msUntilClose: 0,
  };
}

export function formatDurationHhMmSs(remainingMs: number): string {
  const totalSec = Math.max(0, Math.floor(remainingMs / 1000));
  const hrs = Math.floor(totalSec / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = totalSec % 60;
  return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function calculateBossRaidHit(
  pet: BattlePetSnapshot,
  actionType: 'attack' | 'special'
): { damage: number; isCritical: boolean } {
  const critBonus = (pet.critBuffPct ?? 0) / 100;
  if (actionType === 'special') {
    const variance = 0.95 + Math.random() * 0.18;
    const isCritical = Math.random() < 0.2 + critBonus;
    const raw = pet.effectiveAtk * 28 * variance * (isCritical ? 1.5 : 1);
    return {
      damage: Math.max(50, Math.round(raw)),
      isCritical,
    };
  }

  const variance = 0.92 + Math.random() * 0.2;
  const isCritical = Math.random() < 0.12 + critBonus;
  const raw = pet.effectiveAtk * 12 * variance * (isCritical ? 1.5 : 1);
  return {
    damage: Math.max(25, Math.round(raw)),
    isCritical,
  };
}

const RANK_BASE_REWARDS: readonly { coins: number; xp: number }[] = [
  { coins: 60, xp: 80 }, // Rank 1
  { coins: 45, xp: 60 }, // Rank 2
  { coins: 35, xp: 45 }, // Rank 3
  { coins: 25, xp: 35 }, // Rank 4
  { coins: 20, xp: 25 }, // Rank 5
];

const LEVEL_CLEAR_BONUSES: Record<0 | 1 | 2 | 3, { coins: number; xp: number }> = {
  0: { coins: 0, xp: 0 },
  1: { coins: 15, xp: 20 },
  2: { coins: 30, xp: 40 },
  3: { coins: 50, xp: 70 },
};

export function calculateBossRaidReward(
  rank: number,
  bossLevel: 1 | 2 | 3,
  status: BossRaidStatus
): { coins: number; xp: number } {
  const rankIdx = Math.min(Math.max(0, rank - 1), RANK_BASE_REWARDS.length - 1);
  const base = RANK_BASE_REWARDS[rankIdx];
  const clearedLevels = (
    status === 'cleared' ? 3 : Math.max(0, bossLevel - 1)
  ) as 0 | 1 | 2 | 3;
  const bonus = LEVEL_CLEAR_BONUSES[clearedLevels];
  return {
    coins: base.coins + bonus.coins,
    xp: base.xp + bonus.xp,
  };
}

export function getSortedBossRaidLeaderboard(
  raid: DailyBossRaid | null
): BossRaidLeaderboardEntry[] {
  if (!raid || !raid.participants) return [];
  const entries = Object.values(raid.participants).filter(
    (entry) => entry && typeof entry.uid === 'string' && entry.damage > 0
  );

  entries.sort((a, b) => {
    if (b.damage !== a.damage) return b.damage - a.damage;
    if (b.attacks !== a.attacks) return b.attacks - a.attacks;
    if (a.lastAttackAt !== b.lastAttackAt) return a.lastAttackAt - b.lastAttackAt;
    return a.uid.localeCompare(b.uid);
  });

  const totalDamage = entries.reduce((sum, item) => sum + item.damage, 0);

  return entries.map((entry, index) => {
    const rank = index + 1;
    const reward = calculateBossRaidReward(rank, raid.bossLevel, raid.status);
    const damageSharePct =
      totalDamage > 0 ? Math.round((entry.damage / totalDamage) * 1000) / 10 : 0;
    return {
      ...entry,
      rank,
      damageSharePct,
      rewardCoins: reward.coins,
      rewardXp: reward.xp,
    };
  });
}

export function canClaimBossRaidReward(
  raid: DailyBossRaid | null,
  uid: string,
  now: number = Date.now()
): boolean {
  if (!raid || !uid) return false;
  if (!raid.participantUids.includes(uid)) return false;
  const myParticipant = raid.participants?.[uid];
  if (!myParticipant || myParticipant.damage <= 0) return false;
  if ((raid.claimedUids ?? []).includes(uid)) return false;

  if (raid.status === 'cleared') return true;

  const currentWib = getWibDateAndHour(now);
  if (raid.dateStr !== currentWib.dateStr) return true;
  return currentWib.hour >= BOSS_RAID_END_HOUR_WIB;
}
