import type {
  BattlePetSnapshot,
  BossAttackTier,
  BossMonsterSpecies,
  BossRaidLeaderboardEntry,
  BossRaidLevel,
  BossRaidParticipant,
  BossRaidStatus,
  DailyBossRaid,
} from '../types/chat';
import type { AppLanguage } from '../i18n/translations';
import { getWibDateAndHour } from './petUtils';

export const BOSS_RAID_MAX_PARTICIPANTS = 5;
export const BOSS_RAID_START_HOUR_WIB = 18;
export const BOSS_RAID_END_HOUR_WIB = 20;
export const BOSS_RAID_MAX_LEVEL = 5;

export const BOSS_RAID_HP_BY_LEVEL: Record<BossRaidLevel, number> = {
  1: 20000,
  2: 40000,
  3: 60000,
  4: 75000,
  5: 100000,
};

export const BOSS_RAID_ATTACK_COOLDOWN_MS = 1200;
export const BOSS_RAID_SPECIAL_COOLDOWN_MS = 5200;
export const BOSS_RAID_DEFEND_COOLDOWN_MS = 2200;
export const BOSS_RAID_AUTONOMOUS_STRIKE_MS = 3500;

export function getBossStrikeIntervalMs(bossLevel: BossRaidLevel): number {
  switch (bossLevel) {
    case 1:
      return 3500;
    case 2:
      return 3200;
    case 3:
      return 2900;
    case 4:
      return 2600;
    case 5:
      return 2300;
    default:
      return BOSS_RAID_AUTONOMOUS_STRIKE_MS;
  }
}

export function getPetRaidMaxHp(petLevel: number): number {
  const safeLevel = Math.max(1, Math.floor(Number.isFinite(petLevel) ? petLevel : 1));
  return 120 + safeLevel * 25;
}

export function isParticipantDefeated(
  entry?: Pick<BossRaidParticipant, 'isDead' | 'hp' | 'koUntil'> | null
): boolean {
  if (!entry) return false;
  if (entry.isDead) return true;
  if (typeof entry.hp === 'number' && entry.hp <= 0) return true;
  if (typeof entry.koUntil === 'number' && entry.koUntil > 0) return true;
  return false;
}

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
  {
    species: 'kraken',
    nameId: 'Kraken Palung Gelap',
    nameEn: 'Abyssal Trench Kraken',
    titleId: 'Penguasa Palung Samudra',
    titleEn: 'Abyssal Trench Sovereign',
    emoji: '🐙',
    accentHex: '#0284C7',
  },
  {
    species: 'wyvern',
    nameId: 'Wyvern Bara Magma',
    nameEn: 'Obsidian Magma Wyvern',
    titleId: 'Naga Api Penghancur',
    titleEn: 'Obsidian Flame Sovereign',
    emoji: '🐉',
    accentHex: '#DC2626',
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
  const classicPool: BossMonsterSpecies[] = ['wolf', 'scorpion', 'bat', 'croc', 'gorilla'];
  for (let i = classicPool.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = classicPool[i];
    classicPool[i] = classicPool[j];
    classicPool[j] = tmp;
  }
  const elitePool: BossMonsterSpecies[] =
    Math.random() < 0.5 ? ['kraken', 'wyvern'] : ['wyvern', 'kraken'];
  return [...classicPool.slice(0, 3), elitePool[0], elitePool[1]];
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

export interface BossMoveMeta {
  nameId: string;
  nameEn: string;
  emoji: string;
}

const BOSS_MOVES_BY_SPECIES: Record<
  BossMonsterSpecies,
  Record<BossAttackTier, BossMoveMeta>
> = {
  wolf: {
    basic: { nameId: 'Cakaran Rimba', nameEn: 'Forest Claw', emoji: '🐾' },
    special: { nameId: 'Taring Angin', nameEn: 'Wind Fang', emoji: '💨' },
    mega: { nameId: 'Amukan Badai Bayangan', nameEn: 'Shadow Storm Rampage', emoji: '🌪️' },
  },
  scorpion: {
    basic: { nameId: 'Capit Gurun', nameEn: 'Desert Pincer', emoji: '🦀' },
    special: { nameId: 'Sengatan Racun', nameEn: 'Venom Sting', emoji: '☠️' },
    mega: { nameId: 'Hujan Bisa Mematikan', nameEn: 'Lethal Venom Storm', emoji: '☣️' },
  },
  bat: {
    basic: { nameId: 'Sayap Malam', nameEn: 'Night Wing', emoji: '🦇' },
    special: { nameId: 'Gelombang Sonik', nameEn: 'Sonic Wave', emoji: '🌙' },
    mega: { nameId: 'Gerhana Darah Abadi', nameEn: 'Eternal Blood Eclipse', emoji: '🌑' },
  },
  croc: {
    basic: { nameId: 'Hantaman Ekor', nameEn: 'Tail Smash', emoji: '🐊' },
    special: { nameId: 'Rahang Lumpur', nameEn: 'Mud Jaws', emoji: '🌊' },
    mega: { nameId: 'Tsunami Rawa Purba', nameEn: 'Primeval Swamp Tsunami', emoji: '🌀' },
  },
  gorilla: {
    basic: { nameId: 'Tinju Batu', nameEn: 'Stone Punch', emoji: '✊' },
    special: { nameId: 'Hantaman Gempa', nameEn: 'Quake Slam', emoji: '🪨' },
    mega: { nameId: 'Kehancuran Meteor Titan', nameEn: 'Titan Meteor Crush', emoji: '☄️' },
  },
  kraken: {
    basic: { nameId: 'Cambukan Tentakel', nameEn: 'Tentacle Lash', emoji: '🦑' },
    special: { nameId: 'Pusaran Tinta Beracun', nameEn: 'Abyssal Ink Vortex', emoji: '🌊' },
    mega: { nameId: 'Hancuran Palung Raksasa', nameEn: 'Deep Trench Crusher', emoji: '🔱' },
  },
  wyvern: {
    basic: { nameId: 'Sabetan Sayap Bara', nameEn: 'Ember Wing Slash', emoji: '🪽' },
    special: { nameId: 'Napas Lava Membara', nameEn: 'Magma Breath', emoji: '🔥' },
    mega: { nameId: 'Ledakan Komet Magma', nameEn: 'Volcanic Comet Nova', emoji: '☄️' },
  },
};

const BOSS_DAMAGE_BY_LEVEL: Record<
  BossRaidLevel,
  Record<BossAttackTier, [number, number]>
> = {
  1: {
    basic: [18, 26],
    special: [32, 44],
    mega: [54, 70],
  },
  2: {
    basic: [26, 36],
    special: [46, 62],
    mega: [76, 98],
  },
  3: {
    basic: [36, 50],
    special: [64, 84],
    mega: [104, 134],
  },
  4: {
    basic: [46, 62],
    special: [80, 104],
    mega: [128, 165],
  },
  5: {
    basic: [58, 78],
    special: [98, 128],
    mega: [155, 200],
  },
};

export function calculateBossCounterAttack(params: {
  bossSpecies: BossMonsterSpecies;
  bossLevel: BossRaidLevel;
  bossCharge: number;
  targetDefending: boolean;
}): {
  tier: BossAttackTier;
  moveNameId: string;
  moveNameEn: string;
  emoji: string;
  rawDamage: number;
  finalDamage: number;
  wasBlocked: boolean;
  nextBossCharge: number;
} {
  const { bossSpecies, bossLevel, bossCharge, targetDefending } = params;
  const clampedCharge = Math.max(0, Math.min(100, Math.round(bossCharge)));
  const chargeStep = bossLevel >= 3 ? 50 : 45;

  let tier: BossAttackTier = 'basic';
  let nextBossCharge = clampedCharge;

  if (clampedCharge >= 100) {
    tier = 'mega';
    nextBossCharge = 0;
  } else if (clampedCharge >= 40) {
    tier = Math.random() < 0.78 ? 'special' : 'basic';
    nextBossCharge = Math.min(100, clampedCharge + chargeStep);
  } else {
    tier = Math.random() < 0.4 ? 'special' : 'basic';
    nextBossCharge = Math.min(100, clampedCharge + chargeStep);
  }

  const levelDmg = BOSS_DAMAGE_BY_LEVEL[bossLevel] || BOSS_DAMAGE_BY_LEVEL[1];
  const [minDmg, maxDmg] = levelDmg[tier];
  const rawDamage = Math.round(minDmg + Math.random() * (maxDmg - minDmg));
  const finalDamage = targetDefending
    ? Math.max(4, Math.round(rawDamage * 0.35))
    : rawDamage;

  const moveMeta =
    BOSS_MOVES_BY_SPECIES[bossSpecies]?.[tier] ||
    BOSS_MOVES_BY_SPECIES.wolf[tier];

  return {
    tier,
    moveNameId: `${moveMeta.nameId} ${moveMeta.emoji}`,
    moveNameEn: `${moveMeta.nameEn} ${moveMeta.emoji}`,
    emoji: moveMeta.emoji,
    rawDamage,
    finalDamage,
    wasBlocked: targetDefending,
    nextBossCharge,
  };
}

export function getBossMoveDisplayName(
  species: BossMonsterSpecies,
  tier: BossAttackTier,
  lang: AppLanguage = 'id'
): string {
  const moveMeta =
    BOSS_MOVES_BY_SPECIES[species]?.[tier] ||
    BOSS_MOVES_BY_SPECIES.wolf[tier];
  const label = lang === 'en' ? moveMeta.nameEn : moveMeta.nameId;
  return `${label} ${moveMeta.emoji}`;
}

const RANK_BASE_REWARDS: readonly { coins: number; xp: number }[] = [
  { coins: 60, xp: 80 }, // Rank 1
  { coins: 45, xp: 60 }, // Rank 2
  { coins: 35, xp: 45 }, // Rank 3
  { coins: 25, xp: 35 }, // Rank 4
  { coins: 20, xp: 25 }, // Rank 5
];

const LEVEL_CLEAR_BONUSES: Record<0 | BossRaidLevel, { coins: number; xp: number }> = {
  0: { coins: 0, xp: 0 },
  1: { coins: 15, xp: 20 },
  2: { coins: 30, xp: 40 },
  3: { coins: 50, xp: 70 },
  4: { coins: 75, xp: 105 },
  5: { coins: 110, xp: 150 },
};

export function calculateBossRaidReward(
  rank: number,
  bossLevel: BossRaidLevel,
  status: BossRaidStatus
): { coins: number; xp: number } {
  const rankIdx = Math.min(Math.max(0, rank - 1), RANK_BASE_REWARDS.length - 1);
  const base = RANK_BASE_REWARDS[rankIdx];
  const clearedLevels = (
    status === 'cleared' ? BOSS_RAID_MAX_LEVEL : Math.max(0, bossLevel - 1)
  ) as 0 | BossRaidLevel;
  const bonus = LEVEL_CLEAR_BONUSES[clearedLevels] || LEVEL_CLEAR_BONUSES[0];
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
