import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  Clock,
  Coins,
  Crown,
  Flame,
  Gift,
  ShieldAlert,
  Swords,
  Trophy,
  Users,
} from 'lucide-react';
import type { DailyBossRaid, UserPet, UserProfile } from '../types/chat';
import { useTranslation } from '../i18n/LanguageContext';
import {
  attackDailyBossRaid,
  claimDailyBossRaidReward,
  initializeDailyBossRaidIfNeeded,
} from '../services/ssmService';
import { buildBattlePetSnapshot, getSpecialMoveInfo } from '../utils/petBattleUtils';
import {
  BOSS_RAID_ATTACK_COOLDOWN_MS,
  BOSS_RAID_HP_BY_LEVEL,
  BOSS_RAID_MAX_PARTICIPANTS,
  BOSS_RAID_SPECIAL_COOLDOWN_MS,
  canClaimBossRaidReward,
  formatDurationHhMmSs,
  getBossArchetype,
  getBossDisplayName,
  getBossSubtitle,
  getSortedBossRaidLeaderboard,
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
  const [petLunge, setPetLunge] = useState(false);
  const [bossHit, setBossHit] = useState(false);
  const [floatingHit, setFloatingHit] = useState<{
    damage: number;
    crit: boolean;
    key: number;
  } | null>(null);

  const lastHitAtRef = useRef<number | null>(null);
  const animTimerRef = useRef<number | null>(null);
  const initAttemptedRef = useRef<string | null>(null);

  const isTodayTarget = targetDateStr === timeStatus.dateStr;
  const isRaidLive = isTodayTarget && timeStatus.isOpen;

  useEffect(() => {
    if (!isRaidLive || raid) return;
    if (initAttemptedRef.current === targetDateStr) return;
    initAttemptedRef.current = targetDateStr;
    void initializeDailyBossRaidIfNeeded(targetDateStr).catch(() => {});
  }, [isRaidLive, raid, targetDateStr]);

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

  useEffect(() => {
    return () => {
      if (animTimerRef.current !== null) {
        window.clearTimeout(animTimerRef.current);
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

  const attackCdRemainingMs = Math.max(0, attackCooldownUntil - nowMs);
  const specialCdRemainingMs = Math.max(0, specialCooldownUntil - nowMs);

  const bossLevel = raid?.bossLevel ?? 1;
  const bossMaxHp = raid?.bossMaxHp ?? BOSS_RAID_HP_BY_LEVEL[1];
  const bossHp = raid ? raid.bossHp : BOSS_RAID_HP_BY_LEVEL[1];
  const bossHpPct =
    bossMaxHp > 0 ? Math.max(0, Math.min(100, (bossHp / bossMaxHp) * 100)) : 0;

  const bossSpecies = raid?.bossSpecies ?? 'wolf';
  const bossArch = getBossArchetype(bossSpecies);
  const bossName = getBossDisplayName(bossSpecies, language);
  const bossSubtitle = getBossSubtitle(bossSpecies, language);

  const handleAttack = async (actionType: 'attack' | 'special') => {
    if (attacking || !isRaidLive || isBossCleared || isRaidFullForMe) return;
    if (actionType === 'attack' && attackCdRemainingMs > 0) return;
    if (actionType === 'special' && specialCdRemainingMs > 0) return;

    unlockGameAudio();
    setErrorMsg(null);
    setAttacking(true);
    setPetLunge(true);

    if (isSoundEnabled) {
      playGameTone(actionType === 'special' ? 'fireDragon' : 'attackHit');
    }

    const now = Date.now();
    setAttackCooldownUntil(now + BOSS_RAID_ATTACK_COOLDOWN_MS);
    if (actionType === 'special') {
      setSpecialCooldownUntil(now + BOSS_RAID_SPECIAL_COOLDOWN_MS);
    }

    try {
      const res = await attackDailyBossRaid({
        dateStr: targetDateStr,
        currentUser,
        pet: petState,
        actionType,
      });

      if (petState.bossRaidDate !== targetDateStr) {
        onParticipatedDate(targetDateStr);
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
      }
    } catch (err) {
      const code = err instanceof Error ? err.message : '';
      if (code === 'RAID_FULL') {
        setErrorMsg(t.bossRaidErrFull);
      } else if (code === 'RAID_ALREADY_CLEARED') {
        setErrorMsg(t.bossRaidErrCleared);
      } else if (code === 'RAID_CLOSED') {
        setErrorMsg(t.bossRaidErrClosed);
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
        <div className="relative w-full aspect-[360/225]">
          <BattleArenaBackground timeOfDay={isRaidLive ? 'sunset' : timeInfo.id} />

          {/* Dark crimson boss vignette during live raid */}
          {isRaidLive && !isBossCleared && (
            <div
              className="absolute inset-0 bg-gradient-to-b from-purple-950/35 via-transparent to-red-950/30 pointer-events-none"
              aria-hidden="true"
            />
          )}

          {/* Boss HUD Bar at top */}
          <div className="absolute top-2.5 inset-x-2.5 z-10 bg-white/94 backdrop-blur-[2px] border border-black/10 rounded-xl px-3 py-2 shadow-sm space-y-1.5">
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

            {/* Level Progression Indicator */}
            <div className="grid grid-cols-3 gap-1">
              {([1, 2, 3] as const).map((lv) => {
                const hpNum = BOSS_RAID_HP_BY_LEVEL[lv].toLocaleString(numberLocale);
                const passed = isBossCleared || bossLevel > lv;
                const active = !isBossCleared && bossLevel === lv;
                return (
                  <div
                    key={lv}
                    className={`rounded-md px-1.5 py-0.5 text-[10px] font-bold text-center tabular-nums truncate ${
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

            {/* Boss HP Bar */}
            <div className="space-y-0.5">
              <div className="flex items-center justify-between text-[10px] font-bold tabular-nums">
                <span className="text-[#54656F] truncate">
                  {raid || isRaidLive ? bossSubtitle : t.bossRaidClosedBadge}
                </span>
                <span className="text-red-700 shrink-0">
                  {bossHp.toLocaleString(numberLocale)} /{' '}
                  {bossMaxHp.toLocaleString(numberLocale)} HP
                </span>
              </div>
              <div className="h-2.5 rounded-full bg-[#E6ECE9] overflow-hidden">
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
            </div>
          </div>

          {/* Fighters */}
          <div className="absolute inset-x-4 bottom-3 z-10 flex items-end justify-between pointer-events-none">
            {/* Player Pet (Left) */}
            <div
              className={`flex flex-col items-center transition-transform duration-200 ${
                petLunge ? 'translate-x-8 -translate-y-2 scale-105' : ''
              }`}
            >
              <div className="ssm-pet-walk-bob">
                <PetVectorCharacter
                  species={petState.species}
                  level={petState.level}
                  equippedAccessory={petState.equippedAccessory ?? null}
                  isHappy={isBossCleared}
                  size={82}
                />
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
                  className={`absolute -top-6 right-2 px-2 py-0.5 rounded-lg text-xs font-extrabold shadow-md animate-bounce whitespace-nowrap ${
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
                className={`relative transition-transform duration-200 ${
                  bossHit
                    ? '-translate-x-2 scale-95 brightness-125'
                    : isBossCleared
                      ? 'opacity-45 grayscale scale-90'
                      : ''
                }`}
              >
                {/* Boss Aura Ring */}
                {!isBossCleared && (
                  <div
                    className="absolute inset-1 rounded-full blur-md opacity-45"
                    style={{ backgroundColor: bossArch.accentHex }}
                    aria-hidden="true"
                  />
                )}
                {/* Boss Crown */}
                <div className="absolute -top-3 left-1/2 -translate-x-1/2 z-10 text-amber-400 drop-shadow">
                  <Crown className="w-5 h-5 fill-amber-400" />
                </div>

                <div className="relative scale-x-[-1]">
                  {raid || isRaidLive ? (
                    <WildMonsterVector species={bossSpecies} size={102} />
                  ) : (
                    <WildMonsterVector species="wolf" size={96} className="opacity-70" />
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Live Action Log Strip */}
        <div className="bg-[#111B21] text-white px-3.5 py-2 text-xs font-medium flex items-center justify-between gap-2">
          <span className="truncate">
            {raid?.lastHitPetName && raid.lastHitDamage
              ? t.bossRaidLastHitLog
                  .replace('{pet}', raid.lastHitPetName)
                  .replace(
                    '{move}',
                    raid.lastHitSpecial
                      ? `${specialMove.emoji}`
                      : '⚔️'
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
                  <p className="text-[11px] text-[#54656F]">
                    {t.bossRaidClaimDesc}
                  </p>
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
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              disabled={attacking || attackCdRemainingMs > 0}
              onClick={() => void handleAttack('attack')}
              className="min-h-[48px] px-3 py-2.5 rounded-xl bg-[#008069] hover:bg-[#006B57] disabled:bg-[#E6ECE9] disabled:text-[#667781] text-white text-xs font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer disabled:cursor-not-allowed tabular-nums"
            >
              <Swords className="w-4 h-4 shrink-0" />
              <span>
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
              disabled={attacking || specialCdRemainingMs > 0}
              onClick={() => void handleAttack('special')}
              className="min-h-[48px] px-3 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-600 disabled:bg-[#E6ECE9] disabled:text-[#667781] text-white text-xs font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer disabled:cursor-not-allowed tabular-nums"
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
