import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowLeft, RotateCcw, Target, Zap } from 'lucide-react';
import type { PetSpecies } from '../types/chat';
import { playGameTone } from '../utils/ticTacToeUtils';
import { PetVectorCharacter } from './PetVectorArt';
import { useTranslation } from '../i18n/LanguageContext';

interface PetTimingTrainingProps {
  petName: string;
  species: PetSpecies;
  level: number;
  isSoundEnabled: boolean;
  onSuccess: () => void;
  onBack: () => void;
}

const MAX_ATTEMPTS = 3;
const GREEN_MIN = 38;
const GREEN_MAX = 62;

export const PetTimingTraining: React.FC<PetTimingTrainingProps> = ({
  petName,
  species,
  level,
  isSoundEnabled,
  onSuccess,
  onBack,
}) => {
  const { t } = useTranslation();
  const [needlePos, setNeedlePos] = useState(50);
  const [attemptIndex, setAttemptIndex] = useState(0); // 0, 1, 2
  const [attemptResults, setAttemptResults] = useState<('pending' | 'miss' | 'hit')[]>([
    'pending',
    'pending',
    'pending',
  ]);
  const [phase, setPhase] = useState<'moving' | 'pause_miss' | 'won' | 'failed'>('moving');
  const [feedbackMode, setFeedbackMode] = useState<'instruction' | 'won' | 'failed'>('instruction');

  const feedback =
    feedbackMode === 'won'
      ? t.timingSuccessMsg.replace('{name}', petName)
      : feedbackMode === 'failed'
        ? t.timingFailedMsg
        : t.timingInstruction;

  const animRef = useRef({
    pos: 10,
    dir: 1,
    lastTs: 0,
  });
  const rafRef = useRef<number | null>(null);
  const pauseTimerRef = useRef<number | null>(null);
  const completedRef = useRef(false);

  const resetSession = useCallback(() => {
    if (pauseTimerRef.current !== null) {
      window.clearTimeout(pauseTimerRef.current);
      pauseTimerRef.current = null;
    }
    completedRef.current = false;
    animRef.current = { pos: 12, dir: 1, lastTs: 0 };
    setNeedlePos(12);
    setAttemptIndex(0);
    setAttemptResults(['pending', 'pending', 'pending']);
    setFeedbackMode('instruction');
    setPhase('moving');
  }, []);

  useEffect(() => {
    if (phase !== 'moving') {
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
      return;
    }

    const step = (ts: number) => {
      const a = animRef.current;
      if (a.lastTs === 0) a.lastTs = ts;
      const dtSec = Math.min(0.05, Math.max(0.001, (ts - a.lastTs) / 1000));
      a.lastTs = ts;

      // Fast oscillating speed (~145% per second)
      const speed = 148 + attemptIndex * 16;
      let nextPos = a.pos + a.dir * speed * dtSec;
      if (nextPos >= 98) {
        nextPos = 98;
        a.dir = -1;
      } else if (nextPos <= 2) {
        nextPos = 2;
        a.dir = 1;
      }

      a.pos = nextPos;
      setNeedlePos(nextPos);
      rafRef.current = requestAnimationFrame(step);
    };

    rafRef.current = requestAnimationFrame(step);
    return () => {
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };
  }, [phase, attemptIndex]);

  useEffect(() => {
    return () => {
      if (pauseTimerRef.current !== null) {
        window.clearTimeout(pauseTimerRef.current);
      }
    };
  }, []);

  const handleStopNeedle = useCallback(() => {
    if (phase !== 'moving') return;

    const currentPos = animRef.current.pos;
    const isHit = currentPos >= GREEN_MIN && currentPos <= GREEN_MAX;
    const nextResults = [...attemptResults];
    nextResults[attemptIndex] = isHit ? 'hit' : 'miss';
    setAttemptResults(nextResults);

    if (isHit) {
      setPhase('won');
      setFeedbackMode('won');
      if (!completedRef.current) {
        completedRef.current = true;
        if (isSoundEnabled) {
          playGameTone('claim');
        }
        onSuccess();
      }
      return;
    }

    if (isSoundEnabled) {
      playGameTone('mismatch');
    }

    if (attemptIndex + 1 >= MAX_ATTEMPTS) {
      setPhase('failed');
      setFeedbackMode('failed');
      return;
    }

    setPhase('pause_miss');
    setFeedbackMode('instruction');
    pauseTimerRef.current = window.setTimeout(() => {
      animRef.current.lastTs = 0;
      setAttemptIndex((prev) => prev + 1);
      setFeedbackMode('instruction');
      setPhase('moving');
      pauseTimerRef.current = null;
    }, 650);
  }, [phase, attemptResults, attemptIndex, isSoundEnabled, onSuccess]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space' && phase === 'moving') {
        e.preventDefault();
        handleStopNeedle();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [phase, handleStopNeedle]);

  return (
    <div className="p-4 sm:p-5 space-y-4 max-h-[82vh] overflow-y-auto ssm-scroll">
      <div className="flex items-center justify-between gap-2 bg-[#F8FAFB] border border-[#E6ECE9] rounded-xl px-3.5 py-2">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#54656F] hover:text-[#111B21] cursor-pointer whitespace-nowrap min-h-[34px]"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>{t.timingBack}</span>
        </button>

        <span className="text-xs font-bold text-[#008069] tabular-nums">
          {t.timingAttempt} {Math.min(MAX_ATTEMPTS, attemptIndex + 1)}/{MAX_ATTEMPTS}
        </span>
      </div>

      {/* Pet Stage Card */}
      <div className="rounded-2xl border border-[#E6ECE9] bg-[#F8FAFB] p-4 flex flex-col items-center text-center space-y-2.5">
        <div className={phase === 'won' ? 'ssm-pet-cheer' : ''}>
          <PetVectorCharacter
            species={species}
            level={level}
            isHappy={phase === 'won'}
            isSad={phase === 'failed'}
            size={84}
          />
        </div>
        <div>
          <h3 className="font-display text-sm font-bold text-[#111B21]">
            {t.timingGameTitle} · {petName}
          </h3>
          <p className="text-xs text-[#54656F] mt-0.5">{feedback}</p>
        </div>

        {/* 3 Attempt Slot Indicators */}
        <div className="flex items-center gap-2 pt-1">
          {attemptResults.map((res, idx) => (
            <span
              key={idx}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border tabular-nums ${
                res === 'hit'
                  ? 'bg-[#D9FDD3] border-[#008069]/40 text-[#005C4B]'
                  : res === 'miss'
                    ? 'bg-red-50 border-red-200 text-red-600'
                    : idx === attemptIndex && phase !== 'won'
                      ? 'bg-[#E7F8F2] border-[#008069] text-[#008069]'
                      : 'bg-white border-[#E6ECE9] text-[#8696A0]'
              }`}
            >
              #{idx + 1}{' '}
              {res === 'hit' ? t.timingHit : res === 'miss' ? t.timingMiss : idx === attemptIndex ? t.timingActive : t.timingReady}
            </span>
          ))}
        </div>
      </div>

      {/* Horizontal Timing Bar */}
      <div className="space-y-2">
        <div className="relative h-12 rounded-2xl bg-[#1E293B] border-2 border-[#334155] overflow-hidden shadow-inner">
          {/* Center Green Target Zone (38% to 62%) */}
          <div
            className="absolute inset-y-0 bg-[#25D366]/85 border-x-2 border-white/80 flex items-center justify-center"
            style={{
              left: `${GREEN_MIN}%`,
              width: `${GREEN_MAX - GREEN_MIN}%`,
            }}
          >
            <Target className="w-5 h-5 text-white drop-shadow-xs" />
          </div>

          {/* Fast Oscillating Needle */}
          <div
            className="absolute top-1 bottom-1 w-2 -ml-1 rounded-full bg-amber-300 shadow-[0_0_10px_rgba(252,211,77,0.9)] border border-white"
            style={{ left: `${needlePos}%` }}
          />
        </div>
        <p className="text-[11px] text-center text-[#54656F]">
          {t.timingGameDesc}
        </p>
      </div>

      {/* Controls */}
      {phase === 'moving' || phase === 'pause_miss' ? (
        <button
          type="button"
          disabled={phase !== 'moving'}
          onClick={handleStopNeedle}
          className="w-full min-h-[50px] py-3 px-4 rounded-xl bg-[#008069] hover:bg-[#006B57] disabled:bg-[#E2E8F0] disabled:text-[#667781] text-white text-sm font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:cursor-not-allowed shadow-xs"
        >
          <Zap className="w-4 h-4" />
          <span>{t.timingFocusBtn}</span>
        </button>
      ) : phase === 'failed' ? (
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={resetSession}
            className="flex-1 min-h-[46px] py-2.5 px-4 rounded-xl bg-[#008069] hover:bg-[#006B57] text-white text-sm font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            <span>{t.timingRetry}</span>
          </button>
          <button
            type="button"
            onClick={onBack}
            className="flex-1 min-h-[46px] py-2.5 px-4 rounded-xl border border-[#D1D7DB] bg-white hover:bg-[#F0F2F5] text-[#111B21] text-sm font-semibold transition-colors cursor-pointer"
          >
            {t.timingBack}
          </button>
        </div>
      ) : (
        <button
          type="button"
          onClick={onBack}
          className="w-full min-h-[46px] py-2.5 px-4 rounded-xl bg-[#008069] hover:bg-[#006B57] text-white text-sm font-semibold transition-colors cursor-pointer"
        >
          {t.timingBackToMission}
        </button>
      )}
    </div>
  );
};
