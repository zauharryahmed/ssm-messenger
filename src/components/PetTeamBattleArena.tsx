import React, { useEffect, useRef, useState } from 'react';
import { ArrowLeft, RotateCcw, Shield, Sparkles, Swords, Trophy } from 'lucide-react';
import { useTranslation } from '../i18n/LanguageContext';
import type { PetBattleActionType } from '../types/chat';
import {
  buildTeamRoundExecutionQueue,
  generateEnemyTeamPlans,
  getSpecialMoveInfo,
  isWildMonsterSpecies,
  type TeamBattleUnit,
  type TeamQueuedAction,
  type TeamRoundExecutionStep,
} from '../utils/petBattleUtils';
import { playGameTone } from '../utils/ticTacToeUtils';
import { PetVectorCharacter, WildMonsterVector } from './PetVectorArt';

interface PetTeamBattleArenaProps {
  initialAllies: TeamBattleUnit[];
  initialEnemies: TeamBattleUnit[];
  mainPetName: string;
  rewardXp: number;
  rewardCoins: number;
  isSoundEnabled: boolean;
  onFinish: (didWin: boolean) => void;
  onExit: () => void;
}

export const PetTeamBattleArena: React.FC<PetTeamBattleArenaProps> = ({
  initialAllies,
  initialEnemies,
  mainPetName,
  rewardXp,
  rewardCoins,
  isSoundEnabled,
  onFinish,
  onExit,
}) => {
  const { t, language } = useTranslation();

  const [roundNum, setRoundNum] = useState(1);
  const [allies, setAllies] = useState<TeamBattleUnit[]>(initialAllies);
  const [enemies, setEnemies] = useState<TeamBattleUnit[]>(initialEnemies);
  const [enemyPlans, setEnemyPlans] = useState<Record<string, TeamQueuedAction>>(() =>
    generateEnemyTeamPlans(initialEnemies, initialAllies)
  );
  const [allyPlans, setAllyPlans] = useState<Record<string, TeamQueuedAction>>({});
  const [selectedAllyId, setSelectedAllyId] = useState<string>(
    () => initialAllies[0]?.id ?? ''
  );
  const [selectedTargetId, setSelectedTargetId] = useState<string>(
    () => initialEnemies[0]?.id ?? ''
  );

  const [isExecuting, setIsExecuting] = useState(false);
  const [activeActorId, setActiveActorId] = useState<string | null>(null);
  const [activeTargetId, setActiveTargetId] = useState<string | null>(null);
  const [roundLog, setRoundLog] = useState<string>(() => t.petTeamQueueRuleTip);
  const [winner, setWinner] = useState<'ally' | 'enemy' | null>(null);

  const execTimersRef = useRef<number[]>([]);
  const rewardReportedRef = useRef(false);

  const clearExecTimers = () => {
    execTimersRef.current.forEach((id) => window.clearTimeout(id));
    execTimersRef.current = [];
  };

  useEffect(() => {
    return () => {
      clearExecTimers();
    };
  }, []);

  const livingAllies = allies.filter((a) => a.hp > 0);
  const livingEnemies = enemies.filter((e) => e.hp > 0);

  const activeAlly =
    livingAllies.find((a) => a.id === selectedAllyId) ?? livingAllies[0] ?? null;
  const activeTarget =
    livingEnemies.find((e) => e.id === selectedTargetId) ?? livingEnemies[0] ?? null;

  const queuedCount = livingAllies.filter((a) => Boolean(allyPlans[a.id])).length;
  const allAlliesQueued = livingAllies.length > 0 && queuedCount === livingAllies.length;

  const assignAllyAction = (action: PetBattleActionType) => {
    if (isExecuting || winner !== null || !activeAlly) return;
    if (action === 'special' && activeAlly.cooldown > 0) return;

    const targetId = action === 'defend' ? undefined : activeTarget?.id ?? livingEnemies[0]?.id;
    const nextPlans: Record<string, TeamQueuedAction> = {
      ...allyPlans,
      [activeAlly.id]: {
        actorId: activeAlly.id,
        action,
        targetId,
      },
    };
    setAllyPlans(nextPlans);

    if (isSoundEnabled) playGameTone('move');

    // Auto-select next unqueued alive ally pet for fast flow
    const nextUnqueued = livingAllies.find((a) => a.id !== activeAlly.id && !nextPlans[a.id]);
    if (nextUnqueued) {
      setSelectedAllyId(nextUnqueued.id);
    }
  };

  const handleResetQueue = () => {
    if (isExecuting || winner !== null) return;
    setAllyPlans({});
    if (livingAllies[0]) {
      setSelectedAllyId(livingAllies[0].id);
    }
  };

  const handleExecuteRound = () => {
    if (!allAlliesQueued || isExecuting || winner !== null) return;

    clearExecTimers();
    setIsExecuting(true);

    const steps: TeamRoundExecutionStep[] = buildTeamRoundExecutionQueue({
      allies,
      enemies,
      allyPlans,
      enemyPlans,
      lang: language,
    });

    if (steps.length === 0) {
      setIsExecuting(false);
      return;
    }

    steps.forEach((step, index) => {
      const timerId = window.setTimeout(() => {
        setActiveActorId(step.skippedDead ? null : step.actorId);
        setActiveTargetId(step.targetId);
        setAllies(step.alliesSnapshot);
        setEnemies(step.enemiesSnapshot);
        setRoundLog(step.logText);

        if (isSoundEnabled && !step.skippedDead) {
          playGameTone(step.action === 'defend' ? 'move' : 'moveX');
        }

        const isLast = index === steps.length - 1;
        if (isLast) {
          const finishTimer = window.setTimeout(() => {
            setActiveActorId(null);
            setActiveTargetId(null);

            if (step.winner !== null) {
              setWinner(step.winner);
              setIsExecuting(false);
              if (!rewardReportedRef.current) {
                rewardReportedRef.current = true;
                if (isSoundEnabled) {
                  playGameTone(step.winner === 'ally' ? 'win' : 'lose');
                }
                onFinish(step.winner === 'ally');
              }
              return;
            }

            // Prepare next planning round: clear round-long Defend shields
            const resetAllies = step.alliesSnapshot.map((u) => ({ ...u, defending: false }));
            const resetEnemies = step.enemiesSnapshot.map((u) => ({ ...u, defending: false }));
            const nextAliveAllies = resetAllies.filter((u) => u.hp > 0);
            const nextAliveEnemies = resetEnemies.filter((u) => u.hp > 0);

            setAllies(resetAllies);
            setEnemies(resetEnemies);
            setAllyPlans({});
            setEnemyPlans(generateEnemyTeamPlans(resetEnemies, resetAllies));
            if (nextAliveAllies[0]) setSelectedAllyId(nextAliveAllies[0].id);
            if (nextAliveEnemies[0]) setSelectedTargetId(nextAliveEnemies[0].id);
            setRoundNum((prev) => prev + 1);
            setIsExecuting(false);
          }, 480);
          execTimersRef.current.push(finishTimer);
        }
      }, index * 580);
      execTimersRef.current.push(timerId);
    });
  };

  const renderQueuedSummary = (unit: TeamBattleUnit) => {
    const plan = allyPlans[unit.id];
    if (!plan) return null;
    const targetObj = enemies.find((e) => e.id === plan.targetId);
    const targetShort = targetObj ? targetObj.name : '#1';
    if (plan.action === 'defend') return t.petTeamActionQueuedDef;
    if (plan.action === 'special') {
      return t.petTeamActionQueuedSpc.replace('{target}', targetShort);
    }
    return t.petTeamActionQueuedAtk.replace('{target}', targetShort);
  };

  const renderEnemyIntent = (enemy: TeamBattleUnit) => {
    if (enemy.hp <= 0 || winner !== null) return null;
    const plan = enemyPlans[enemy.id];
    if (!plan) return null;
    if (plan.action === 'defend') return t.petTeamIntentDefend;
    const targetAlly = allies.find((a) => a.id === plan.targetId);
    const slotTag = targetAlly ? ` #${targetAlly.slotIndex + 1}` : '';
    return `${plan.action === 'special' ? t.petTeamIntentSpecial : t.petTeamIntentAttack}${slotTag}`;
  };

  return (
    <div className="p-3.5 sm:p-4 space-y-3">
      {/* Arena Header Bar */}
      <div className="flex items-center justify-between gap-2 bg-[#F8FAFB] border border-[#E6ECE9] rounded-xl px-3 py-2">
        <button
          type="button"
          onClick={() => {
            clearExecTimers();
            onExit();
          }}
          className="inline-flex items-center gap-1 text-xs font-semibold text-[#54656F] hover:text-[#111B21] cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>{t.petTeamBackBtn}</span>
        </button>

        <span className="text-xs font-bold text-[#008069] tabular-nums">
          {t.petTeamArenaTitle} · {t.petTeamRoundLabel.replace('{n}', String(roundNum))}
        </span>
      </div>

      {/* Squad Battleground (2v2 / 3v3) */}
      <div className="grid grid-cols-2 gap-2.5">
        {/* Ally Squad */}
        <div className="space-y-2">
          {allies.map((unit) => {
            const isDead = unit.hp <= 0;
            const isSelected = !isExecuting && winner === null && activeAlly?.id === unit.id;
            const isActing = activeActorId === unit.id;
            const isHit = activeTargetId === unit.id;
            const hpPct = Math.max(0, Math.min(100, Math.round((unit.hp / unit.maxHp) * 100)));
            const queuedText = renderQueuedSummary(unit);

            return (
              <button
                key={unit.id}
                type="button"
                disabled={isDead || isExecuting || winner !== null}
                onClick={() => setSelectedAllyId(unit.id)}
                className={`w-full text-left rounded-xl border p-2 transition-all ${
                  isDead
                    ? 'bg-[#F8FAFB] border-[#E6ECE9] opacity-55 grayscale cursor-not-allowed'
                    : isActing
                      ? 'bg-[#D9FDD3] border-[#008069] ring-2 ring-[#008069] cursor-pointer'
                      : isHit
                        ? 'bg-red-50 border-red-400 ring-1 ring-red-400 cursor-pointer'
                        : isSelected
                          ? 'bg-[#E7F8F2] border-[#008069] ring-1 ring-[#008069] cursor-pointer'
                          : 'bg-white border-[#E6ECE9] hover:border-[#008069]/50 cursor-pointer'
                }`}
              >
                <div className="flex items-center gap-2">
                  <div className="w-10 h-10 rounded-lg bg-[#F8FAFB] border border-[#E6ECE9] flex items-center justify-center shrink-0 overflow-hidden">
                    {!isWildMonsterSpecies(unit.species) ? (
                      <PetVectorCharacter
                        species={unit.species}
                        level={unit.level}
                        equippedAccessory={unit.equippedAccessory ?? null}
                        isSad={isDead}
                        size={36}
                      />
                    ) : (
                      <WildMonsterVector species={unit.species} size={36} />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-[11px] font-bold text-[#111B21] truncate">
                        #{unit.slotIndex + 1} {unit.name}
                      </span>
                      {unit.defending && (
                        <span className="text-[10px] font-bold text-sky-700 shrink-0">🛡️</span>
                      )}
                    </div>
                    <div className="h-1.5 rounded-full bg-[#E6ECE9] overflow-hidden mt-1">
                      <div
                        className={`h-full rounded-full transition-all duration-300 ${
                          hpPct < 30 ? 'bg-red-500' : 'bg-[#25D366]'
                        }`}
                        style={{ width: `${hpPct}%` }}
                      />
                    </div>
                    <div className="flex items-center justify-between text-[10px] font-semibold text-[#54656F] mt-0.5 tabular-nums">
                      <span>
                        {isDead ? t.petTeamKoBadge : `${unit.hp}/${unit.maxHp}`}
                      </span>
                      <span>Lv.{unit.level}</span>
                    </div>
                  </div>
                </div>
                {queuedText && !isDead && (
                  <p className="mt-1 px-1.5 py-0.5 rounded bg-[#008069]/10 text-[#005C4B] text-[10px] font-bold truncate">
                    {queuedText}
                  </p>
                )}
              </button>
            );
          })}
        </div>

        {/* Enemy Squad */}
        <div className="space-y-2">
          {enemies.map((unit) => {
            const isDead = unit.hp <= 0;
            const isTargeted =
              !isExecuting && winner === null && activeTarget?.id === unit.id;
            const isActing = activeActorId === unit.id;
            const isHit = activeTargetId === unit.id;
            const hpPct = Math.max(0, Math.min(100, Math.round((unit.hp / unit.maxHp) * 100)));
            const intentLabel = renderEnemyIntent(unit);

            return (
              <button
                key={unit.id}
                type="button"
                disabled={isDead || isExecuting || winner !== null}
                onClick={() => setSelectedTargetId(unit.id)}
                className={`w-full text-left rounded-xl border p-2 transition-all ${
                  isDead
                    ? 'bg-[#F8FAFB] border-[#E6ECE9] opacity-55 grayscale cursor-not-allowed'
                    : isActing
                      ? 'bg-amber-50 border-amber-500 ring-2 ring-amber-400 cursor-pointer'
                      : isHit
                        ? 'bg-red-50 border-red-400 ring-1 ring-red-400 cursor-pointer'
                        : isTargeted
                          ? 'bg-red-50/70 border-red-400 ring-1 ring-red-400 cursor-pointer'
                          : 'bg-white border-[#E6ECE9] hover:border-red-300 cursor-pointer'
                }`}
              >
                <div className="flex items-center gap-2">
                  <div className="w-10 h-10 rounded-lg bg-slate-900/5 border border-[#E6ECE9] flex items-center justify-center shrink-0 overflow-hidden scale-x-[-1]">
                    <WildMonsterVector species={unit.species} size={36} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-[11px] font-bold text-[#111B21] truncate">
                        {unit.name}
                      </span>
                      {unit.defending && (
                        <span className="text-[10px] font-bold text-sky-700 shrink-0">🛡️</span>
                      )}
                    </div>
                    <div className="h-1.5 rounded-full bg-[#E6ECE9] overflow-hidden mt-1">
                      <div
                        className="h-full rounded-full bg-red-500 transition-all duration-300"
                        style={{ width: `${hpPct}%` }}
                      />
                    </div>
                    <div className="flex items-center justify-between text-[10px] font-semibold text-[#54656F] mt-0.5 tabular-nums">
                      <span>
                        {isDead ? t.petTeamKoBadge : `${unit.hp}/${unit.maxHp}`}
                      </span>
                      <span>Lv.{unit.level}</span>
                    </div>
                  </div>
                </div>
                {intentLabel && !isDead && (
                  <p className="mt-1 px-1.5 py-0.5 rounded bg-amber-50 text-amber-800 border border-amber-200 text-[10px] font-bold truncate">
                    {intentLabel}
                  </p>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Battle Log */}
      <div className="rounded-xl bg-[#F8FAFB] border border-[#E6ECE9] px-3 py-2 text-xs font-medium text-[#111B21]">
        {roundLog}
      </div>

      {/* Controls or End Banner */}
      {winner !== null ? (
        <div
          className={`rounded-2xl border p-4 text-center space-y-3 ${
            winner === 'ally'
              ? 'bg-[#E7F8F2] border-[#008069]/35'
              : 'bg-red-50 border-red-200'
          }`}
        >
          <div className="flex items-center justify-center gap-2 text-sm font-bold text-[#111B21]">
            <Trophy
              className={`w-5 h-5 ${
                winner === 'ally' ? 'text-[#008069]' : 'text-red-500'
              }`}
            />
            <span>
              {winner === 'ally'
                ? t.petTeamWonBanner
                    .replace('{xp}', String(rewardXp))
                    .replace('{coins}', String(rewardCoins))
                    .replace('{mainPet}', mainPetName)
                : t.petTeamLostBanner}
            </span>
          </div>
          <button
            type="button"
            onClick={onExit}
            className="w-full min-h-[42px] px-4 py-2 rounded-xl bg-[#008069] hover:bg-[#006B57] text-white text-xs font-bold cursor-pointer transition-colors"
          >
            {t.petTeamBackBtn}
          </button>
        </div>
      ) : (
        <div className="rounded-2xl border border-[#E6ECE9] bg-white p-3 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-bold text-[#111B21]">
              {t.petTeamPlanTitle
                .replace('{done}', String(queuedCount))
                .replace('{total}', String(livingAllies.length))}
            </p>
            {queuedCount > 0 && !isExecuting && (
              <button
                type="button"
                onClick={handleResetQueue}
                className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#54656F] hover:text-[#111B21] cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" />
                <span>{t.petTeamUndoBtn}</span>
              </button>
            )}
          </div>

          {activeAlly && !isExecuting && (
            <>
              <div className="flex items-center justify-between gap-2 text-[11px] text-[#54656F]">
                <span className="font-semibold text-[#008069]">
                  {t.petTeamActiveUnitPrompt
                    .replace('{name}', activeAlly.name)
                    .replace('{slot}', String(activeAlly.slotIndex + 1))}
                </span>
                <span className="truncate">
                  {t.petTeamTargetLabel} <strong className="text-[#111B21]">{activeTarget?.name ?? '-'}</strong>
                </span>
              </div>

              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => assignAllyAction('attack')}
                  className="min-h-[40px] px-2 py-2 rounded-xl bg-[#008069] hover:bg-[#006B57] text-white text-xs font-bold flex items-center justify-center gap-1 transition-colors cursor-pointer"
                >
                  <Swords className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">
                    {language === 'en' ? 'Attack' : 'Serang'}
                  </span>
                </button>

                <button
                  type="button"
                  disabled={activeAlly.cooldown > 0}
                  onClick={() => assignAllyAction('special')}
                  className={`min-h-[40px] px-2 py-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1 transition-colors ${
                    activeAlly.cooldown > 0
                      ? 'bg-[#E6ECE9] text-[#667781] cursor-not-allowed'
                      : 'bg-amber-500 hover:bg-amber-600 text-white cursor-pointer'
                  }`}
                >
                  <Sparkles className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">
                    {activeAlly.cooldown > 0
                      ? `CD (${activeAlly.cooldown})`
                      : getSpecialMoveInfo(activeAlly.species, language).name}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => assignAllyAction('defend')}
                  className="min-h-[40px] px-2 py-2 rounded-xl border border-sky-300 bg-sky-50 hover:bg-sky-100 text-sky-900 text-xs font-bold flex items-center justify-center gap-1 transition-colors cursor-pointer"
                >
                  <Shield className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">
                    {language === 'en' ? 'Defend' : 'Bertahan'}
                  </span>
                </button>
              </div>
            </>
          )}

          <button
            type="button"
            disabled={!allAlliesQueued || isExecuting}
            onClick={handleExecuteRound}
            className={`w-full min-h-[44px] px-4 py-2.5 rounded-xl text-xs font-bold transition-colors ${
              allAlliesQueued && !isExecuting
                ? 'bg-[#25D366] hover:bg-[#1FB858] text-white cursor-pointer'
                : 'bg-[#E6ECE9] text-[#667781] cursor-not-allowed'
            }`}
          >
            {isExecuting ? t.petTeamExecutingBtn : t.petTeamExecuteBtn}
          </button>
        </div>
      )}
    </div>
  );
};
