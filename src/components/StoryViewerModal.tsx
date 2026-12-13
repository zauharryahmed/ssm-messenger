import React, { useCallback, useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, Trash2, X } from 'lucide-react';
import type { StoryGroup, TextStory } from '../types/chat';
import { deleteOwnStory } from '../services/ssmService';
import { useTranslation } from '../i18n/LanguageContext';
import { Avatar } from './Avatar';

interface StoryViewerModalProps {
  groups: StoryGroup[];
  initialGroupIndex: number | null;
  currentUserId: string;
  onClose: () => void;
}

const STORY_DURATION_MS = 5000;
const TICK_INTERVAL_MS = 50;

export const StoryViewerModal: React.FC<StoryViewerModalProps> = ({
  groups,
  initialGroupIndex,
  currentUserId,
  onClose,
}) => {
  const { t } = useTranslation();
  const [groupIndex, setGroupIndex] = useState(0);
  const [storyIndex, setStoryIndex] = useState(0);
  const [progress, setProgress] = useState(0);
  const [paused, setPaused] = useState(false);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    if (initialGroupIndex !== null && initialGroupIndex >= 0 && initialGroupIndex < groups.length) {
      setGroupIndex(initialGroupIndex);
      setStoryIndex(0);
      setProgress(0);
      setPaused(false);
    }
  }, [initialGroupIndex, groups.length]);

  const activeGroup = initialGroupIndex !== null ? groups[groupIndex] || null : null;
  const activeStory: TextStory | null =
    activeGroup && activeGroup.stories[storyIndex] ? activeGroup.stories[storyIndex] : null;

  // Close safely if active group/story disappears (e.g. deleted last story)
  useEffect(() => {
    if (initialGroupIndex === null) return;
    if (!activeGroup || activeGroup.stories.length === 0) {
      onClose();
      return;
    }
    if (storyIndex >= activeGroup.stories.length) {
      setStoryIndex(Math.max(0, activeGroup.stories.length - 1));
      setProgress(0);
    }
  }, [activeGroup, initialGroupIndex, onClose, storyIndex]);

  const handleNext = useCallback(() => {
    if (!activeGroup) {
      onClose();
      return;
    }
    if (storyIndex + 1 < activeGroup.stories.length) {
      setStoryIndex((prev) => prev + 1);
      setProgress(0);
    } else if (groupIndex + 1 < groups.length) {
      setGroupIndex((prev) => prev + 1);
      setStoryIndex(0);
      setProgress(0);
    } else {
      onClose();
    }
  }, [activeGroup, groupIndex, groups.length, onClose, storyIndex]);

  const handlePrev = useCallback(() => {
    if (storyIndex > 0) {
      setStoryIndex((prev) => prev - 1);
      setProgress(0);
    } else if (groupIndex > 0) {
      const prevGroup = groups[groupIndex - 1];
      setGroupIndex((prev) => prev - 1);
      setStoryIndex(Math.max(0, (prevGroup?.stories.length ?? 1) - 1));
      setProgress(0);
    } else {
      setProgress(0);
    }
  }, [groupIndex, groups, storyIndex]);

  // Automatic progress bar timer
  useEffect(() => {
    if (initialGroupIndex === null || !activeStory || paused || deleting) return;

    const timer = window.setInterval(() => {
      setProgress((prev) => {
        const next = prev + (TICK_INTERVAL_MS / STORY_DURATION_MS) * 100;
        if (next >= 100) {
          return 100;
        }
        return next;
      });
    }, TICK_INTERVAL_MS);

    return () => window.clearInterval(timer);
  }, [activeStory, deleting, initialGroupIndex, paused]);

  useEffect(() => {
    if (progress >= 100) {
      handleNext();
    }
  }, [handleNext, progress]);

  if (initialGroupIndex === null || !activeGroup || !activeStory) return null;

  const formatStoryRelativeTime = (ts: TextStory['createdAt']): string => {
    if (!ts) return t.justNow;
    try {
      const diffMs = Math.max(0, Date.now() - ts.toMillis());
      const mins = Math.floor(diffMs / 60000);
      if (mins < 1) return t.justNow;
      if (mins < 60) return t.minutesAgo.replace('{n}', String(mins));
      const hrs = Math.floor(mins / 60);
      return t.hoursAgo.replace('{n}', String(hrs));
    } catch {
      return t.justNow;
    }
  };

  const handleDeleteCurrent = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (activeStory.uid !== currentUserId || deleting) return;
    setDeleting(true);
    setPaused(true);
    try {
      await deleteOwnStory(activeStory.id);
      if (activeGroup.stories.length <= 1 && groups.length <= 1) {
        onClose();
      }
    } finally {
      setDeleting(false);
      setPaused(false);
    }
  };

  const isOwnStory = activeStory.uid === currentUserId;

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col text-white select-none"
      style={{ background: activeStory.bgColor || 'linear-gradient(135deg, #008069 0%, #004D40 100%)' }}
      role="dialog"
      aria-modal="true"
      aria-label={activeGroup.displayName}
      onMouseDown={() => setPaused(true)}
      onMouseUp={() => setPaused(false)}
      onTouchStart={() => setPaused(true)}
      onTouchEnd={() => setPaused(false)}
    >
      {/* Multi-segment progress bar */}
      <div className="px-3 pt-3 pb-1 flex items-center gap-1.5 z-20 shrink-0">
        {activeGroup.stories.map((story, idx) => {
          let widthPct = 0;
          if (idx < storyIndex) widthPct = 100;
          else if (idx === storyIndex) widthPct = progress;
          return (
            <div
              key={story.id}
              className="h-1 flex-1 rounded-full bg-white/30 overflow-hidden"
            >
              <div
                className="h-full bg-white rounded-full"
                style={{ width: `${widthPct}%` }}
              />
            </div>
          );
        })}
      </div>

      {/* Header */}
      <header className="px-4 py-2.5 flex items-center justify-between gap-3 z-20 shrink-0">
        <div className="flex items-center gap-3 min-w-0">
          <Avatar
            name={activeGroup.displayName}
            color={activeGroup.avatarColor}
            photoURL={activeGroup.photoURL}
            size="md"
          />
          <div className="min-w-0">
            <p className="font-display text-sm font-bold text-white truncate">
              {isOwnStory ? t.myStoryLabel : activeGroup.displayName}
            </p>
            <p className="text-xs text-white/80">
              {formatStoryRelativeTime(activeStory.createdAt)}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          {isOwnStory && (
            <button
              type="button"
              onClick={handleDeleteCurrent}
              disabled={deleting}
              aria-label={t.storyDeleteLabel}
              title={t.storyDeleteLabel}
              className="w-11 h-11 rounded-full flex items-center justify-center hover:bg-white/15 transition-colors cursor-pointer"
            >
              <Trash2 className="w-5 h-5" />
            </button>
          )}
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onClose();
            }}
            aria-label={t.close}
            className="w-11 h-11 rounded-full flex items-center justify-center hover:bg-white/15 transition-colors cursor-pointer"
          >
            <X className="w-6 h-6" />
          </button>
        </div>
      </header>

      {/* Story Body & Left/Right Tap Navigation */}
      <div className="relative flex-1 flex items-center justify-center px-8 py-10 min-h-0">
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            handlePrev();
          }}
          aria-label={t.storyPrevLabel}
          className="absolute inset-y-0 left-0 w-1/3 z-10 cursor-pointer flex items-center justify-start pl-3 opacity-0 hover:opacity-100 focus-visible:opacity-100 transition-opacity"
        >
          <span className="w-10 h-10 rounded-full bg-black/25 flex items-center justify-center">
            <ChevronLeft className="w-6 h-6" />
          </span>
        </button>

        <p className="max-w-xl text-center font-display text-2xl sm:text-3xl md:text-4xl font-bold leading-snug whitespace-pre-wrap break-words drop-shadow-xs">
          {activeStory.text}
        </p>

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            handleNext();
          }}
          aria-label={t.storyNextLabel}
          className="absolute inset-y-0 right-0 w-1/3 z-10 cursor-pointer flex items-center justify-end pr-3 opacity-0 hover:opacity-100 focus-visible:opacity-100 transition-opacity"
        >
          <span className="w-10 h-10 rounded-full bg-black/25 flex items-center justify-center">
            <ChevronRight className="w-6 h-6" />
          </span>
        </button>
      </div>
    </div>
  );
};
