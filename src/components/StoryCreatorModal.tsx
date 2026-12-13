import React, { useState } from 'react';
import { AlertCircle, Check, Palette, Send, X } from 'lucide-react';
import type { UserProfile } from '../types/chat';
import { createTextStory } from '../services/ssmService';
import { useTranslation } from '../i18n/LanguageContext';

interface StoryCreatorModalProps {
  isOpen: boolean;
  currentUser: UserProfile;
  onClose: () => void;
}

export const STORY_BACKGROUNDS: { id: string; label: string; css: string }[] = [
  {
    id: 'emerald',
    label: 'Emerald',
    css: 'linear-gradient(135deg, #008069 0%, #004D40 100%)',
  },
  {
    id: 'ocean',
    label: 'Ocean',
    css: 'linear-gradient(135deg, #027EB5 0%, #1B3B6F 100%)',
  },
  {
    id: 'sunset',
    label: 'Sunset',
    css: 'linear-gradient(135deg, #D9534F 0%, #C46D1B 100%)',
  },
  {
    id: 'berry',
    label: 'Berry',
    css: 'linear-gradient(135deg, #8E24AA 0%, #4A148C 100%)',
  },
  {
    id: 'slate',
    label: 'Midnight',
    css: 'linear-gradient(135deg, #1E293B 0%, #0F172A 100%)',
  },
  {
    id: 'forest',
    label: 'Forest',
    css: 'linear-gradient(135deg, #2D6A4F 0%, #1B4332 100%)',
  },
];

export const StoryCreatorModal: React.FC<StoryCreatorModalProps> = ({
  isOpen,
  currentUser,
  onClose,
}) => {
  const { t } = useTranslation();
  const [text, setText] = useState('');
  const [bgIndex, setBgIndex] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  if (!isOpen) return null;

  const activeBg = STORY_BACKGROUNDS[bgIndex] || STORY_BACKGROUNDS[0];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = text.trim();
    if (!trimmed) {
      setErrorMsg(t.storyEmptyErr);
      return;
    }

    setSubmitting(true);
    setErrorMsg(null);
    try {
      await createTextStory(currentUser, trimmed, activeBg.css);
      setText('');
      setBgIndex(0);
      onClose();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : t.storyCreateErr);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col text-white"
      style={{ background: activeBg.css }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="story-creator-title"
    >
      {/* Top Bar */}
      <header className="px-4 py-3 flex items-center justify-between bg-black/15 backdrop-blur-xs shrink-0">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onClose}
            aria-label={t.close}
            className="w-11 h-11 -ml-1.5 rounded-full flex items-center justify-center hover:bg-white/15 transition-colors cursor-pointer"
          >
            <X className="w-6 h-6" />
          </button>
          <h2 id="story-creator-title" className="font-display text-base font-semibold">
            {t.storyCreateTitle}
          </h2>
        </div>

        <span className="font-mono-pin text-xs text-white/80">
          {text.length}/280
        </span>
      </header>

      {/* Main Text Canvas */}
      <form onSubmit={handleSubmit} className="flex-1 flex flex-col min-h-0">
        <div className="flex-1 flex items-center justify-center p-6 sm:p-10">
          <textarea
            value={text}
            onChange={(e) => {
              setText(e.target.value);
              if (errorMsg) setErrorMsg(null);
            }}
            placeholder={t.storyPlaceholder}
            maxLength={280}
            rows={5}
            autoFocus
            className="w-full max-w-lg bg-transparent text-white placeholder:text-white/55 text-center font-display text-2xl sm:text-3xl font-bold leading-snug resize-none focus:outline-none"
          />
        </div>

        {errorMsg && (
          <div className="mx-auto mb-3 max-w-md px-4 py-2 rounded-xl bg-black/55 text-white text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-red-300 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* Bottom Color Palette & Share Action */}
        <footer className="px-4 py-4 pb-6 bg-black/20 backdrop-blur-xs flex flex-col sm:flex-row items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-2.5 flex-wrap justify-center">
            <span className="sr-only">{t.storyPickColor}</span>
            <Palette className="w-4 h-4 text-white/80 mr-1 hidden sm:block" />
            {STORY_BACKGROUNDS.map((bg, idx) => {
              const selected = idx === bgIndex;
              return (
                <button
                  key={bg.id}
                  type="button"
                  onClick={() => setBgIndex(idx)}
                  aria-label={bg.label}
                  aria-pressed={selected}
                  style={{ background: bg.css }}
                  className={`w-9 h-9 rounded-full border-2 flex items-center justify-center transition-transform cursor-pointer ${
                    selected ? 'border-white scale-110 shadow-md' : 'border-white/50 hover:scale-105'
                  }`}
                >
                  {selected && <Check className="w-4 h-4 text-white" />}
                </button>
              );
            })}
          </div>

          <button
            type="submit"
            disabled={submitting || !text.trim()}
            className="w-full sm:w-auto px-6 py-3 rounded-full bg-white text-[#111B21] hover:bg-white/90 disabled:opacity-50 text-sm font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:cursor-not-allowed min-h-[46px] shadow-lg"
          >
            <Send className="w-4 h-4 text-[#008069]" />
            <span>{submitting ? t.storySharingBtn : t.storyShareBtn}</span>
          </button>
        </footer>
      </form>
    </div>
  );
};
