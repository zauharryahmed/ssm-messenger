import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  Clock,
  Coins,
  Crown,
  Flame,
  Gift,
  Heart,
  Shield,
  ShieldAlert,
  Swords,
  Trophy,
  Users,
} from 'lucide-react';
import type { BossAttackTier, DailyBossRaid, UserPet, UserProfile } from '../types/chat';
import { useTranslation } from '../i18n/LanguageContext';
import {
  attackDailyBossRaid,
  claimDailyBossRaidReward,
  initializeDailyBossRaidIfNeeded,
} from '../services/ssmService';
import { buildBattlePetSnapshot, getSpecialMoveInfo } from '../utils/petBattleUtils';
import {
  BOSS_RAID_ATTACK_COOLDOWN_MS,
  BOSS_RAID_DEFEND_COOLDOWN_MS,
  BOSS_RAID_HP_BY_LEVEL,
  BOSS_RAID_MAX_PARTICIPANTS,
  BOSS_RAID_SPECIAL_COOLDOWN_MS,
  canClaimBossRaidReward,
  formatDurationHhMmSs,
  getBossArchetype,
  getBossDisplayName,
  getBossMoveDisplayName,
  getBossStrikeIntervalMs,
  getBossSubtitle,
  getPetRaidMaxHp,
  getSortedBossRaidLeaderboard,
  isParticipantDefeated,
  type BossRaidTimeStatus,
} from '../utils/petBossRaidUtils';
import { getPetTimeOfDayInfo } from '../utils/petUtils';
import { playGameTone, unlockGameAudio } from '../utils/ticTacToeUtils';
import { BattleArenaBackground } from './PetBattleVfx';
import { PetVectorCharacter, WildMonsterVector } from './PetVectorArt';

interface PetBossRaidArenaProps {
  currentUser: UserProfile;
  petState: UserPet;
  raid: DailyBossRaid | null;
  targetDateStr: string;
  timeStatus: BossRaidTimeStatus;
  nowMs: number;
  isSoundEnabled: boolean;
  onPetUpdated: (nextPet: UserPet) => void;
  onParticipatedDate: (dateStr: string) => void;
  onShowToast: (message: string) => void;
  onBack: () => void;
}

export const PetBossRaidArena: React.FC<PetBossRaidArenaProps> = ({
  currentUser,
  petState,
  raid,
  targetDateStr,
  timeStatus,
  nowMs,
  isSoundEnabled,
  onPetUpdated,
  onParticipatedDate,
  onShowToast,
  onBack,
}) => {
  const { t, language } = useTranslation();
  const [attacking, setAttacking] = useState(false);
  const [claiming, setClaiming] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [attackCooldownUntil, setAttackCooldownUntil] = useState<number>(0);
  const [specialCooldownUntil, setSpecialCooldownUntil] = useState<number>(0);
  const [defendCooldownUntil, setDefendCooldownUntil] = useState<number>(0);

  const [petLunge, setPetLunge] = useState(false);
  const [bossHit, setBossHit] = useState(false);
  const [floatingHit, setFloatingHit] = useState<{
    damage: number;
    crit: boolean;
    key: number;
  } | null>(null);

  const [bossLunge, setBossLunge] = useState(false);
  const [petHit, setPetHit] = useState(false);
  const [floatingBossHit, setFloatingBossHit] = useState<{
    damage: number;
    tier: BossAttackTier;
    blocked: boolean;
    key: number;
  } | null>(null);

  const lastHitAtRef = useRef<number | null>(null);
  const lastBossAtRef = useRef<number | null>(null);
  const animTimerRef = useRef<number | null>(null);
  const bossAnimTimerRef = useRef<number | null>(null);
  const initAttemptedRef = useRef<string | null>(null);
  const bossTickInFlightRef = useRef(false);

  const isTodayTarget = targetDateStr === timeStatus.dateStr;
  const isRaidLive = isTodayTarget && timeStatus.isOpen;

  useEffect(() => {
    if (!isRaidLive || raid) return;
    if (initAttemptedRef.current === targetDateStr) return;
    initAttemptedRef.current = targetDateStr;
    void initializeDailyBossRaidIfNeeded(targetDateStr).catch(() => {});
  }, [isRaidLive, raid, targetDateStr]);

  // Player -> Boss hit animation
  useEffect(() => {
    const hitAt = raid?.lastHitAt ?? null;
    if (!hitAt || hitAt === lastHitAtRef.current) return;
    lastHitAtRef.current = hitAt;

    if (animTimerRef.current !== null) {
      window.clearTimeout(animTimerRef.current);
      animTimerRef.current = null;
    }

    setBossHit(true);
    if (typeof raid?.lastHitDamage === 'number' && raid.lastHitDamage > 0) {
      setFloatingHit({
        damage: raid.lastHitDamage,
        crit: Boolean(raid.lastHitCrit),
        key: hitAt,
      });
    }

    animTimerRef.current = window.setTimeout(() => {
      setBossHit(false);
      setPetLunge(false);
      setFloatingHit(null);
      animTimerRef.current = null;
    }, 650);
  }, [raid?.lastHitAt, raid?.lastHitDamage, raid?.lastHitCrit]);

  // Boss -> Pet counterattack animation
  useEffect(() => {
    const bossAt = raid?.lastBossAt ?? null;
    if (!bossAt || bossAt === lastBossAtRef.current) return;
    lastBossAtRef.current = bossAt;

    if (bossAnimTimerRef.current !== null) {
      window.clearTimeout(bossAnimTimerRef.current);
      bossAnimTimerRef.current = null;
    }

    setBossLunge(true);
    setPetHit(true);
    if (typeof raid?.lastBossDamage === 'number' && raid.lastBossDamage > 0) {
      setFloatingBossHit({
        damage: raid.lastBossDamage,
        tier: raid.lastBossTier ?? 'basic',
        blocked: Boolean(raid.lastBossBlocked),
        key: bossAt,
      });
    }

    bossAnimTimerRef.current = window.setTimeout(() => {
      setBossLunge(false);
      setPetHit(false);
      setFloatingBossHit(null);
      bossAnimTimerRef.current = null;
    }, 480);
  }, [raid?.lastBossAt, raid?.lastBossDamage, raid?.lastBossTier, raid?.lastBossBlocked]);

  useEffect(() => {
    return () => {
      if (animTimerRef.current !== null) {
        window.clearTimeout(animTimerRef.current);
      }
      if (bossAnimTimerRef.current !== null) {
        window.clearTimeout(bossAnimTimerRef.current);
      }
    };
  }, []);

  const leaderboard = useMemo(() => getSortedBossRaidLeaderboard(raid), [raid]);
  const myRankEntry = useMemo(
    () => leaderboard.find((entry) => entry.uid === currentUser.uid) ?? null,
    [leaderboard, currentUser.uid]
  );

  const participantCount = raid?.participantUids?.length ?? 0;
  const isAlreadyJoined = Boolean(raid?.participantUids?.includes(currentUser.uid));
  const isRaidFullForMe =
    participantCount >= BOSS_RAID_MAX_PARTICIPANTS && !isAlreadyJoined;
  const isBossCleared = raid?.status === 'cleared';
  const isAlreadyClaimed = Boolean(raid?.claimedUids?.includes(currentUser.uid));
  const canClaimNow = canClaimBossRaidReward(raid, currentUser.uid, nowMs);

  const timeInfo = getPetTimeOfDayInfo(new Date(nowMs), language);
  const mySnapshot = buildBattlePetSnapshot(petState, nowMs);
  const specialMove = getSpecialMoveInfo(petState.species, language);

  const myParticipant = raid?.participants?.[currentUser.uid] ?? null;
  const myPetMaxHp =
    typeof myParticipant?.maxHp === 'number' && myParticipant.maxHp > 0
      ? myParticipant.maxHp
      : getPetRaidMaxHp(petState.level);
  const isPetKo = isParticipantDefeated(myParticipant);
  const myPetHp = isPetKo
    ? 0
    : typeof myParticipant?.hp === 'number'
      ? Math.min(myPetMaxHp, Math.max(0, myParticipant.hp))
      : myPetMaxHp;
  const myPetHpPct =
    myPetMaxHp > 0 ? Math.max(0, Math.min(100, (myPetHp / myPetMaxHp) * 100)) : 100;
  const isMyPetDefending = Boolean(myParticipant?.defending) && !isPetKo;

  const attackCdRemainingMs = Math.max(0, attackCooldownUntil - nowMs);
  const specialCdRemainingMs = Math.max(0, specialCooldownUntil - nowMs);
  const defendCdRemainingMs = Math.max(0, defendCooldownUntil - nowMs);

  const bossLevel = raid?.bossLevel ?? 1;
  const bossMaxHp = raid?.bossMaxHp ?? BOSS_RAID_HP_BY_LEVEL[1];
  const bossHp = raid ? raid.bossHp : BOSS_RAID_HP_BY_LEVEL[1];
  const bossHpPct =
    bossMaxHp > 0 ? Math.max(0, Math.min(100, (bossHp / bossMaxHp) * 100)) : 0;
  const bossCharge = Math.max(0, Math.min(100, raid?.bossCharge ?? 0));
  const isBossMegaReady = bossCharge >= 100;

  const bossSpecies = raid?.bossSpecies ?? 'wolf';
  const bossArch = getBossArchetype(bossSpecies);
  const bossName = getBossDisplayName(bossSpecies, language);
  const bossSubtitle = getBossSubtitle(bossSpecies, language);

  // Autonomous Boss aggro strike with faster cadence scaling by Boss Level
  useEffect(() => {
    if (!isRaidLive || isBossCleared || !isAlreadyJoined || isPetKo || attacking) return;
    if (bossTickInFlightRef.current) return;

    const lastBossTs = raid?.lastBossAt ?? 0;
    const lastAtkTs = myParticipant?.lastAttackAt ?? 0;
    const bossElapsed = lastBossTs > 0 ? nowMs - lastBossTs : nowMs - lastAtkTs;
    const strikeIntervalMs = getBossStrikeIntervalMs(bossLevel);

    if (
      bossElapsed >= strikeIntervalMs &&
      nowMs - lastAtkTs >= 2000
    ) {
      bossTickInFlightRef.current = true;
      void attackDailyBossRaid({
        dateStr: targetDateStr,
        currentUser,
        pet: petState,
        actionType: 'boss_tick',
      })
        .then((res) => {
          if (res.bossCounterDamage > 0 && isSoundEnabled) {
            playGameTone(res.bossCounterTier === 'mega' ? 'shadowMonster' : 'attackHit');
          }
          if (res.petKo) {
            if (isSoundEnabled) playGameTone('lose');
            onShowToast(t.bossRaidPetKoToast.replace('{pet}', petState.name));
          }
        })
        .catch(() => {})
        .finally(() => {
          bossTickInFlightRef.current = false;
        });
    }
  }, [
    nowMs,
    isRaidLive,
    isBossCleared,
    isAlreadyJoined,
    isPetKo,
    attacking,
    bossLevel,
    raid?.lastBossAt,
    myParticipant?.lastAttackAt,
    targetDateStr,
    currentUser,
    petState,
    isSoundEnabled,
    onShowToast,
    t.bossRaidPetKoToast,
  ]);

  const handleCombatAction = async (actionType: 'attack' | 'special' | 'defend') => {
    if (attacking || !isRaidLive || isBossCleared || isRaidFullForMe || isPetKo) return;
    if (actionType === 'attack' && attackCdRemainingMs > 0) return;
    if (actionType === 'special' && specialCdRemainingMs > 0) return;
    if (actionType === 'defend' && defendCdRemainingMs > 0) return;

    unlockGameAudio();
    setErrorMsg(null);
    setAttacking(true);
    if (actionType !== 'defend') {
      setPetLunge(true);
    }

    if (isSoundEnabled) {
      if (actionType === 'defend') {
        playGameTone('shieldHeal');
      } else {
        playGameTone(actionType === 'special' ? 'fireDragon' : 'attackHit');
      }
    }

    const now = Date.now();
    if (actionType === 'defend') {
      setDefendCooldownUntil(now + BOSS_RAID_DEFEND_COOLDOWN_MS);
    } else {
      setAttackCooldownUntil(now + BOSS_RAID_ATTACK_COOLDOWN_MS);
      if (actionType === 'special') {
        setSpecialCooldownUntil(now + BOSS_RAID_SPECIAL_COOLDOWN_MS);
      }
    }

    try {
      const res = await attackDailyBossRaid({
        dateStr: targetDateStr,
        currentUser,
        pet: petState,
        actionType,
      });

      if (actionType !== 'defend' && petState.bossRaidDate !== targetDateStr) {
        onParticipatedDate(targetDateStr);
      }

      if (actionType === 'defend') {
        onShowToast(
          t.bossRaidDefendToast
            .replace('{pet}', petState.name)
            .replace('{hp}', String(res.petHpAfter))
            .replace('{maxHp}', String(res.petMaxHp))
        );
        return;
      }

      if (res.clearedAll) {
        if (isSoundEnabled) playGameTone('win');
        onShowToast(t.bossRaidClearedAllToast);
      } else if (res.defeatedLevel) {
        if (isSoundEnabled) playGameTone('claim');
        const nextLv = res.newBossLevel;
        const nextHpLabel = BOSS_RAID_HP_BY_LEVEL[nextLv].toLocaleString(
          language === 'en' ? 'en-US' : 'id-ID'
        );
        onShowToast(
          t.bossRaidDefeatedNextLevelToast
            .replace('{prev}', String(res.defeatedLevel))
            .replace('{next}', String(nextLv))
            .replace('{hp}', nextHpLabel)
        );
      } else if (res.bossCounterTier === 'mega' && isSoundEnabled) {
        playGameTone('shadowMonster');
      }

      if (res.petKo) {
        if (isSoundEnabled) playGameTone('lose');
        onShowToast(t.bossRaidPetKoToast.replace('{pet}', petState.name));
      }
    } catch (err) {
      const code = err instanceof Error ? err.message : '';
      if (code === 'RAID_FULL') {
        setErrorMsg(t.bossRaidErrFull);
      } else if (code === 'RAID_ALREADY_CLEARED') {
        setErrorMsg(t.bossRaidErrCleared);
      } else if (code === 'RAID_CLOSED') {
        setErrorMsg(t.bossRaidErrClosed);
      } else if (code === 'PET_KO') {
        setErrorMsg(t.bossRaidErrPetKo);
      } else {
        setErrorMsg(t.bossRaidErrGeneric);
      }
      setPetLunge(false);
    } finally {
      setAttacking(false);
    }
  };

  const handleClaimReward = async () => {
    if (!canClaimNow || claiming) return;
    unlockGameAudio();
    setErrorMsg(null);
    setClaiming(true);

    try {
      const res = await claimDailyBossRaidReward({
        dateStr: targetDateStr,
        uid: currentUser.uid,
        fallbackPet: petState,
      });

      onPetUpdated(res.updatedPet);
      if (isSoundEnabled) playGameTone('win');
      onShowToast(
        res.leveledUp
          ? t.bossRaidClaimLevelUpToast
              .replace('{rank}', String(res.rank))
              .replace('{coins}', String(res.coins))
              .replace('{xp}', String(res.xp))
              .replace('{name}', res.updatedPet.name)
              .replace('{level}', String(res.updatedPet.level))
          : t.bossRaidClaimToast
              .replace('{rank}', String(res.rank))
              .replace('{coins}', String(res.coins))
              .replace('{xp}', String(res.xp))
      );
    } catch {
      setErrorMsg(t.bossRaidErrGeneric);
    } finally {
      setClaiming(false);
    }
  };

  const numberLocale = language === 'en' ? 'en-US' : 'id-ID';

  const latestBossMoveDisplay =
    raid?.lastBossTier
      ? getBossMoveDisplayName(bossSpecies, raid.lastBossTier, language)
      : raid?.lastBossMove || '';

  const latestBossLogText =
    raid?.lastBossAt && raid?.lastBossDamage && raid?.lastBossTargetName
      ? (raid.lastBossTier === 'mega'
          ? t.bossRaidBossAttackLogMega
          : raid.lastBossTier === 'special'
            ? t.bossRaidBossAttackLogSpecial
            : t.bossRaidBossAttackLogBasic
        )
          .replace('{target}', raid.lastBossTargetName)
          .replace('{move}', latestBossMoveDisplay)
          .replace('{dmg}', raid.lastBossDamage.toLocaleString(numberLocale))
          .replace('{blocked}', raid.lastBossBlocked ? t.bossRaidBlockedTag : '')
      : null;

  return (
    <div className="p-4 sm:p-5 space-y-3.5 max-h-[82vh] overflow-y-auto ssm-scroll">
      {/* Top Bar */}
      <div className="flex items-center justify-between gap-2 bg-[#F8FAFB] border border-[#E6ECE9] rounded-xl px-3.5 py-2">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#54656F] hover:text-[#111B21] cursor-pointer whitespace-nowrap shrink-0 min-h-[34px]"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>{t.bossRaidBackBtn}</span>
        </button>

        <div className="flex items-center gap-2 min-w-0">
          {isRaidLive && !isBossCleared ? (
            <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-red-600 tabular-nums">
              <span className="w-2 h-2 rounded-full bg-red-600 animate-pulse shrink-0" />
              <span>
                {t.bossRaidEndsIn.replace(
                  '{time}',
                  formatDurationHhMmSs(timeStatus.msUntilClose)
                )}
              </span>
            </span>
          ) : isBossCleared ? (
            <span className="text-[11px] font-bold text-[#008069] truncate">
              {t.bossRaidMaxLevelCleared}
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-700 tabular-nums">
              <Clock className="w-3.5 h-3.5 shrink-0" />
              <span>
                {isTodayTarget
                  ? t.bossRaidOpensIn.replace(
                      '{time}',
                      formatDurationHhMmSs(timeStatus.msUntilOpen)
                    )
                  : targetDateStr}
              </span>
            </span>
          )}
        </div>
      </div>

      {/* Boss Stage */}
      <div className="relative rounded-2xl overflow-hidden border border-[#E6ECE9] shadow-xs bg-[#0F172A]">
        <div className="relative w-full aspect-[360/250]">
          <BattleArenaBackground timeOfDay={isRaidLive ? 'sunset' : timeInfo.id} />

          {/* Dark crimson boss vignette during live raid */}
          {isRaidLive && !isBossCleared && (
            <div
              className={`absolute inset-0 pointer-events-none transition-colors duration-300 ${
                isBossMegaReady
                  ? 'bg-gradient-to-b from-red-950/55 via-rose-950/20 to-red-950/45'
                  : 'bg-gradient-to-b from-purple-950/35 via-transparent to-red-950/30'
              }`}
              aria-hidden="true"
            />
          )}

          {/* Boss HUD Bar at top */}
          <div className="absolute top-2.5 inset-x-2.5 z-10 bg-white/95 backdrop-blur-[2px] border border-black/10 rounded-xl px-3 py-2 shadow-sm space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 min-w-0">
                <span className="px-1.5 py-0.5 rounded-md bg-red-600 text-white text-[10px] font-extrabold tracking-wide shrink-0">
                  {t.bossRaidLevelTag.replace('{level}', String(bossLevel))}
                </span>
                <span className="text-xs font-bold text-[#111B21] truncate">
                  {raid || isRaidLive ? bossName : t.bossRaidMysteryBossTitle}
                </span>
              </div>

              <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#008069] shrink-0 tabular-nums">
                <Users className="w-3.5 h-3.5" />
                <span>
                  {t.bossRaidSlotsLabel.replace('{n}', String(participantCount))}
                </span>
              </span>
            </div>

            {/* Level Progression Indicator (Lv.1 - Lv.5) */}
            <div className="grid grid-cols-5 gap-1">
              {([1, 2, 3, 4, 5] as const).map((lv) => {
                const hpNum = `${Math.round(BOSS_RAID_HP_BY_LEVEL[lv] / 1000)}k`;
                const passed = isBossCleared || bossLevel > lv;
                const active = !isBossCleared && bossLevel === lv;
                return (
                  <div
                    key={lv}
                    className={`rounded-md px-1 py-0.5 text-[9px] sm:text-[10px] font-bold text-center tabular-nums truncate ${
                      passed
                        ? 'bg-[#D9FDD3] text-[#005C4B]'
                        : active
                          ? 'bg-red-100 text-red-800 border border-red-300'
                          : 'bg-[#F0F2F5] text-[#667781]'
                    }`}
                  >
                    Lv.{lv} · {hpNum}
                  </div>
                );
              })}
            </div>

            {/* Boss HP Bar & Boss Rage Meter */}
            <div className="space-y-1">
              <div className="flex items-center justify-between text-[10px] font-bold tabular-nums">
                <span className="text-[#54656F] truncate">
                  {raid || isRaidLive ? bossSubtitle : t.bossRaidClosedBadge}
                </span>
                <span className="text-red-700 shrink-0">
                  {bossHp.toLocaleString(numberLocale)} /{' '}
                  {bossMaxHp.toLocaleString(numberLocale)} HP
                </span>
              </div>
              <div className="h-2 rounded-full bg-[#E6ECE9] overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-300 ${
                    bossHpPct > 50
                      ? 'bg-red-600'
                      : bossHpPct >= 20
                        ? 'bg-amber-500'
                        : 'bg-rose-500'
                  }`}
                  style={{ width: `${bossHpPct}%` }}
                />
              </div>

              {/* Boss Rage / Charge Meter */}
              {!isBossCleared && (
                <div className="flex items-center gap-2 pt-0.5">
                  <span
                    className={`text-[10px] font-bold shrink-0 ${
                      isBossMegaReady ? 'text-rose-700 animate-pulse' : 'text-amber-700'
                    }`}
                  >
                    {isBossMegaReady ? t.bossRaidMegaReadyAlert : `${t.bossRaidRageLabel}:`}
                  </span>
                  <div className="flex-1 h-1.5 rounded-full bg-amber-100 overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${
                        isBossMegaReady
                          ? 'bg-rose-600'
                          : bossCharge >= 60
                            ? 'bg-orange-500'
                            : 'bg-amber-500'
                      }`}
                      style={{ width: `${bossCharge}%` }}
                    />
                  </div>
                  <span className="text-[10px] font-extrabold text-amber-800 tabular-nums shrink-0">
                    {bossCharge}%
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* Fighters */}
          <div className="absolute inset-x-4 bottom-3 z-10 flex items-end justify-between pointer-events-none">
            {/* Player Pet (Left) */}
            <div className="relative flex flex-col items-center">
              {floatingBossHit && (
                <div
                  key={floatingBossHit.key}
                  className={`absolute -top-7 left-1 px-2 py-0.5 rounded-lg text-xs font-extrabold shadow-md animate-bounce whitespace-nowrap z-20 ${
                    floatingBossHit.tier === 'mega'
                      ? 'bg-rose-700 text-white ring-2 ring-amber-300'
                      : floatingBossHit.blocked
                        ? 'bg-sky-600 text-white'
                        : floatingBossHit.tier === 'special'
                          ? 'bg-orange-600 text-white'
                          : 'bg-red-600 text-white'
                  }`}
                >
                  {floatingBossHit.blocked ? '🛡️ ' : ''}
                  {floatingBossHit.tier === 'mega' ? '☄️ ' : ''}
                  -{floatingBossHit.damage.toLocaleString(numberLocale)} HP
                </div>
              )}

              {/* Player Pet HP Pill + Shield/KO */}
              <div className="mb-1 px-2 py-1 rounded-lg bg-white/95 border border-black/10 shadow-xs min-w-[116px] space-y-0.5">
                <div className="flex items-center justify-between gap-1.5 text-[10px] font-bold tabular-nums">
                  <span className="inline-flex items-center gap-0.5 text-emerald-700">
                    <Heart className="w-3 h-3 fill-emerald-500 text-emerald-600" />
                    {myPetHp}/{myPetMaxHp}
                  </span>
                  {isMyPetDefending && (
                    <span className="text-[9px] font-extrabold text-sky-700">
                      🛡️ -65%
                    </span>
                  )}
                  {isPetKo && (
                    <span className="text-[9px] font-extrabold text-rose-700">
                      {t.bossRaidDeadBadge}
                    </span>
                  )}
                </div>
                <div className="h-1.5 rounded-full bg-[#E6ECE9] overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${
                      isPetKo
                        ? 'bg-slate-400'
                        : myPetHpPct > 50
                          ? 'bg-emerald-500'
                          : myPetHpPct >= 25
                            ? 'bg-amber-500'
                            : 'bg-rose-500'
                    }`}
                    style={{ width: `${myPetHpPct}%` }}
                  />
                </div>
              </div>

              <div
                className={`relative transition-transform duration-200 ${
                  petLunge
                    ? 'translate-x-8 -translate-y-2 scale-105'
                    : petHit
                      ? '-translate-x-2 scale-95 brightness-125'
                      : isPetKo
                        ? 'opacity-45 grayscale scale-90'
                        : ''
                }`}
              >
                {isMyPetDefending && (
                  <div
                    className="absolute inset-0 rounded-full ring-2 ring-sky-400 bg-sky-400/20 animate-pulse"
                    aria-hidden="true"
                  />
                )}
                <div className={isPetKo ? '' : 'ssm-pet-walk-bob'}>
                  <PetVectorCharacter
                    species={petState.species}
                    level={petState.level}
                    equippedAccessory={petState.equippedAccessory ?? null}
                    isHappy={isBossCleared}
                    size={78}
                  />
                </div>
              </div>

              <span className="mt-0.5 px-2 py-0.5 rounded-md bg-white/90 text-[#111B21] text-[10px] font-bold shadow-xs">
                {mySnapshot.name} · Lv.{mySnapshot.level}
              </span>
            </div>

            {/* Boss Monster (Right) */}
            <div className="relative flex flex-col items-center">
              {floatingHit && (
                <div
                  key={floatingHit.key}
                  className={`absolute -top-6 right-2 px-2 py-0.5 rounded-lg text-xs font-extrabold shadow-md animate-bounce whitespace-nowrap z-20 ${
                    floatingHit.crit
                      ? 'bg-amber-400 text-slate-950'
                      : 'bg-red-600 text-white'
                  }`}
                >
                  -{floatingHit.damage.toLocaleString(numberLocale)}
                  {floatingHit.crit ? ' CRIT!' : ''}
                </div>
              )}

              <div
                className={`relative transition-transform duration-150 ${
                  bossLunge
                    ? '-translate-x-8 -translate-y-2 scale-105'
                    : bossHit
                      ? '-translate-x-2 scale-95 brightness-125'
                      : isBossCleared
                        ? 'opacity-45 grayscale scale-90'
                        : ''
                }`}
              >
                {/* Boss Aura Ring */}
                {!isBossCleared && (
                  <div
                    className={`absolute inset-1 rounded-full blur-md ${
                      isBossMegaReady ? 'opacity-75 animate-pulse' : 'opacity-45'
                    }`}
                    style={{
                      backgroundColor: isBossMegaReady ? '#E11D48' : bossArch.accentHex,
                    }}
                    aria-hidden="true"
                  />
                )}
                {/* Boss Crown */}
                <div className="absolute -top-3 left-1/2 -translate-x-1/2 z-10 text-amber-400 drop-shadow">
                  <Crown className="w-5 h-5 fill-amber-400" />
                </div>

                <div className="relative scale-x-[-1]">
                  {raid || isRaidLive ? (
                    <WildMonsterVector species={bossSpecies} size={100} />
                  ) : (
                    <WildMonsterVector species="wolf" size={94} className="opacity-70" />
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Live Action Log Strip */}
        <div className="bg-[#111B21] text-white px-3.5 py-2 text-xs font-medium space-y-1">
          <div className="flex items-center justify-between gap-2">
            <span className="truncate">
              {raid?.lastHitPetName && raid.lastHitDamage
                ? t.bossRaidLastHitLog
                    .replace('{pet}', raid.lastHitPetName)
                    .replace(
                      '{move}',
                      raid.lastHitSpecial ? `${specialMove.emoji}` : '⚔️'
                    )
                    .replace('{dmg}', raid.lastHitDamage.toLocaleString(numberLocale))
                    .replace('{crit}', raid.lastHitCrit ? ' (CRIT!)' : '')
                : isRaidLive
                  ? t.bossRaidWaitingFirstHit
                  : !isTodayTarget || timeStatus.phase === 'ended'
                    ? t.bossRaidEndedNotice
                    : t.bossRaidNotOpenYetNotice}
            </span>
            <span className="text-[11px] font-bold text-amber-300 shrink-0 tabular-nums">
              ATK {mySnapshot.effectiveAtk}
            </span>
          </div>

          {latestBossLogText && (
            <div className="flex items-center justify-between gap-2 border-t border-white/10 pt-1 text-[11px]">
              <span
                className={`truncate font-semibold ${
                  raid?.lastBossTier === 'mega'
                    ? 'text-rose-300'
                    : raid?.lastBossTier === 'special'
                      ? 'text-amber-300'
                      : 'text-red-200'
                }`}
              >
                {latestBossLogText}
              </span>
              {raid?.lastBossTier && (
                <span
                  className={`px-1.5 py-0.5 rounded text-[9px] font-extrabold shrink-0 ${
                    raid.lastBossTier === 'mega'
                      ? 'bg-rose-600 text-white'
                      : raid.lastBossTier === 'special'
                        ? 'bg-amber-500 text-slate-950'
                        : 'bg-white/15 text-white'
                  }`}
                >
                  {raid.lastBossTier === 'mega'
                    ? t.bossRaidTierMegaBadge
                    : raid.lastBossTier === 'special'
                      ? t.bossRaidTierSpecialBadge
                      : t.bossRaidTierBasicBadge}
                </span>
              )}
            </div>
          )}
        </div>
      </div>

      {errorMsg && (
        <div className="rounded-xl bg-red-50 border border-red-200 p-3 text-xs text-red-700 flex items-start gap-2">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Reward Claim Panel (when Boss Lv.3 cleared OR period >= 20:00 WIB) */}
      {myRankEntry && (canClaimNow || isAlreadyClaimed) && (
        <section
          className={`rounded-2xl border p-3.5 space-y-2.5 ${
            isAlreadyClaimed
              ? 'bg-[#F4FBF7] border-[#008069]/30'
              : 'bg-gradient-to-r from-amber-50 to-emerald-50 border-amber-300'
          }`}
        >
          {isAlreadyClaimed ? (
            <p className="text-xs font-bold text-[#005C4B] text-center">
              {t.bossRaidClaimedDone
                .replace('{coins}', String(myRankEntry.rewardCoins))
                .replace('{xp}', String(myRankEntry.rewardXp))}
            </p>
          ) : (
            <>
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h4 className="font-display text-sm font-bold text-[#111B21]">
                    {t.bossRaidClaimTitle.replace('{rank}', String(myRankEntry.rank))}
                  </h4>
                  <p className="text-[11px] text-[#54656F]">{t.bossRaidClaimDesc}</p>
                </div>
                <span className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-white border border-amber-200 text-xs font-bold text-amber-800 shrink-0 tabular-nums">
                  <Coins className="w-3.5 h-3.5 text-amber-600" />
                  +{myRankEntry.rewardCoins} · +{myRankEntry.rewardXp} XP
                </span>
              </div>

              <button
                type="button"
                disabled={claiming}
                onClick={() => void handleClaimReward()}
                className="w-full min-h-[44px] px-4 py-2.5 rounded-xl bg-[#25D366] hover:bg-[#1FB858] disabled:opacity-60 text-white text-xs font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
              >
                <Gift className="w-4 h-4 shrink-0" />
                <span>
                  {claiming
                    ? t.bossRaidClaimingBtn
                    : t.bossRaidClaimBtn
                        .replace('{coins}', String(myRankEntry.rewardCoins))
                        .replace('{xp}', String(myRankEntry.rewardXp))}
                </span>
              </button>
            </>
          )}
        </section>
      )}

      {/* Combat Controls (only when raid is open 18:00-20:00 WIB & boss active) */}
      {isRaidLive && !isBossCleared ? (
        isRaidFullForMe ? (
          <div className="rounded-xl bg-amber-50 border border-amber-200 p-3 text-xs text-amber-900 flex items-start gap-2">
            <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5 text-amber-700" />
            <span>{t.bossRaidFullNotice}</span>
          </div>
        ) : (
          <div className="space-y-2">
            {isPetKo ? (
              <div className="rounded-xl bg-rose-50 border border-rose-200 p-3 text-xs font-bold text-rose-800 text-center tabular-nums">
                {t.bossRaidPetKoStatus.replace(
                  '{dmg}',
                  (myParticipant?.damage ?? 0).toLocaleString(numberLocale)
                )}
              </div>
            ) : isMyPetDefending ? (
              <div className="rounded-xl bg-sky-50 border border-sky-200 px-3 py-1.5 text-[11px] font-bold text-sky-800 text-center">
                {t.bossRaidShieldActive}
              </div>
            ) : null}

            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                disabled={attacking || isPetKo || attackCdRemainingMs > 0}
                onClick={() => void handleCombatAction('attack')}
                className="min-h-[48px] px-2.5 py-2 rounded-xl bg-[#008069] hover:bg-[#006B57] disabled:bg-[#E6ECE9] disabled:text-[#667781] text-white text-[11px] sm:text-xs font-bold flex items-center justify-center gap-1 transition-colors cursor-pointer disabled:cursor-not-allowed tabular-nums"
              >
                <Swords className="w-4 h-4 shrink-0" />
                <span className="truncate">
                  {attackCdRemainingMs > 0
                    ? t.bossRaidCooldownSec.replace(
                        '{s}',
                        String(Math.ceil(attackCdRemainingMs / 1000))
                      )
                    : t.bossRaidAttackBtn}
                </span>
              </button>

              <button
                type="button"
                disabled={attacking || isPetKo || specialCdRemainingMs > 0}
                onClick={() => void handleCombatAction('special')}
                className="min-h-[48px] px-2.5 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 disabled:bg-[#E6ECE9] disabled:text-[#667781] text-white text-[11px] sm:text-xs font-bold flex items-center justify-center gap-1 transition-colors cursor-pointer disabled:cursor-not-allowed tabular-nums"
              >
                <Flame className="w-4 h-4 shrink-0" />
                <span className="truncate">
                  {specialCdRemainingMs > 0
                    ? t.bossRaidCooldownSec.replace(
                        '{s}',
                        String(Math.ceil(specialCdRemainingMs / 1000))
                      )
                    : t.bossRaidSpecialBtn.replace('{skill}', specialMove.name)}
                </span>
              </button>

              <button
                type="button"
                disabled={attacking || isPetKo || defendCdRemainingMs > 0}
                onClick={() => void handleCombatAction('defend')}
                className="min-h-[48px] px-2.5 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 disabled:bg-[#E6ECE9] disabled:text-[#667781] text-white text-[11px] sm:text-xs font-bold flex items-center justify-center gap-1 transition-colors cursor-pointer disabled:cursor-not-allowed tabular-nums"
              >
                <Shield className="w-4 h-4 shrink-0" />
                <span className="truncate">
                  {defendCdRemainingMs > 0
                    ? t.bossRaidCooldownSec.replace(
                        '{s}',
                        String(Math.ceil(defendCdRemainingMs / 1000))
                      )
                    : t.bossRaidDefendBtn}
                </span>
              </button>
            </div>
          </div>
        )
      ) : !isRaidLive && !canClaimNow && !isAlreadyClaimed ? (
        <div className="rounded-xl bg-[#F8FAFB] border border-[#E6ECE9] p-3 text-xs text-[#54656F] space-y-1">
          <p className="font-semibold text-[#111B21]">
            {timeStatus.phase === 'ended' || !isTodayTarget
              ? t.bossRaidEndedNotice
              : t.bossRaidNotOpenYetNotice}
          </p>
          <p className="text-[11px]">{t.bossRaidHpScaleHint}</p>
        </div>
      ) : null}

      {/* Live Damage Leaderboard (#1 - #5) */}
      <section className="rounded-2xl border border-[#E6ECE9] bg-white p-3.5 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Trophy className="w-4 h-4 text-amber-500 shrink-0" />
            <h3 className="font-display text-sm font-bold text-[#111B21]">
              {t.bossRaidLeaderboardTitle}
            </h3>
          </div>
          <span className="text-[11px] font-bold text-[#008069] tabular-nums">
            {participantCount}/{BOSS_RAID_MAX_PARTICIPANTS}
          </span>
        </div>

        <p className="text-[11px] text-[#54656F]">{t.bossRaidRewardTierHint}</p>

        {leaderboard.length === 0 ? (
          <div className="rounded-xl bg-[#F8FAFB] border border-[#E6ECE9] p-4 text-center text-xs text-[#667781]">
            {t.bossRaidLeaderboardEmpty}
          </div>
        ) : (
          <div className="space-y-2">
            {leaderboard.map((entry) => {
              const isMe = entry.uid === currentUser.uid;
              const rankMedal =
                entry.rank === 1
                  ? '🥇'
                  : entry.rank === 2
                    ? '🥈'
                    : entry.rank === 3
                      ? '🥉'
                      : `#${entry.rank}`;
              return (
                <div
                  key={entry.uid}
                  className={`rounded-xl border p-2.5 flex items-center justify-between gap-2.5 ${
                    isMe
                      ? 'bg-[#F4FBF7] border-[#008069]/40'
                      : 'bg-[#F8FAFB] border-[#E6ECE9]'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0 flex-1">
                    <span className="w-6 text-center text-xs font-extrabold shrink-0">
                      {rankMedal}
                    </span>

                    <div className="w-9 h-9 rounded-lg bg-white border border-[#E6ECE9] flex items-center justify-center shrink-0 overflow-hidden">
                      <PetVectorCharacter
                        species={entry.petSpecies}
                        level={entry.petLevel}
                        equippedAccessory={entry.petAccessory ?? null}
                        size={34}
                      />
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <p className="text-xs font-bold text-[#111B21] truncate">
                          {entry.petName} (Lv.{entry.petLevel})
                        </p>
                        {isMe && (
                          <span className="text-[10px] font-bold text-[#008069] shrink-0">
                            ({t.youLabel})
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-[#54656F] truncate">
                        {entry.ownerName} ·{' '}
                        {t.bossRaidAttacksCount.replace('{n}', String(entry.attacks))}
                        {isParticipantDefeated(entry) ? ` · ${t.bossRaidDeadBadge}` : ''}
                      </p>
                    </div>
                  </div>

                  <div className="text-right shrink-0 tabular-nums">
                    <p className="text-xs font-extrabold text-red-700">
                      {t.bossRaidDamageLabel.replace(
                        '{dmg}',
                        entry.damage.toLocaleString(numberLocale)
                      )}{' '}
                      <span className="text-[10px] font-semibold text-[#54656F]">
                        ({entry.damageSharePct}%)
                      </span>
                    </p>
                    <p className="text-[10px] font-bold text-[#008069]">
                      {t.bossRaidRewardPair
                        .replace('{coins}', String(entry.rewardCoins))
                        .replace('{xp}', String(entry.rewardXp))}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};
