export type FactionId =
  | 'rim_rimba'
  | 'bara_senja'
  | 'bayu_angin'
  | 'karang_batu'
  | 'taring_liar'
  | 'embunnusa'
  | 'kilau_fajar'
  | 'summoner';

export type RoleId =
  | 'defender'
  | 'bruiser'
  | 'swordsman'
  | 'marksman'
  | 'mage'
  | 'assassin';

export type HeroId =
  | 'gorilla'
  | 'orangutan'
  | 'chameleon'
  | 'phoenix'
  | 'salamander'
  | 'basilisk'
  | 'falcon'
  | 'sylph'
  | 'swallow'
  | 'turtle'
  | 'armadillo'
  | 'golem'
  | 'wolf'
  | 'lynx'
  | 'badger'
  | 'owl'
  | 'axolotl'
  | 'mantis'
  | 'kitsune'
  | 'griffin'
  | 'kodiak'
  | 'drake'
  | 'beetle'
  | 'toad'
  | 'raven';

export type SummonMinionKind =
  | 'summon_beetle'
  | 'summon_tadpole'
  | 'summon_crow';

export type SpecialUnitId =
  | 'creep_imp'
  | 'creep_boar'
  | 'creep_boss'
  | 'archer_tower'
  | SummonMinionKind;

export type StarLevel = 1 | 2 | 3;

export type UnitTeam = 'player' | 'bot';

export type GamePhase =
  | 'PREP'
  | 'GO_GO_CARD'
  | 'BATTLE'
  | 'ROUND_RESULT'
  | 'CREEP_REWARD'
  | 'GAME_OVER';

export interface FactionDef {
  id: FactionId;
  name: string;
  colorHex: string;
  bgTint: string;
  borderTint: string;
  maxThreshold?: 2 | 3;
  bonus2Desc: string;
  bonus3Desc: string;
  bonus2DescEn: string;
  bonus3DescEn: string;
}

export interface RoleTierDesc {
  threshold: number;
  desc: string;
  descEn: string;
}

export interface RoleDef {
  id: RoleId;
  name: string;
  range: number;
  colorHex: string;
  thresholds: number[];
  maxThreshold: number;
  tierDescs: RoleTierDesc[];
}

export type HeroSkillKind =
  | 'shield_bash'
  | 'heal_self'
  | 'heal_ally'
  | 'heavy_strike'
  | 'double_flurry'
  | 'burn_strike'
  | 'lifesteal_strike'
  | 'pierce_shot'
  | 'crit_shot'
  | 'haste_bolt'
  | 'aoe_splash'
  | 'execute_strike';

export interface HeroSkillDef {
  name: string;
  nameEn: string;
  basicName: string;
  basicNameEn: string;
  basicDesc: string;
  basicDescEn: string;
  skillDesc: string;
  skillDescEn: string;
  isAoe?: boolean;
  maxMana: number;
  kind: HeroSkillKind;
}

export interface HeroDef {
  id: HeroId;
  name: string;
  faction: FactionId;
  extraFaction?: FactionId;
  role: RoleId;
  extraRole?: RoleId;
  cost: 1 | 2 | 3;
  baseHp: number;
  baseAtk: number;
  attackCooldownTicks: number; // lower = faster attacks (2..4)
  range: number;
  summonKind?: SummonMinionKind;
  combatKit: HeroSkillDef;
}

export type CommanderId = 'brave' | 'lovely' | 'genius' | 'hardy';

export interface CommanderDef {
  id: CommanderId;
  name: string;
  roleTag: string;
  roleTagEn: string;
  skillName: string;
  skillNameEn: string;
  shortDesc: string;
  shortDescEn: string;
  detailDesc: string;
  detailDescEn: string;
  accentHex: string;
  bgTintClass: string;
  borderTintClass: string;
  textAccentClass: string;
}

export type CreepRoundKind = 'normal' | 'mid_gold_hp' | 'tower' | 'boss';

export interface TeamCreepBuffs {
  atkPct: number;
  hpPct: number;
  atkSpeedPct: number;
}

export type CreepBuffId = 'creep_atk' | 'creep_vitality' | 'creep_haste';

export interface CreepBuffDef {
  id: CreepBuffId;
  title: string;
  titleEn: string;
  desc: string;
  descEn: string;
  accentHex: string;
}

export interface MidCreepHeroRewardOutcome {
  heroId: HeroId;
  granted: boolean;
  fallbackGold: number;
  mergedToThreeStar: boolean;
  grantedUid: string | null;
}

export type MidCreepRewardId = 'mid_gold' | 'mid_hp' | 'mid_balanced';

export interface MidCreepRewardDef {
  id: MidCreepRewardId;
  title: string;
  titleEn: string;
  desc: string;
  descEn: string;
  accentHex: string;
}

export type SpecialOfferId =
  | 'offer_treasury'
  | 'offer_titan'
  | 'offer_slot'
  | 'offer_bulwark';

export interface SpecialOfferDef {
  id: SpecialOfferId;
  title: string;
  titleEn: string;
  desc: string;
  descEn: string;
  accentHex: string;
}

export interface SummonedTower {
  id: string;
  faction: FactionId;
  role: RoleId;
  row?: number; // 3..5 for player custom placement
  col?: number; // 0..5
}

export interface OwnedUnit {
  uid: string;
  heroId: HeroId;
  star: StarLevel;
  location: 'board' | 'bench';
  row: number; // 3..5 when on board, -1 on bench
  col: number; // 0..5 when on board, -1 on bench
  benchIndex: number; // 0..5 when on bench, -1 on board
}

export interface BattleUnit {
  uid: string;
  heroId: HeroId;
  specialKind?: SpecialUnitId;
  customName?: string;
  customFactions?: FactionId[];
  customRoles?: RoleId[];
  isStationary?: boolean;
  isBoss?: boolean;
  team: UnitTeam;
  star: StarLevel;
  row: number; // 0..5
  col: number; // 0..5
  maxHp: number;
  currentHp: number;
  shield: number;
  atk: number;
  range: number;
  attackCooldownTicks: number;
  ticksUntilAction: number;
  attackCount: number;
  firstStrikeUsed: boolean;
  bruiserStacks: number;
  bleedTicks: number;
  bleedDamage: number;
  isHitFlash: boolean;
  lastActionTick: number;
  lastSkillTick?: number;
  mana: number;
  maxMana: number;
  atkSpeedBonusPct?: number;
  ownerCommanderId?: CommanderId;
  targetPriority?: TargetPriorityMode;
  isSummonedMinion?: boolean;
  summonParentUid?: string;
  summonActionCount?: number;
  activeFactions: Record<FactionId, number>;
  activeRoles: Record<RoleId, number>;
}

export type TargetPriorityMode = 'nearest' | 'lowest_hp';

export interface SynergyEntry {
  id: string;
  kind: 'faction' | 'role';
  name: string;
  count: number;
  maxCount: number;
  tier: number;
  nextThreshold: number | null;
  thresholds: number[];
  colorHex: string;
  activeText: string;
}

export interface FloatingCombatPopup {
  id: string;
  row: number;
  col: number;
  text: string;
  tone: 'damage' | 'crit' | 'heal' | 'shield' | 'dodge' | 'arcane';
  createdAt: number;
}

export interface ParticipantState {
  id: string;
  name: string;
  isPlayer: boolean;
  isHuman?: boolean;
  photoURL?: string | null;
  hp: number;
  maxHp: number;
  eliminated: boolean;
  eliminatedRound: number | null;
  avatarHero: HeroId;
  accentHex: string;
  wins: number;
  losses: number;
  botTower?: SummonedTower | null;
}

export type MiniChessScreenMode =
  | 'mode_select'
  | 'commander_select'
  | 'entering'
  | 'waiting_room'
  | 'arena';

export type MiniChessRoomStatus =
  | 'waiting'
  | 'starting'
  | 'playing'
  | 'cancelled'
  | 'finished';

export interface MiniChessRoomArmyUnit {
  heroId: HeroId;
  star: StarLevel;
  row: number;
  col: number;
}

export interface MiniChessRoomPlayer {
  uid: string;
  name: string;
  photoURL?: string | null;
  avatarHero: HeroId;
  accentHex: string;
}

export interface MiniChessRoomBot {
  id: string;
  name: string;
  avatarHero: HeroId;
  accentHex: string;
}

export interface MiniChessRoomParticipantState {
  hp: number;
  wins: number;
  losses: number;
  eliminated: boolean;
  eliminatedRound: number | null;
  round: number;
  army: MiniChessRoomArmyUnit[];
  buffs?: {
    hpPct: number;
    atkPct: number;
    flatShield: number;
  };
  commanderId?: CommanderId;
}

export interface MiniChessRoomBotState {
  hp: number;
  wins: number;
  losses: number;
  eliminated: boolean;
  eliminatedRound: number | null;
}

export interface MiniChessRoom {
  id: string;
  hostUid: string;
  hostName: string;
  status: MiniChessRoomStatus;
  playerUids: string[];
  players: MiniChessRoomPlayer[];
  bots: MiniChessRoomBot[];
  participantStates: Record<string, MiniChessRoomParticipantState>;
  botStates?: Record<string, MiniChessRoomBotState>;
  expiresAt: number;
  startingAt: number | null;
  createdAt: unknown;
  updatedAt: unknown;
}

export type GoGoCardId =
  | 'gold_surge'
  | 'extra_slot'
  | 'vitality_aura'
  | 'fury_aura'
  | 'free_rerolls'
  | 'iron_bulwark';

export interface GoGoCardDef {
  id: GoGoCardId;
  title: string;
  titleEn: string;
  desc: string;
  descEn: string;
  accentHex: string;
}

export interface CombatVisualEffect {
  id: string;
  kind: 'basic' | 'skill' | 'aoe_splash';
  fromRow: number;
  fromCol: number;
  toRow: number;
  toCol: number;
  team: UnitTeam;
  accentHex: string;
}

export interface BattleTickOutcome {
  units: BattleUnit[];
  popups: FloatingCombatPopup[];
  effects: CombatVisualEffect[];
  logs: string[];
  sfxEvents: MiniChessSfxKind[];
  winner: UnitTeam | null;
}

export type MiniChessSfxKind =
  | 'buy'
  | 'sell'
  | 'place'
  | 'merge'
  | 'attack'
  | 'crit'
  | 'skill'
  | 'ko'
  | 'cardPick'
  | 'roundWin'
  | 'roundLose'
  | 'victory'
  | 'defeat';

export interface ShopSlot {
  slotId: string;
  heroId: HeroId;
  sold: boolean;
}

export interface RoundBannerSummary {
  won: boolean;
  opponentName: string;
  hpDelta: number;
  goldEarned: number;
  baseGoldEarned?: number;
  interestEarned?: number;
  commanderGoldEarned?: number;
  otherUpdates: string[];
}

export interface ArenaRoundTheme {
  id: string;
  name: string;
  nameEn: string;
  boardFrameClass: string;
  stageTintClass: string;
  patternType: 'dots' | 'grid' | 'diamond' | 'waves';
  patternStrokeHex: string;
  topGlowClass: string;
  bottomGlowClass: string;
  badgeClass: string;
  enemyTileClass: string;
  playerTileClass: string;
}

