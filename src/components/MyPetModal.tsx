import React, { useEffect, useRef, useState } from 'react';
import { Check, ChevronRight, Coins, Heart, Pencil, Utensils, X } from 'lucide-react';
import type { PetSpecies, UserPet, UserProfile } from '../types/chat';
import { saveUserPet } from '../services/ssmService';
import {
  PET_DECAY_INTERVAL_MS,
  PET_SCENE_OPTIONS,
  PET_SPECIES_OPTIONS,
  applyPetDecay,
  applyPetXpAndCoins,
  clampInt,
  createDefaultPet,
  getPetEvolutionStage,
  getPetTimeOfDayInfo,
  getRequiredXpForLevel,
  loadSavedPetScene,
  normalizePet,
  savePetScene,
  type PetSceneId,
  type PetTimeOfDayInfo,
} from '../utils/petUtils';
import { playGameTone, unlockGameAudio } from '../utils/ticTacToeUtils';
import { PetHabitatBackground, PetVectorCharacter } from './PetVectorArt';

interface MyPetModalProps {
  isOpen: boolean;
  currentUser: UserProfile;
  onClose: () => void;
}

type PetMood = 'idle' | 'cheer' | 'reject';

export const MyPetModal: React.FC<MyPetModalProps> = ({
  isOpen,
  currentUser,
  onClose,
}) => {
  const [petState, setPetState] = useState<UserPet>(() =>
    currentUser.pet ? normalizePet(currentUser.pet) : createDefaultPet()
  );
  const petStateRef = useRef<UserPet>(petState);
  petStateRef.current = petState;

  const [saving, setSaving] = useState(false);
  const [mood, setMood] = useState<PetMood>('idle');
  const [bubbleText, setBubbleText] = useState<string | null>(null);
  const [customizeOpen, setCustomizeOpen] = useState(false);
  const [draftName, setDraftName] = useState(petState.name);
  const [draftSpecies, setDraftSpecies] = useState<PetSpecies>(petState.species);
  const [scene, setScene] = useState<PetSceneId>(() => loadSavedPetScene());
  const [timeInfo, setTimeInfo] = useState<PetTimeOfDayInfo>(() => getPetTimeOfDayInfo());

  const reactionTimerRef = useRef<number | null>(null);
  const decayInitializedRef = useRef(false);

  const clearReactionTimer = () => {
    if (reactionTimerRef.current !== null) {
      window.clearTimeout(reactionTimerRef.current);
      reactionTimerRef.current = null;
    }
  };

  const triggerReaction = (nextMood: Exclude<PetMood, 'idle'>, text: string) => {
    clearReactionTimer();
    setMood(nextMood);
    setBubbleText(text);
    reactionTimerRef.current = window.setTimeout(() => {
      setMood('idle');
      setBubbleText(null);
      reactionTimerRef.current = null;
    }, 2200);
  };

  const commitPetUpdate = (updater: (prev: UserPet, now: number) => UserPet) => {
    const prev = petStateRef.current;
    const nextNow = Math.max(Date.now(), prev.lastUpdated + 1);
    const nextPet = normalizePet(updater(prev, nextNow), nextNow);
    petStateRef.current = nextPet;
    setPetState(nextPet);
    setSaving(true);
    void saveUserPet(currentUser.uid, nextPet).finally(() => {
      setSaving(false);
    });
  };

  // Initialize default pet & apply hourly decay when modal opens
  useEffect(() => {
    if (!isOpen) {
      decayInitializedRef.current = false;
      clearReactionTimer();
      setMood('idle');
      setBubbleText(null);
      setCustomizeOpen(false);
      return;
    }
    if (decayInitializedRef.current) return;
    decayInitializedRef.current = true;

    const now = Date.now();
    const hasExisting = Boolean(currentUser.pet);
    const basePet = currentUser.pet
      ? normalizePet(currentUser.pet, now)
      : createDefaultPet(now);
    const decayed = applyPetDecay(basePet, now);

    petStateRef.current = decayed.pet;
    setPetState(decayed.pet);

    if (!hasExisting || decayed.changed) {
      void saveUserPet(currentUser.uid, decayed.pet);
    }
  }, [isOpen, currentUser.uid, currentUser.pet]);

  // Live timer: deduct 1% hunger & happiness every 3 minutes (= 5% per 15 minutes) while modal is open
  useEffect(() => {
    if (!isOpen) return;
    const intervalId = window.setInterval(() => {
      const now = Date.now();
      const prev = petStateRef.current;
      if (now - prev.lastUpdated < 175_000) return;

      const effectiveNow = Math.max(now, prev.lastUpdated + PET_DECAY_INTERVAL_MS);
      const decayed = applyPetDecay(prev, effectiveNow);
      if (!decayed.changed) return;

      const syncedPet: UserPet = {
        ...decayed.pet,
        lastUpdated: now,
      };
      petStateRef.current = syncedPet;
      setPetState(syncedPet);
      void saveUserPet(currentUser.uid, syncedPet);
    }, PET_DECAY_INTERVAL_MS);

    return () => {
      window.clearInterval(intervalId);
    };
  }, [isOpen, currentUser.uid]);

  // Keep time-of-day lighting synced with device local clock
  useEffect(() => {
    if (!isOpen) return;
    setTimeInfo(getPetTimeOfDayInfo());
    setScene(loadSavedPetScene());
    const id = window.setInterval(() => {
      setTimeInfo(getPetTimeOfDayInfo());
    }, 60_000);
    return () => window.clearInterval(id);
  }, [isOpen]);

  // Sync newer snapshot updates from Firestore
  useEffect(() => {
    if (!isOpen || !currentUser.pet) return;
    const incoming = normalizePet(currentUser.pet);
    if (incoming.lastUpdated > petStateRef.current.lastUpdated) {
      petStateRef.current = incoming;
      setPetState(incoming);
    }
  }, [isOpen, currentUser.pet]);

  useEffect(() => {
    if (customizeOpen) {
      setDraftName(petState.name);
      setDraftSpecies(petState.species);
    }
  }, [customizeOpen, petState.name, petState.species]);

  useEffect(() => {
    return () => {
      clearReactionTimer();
    };
  }, []);

  if (!isOpen) return null;

  const stage = getPetEvolutionStage(petState.species, petState.level);
  const requiredXp = getRequiredXpForLevel(petState.level);
  const xpPercent = Math.min(100, Math.max(0, Math.round((petState.xp / requiredXp) * 100)));
  const isSad = petState.hunger < 30 || petState.happiness < 30;
  const isCheering = mood === 'cheer';
  const isRejecting = mood === 'reject';

  const isHungerFull = petState.hunger >= 100;
  const isHappinessFull = petState.happiness >= 100;
  const feedBlockedByCoins = petState.coins < 10 || saving;
  const playBlockedByCoins = petState.coins < 5 || saving;

  const handleFeed = () => {
    if (petStateRef.current.hunger >= 100) {
      triggerReaction('reject', 'Aku sudah kenyang banget! 🐾');
      return;
    }
    if (petStateRef.current.coins < 10 || saving) return;

    unlockGameAudio();
    playGameTone('match');
    commitPetUpdate((prev, now) => {
      const fed: UserPet = {
        ...prev,
        hunger: clampInt(prev.hunger + 25, 0, 100),
      };
      return applyPetXpAndCoins(fed, 5, -10, now).pet;
    });
    triggerReaction('cheer', 'Nyam nyam! +5 XP 🍖');
  };

  const handlePlay = () => {
    if (petStateRef.current.happiness >= 100) {
      triggerReaction('reject', 'Aku sudah puas bermain! 😸');
      return;
    }
    if (petStateRef.current.coins < 5 || saving) return;

    unlockGameAudio();
    playGameTone('match');
    commitPetUpdate((prev, now) => {
      const played: UserPet = {
        ...prev,
        happiness: clampInt(prev.happiness + 20, 0, 100),
      };
      return applyPetXpAndCoins(played, 5, -5, now).pet;
    });
    triggerReaction('cheer', 'Asyik! Seru! +5 XP 🎾');
  };

  const handleSaveCustomize = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = draftName.trim().slice(0, 30) || 'Mochi';
    commitPetUpdate((prev, now) => ({
      ...prev,
      name: cleanName,
      species: draftSpecies,
      lastUpdated: now,
    }));
    setCustomizeOpen(false);
    triggerReaction('cheer', `Halo! Aku ${cleanName}! 🎉`);
  };

  const activeSceneMeta =
    PET_SCENE_OPTIONS.find((opt) => opt.id === scene) || PET_SCENE_OPTIONS[0];

  const handleCycleScene = () => {
    const currentIndex = PET_SCENE_OPTIONS.findIndex((opt) => opt.id === scene);
    const nextOption =
      PET_SCENE_OPTIONS[(currentIndex + 1) % PET_SCENE_OPTIONS.length];
    setScene(nextOption.id);
    savePetScene(nextOption.id);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="ssm-my-pet-title"
    >
      <div
        className="fixed inset-0 bg-black/45 backdrop-blur-[1px]"
        onClick={onClose}
        aria-hidden="true"
      />

      <div className="relative z-10 w-full max-w-sm bg-white rounded-2xl shadow-2xl border border-black/5 overflow-hidden">
        {/* Header */}
        <header className="bg-[#008069] text-white px-5 py-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-full bg-white/15 flex items-center justify-center shrink-0 overflow-hidden">
              <PetVectorCharacter
                species={petState.species}
                level={petState.level}
                size={28}
              />
            </div>
            <div className="min-w-0">
              <h2
                id="ssm-my-pet-title"
                className="font-display text-base font-semibold truncate"
              >
                My Pet
              </h2>
              <p className="text-[11px] text-white/85 truncate">
                {stage.stageTitle}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <div className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white/15 text-white text-xs font-bold tabular-nums">
              <Coins className="w-3.5 h-3.5 text-amber-300 shrink-0" />
              <span>{petState.coins} Koin</span>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup My Pet"
              className="w-9 h-9 -mr-1.5 rounded-full flex items-center justify-center hover:bg-white/15 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </header>

        <div className="p-4 sm:p-5 space-y-4 max-h-[82vh] overflow-y-auto ssm-scroll">
          {/* Vector Pet Habitat Stage & Pacing Vector Pet */}
          <div className="space-y-2">
            <div className="relative h-[196px] rounded-2xl overflow-hidden border border-[#E6ECE9] bg-[#FAF6EE]">
              <PetHabitatBackground scene={scene} timeOfDay={timeInfo.id} />

              {/* Top-Left Time Indicator Badge */}
              <div
                className={`absolute top-2 left-2 z-10 px-2.5 py-1 rounded-lg text-[11px] font-semibold shadow-xs backdrop-blur-xs pointer-events-none ${
                  timeInfo.id === 'night'
                    ? 'bg-slate-900/75 text-white border border-white/20'
                    : 'bg-white/88 text-[#111B21] border border-black/10'
                }`}
              >
                {timeInfo.badgeText}
              </div>

              {/* Top-Right Scene Switcher Button */}
              <button
                type="button"
                onClick={handleCycleScene}
                aria-label={`Pindah lokasi habitat (Saat ini: ${activeSceneMeta.fullLabel})`}
                title={`Klik untuk ganti lokasi (Saat ini: ${activeSceneMeta.fullLabel})`}
                className={`absolute top-2 right-2 z-10 min-h-[28px] px-2.5 py-1 rounded-lg text-[11px] font-semibold flex items-center gap-1 shadow-xs backdrop-blur-xs transition-colors cursor-pointer ${
                  timeInfo.id === 'night'
                    ? 'bg-slate-900/75 hover:bg-slate-900/90 text-white border border-white/20'
                    : 'bg-white/90 hover:bg-white text-[#111B21] border border-black/10'
                }`}
              >
                <span aria-hidden="true">{activeSceneMeta.emoji}</span>
                <span>{activeSceneMeta.shortLabel}</span>
                <ChevronRight className="w-3.5 h-3.5 opacity-75" />
              </button>

              {/* Floating Speech Bubble */}
              {(bubbleText || isSad) && (
                <div className="absolute top-10 inset-x-0 flex justify-center px-3 pointer-events-none z-10">
                  <div
                    className={`px-3 py-1 rounded-xl text-xs font-bold shadow-sm border ${
                      isCheering
                        ? 'bg-[#D9FDD3] border-[#008069]/35 text-[#005C4B]'
                        : isRejecting
                          ? 'bg-amber-50 border-amber-300 text-amber-900'
                          : 'bg-red-50 border-red-200 text-red-700'
                    }`}
                  >
                    {bubbleText || 'Aku lapar / butuh main nih!'}
                  </div>
                </div>
              )}

              {/* Pacing Track -> Direction Flipper -> Walk Bob / Joy Jump / Head Shake */}
              <div
                className="absolute inset-x-0 bottom-2.5 flex justify-center pointer-events-none"
                role="img"
                aria-label={`${petState.name} (${stage.stageTitle})`}
              >
                <div
                  className={
                    isCheering || isRejecting || isSad
                      ? 'ssm-pet-pace-paused'
                      : 'ssm-pet-pace-track'
                  }
                >
                  <div
                    className={
                      isCheering || isRejecting || isSad
                        ? 'ssm-pet-flip-paused'
                        : 'ssm-pet-flip'
                    }
                  >
                    <div
                      className={
                        isCheering
                          ? 'ssm-pet-cheer'
                          : isRejecting
                            ? 'ssm-pet-shake'
                            : isSad
                              ? 'ssm-pet-droop'
                              : 'ssm-pet-walk-bob'
                      }
                    >
                      <PetVectorCharacter
                        species={petState.species}
                        level={petState.level}
                        isHappy={isCheering}
                        isSad={isSad}
                        size={86}
                      />
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Name & Stage Strip */}
            <div className="flex items-center justify-between gap-2 px-1">
              <p className="font-display text-base font-bold text-[#111B21] truncate">
                {petState.name}
              </p>
              <span className="text-xs font-semibold text-[#008069] shrink-0">
                {stage.stageTitle}
              </span>
            </div>
          </div>

          {/* Stats Section */}
          <div className="space-y-3">
            {/* Level & Progressive XP */}
            <div className="bg-[#F8FAFB] border border-[#E6ECE9] rounded-xl p-3 space-y-1.5">
              <div className="flex items-center justify-between text-xs font-semibold tabular-nums">
                <span className="text-[#008069] font-bold">Level {petState.level}</span>
                <span className="text-[#54656F]">
                  {petState.xp} / {requiredXp} XP
                </span>
              </div>
              <div className="h-2 rounded-full bg-[#E6ECE9] overflow-hidden">
                <div
                  className="h-full rounded-full bg-[#008069] transition-all duration-300"
                  style={{ width: `${xpPercent}%` }}
                />
              </div>
            </div>

            {/* Kenyang (Hunger) */}
            <div className="space-y-1">
              <div className="flex items-center justify-between text-xs font-semibold tabular-nums">
                <span className="text-[#3B4A54] flex items-center gap-1.5">
                  <Utensils className="w-3.5 h-3.5 text-[#008069]" />
                  <span>Kenyang</span>
                </span>
                <span className={petState.hunger < 30 ? 'text-red-600 font-bold' : 'text-[#111B21]'}>
                  {petState.hunger}%
                </span>
              </div>
              <div className="h-2 rounded-full bg-[#E6ECE9] overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-300 ${
                    petState.hunger < 30 ? 'bg-red-500' : 'bg-[#25D366]'
                  }`}
                  style={{ width: `${petState.hunger}%` }}
                />
              </div>
            </div>

            {/* Senang (Happiness) */}
            <div className="space-y-1">
              <div className="flex items-center justify-between text-xs font-semibold tabular-nums">
                <span className="text-[#3B4A54] flex items-center gap-1.5">
                  <Heart className="w-3.5 h-3.5 text-[#D97706]" />
                  <span>Senang</span>
                </span>
                <span className={petState.happiness < 30 ? 'text-red-600 font-bold' : 'text-[#111B21]'}>
                  {petState.happiness}%
                </span>
              </div>
              <div className="h-2 rounded-full bg-[#E6ECE9] overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-300 ${
                    petState.happiness < 30 ? 'bg-amber-500' : 'bg-[#008069]'
                  }`}
                  style={{ width: `${petState.happiness}%` }}
                />
              </div>
            </div>
          </div>

          {/* Care Buttons */}
          <div className="space-y-2 pt-1">
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                disabled={feedBlockedByCoins}
                aria-disabled={isHungerFull || feedBlockedByCoins}
                onClick={handleFeed}
                title={
                  isHungerFull
                    ? 'Sudah kenyang (100%)'
                    : '+25% Kenyang & +5 XP (-10 Koin)'
                }
                className={`min-h-[42px] px-3 py-2 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap ${
                  feedBlockedByCoins
                    ? 'bg-[#E6ECE9] text-[#667781] cursor-not-allowed'
                    : isHungerFull
                      ? 'bg-[#E6ECE9] text-[#667781] opacity-75 cursor-not-allowed'
                      : 'bg-[#008069] hover:bg-[#006B57] text-white cursor-pointer'
                }`}
              >
                <span>{isHungerFull ? '🍖 Kenyang (100%)' : '🍖 Makan (-10 Koin)'}</span>
              </button>

              <button
                type="button"
                disabled={playBlockedByCoins}
                aria-disabled={isHappinessFull || playBlockedByCoins}
                onClick={handlePlay}
                title={
                  isHappinessFull
                    ? 'Sudah puas bermain (100%)'
                    : '+20% Senang & +5 XP (-5 Koin)'
                }
                className={`min-h-[42px] px-3 py-2 rounded-xl border text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap ${
                  playBlockedByCoins
                    ? 'bg-[#F0F2F5] border-[#D1D7DB] text-[#667781] cursor-not-allowed'
                    : isHappinessFull
                      ? 'bg-[#F0F2F5] border-[#D1D7DB] text-[#667781] opacity-75 cursor-not-allowed'
                      : 'bg-[#F4FBF7] hover:bg-[#E7F8F2] border-[#008069]/30 text-[#008069] cursor-pointer'
                }`}
              >
                <span>{isHappinessFull ? '🎾 Puas (100%)' : '🎾 Elus / Main (-5 Koin)'}</span>
              </button>
            </div>

            <button
              type="button"
              onClick={() => setCustomizeOpen(true)}
              className="w-full min-h-[40px] px-3 py-2 rounded-xl border border-[#D1D7DB] bg-white hover:bg-[#F0F2F5] text-[#111B21] text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Pencil className="w-3.5 h-3.5" />
              <span>Ganti Nama / Pilih Hewan</span>
            </button>
          </div>
        </div>
      </div>

      {/* Rename & Species Picker Sub-Modal */}
      {customizeOpen && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="ssm-pet-customize-title"
        >
          <div
            className="fixed inset-0 bg-black/45"
            onClick={() => setCustomizeOpen(false)}
            aria-hidden="true"
          />
          <form
            onSubmit={handleSaveCustomize}
            className="relative z-10 w-full max-w-sm bg-white rounded-2xl shadow-2xl border border-black/10 overflow-hidden"
          >
            <header className="bg-[#008069] text-white px-4 py-3.5 flex items-center justify-between">
              <h4
                id="ssm-pet-customize-title"
                className="font-display text-sm font-semibold"
              >
                Atur My Pet
              </h4>
              <button
                type="button"
                onClick={() => setCustomizeOpen(false)}
                aria-label="Tutup pengaturan pet"
                className="w-8 h-8 -mr-1 rounded-full flex items-center justify-center hover:bg-white/15 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </header>

            <div className="p-4 space-y-4">
              <div className="space-y-1.5">
                <label
                  htmlFor="ssm-pet-name-input"
                  className="block text-xs font-semibold text-[#3B4A54]"
                >
                  Nama Hewan Peliharaan
                </label>
                <input
                  id="ssm-pet-name-input"
                  type="text"
                  maxLength={30}
                  value={draftName}
                  onChange={(e) => setDraftName(e.target.value)}
                  placeholder="Contoh: Mochi"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#D1D7DB] focus:outline-none focus:border-[#008069] text-sm text-[#111B21]"
                />
              </div>

              <div className="space-y-1.5">
                <p className="text-xs font-semibold text-[#3B4A54]">
                  Pilih Jenis Hewan (Berevolusi di Lv.1, Lv.3, Lv.5+)
                </p>
                <div className="grid grid-cols-2 gap-2">
                  {PET_SPECIES_OPTIONS.map((opt) => {
                    const previewStage = getPetEvolutionStage(opt.id, petState.level);
                    const isSelected = draftSpecies === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setDraftSpecies(opt.id)}
                        className={`p-2 rounded-xl border text-left flex items-center gap-2 transition-all cursor-pointer ${
                          isSelected
                            ? 'bg-[#E7F8F2] border-[#008069] ring-1 ring-[#008069]'
                            : 'bg-[#F8FAFB] border-[#E6ECE9] hover:bg-[#F0F2F5]'
                        }`}
                      >
                        <PetVectorCharacter
                          species={opt.id}
                          level={petState.level}
                          size={40}
                          className="shrink-0"
                        />
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-[#111B21] truncate">
                            {opt.label}
                          </p>
                          <p className="text-[10px] text-[#54656F] truncate">
                            {previewStage.stageTitle}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="flex items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setCustomizeOpen(false)}
                  className="flex-1 min-h-[40px] py-2 px-3 rounded-xl border border-[#D1D7DB] bg-white hover:bg-[#F0F2F5] text-xs font-semibold text-[#111B21] transition-colors cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="flex-1 min-h-[40px] py-2 px-3 rounded-xl bg-[#008069] hover:bg-[#006B57] text-white text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                >
                  <Check className="w-4 h-4" />
                  <span>Simpan</span>
                </button>
              </div>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
