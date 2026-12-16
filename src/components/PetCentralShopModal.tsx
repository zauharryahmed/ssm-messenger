import React, { useState } from 'react';
import { Egg, ShoppingBag, Sparkles, X } from 'lucide-react';
import { useTranslation } from '../i18n/LanguageContext';
import type { PetAccessoryId, UserPet } from '../types/chat';
import {
  EGG_PET_SPECIES_OPTIONS,
  PET_ACCESSORY_OPTIONS,
  PET_EGG_PRICE,
  formatCountdownHhMmSs,
  getPetEvolutionStage,
  isStarterPetSpecies,
} from '../utils/petUtils';
import { MysteryEggVector, PetVectorCharacter } from './PetVectorArt';

type CentralShopCategory = 'accessories' | 'eggs' | 'more';

interface PetCentralShopModalProps {
  isOpen: boolean;
  petState: UserPet;
  saving: boolean;
  nowMs: number;
  initialCategory?: CentralShopCategory;
  onClose: () => void;
  onBuyOrToggleAccessory: (accessoryId: PetAccessoryId) => void;
  onBuyEgg: () => void;
}

export const PetCentralShopModal: React.FC<PetCentralShopModalProps> = ({
  isOpen,
  petState,
  saving,
  nowMs,
  initialCategory = 'accessories',
  onClose,
  onBuyOrToggleAccessory,
  onBuyEgg,
}) => {
  const { t, language } = useTranslation();
  const [category, setCategory] = useState<CentralShopCategory>(initialCategory);

  if (!isOpen) return null;

  const stage = getPetEvolutionStage(petState.species, petState.level, language);
  const ownedAccessoriesSet = new Set<PetAccessoryId>(petState.ownedAccessories ?? []);
  const equippedAccessory = petState.equippedAccessory ?? null;
  const activePetCompanion =
    (petState.pets ?? []).find((p) => p.id === petState.activePetId) ??
    (petState.pets ?? [])[0] ??
    null;
  const isActivePetFromEgg =
    activePetCompanion?.obtainedFrom === 'egg' || !isStarterPetSpecies(petState.species);
  const ownedEggs = petState.ownedEggs ?? 0;
  const isIncubating =
    typeof petState.incubatingEggEndsAt === 'number' && petState.incubatingEggEndsAt > 0;
  const incubationRemainingMs = isIncubating
    ? Math.max(0, (petState.incubatingEggEndsAt ?? 0) - nowMs)
    : 0;
  const canAffordEgg = petState.coins >= PET_EGG_PRICE;

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="ssm-pet-shop-title"
    >
      <div
        className="fixed inset-0 bg-black/45"
        onClick={onClose}
        aria-hidden="true"
      />
      <div className="relative z-10 w-full max-w-sm bg-white rounded-2xl shadow-2xl border border-black/10 overflow-hidden flex flex-col max-h-[86vh]">
        <header className="bg-[#008069] text-white px-4 py-3.5 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2">
            <ShoppingBag className="w-4 h-4" />
            <h4
              id="ssm-pet-shop-title"
              className="font-display text-sm font-semibold"
            >
              {t.shopModalTitle}
            </h4>
          </div>
          <div className="flex items-center gap-2">
            <span className="px-2 py-0.5 rounded-md bg-white/15 text-xs font-bold tabular-nums">
              🪙 {petState.coins}
            </span>
            <button
              type="button"
              onClick={onClose}
              aria-label={t.petShopCloseAria}
              className="w-8 h-8 -mr-1 rounded-full flex items-center justify-center hover:bg-white/15 transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </header>

        {/* Category Tabs */}
        <div className="grid grid-cols-3 bg-[#F0F2F5] border-b border-[#E6ECE9] shrink-0">
          {(
            [
              { id: 'accessories', label: t.petShopTabAccessories },
              { id: 'eggs', label: t.petShopTabEggs },
              { id: 'more', label: t.petShopTabMore },
            ] as const
          ).map((tab) => {
            const active = category === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setCategory(tab.id)}
                className={`min-h-[40px] px-2 py-2 text-[11px] font-bold border-b-2 transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? 'bg-white text-[#008069] border-[#008069]'
                    : 'text-[#54656F] border-transparent hover:text-[#111B21]'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {category === 'accessories' && (
          <>
            {/* Live Preview Banner */}
            <div className="bg-gradient-to-b from-[#E7F8F2] to-[#F8FAFB] border-b border-[#E6ECE9] px-4 py-3 flex items-center gap-3 shrink-0">
              <div className="w-16 h-16 rounded-2xl bg-white border border-[#E6ECE9] flex items-center justify-center shrink-0">
                <PetVectorCharacter
                  species={petState.species}
                  level={petState.level}
                  equippedAccessory={equippedAccessory}
                  isHappy
                  size={56}
                />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <p className="text-xs font-bold text-[#111B21] truncate">
                    {petState.name}
                  </p>
                  {isActivePetFromEgg && (
                    <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-amber-100 text-amber-900 border border-amber-300/80 shrink-0">
                      🐣 {t.petEggOriginBadge}
                    </span>
                  )}
                </div>
                <p className="text-[11px] font-semibold text-[#54656F] truncate">
                  {stage.stageTitle} · {t.levelLabel} {petState.level}
                </p>
                <p className="text-[11px] text-[#008069] font-semibold">
                  {equippedAccessory
                    ? (() => {
                        const found = PET_ACCESSORY_OPTIONS.find(
                          (a) => a.id === equippedAccessory
                        );
                        const accName = found
                          ? language === 'en'
                            ? found.nameEn
                            : found.name
                          : '';
                        return t.petShopWearing.replace('{item}', accName);
                      })()
                    : t.petShopNotWearing}
                </p>
                <p className="text-[10px] text-[#54656F] mt-0.5">
                  {t.petShopPreviewHint}
                </p>
              </div>
            </div>

            {/* Accessory Catalog */}
            <div className="p-3.5 space-y-2 overflow-y-auto ssm-scroll">
              {PET_ACCESSORY_OPTIONS.map((item) => {
                const isOwned = ownedAccessoriesSet.has(item.id);
                const isEquipped = equippedAccessory === item.id;
                const canAfford = petState.coins >= item.price;
                const itemName = language === 'en' ? item.nameEn : item.name;
                const itemDesc = language === 'en' ? item.descriptionEn : item.description;

                return (
                  <div
                    key={item.id}
                    className={`rounded-xl border p-2.5 flex items-center justify-between gap-2.5 transition-colors ${
                      isEquipped
                        ? 'bg-[#E7F8F2] border-[#008069]'
                        : 'bg-white border-[#E6ECE9]'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-11 h-11 rounded-xl bg-[#F8FAFB] border border-[#E6ECE9] flex items-center justify-center shrink-0">
                        <PetVectorCharacter
                          species={petState.species}
                          level={petState.level}
                          equippedAccessory={item.id}
                          size={38}
                        />
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-[#111B21] truncate">
                          {item.emoji} {itemName}
                        </p>
                        <p className="text-[11px] text-[#54656F] truncate">
                          {itemDesc}
                        </p>
                        {!isOwned && (
                          <p className="text-[11px] font-bold text-amber-700 mt-0.5 tabular-nums">
                            {t.petShopPrice.replace('{price}', String(item.price))}
                          </p>
                        )}
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={(!isOwned && !canAfford) || saving}
                      onClick={() => onBuyOrToggleAccessory(item.id)}
                      className={`min-h-[36px] px-3 py-1.5 rounded-xl text-xs font-bold shrink-0 whitespace-nowrap transition-colors ${
                        isEquipped
                          ? 'bg-white border border-[#008069] text-[#008069] hover:bg-red-50 hover:border-red-300 hover:text-red-600 cursor-pointer'
                          : isOwned
                            ? 'bg-[#008069] hover:bg-[#006B57] text-white cursor-pointer'
                            : canAfford
                              ? 'bg-amber-500 hover:bg-amber-600 text-white cursor-pointer'
                              : 'bg-[#F0F2F5] text-[#667781] cursor-not-allowed'
                      }`}
                    >
                      {isEquipped
                        ? t.petShopUnequipBtn
                        : isOwned
                          ? t.petShopEquipBtn
                          : t.petShopBuyBtn.replace('{price}', String(item.price))}
                    </button>
                  </div>
                );
              })}
            </div>
          </>
        )}

        {category === 'eggs' && (
          <div className="p-3.5 space-y-3 overflow-y-auto ssm-scroll">
            <div className="rounded-2xl border border-amber-200 bg-gradient-to-b from-amber-50 to-white p-3.5 space-y-3">
              <div className="flex items-center gap-3">
                <div className="w-16 h-16 rounded-2xl bg-white border border-amber-200 flex items-center justify-center shrink-0">
                  <MysteryEggVector status="idle" size={54} />
                </div>
                <div className="min-w-0 flex-1 space-y-1">
                  <h5 className="font-display text-sm font-bold text-[#111B21]">
                    {t.petShopEggCardTitle}
                  </h5>
                  <p className="text-[11px] text-[#54656F] leading-snug">
                    {t.petShopEggCardDesc}
                  </p>
                  <p className="text-[11px] font-bold text-amber-700 tabular-nums">
                    {t.petShopEggPriceTag}
                  </p>
                </div>
              </div>

              <div className="flex items-center justify-between gap-2 text-[11px] font-semibold bg-white/90 border border-amber-200/80 rounded-xl px-3 py-2">
                <span className="text-[#3B4A54] flex items-center gap-1.5">
                  <Egg className="w-3.5 h-3.5 text-amber-600" />
                  <span>{t.petShopEggOwnedLabel.replace('{n}', String(ownedEggs))}</span>
                </span>
                <span className="font-bold text-[#008069] tabular-nums">
                  🪙 {petState.coins}
                </span>
              </div>

              {isIncubating && (
                <p className="text-[11px] text-amber-900 bg-amber-100/70 border border-amber-200 rounded-xl px-3 py-2 font-medium tabular-nums">
                  {t.petShopEggIncubatingNote.replace(
                    '{time}',
                    incubationRemainingMs <= 0
                      ? '00:00:00'
                      : formatCountdownHhMmSs(incubationRemainingMs)
                  )}
                </p>
              )}

              <button
                type="button"
                disabled={!canAffordEgg || saving}
                onClick={onBuyEgg}
                className={`w-full min-h-[42px] px-4 py-2.5 rounded-xl text-xs font-bold transition-colors ${
                  canAffordEgg
                    ? 'bg-amber-500 hover:bg-amber-600 text-white cursor-pointer'
                    : 'bg-[#E6ECE9] text-[#667781] cursor-not-allowed'
                }`}
              >
                {t.petShopEggBuyBtn}
              </button>
            </div>

            <div className="rounded-2xl border border-amber-200/80 bg-[#F8FAFB] p-3 space-y-2.5">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-xs font-bold text-[#111B21]">
                    {t.petShopEggPoolTitle}
                  </p>
                  <p className="text-[11px] text-[#54656F] leading-snug">
                    {t.petShopEggPoolDesc}
                  </p>
                </div>
                <span className="shrink-0 px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[10px] font-extrabold tabular-nums">
                  {EGG_PET_SPECIES_OPTIONS.length} ???
                </span>
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                {EGG_PET_SPECIES_OPTIONS.map((sp, idx) => (
                  <div
                    key={sp.id}
                    className="rounded-xl border border-[#E6ECE9] bg-white px-2.5 py-2 flex items-center gap-2 select-none"
                    aria-label={
                      language === 'en'
                        ? `Mystery animal #${idx + 1}, hidden until hatched`
                        : `Hewan misteri #${idx + 1}, tersembunyi sampai menetas`
                    }
                  >
                    <div className="w-7 h-7 rounded-lg bg-amber-50 border border-amber-200/80 flex items-center justify-center shrink-0 text-xs font-black text-amber-700">
                      ?
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-[11px] font-bold text-[#3B4A54] truncate">
                        {language === 'en' ? `Mystery #${idx + 1}` : `Misteri #${idx + 1}`}
                      </p>
                      <p className="text-[10px] font-medium text-[#8696A0] truncate">
                        {language === 'en' ? '??? · Hatches from Egg' : '??? · Menetas dari Telur'}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {category === 'more' && (
          <div className="p-6 text-center space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-[#E7F8F2] text-[#008069] mx-auto flex items-center justify-center">
              <Sparkles className="w-6 h-6" />
            </div>
            <h5 className="font-display text-sm font-bold text-[#111B21]">
              {t.petShopMoreTitle}
            </h5>
            <p className="text-xs text-[#54656F] leading-relaxed">
              {t.petShopMoreDesc}
            </p>
          </div>
        )}
      </div>
    </div>
  );
};