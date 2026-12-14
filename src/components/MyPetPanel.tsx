import React, { useEffect, useState } from 'react';
import { Check, Coins, Heart, Pencil, Utensils, X } from 'lucide-react';
import type { PetSpecies, UserPet } from '../types/chat';
import { PET_SPECIES_OPTIONS, getPetEvolutionStage } from '../utils/petUtils';

export type PetMood = 'idle' | 'cheer' | 'encourage';

interface MyPetPanelProps {
  pet: UserPet;
  mood: PetMood;
  bubbleText: string | null;
  saving?: boolean;
  onFeed: () => void;
  onPlay: () => void;
  onCustomize: (name: string, species: PetSpecies) => void;
}

export const MyPetPanel: React.FC<MyPetPanelProps> = ({
  pet,
  mood,
  bubbleText,
  saving = false,
  onFeed,
  onPlay,
  onCustomize,
}) => {
  const [customizeOpen, setCustomizeOpen] = useState(false);
  const [draftName, setDraftName] = useState(pet.name);
  const [draftSpecies, setDraftSpecies] = useState<PetSpecies>(pet.species);

  useEffect(() => {
    if (customizeOpen) {
      setDraftName(pet.name);
      setDraftSpecies(pet.species);
    }
  }, [customizeOpen, pet.name, pet.species]);

  const stage = getPetEvolutionStage(pet.species, pet.level);
  const isSad = pet.hunger < 30 || pet.happiness < 30;
  const animClass =
    mood === 'cheer'
      ? 'ssm-pet-cheer'
      : isSad
        ? 'ssm-pet-droop'
        : 'ssm-pet-bounce';

  const canFeed = pet.coins >= 10 && !saving;
  const canPlay = pet.coins >= 5 && !saving;

  const handleSaveCustomize = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = draftName.trim().slice(0, 30) || 'Mochi';
    onCustomize(cleanName, draftSpecies);
    setCustomizeOpen(false);
  };

  return (
    <>
      {/* Mobile Compact Interactive Mini-Bar (<md) */}
      <aside
        aria-label="My Pet Pendamping Game"
        className="md:hidden order-first w-full max-w-md bg-white rounded-2xl shadow-xl border border-black/5 p-3 space-y-2.5 shrink-0"
      >
        <div className="flex items-center justify-between gap-2.5">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="relative w-12 h-12 rounded-xl bg-[#F4FBF7] border border-[#008069]/20 flex items-center justify-center shrink-0">
              <span
                className={`text-3xl leading-none select-none inline-block ${animClass}`}
                role="img"
                aria-label={`${pet.name} (${stage.stageTitle})`}
              >
                {stage.emoji}
              </span>
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 flex-wrap">
                <span className="font-display text-sm font-bold text-[#111B21] truncate max-w-[110px]">
                  {pet.name}
                </span>
                <span className="px-1.5 py-0.5 rounded-md bg-[#E7F8F2] text-[#008069] text-[10px] font-bold tabular-nums">
                  Lv.{pet.level}
                </span>
                <span className="text-[10px] font-semibold text-[#667781] tabular-nums">
                  XP {pet.xp}/100
                </span>
              </div>

              {bubbleText ? (
                <p
                  className={`mt-0.5 text-[11px] font-semibold truncate ${
                    mood === 'cheer' ? 'text-[#008069]' : 'text-amber-700'
                  }`}
                >
                  {bubbleText}
                </p>
              ) : (
                <p className="mt-0.5 text-[11px] text-[#54656F] truncate">
                  {isSad ? 'Butuh makan atau main nih!' : stage.stageTitle}
                </p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-1 px-2 py-1 rounded-lg bg-amber-50 border border-amber-200 text-amber-800 text-xs font-bold tabular-nums shrink-0">
            <Coins className="w-3.5 h-3.5 text-amber-600 shrink-0" />
            <span>{pet.coins}</span>
          </div>
        </div>

        {/* Mobile Compact Stats + Quick Actions */}
        <div className="grid grid-cols-2 gap-2">
          <div className="space-y-1">
            <div className="flex items-center justify-between text-[10px] font-semibold text-[#54656F] tabular-nums">
              <span>🍖 Kenyang</span>
              <span className={pet.hunger < 30 ? 'text-red-600 font-bold' : 'text-[#111B21]'}>
                {pet.hunger}%
              </span>
            </div>
            <div className="h-1.5 rounded-full bg-[#E6ECE9] overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-300 ${
                  pet.hunger < 30 ? 'bg-red-500' : 'bg-[#25D366]'
                }`}
                style={{ width: `${pet.hunger}%` }}
              />
            </div>
          </div>

          <div className="space-y-1">
            <div className="flex items-center justify-between text-[10px] font-semibold text-[#54656F] tabular-nums">
              <span>🎾 Senang</span>
              <span className={pet.happiness < 30 ? 'text-red-600 font-bold' : 'text-[#111B21]'}>
                {pet.happiness}%
              </span>
            </div>
            <div className="h-1.5 rounded-full bg-[#E6ECE9] overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-300 ${
                  pet.happiness < 30 ? 'bg-amber-500' : 'bg-[#008069]'
                }`}
                style={{ width: `${pet.happiness}%` }}
              />
            </div>
          </div>
        </div>

        <div className="grid grid-cols-[1fr_1fr_auto] gap-1.5">
          <button
            type="button"
            disabled={!canFeed}
            onClick={onFeed}
            title="Tambah +25 Kenyang & +10 XP (10 Koin)"
            className="min-h-[38px] px-2.5 py-1.5 rounded-xl bg-[#008069] hover:bg-[#006B57] disabled:bg-[#E6ECE9] disabled:text-[#667781] text-white text-[11px] font-semibold flex items-center justify-center gap-1 transition-colors cursor-pointer disabled:cursor-not-allowed whitespace-nowrap tabular-nums"
          >
            <span>🍖 Makan (-10)</span>
          </button>

          <button
            type="button"
            disabled={!canPlay}
            onClick={onPlay}
            title="Tambah +20 Senang & +10 XP (5 Koin)"
            className="min-h-[38px] px-2.5 py-1.5 rounded-xl bg-[#F4FBF7] hover:bg-[#E7F8F2] border border-[#008069]/30 disabled:bg-[#F0F2F5] disabled:border-[#D1D7DB] disabled:text-[#667781] text-[#008069] text-[11px] font-semibold flex items-center justify-center gap-1 transition-colors cursor-pointer disabled:cursor-not-allowed whitespace-nowrap tabular-nums"
          >
            <span>🎾 Main (-5)</span>
          </button>

          <button
            type="button"
            onClick={() => setCustomizeOpen(true)}
            aria-label="Ganti Nama atau Pilih Hewan"
            title="Ganti Nama / Pilih Hewan"
            className="min-h-[38px] w-10 rounded-xl border border-[#D1D7DB] bg-white hover:bg-[#F0F2F5] text-[#3B4A54] flex items-center justify-center transition-colors cursor-pointer shrink-0"
          >
            <Pencil className="w-4 h-4" />
          </button>
        </div>
      </aside>

      {/* Desktop/Tablet Full Side Companion Card (md+) */}
      <aside
        aria-label="My Pet Pendamping Game"
        className="hidden md:flex md:order-last flex-col w-[270px] shrink-0 bg-white rounded-2xl shadow-2xl border border-black/5 overflow-hidden"
      >
        <header className="bg-[#008069] text-white px-4 py-3.5 flex items-center justify-between gap-2">
          <div className="min-w-0">
            <h3 className="font-display text-sm font-semibold truncate">
              My Pet
            </h3>
            <p className="text-[11px] text-white/85 truncate">{stage.stageTitle}</p>
          </div>
          <div className="flex items-center gap-1 px-2 py-1 rounded-lg bg-white/15 text-white text-xs font-bold tabular-nums shrink-0">
            <Coins className="w-3.5 h-3.5 text-amber-300 shrink-0" />
            <span>{pet.coins} Koin</span>
          </div>
        </header>

        <div className="p-4 flex-1 flex flex-col justify-between gap-4">
          {/* Character Stage & Speech Bubble */}
          <div className="rounded-2xl bg-[#F4FBF7] border border-[#E6ECE9] p-4 flex flex-col items-center justify-center text-center relative min-h-[158px]">
            {bubbleText ? (
              <div
                className={`mb-2 px-3 py-1.5 rounded-xl text-xs font-bold shadow-xs border ${
                  mood === 'cheer'
                    ? 'bg-[#D9FDD3] border-[#008069]/30 text-[#005C4B]'
                    : 'bg-amber-50 border-amber-200 text-amber-900'
                }`}
              >
                {bubbleText}
              </div>
            ) : isSad ? (
              <div className="mb-2 px-3 py-1 rounded-xl text-[11px] font-semibold bg-red-50 border border-red-200 text-red-700">
                Aku lapar / butuh main!
              </div>
            ) : (
              <div className="mb-2 px-3 py-1 rounded-xl text-[11px] font-medium bg-white border border-[#E6ECE9] text-[#54656F]">
                Siap menemani main!
              </div>
            )}

            <span
              className={`text-6xl leading-none select-none inline-block my-1 ${animClass}`}
              role="img"
              aria-label={`${pet.name} (${stage.stageTitle})`}
            >
              {stage.emoji}
            </span>

            <div className="mt-2 flex items-center justify-center gap-1.5">
              <span className="font-display text-base font-bold text-[#111B21] truncate max-w-[170px]">
                {pet.name}
              </span>
            </div>
          </div>

          {/* Stats Section */}
          <div className="space-y-3">
            {/* Level & XP */}
            <div className="bg-[#F8FAFB] border border-[#E6ECE9] rounded-xl p-2.5 space-y-1.5">
              <div className="flex items-center justify-between text-xs font-semibold tabular-nums">
                <span className="text-[#008069] font-bold">Level {pet.level}</span>
                <span className="text-[#54656F]">{pet.xp} / 100 XP</span>
              </div>
              <div className="h-2 rounded-full bg-[#E6ECE9] overflow-hidden">
                <div
                  className="h-full rounded-full bg-[#008069] transition-all duration-300"
                  style={{ width: `${Math.min(100, Math.max(0, pet.xp))}%` }}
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
                <span className={pet.hunger < 30 ? 'text-red-600 font-bold' : 'text-[#111B21]'}>
                  {pet.hunger}%
                </span>
              </div>
              <div className="h-2 rounded-full bg-[#E6ECE9] overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-300 ${
                    pet.hunger < 30 ? 'bg-red-500' : 'bg-[#25D366]'
                  }`}
                  style={{ width: `${pet.hunger}%` }}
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
                <span className={pet.happiness < 30 ? 'text-red-600 font-bold' : 'text-[#111B21]'}>
                  {pet.happiness}%
                </span>
              </div>
              <div className="h-2 rounded-full bg-[#E6ECE9] overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-300 ${
                    pet.happiness < 30 ? 'bg-amber-500' : 'bg-[#008069]'
                  }`}
                  style={{ width: `${pet.happiness}%` }}
                />
              </div>
            </div>
          </div>

          {/* 3 Care Action Buttons */}
          <div className="space-y-2 pt-1">
            <button
              type="button"
              disabled={!canFeed}
              onClick={onFeed}
              className="w-full min-h-[40px] px-3 py-2 rounded-xl bg-[#008069] hover:bg-[#006B57] disabled:bg-[#E6ECE9] disabled:text-[#667781] text-white text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer disabled:cursor-not-allowed whitespace-nowrap"
            >
              <span>🍖 Makan (-10 Koin)</span>
            </button>

            <button
              type="button"
              disabled={!canPlay}
              onClick={onPlay}
              className="w-full min-h-[40px] px-3 py-2 rounded-xl bg-[#F4FBF7] hover:bg-[#E7F8F2] border border-[#008069]/30 disabled:bg-[#F0F2F5] disabled:border-[#D1D7DB] disabled:text-[#667781] text-[#008069] text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer disabled:cursor-not-allowed whitespace-nowrap"
            >
              <span>🎾 Elus / Main (-5 Koin)</span>
            </button>

            <button
              type="button"
              onClick={() => setCustomizeOpen(true)}
              className="w-full min-h-[40px] px-3 py-2 rounded-xl border border-[#D1D7DB] bg-white hover:bg-[#F0F2F5] text-[#111B21] text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
            >
              <span>✏️ Ganti Nama / Pilih Hewan</span>
            </button>
          </div>
        </div>
      </aside>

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
                  Pilih Jenis Hewan (Berevolusi tiap naik level)
                </p>
                <div className="grid grid-cols-2 gap-2">
                  {PET_SPECIES_OPTIONS.map((opt) => {
                    const previewStage = getPetEvolutionStage(opt.id, pet.level);
                    const isSelected = draftSpecies === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setDraftSpecies(opt.id)}
                        className={`p-2.5 rounded-xl border text-left flex items-center gap-2.5 transition-all cursor-pointer ${
                          isSelected
                            ? 'bg-[#E7F8F2] border-[#008069] ring-1 ring-[#008069]'
                            : 'bg-[#F8FAFB] border-[#E6ECE9] hover:bg-[#F0F2F5]'
                        }`}
                      >
                        <span className="text-2xl leading-none" aria-hidden="true">
                          {previewStage.emoji}
                        </span>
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
    </>
  );
};
