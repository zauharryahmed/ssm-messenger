import type { Timestamp } from 'firebase/firestore';

export interface FriendEntry {
  uid: string;
  pin: string;
  displayName: string;
  avatarColor: string;
  photoURL?: string | null;
  about: string;
  addedAt: number | Timestamp | null;
}

export type FriendRequestStatus = 'pending' | 'accepted';

export interface FriendRequest {
  id: string;
  fromUid: string;
  fromPin: string;
  fromName: string;
  fromAvatarColor: string;
  fromPhotoURL?: string | null;
  fromAbout: string;
  toUid: string;
  toPin: string;
  toName: string;
  toAvatarColor: string;
  toPhotoURL?: string | null;
  toAbout: string;
  status: FriendRequestStatus;
  createdAt: Timestamp | null;
  acceptedAt?: number;
  senderEntry?: FriendEntry;
  receiverEntry?: FriendEntry;
}

export type StarterPetSpecies = 'cat' | 'dog' | 'chick' | 'dragon';
export type EggPetSpecies =
  | 'fox'
  | 'panda'
  | 'owl'
  | 'bunny'
  | 'penguin'
  | 'koala'
  | 'lion'
  | 'unicorn'
  | 'turtle'
  | 'phoenix';
export type PetSpecies = StarterPetSpecies | EggPetSpecies;

export interface PetCompanion {
  id: string;
  name: string;
  species: PetSpecies;
  level: number;
  xp: number;
  hunger: number;
  happiness: number;
  equippedAccessory?: PetAccessoryId | null;
  obtainedFrom: 'starter' | 'egg';
  hatchedAt: number;
}

export type PetAccessoryId =
  | 'bow_red'
  | 'cowboy_hat'
  | 'sunglasses'
  | 'hero_scarf'
  | 'headset'
  | 'royal_crown';

export interface UserPet {
  name: string;
  species: PetSpecies;
  level: number;
  xp: number;
  hunger: number;
  happiness: number;
  coins: number;
  lastUpdated: number;
  ownedAccessories?: PetAccessoryId[];
  equippedAccessory?: PetAccessoryId | null;
  ownedEggs?: number;
  incubatingEggStartedAt?: number | null;
  incubatingEggEndsAt?: number | null;
  activePetId?: string;
  pets?: PetCompanion[];
  teamBattleDate?: string;
  teamBattleCount?: number;
  dailyMonsterCount?: number;
  dailyMonsterDate?: string;
  critBuff?: number;
  trainingDate?: string;
  runnerCount?: number;
  runnerCooldownUntil?: number;
  timingCount?: number;
  timingCooldownUntil?: number;
  missionDate?: string;
  missionFeedCount?: number;
  missionPlayCount?: number;
  missionTrainCount?: number;
  missionMonsterWinCount?: number;
  missionClaimed?: string[];
  expeditionDate?: string;
  expeditionMorningUsed?: boolean;
  expeditionAfternoonUsed?: boolean;
  expeditionEnd?: number | null;
  expeditionClaimed?: boolean;
  visitedFriendsDate?: string;
  visitedFriendsToday?: string[];
  bossRaidDate?: string;
  memoryUnlockedLevel?: number;
  memoryDailyDate?: string;
  memoryDailyCount?: number;
  slBotDailyDate?: string;
  slBotDailyCount?: number;
  missionGameArenaDate?: string;
  missionGameArenaGamesToday?: ArenaGameId[];
  missionGameArenaCount?: number;
  type?: string;
}

export type ArenaGameId = 'snakesladders' | 'tictactoe' | 'memory';

export interface UserProfile {
  uid: string;
  email: string;
  pin: string;
  displayName: string;
  avatarColor: string;
  about: string;
  photoURL?: string | null;
  blockedUsers?: string[];
  friends?: FriendEntry[];
  pet?: UserPet | null;
  fcmToken?: string | null;
  pushRegistered?: boolean;
  pushTopic?: string | null;
  isOnline: boolean;
  lastSeen: Timestamp | null;
  lat?: number | null;
  lng?: number | null;
  locationUpdatedAt?: number | null;
}

export interface PinDirectoryEntry {
  uid: string;
  pin: string;
  displayName: string;
  avatarColor: string;
  about: string;
  photoURL?: string | null;
  isOnline: boolean;
  lastSeen: Timestamp | null;
  lat?: number | null;
  lng?: number | null;
  locationUpdatedAt?: number | null;
}

export interface NearbyUserEntry extends PinDirectoryEntry {
  distanceKm: number;
}

export interface ChatParticipantDetail {
  displayName: string;
  pin: string;
  avatarColor: string;
  about: string;
  photoURL?: string | null;
}

export interface ChatThread {
  id: string;
  participants: [string, string];
  participantDetails: Record<string, ChatParticipantDetail>;
  lastMessage: string;
  lastMessageTimestamp: Timestamp | null;
  unreadCount: Record<string, number>;
  clearedAt?: Record<string, Timestamp>;
  hiddenFor?: string[];
}

export interface MessageLocation {
  lat: number;
  lng: number;
}

export interface MessageReplyTo {
  id: string;
  senderName: string;
  text: string;
}

export type MessageType = 'text' | 'image' | 'location';
export type MessageStatus = 'sent' | 'read';

export interface ChatMessage {
  id: string;
  senderId: string;
  type: MessageType;
  text: string;
  imageData?: string | null;
  location?: MessageLocation | null;
  replyTo?: MessageReplyTo | null;
  isDeleted: boolean;
  timestamp: Timestamp | null;
  status: MessageStatus;
}

export interface TextStory {
  id: string;
  uid: string;
  displayName: string;
  photoURL?: string | null;
  avatarColor?: string;
  text: string;
  bgColor: string;
  createdAt: Timestamp | null;
  expiresAt: Timestamp;
}

export interface StoryGroup {
  uid: string;
  displayName: string;
  photoURL?: string | null;
  avatarColor?: string;
  stories: TextStory[];
}

export type GameInviteStatus = 'pending' | 'playing' | 'finished' | 'declined';
export type GameInviteType = 'tictactoe' | 'petbattle' | 'snakesladders';
export type TicTacToeCell = '' | 'X' | 'O';
export type TicTacToeWinner = null | 'X' | 'O' | 'draw';

export type WildMonsterSpecies = 'wolf' | 'scorpion' | 'bat' | 'croc' | 'gorilla';
export type BattlePetSpecies = PetSpecies | WildMonsterSpecies | 'monster';

export interface BattlePetSnapshot {
  name: string;
  species: BattlePetSpecies;
  level: number;
  hunger: number;
  happiness: number;
  maxHp: number;
  baseAtk: number;
  isFitBonus: boolean;
  effectiveAtk: number;
  critBuffPct?: number;
}

export type PetBattleActionType = 'attack' | 'special' | 'defend';

export interface PetBattleLastAction {
  actorUid: string;
  actorSide: 'left' | 'right';
  type: PetBattleActionType;
  species: BattlePetSpecies;
  damage: number;
  heal: number;
  isCritical: boolean;
  wasBlocked: boolean;
  moveName: string;
  seq: number;
}

export interface GameInvite {
  id: string;
  fromUid: string;
  fromName: string;
  fromPhotoURL?: string | null;
  toUid: string;
  toName: string;
  toPhotoURL?: string | null;
  gameType: GameInviteType;
  status: GameInviteStatus;
  board?: TicTacToeCell[];
  playerX?: string;
  playerO?: string;
  turn: string;
  winner: TicTacToeWinner | string;
  player1Pet?: BattlePetSnapshot;
  player2Pet?: BattlePetSnapshot | null;
  hp1?: number;
  hp2?: number;
  cooldown1?: number;
  cooldown2?: number;
  defending1?: boolean;
  defending2?: boolean;
  lastAction?: PetBattleLastAction | null;
  lastLog?: string;
  slMoveSeq?: number;
  slLastRollerUid?: string;
  slPos1?: number;
  slPos2?: number;
  slLog?: string;
  slLastDice?: number;
  createdAt: Timestamp | null;
}

export type ChatRequestStatus = 'pending' | 'accepted';

export interface ChatRequest {
  id: string;
  fromUid: string;
  fromPin: string;
  fromName: string;
  fromAvatarColor: string;
  fromPhotoURL?: string | null;
  fromAbout: string;
  toUid: string;
  toPin: string;
  toName: string;
  toAvatarColor: string;
  toPhotoURL?: string | null;
  toAbout: string;
  message?: string;
  status: ChatRequestStatus;
  createdAt: Timestamp | null;
  acceptedAt?: number;
}

export type BossRaidStatus = 'active' | 'cleared';
export type BossMonsterSpecies = 'wolf' | 'scorpion' | 'bat' | 'croc' | 'gorilla';
export type BossAttackTier = 'basic' | 'special' | 'mega';

export interface BossRaidParticipant {
  uid: string;
  ownerName: string;
  petName: string;
  petSpecies: PetSpecies;
  petLevel: number;
  petAccessory?: PetAccessoryId | null;
  damage: number;
  attacks: number;
  lastAttackAt: number;
  hp?: number;
  maxHp?: number;
  defending?: boolean;
  isDead?: boolean;
  koUntil?: number;
}

export interface BossRaidLeaderboardEntry extends BossRaidParticipant {
  rank: number;
  damageSharePct: number;
  rewardCoins: number;
  rewardXp: number;
}

export interface DailyBossRaid {
  dateStr: string;
  bossLevel: 1 | 2 | 3;
  bossHp: number;
  bossMaxHp: number;
  bossSpecies: BossMonsterSpecies;
  bossRoster: BossMonsterSpecies[];
  status: BossRaidStatus;
  participantUids: string[];
  participants: Record<string, BossRaidParticipant>;
  claimedUids: string[];
  bossCharge?: number;
  lastBossMove?: string | null;
  lastBossTier?: BossAttackTier | null;
  lastBossDamage?: number | null;
  lastBossTargetName?: string | null;
  lastBossBlocked?: boolean;
  lastBossAt?: number | null;
  lastHitBy?: string | null;
  lastHitPetName?: string | null;
  lastHitDamage?: number | null;
  lastHitCrit?: boolean;
  lastHitSpecial?: boolean;
  lastHitAt?: number | null;
  clearedAt?: number | null;
  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
}