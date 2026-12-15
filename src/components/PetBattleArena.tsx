import React, { useEffect, useRef, useState } from 'react';
import { ArrowLeft, RotateCcw, Shield, Swords, Zap } from 'lucide-react';
import type {
  BattlePetSnapshot,
  BattlePetSpecies,
  PetBattleActionType,
  PetBattleLastAction,
  PetSpecies,
} from '../types/chat';
import { useTranslation } from '../i18n/LanguageContext';
import {
  getSpecialMoveInfo,
  getWildMonsterDisplayName,
  isWildMonsterSpecies,
} from '../utils/petBattleUtils';
import { getPetTimeOfDayInfo } from '../utils/petUtils';
import { playGameTone, type GameSoundType } from '../utils/ticTacToeUtils';
import { BattleArenaBackground, PetBattleVfxOverlay } from './PetBattleVfx';
import { PetVectorCharacter, WildMonsterVector } from './PetVectorArt';

interface PetBattleArenaProps {
  mode: 'bot' | 'multi';
  leftPet: BattlePetSnapshot;
  rightPet: BattlePetSnapshot;
  leftHp: number;
  rightHp: number;
  leftCooldown: number;
  rightCooldown: number;
  leftDefending: boolean;
  rightDefending: boolean;
  leftOwnerLabel: string;
  rightOwnerLabel: string;
  isMyTurn: boolean;
  isBotThinking?: boolean;
  isFinished: boolean;
  isFinishedByExit?: boolean;
  didIWin: boolean;
  lastAction: PetBattleLastAction | null;
  lastLog: string;
  submitting?: boolean;
  rematchDisabled?: boolean;
  rematchLabel?: string;
  isSoundEnabled: boolean;
  onAction: (action: PetBattleActionType) => void;
  onRematch: () => void;
  onExit: () => void;
}

function getHpBarColorClass(hp: number, maxHp: number): string {
  const ratio = maxHp > 0 ? hp / maxHp : 0;
  if (ratio > 0.5) return 'bg-[#25D366]';
  if (ratio >= 0.2) return 'bg-amber-400';
  return 'bg-red-500';
}

function getSpecialSfxForSpecies(species: BattlePetSpecies): GameSoundType {
  switch (species) {
    case 'cat':
      return 'slashCat';
    case 'dog':
      return 'sonicDog';
    case 'chick':
      return 'windChick';
    case 'dragon':
      return 'fireDragon';
    case 'wolf':
      return 'windChick';
    case 'scorpion':
      return 'slashCat';
    case 'bat':
      return 'sonicDog';
    case 'croc':
      return 'attackHit';
    case 'gorilla':
      return 'shadowMonster';
    default:
      return 'shadowMonster';
  }
}

export const PetBattleArena: React.FC<PetBattleArenaProps> = ({
  mode,
  leftPet,
  rightPet,
  leftHp,
  rightHp,
  leftCooldown,
  leftDefending,
  rightDefending,
  leftOwnerLabel,
  rightOwnerLabel,
  isMyTurn,
  isBotThinking = false,
  isFinished,
  isFinishedByExit = false,
  didIWin,
  lastAction,
  lastLog,
  submitting = false,
  rematchDisabled = false,
  rematchLabel,
  isSoundEnabled,
  onAction,
  onRematch,
  onExit,
}) => {
  const { t, language } = useTranslation();
  const [animatingAction, setAnimatingAction] = useState<PetBattleLastAction | null>(null);
  const [lungeSide, setLungeSide] = useState<'left' | 'right' | null>(null);
  const [hitSide, setHitSide] = useState<'left' | 'right' | null>(null);
  const lastSeqRef = useRef<number>(0);
  const animTimerRef = useRef<number | null>(null);

  const timeInfo = getPetTimeOfDayInfo(new Date(), language);
  const specialMove = getSpecialMoveInfo(leftPet.species, language);
  const displayRightPetName = isWildMonsterSpecies(rightPet.species)
    ? getWildMonsterDisplayName(rightPet.species, rightPet.name, language)
    : rightPet.name;

  useEffect(() => {
    if (!lastAction || lastAction.seq === 0) {
      lastSeqRef.current = 0;
      setAnimatingAction(null);
      setLungeSide(null);
      setHitSide(null);
      return;
    }

    if (lastAction.seq === lastSeqRef.current) return;
    lastSeqRef.current = lastAction.seq;

    if (animTimerRef.current !== null) {
      window.clearTimeout(animTimerRef.current);
      animTimerRef.current = null;
    }

    setAnimatingAction(lastAction);

    if (lastAction.type === 'defend') {
      setLungeSide(null);
      setHitSide(null);
      if (isSoundEnabled) {
        playGameTone('shieldHeal');
      }
    } else {
      const targetSide = lastAction.actorSide === 'left' ? 'right' : 'left';
      setLungeSide(lastAction.actorSide);
      setHitSide(targetSide);
      if (isSoundEnabled) {
        playGameTone(
          lastAction.type === 'special'
            ? getSpecialSfxForSpecies(lastAction.species)
            : 'attackHit'
        );
      }
    }

    animTimerRef.current = window.setTimeout(() => {
      setLungeSide(null);
      setHitSide(null);
      setAnimatingAction(null);
      animTimerRef.current = null;
    }, 680);
  }, [lastAction, isSoundEnabled]);

  useEffect(() => {
    return () => {
      if (animTimerRef.current !== null) {
        window.clearTimeout(animTimerRef.current);
      }
    };
  }, []);

  const leftHpPct = leftPet.maxHp > 0 ? Math.max(0, Math.min(100, (leftHp / leftPet.maxHp) * 100)) : 0;
  const rightHpPct = rightPet.maxHp > 0 ? Math.max(0, Math.min(100, (rightHp / rightPet.maxHp) * 100)) : 0;

  let statusText = '';
  if (isFinishedByExit) {
    statusText = t.petBattleOpponentLeft.replace('{name}', rightOwnerLabel);
  } else if (isFinished) {
    statusText = didIWin
      ? t.petBattlePetWonStatus.replace('{name}', leftPet.name)
      : t.petBattlePetAheadStatus.replace('{name}', displayRightPetName);
  } else if (isBotThinking) {
    statusText = t.petBattleEnemyPreparing.replace('{name}', displayRightPetName);
  } else if (isMyTurn) {
    statusText = t.petBattleYourPetTurn.replace('{name}', leftPet.name);
  } else {
    statusText = t.petBattleWaitingOpponent.replace('{name}', rightOwnerLabel);
  }

  const canAct = !isFinished && !isFinishedByExit && isMyTurn && !isBotThinking && !submitting;
  const specialLocked = leftCooldown > 0;

  return (
    <div className="p-4 sm:p-5 space-y-3.5 max-h-[82vh] overflow-y-auto ssm-scroll">
      {/* Top Bar */}
      <div className="flex items-center justify-between gap-2 bg-[#F8FAFB] border border-[#E6ECE9] rounded-xl px-3.5 py-2">
        <button
          type="button"
          onClick={onExit}
          disabled={submitting}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#54656F] hover:text-[#111B21] cursor-pointer whitespace-nowrap shrink-0 min-h-[32px]"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>{mode === 'bot' ? t.lobbyTitle : t.exit}</span>
        </button>

        <span
          className={`text-xs font-semibold truncate ${
            isFinished
              ? didIWin
                ? 'text-[#008069]'
                : 'text-red-600'
              : isMyTurn
                ? 'text-[#008069]'
                : 'text-[#54656F]'
          }`}
        >
          {statusText}
        </span>
      </div>

      {/* Open-Air Vector Battle Stage */}
      <div className="relative rounded-2xl overflow-hidden border border-[#E6ECE9] shadow-xs bg-[#0F172A]">
        {/* Background SVG */}
        <div className="relative w-full aspect-[360/215]">
          <BattleArenaBackground timeOfDay={timeInfo.id} />

          {/* Fighter HUDs (Top Row Inside Arena) */}
          <div className="absolute top-2.5 inset-x-2.5 z-10 grid grid-cols-2 gap-2.5">
            {/* Left Pet HUD (Player) */}
            <div className="bg-white/92 backdrop-blur-[2px] border border-black/8 rounded-xl px-2.5 py-2 shadow-sm space-y-1">
              <div className="flex items-center justify-between gap-1">
                <div className="flex items-center gap-1 min-w-0">
                  <span className="text-xs font-bold text-[#111B21] truncate">
                    {leftPet.name}
                  </span>
                  {leftDefending && (
                    <span title={t.petBattleDefendingTitle} aria-label={t.petBattleDefendingAria}>
                      🛡️
                    </span>
                  )}
                </div>
                <span className="text-[11px] font-bold text-[#008069] shrink-0 tabular-nums">
                  Lv. {leftPet.level}
                </span>
              </div>

              {(leftPet.isFitBonus || (leftPet.critBuffPct ?? 0) > 0) && (
                <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-bold leading-tight">
                  {leftPet.isFitBonus && (
                    <span className="text-amber-700">{t.petFitBonusBadge}</span>
                  )}
                  {(leftPet.critBuffPct ?? 0) > 0 && (
                    <span className="text-emerald-700">+{leftPet.critBuffPct}% Crit ⚡</span>
                  )}
                </div>
              )}

              <div className="w-full h-2.5 bg-[#E2E8F0] rounded-full overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-300 ${getHpBarColorClass(
                    leftHp,
                    leftPet.maxHp
                  )}`}
                  style={{ width: `${leftHpPct}%` }}
                />
              </div>

              <div className="flex items-center justify-between text-[10px] font-semibold text-[#54656F] tabular-nums">
                <span className="truncate">{leftOwnerLabel}</span>
                <span>
                  {leftHp} / {leftPet.maxHp}
                </span>
              </div>
            </div>

            {/* Right Fighter HUD (Opponent / Monster) */}
            <div className="bg-white/92 backdrop-blur-[2px] border border-black/8 rounded-xl px-2.5 py-2 shadow-sm space-y-1 text-right">
              <div className="flex items-center justify-between gap-1">
                <span className="text-[11px] font-bold text-purple-700 shrink-0 tabular-nums">
                  Lv. {rightPet.level}
                </span>
                <div className="flex items-center gap-1 min-w-0 justify-end">
                  {rightDefending && (
                    <span title={t.petBattleDefendingTitle} aria-label={t.petBattleDefendingAria}>
                      🛡️
                    </span>
                  )}
                  <span className="text-xs font-bold text-[#111B21] truncate">
                    {displayRightPetName}
                  </span>
                </div>
              </div>

              {rightPet.isFitBonus && (
                <p className="text-[10px] font-bold text-amber-700 leading-tight">
                  {t.petFitBonusBadge}
                </p>
              )}

              <div className="w-full h-2.5 bg-[#E2E8F0] rounded-full overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-300 ml-auto ${getHpBarColorClass(
                    rightHp,
                    rightPet.maxHp
                  )}`}
                  style={{ width: `${rightHpPct}%` }}
                />
              </div>

              <div className="flex items-center justify-between text-[10px] font-semibold text-[#54656F] tabular-nums">
                <span>
                  {rightHp} / {rightPet.maxHp}
                </span>
                <span className="truncate">{rightOwnerLabel}</span>
              </div>
            </div>
          </div>

          {/* Left Pet Sprite (Facing Right) */}
          <div
            className={`absolute left-[11%] bottom-[12%] z-10 transition-opacity duration-300 ${
              leftHp <= 0 ? 'opacity-35 translate-y-2' : 'opacity-100'
            } ${
              lungeSide === 'left'
                ? 'ssm-battle-lunge-right'
                : hitSide === 'left'
                  ? 'ssm-battle-hit'
                  : ''
            }`}
          >
            {leftDefending && leftHp > 0 && (
              <div
                className="pointer-events-none absolute -inset-1 rounded-full border-2 border-sky-400/75 bg-sky-300/15"
                aria-hidden="true"
              />
            )}
            <PetVectorCharacter
              species={
                (isWildMonsterSpecies(leftPet.species) ? 'dragon' : leftPet.species) as PetSpecies
              }
              level={leftPet.level}
              isHappy={isFinished && didIWin}
              isSad={leftHp <= 0 || hitSide === 'left'}
              size={84}
            />
          </div>

          {/* Right Opponent Sprite (Facing Left via scaleX(-1)) */}
          <div
            className={`absolute right-[11%] bottom-[12%] z-10 transition-opacity duration-300 ${
              rightHp <= 0 ? 'opacity-35 translate-y-2' : 'opacity-100'
            } ${
              lungeSide === 'right'
                ? 'ssm-battle-lunge-left'
                : hitSide === 'right'
                  ? 'ssm-battle-hit'
                  : ''
            }`}
          >
            {rightDefending && rightHp > 0 && (
              <div
                className="pointer-events-none absolute -inset-1 rounded-full border-2 border-sky-400/75 bg-sky-300/15"
                aria-hidden="true"
              />
            )}
            <div className="scale-x-[-1]">
              {isWildMonsterSpecies(rightPet.species) ? (
                <WildMonsterVector species={rightPet.species} size={88} />
              ) : (
                <PetVectorCharacter
                  species={rightPet.species as PetSpecies}
                  level={rightPet.level}
                  isHappy={isFinished && !didIWin && !isFinishedByExit}
                  isSad={rightHp <= 0 || hitSide === 'right'}
                  size={84}
                />
              )}
            </div>
          </div>

          {/* Attack / Shield / Floating Damage VFX Layer */}
          <PetBattleVfxOverlay action={animatingAction} />
        </div>
      </div>

      {/* Battle Log Strip */}
      <div className="rounded-xl bg-[#F8FAFB] border border-[#E6ECE9] px-3.5 py-2.5 text-xs font-medium text-[#3B4A54] text-center leading-relaxed min-h-[40px] flex items-center justify-center">
        {lastLog || t.petBattleDefaultLog}
      </div>

      {/* Turn Controls or End-of-Duel Controls */}
      {isFinished || isFinishedByExit ? (
        <div className="space-y-2.5">
          <div
            className={`rounded-xl px-4 py-2.5 text-center text-sm font-bold border ${
              isFinishedByExit
                ? 'bg-[#F0F2F5] border-[#D1D7DB] text-[#54656F]'
                : didIWin
                  ? 'bg-[#D9FDD3] border-[#008069]/30 text-[#005C4B]'
                  : 'bg-red-50 border-red-200 text-red-700'
            }`}
          >
            {isFinishedByExit
              ? t.petBattleOpponentExitedBanner.replace('{name}', rightOwnerLabel)
              : didIWin
                ? t.petBattleWonBanner.replace('{name}', leftPet.name)
                : t.petBattleLostBanner.replace('{name}', leftPet.name)}
          </div>

          <div className="flex items-center justify-center gap-3">
            {!isFinishedByExit && (
              <button
                type="button"
                onClick={onRematch}
                disabled={submitting || rematchDisabled}
                className="flex-1 py-2.5 px-4 rounded-xl bg-[#008069] hover:bg-[#006B57] disabled:bg-[#E2E8F0] disabled:text-[#667781] text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:cursor-not-allowed whitespace-nowrap"
              >
                <RotateCcw className="w-4 h-4 shrink-0" />
                <span>{rematchLabel ?? t.rematch}</span>
              </button>
            )}
            <button
              type="button"
              onClick={onExit}
              disabled={submitting}
              className={`${
                !isFinishedByExit ? 'flex-1' : 'w-full'
              } py-2.5 px-4 rounded-xl border border-[#D1D7DB] bg-white hover:bg-[#F0F2F5] disabled:opacity-60 text-[#111B21] text-sm font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap`}
            >
              <span>{isFinishedByExit ? t.backToLobby : t.exit}</span>
            </button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-3 gap-2">
          {/* 1. Standard Attack */}
          <button
            type="button"
            disabled={!canAct}
            onClick={() => onAction('attack')}
            className="rounded-xl bg-[#008069] hover:bg-[#006B57] disabled:bg-[#E2E8F0] disabled:text-[#667781] text-white px-2.5 py-2.5 flex flex-col items-center justify-center gap-1 transition-colors cursor-pointer disabled:cursor-not-allowed min-h-[62px]"
          >
            <Swords className="w-4 h-4 shrink-0" />
            <span className="text-[11px] font-bold leading-tight text-center">
              {t.standardAttack}
            </span>
          </button>

          {/* 2. Species Special Move (2-turn cooldown) */}
          <button
            type="button"
            disabled={!canAct || specialLocked}
            onClick={() => onAction('special')}
            className="rounded-xl bg-amber-600 hover:bg-amber-700 disabled:bg-[#E2E8F0] disabled:text-[#667781] text-white px-2.5 py-2.5 flex flex-col items-center justify-center gap-1 transition-colors cursor-pointer disabled:cursor-not-allowed min-h-[62px]"
          >
            <Zap className="w-4 h-4 shrink-0" />
            <span className="text-[11px] font-bold leading-tight text-center">
              {specialLocked
                ? t.petBattleSpecialCooldown.replace('{n}', String(leftCooldown))
                : `${specialMove.name} ${specialMove.emoji}`}
            </span>
          </button>

          {/* 3. Defend & Heal */}
          <button
            type="button"
            disabled={!canAct}
            onClick={() => onAction('defend')}
            className="rounded-xl bg-sky-600 hover:bg-sky-700 disabled:bg-[#E2E8F0] disabled:text-[#667781] text-white px-2.5 py-2.5 flex flex-col items-center justify-center gap-1 transition-colors cursor-pointer disabled:cursor-not-allowed min-h-[62px]"
          >
            <Shield className="w-4 h-4 shrink-0" />
            <span className="text-[11px] font-bold leading-tight text-center">
              {t.defendHeal}
            </span>
          </button>
        </div>
      )}
    </div>
  );
};
