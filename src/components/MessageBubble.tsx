import React, { useState } from 'react';
import {
  Check,
  CheckCheck,
  ChevronDown,
  Copy,
  ExternalLink,
  MapPin,
  Pencil,
  Reply,
  Trash2,
} from 'lucide-react';
import type { ChatMessage, PetAccessoryId, PetSpecies } from '../types/chat';
import { PetVectorCharacter } from './PetVectorArt';
import { useTranslation } from '../i18n/LanguageContext';

interface MessageBubbleProps {
  message: ChatMessage;
  isOwn: boolean;
  senderName: string;
  onReply: (message: ChatMessage) => void;
  onEdit?: (message: ChatMessage, newText: string) => Promise<void> | void;
  onDelete: (message: ChatMessage) => void;
  onImageClick: (imageSrc: string) => void;
}

function formatMessageTime(timestamp: ChatMessage['timestamp'], locale: string): string {
  if (!timestamp) return '...';
  try {
    const date = timestamp.toDate();
    return date.toLocaleTimeString(locale, {
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    });
  } catch {
    return '';
  }
}

function parsePetSticker(text?: string | null): {
  mood: 'happy' | 'sad' | 'explorer' | 'chill';
  species: PetSpecies;
  level: number;
  accessory: PetAccessoryId | null;
} | null {
  if (!text) return null;
  const match = text.match(/\[\[PET_STICKER:(happy|sad|explorer|chill):([a-z]+):(\d+)(?::([a-z0-9_]+))?\]\]/i);
  if (!match) return null;
  const mood = match[1].toLowerCase() as 'happy' | 'sad' | 'explorer' | 'chill';
  const species = match[2].toLowerCase() as PetSpecies;
  const level = Math.max(1, parseInt(match[3], 10) || 1);
  const accRaw = match[4] && match[4] !== 'none' ? (match[4] as PetAccessoryId) : null;
  return { mood, species, level, accessory: accRaw };
}

export const MessageBubble: React.FC<MessageBubbleProps> = ({
  message,
  isOwn,
  senderName,
  onReply,
  onEdit,
  onDelete,
  onImageClick,
}) => {
  const { t, language } = useTranslation();
  const [menuOpen, setMenuOpen] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [draftText, setDraftText] = useState(message.text || '');
  const [savingEdit, setSavingEdit] = useState(false);

  const locale = language === 'id' ? 'id-ID' : 'en-US';

  const handleReplyClick = () => {
    setMenuOpen(false);
    onReply(message);
  };

  const handleDeleteClick = () => {
    setMenuOpen(false);
    onDelete(message);
  };

  const getCopyContent = (): string | null => {
    if (message.type === 'location' && message.location) {
      return `${message.location.lat.toFixed(5)}, ${message.location.lng.toFixed(5)} (https://www.google.com/maps?q=${message.location.lat},${message.location.lng})`;
    }
    if (message.text && message.text.trim()) {
      return message.text;
    }
    return null;
  };

  const copyTextToClipboard = async (value: string): Promise<boolean> => {
    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(value);
        return true;
      }
    } catch {
      // Fallback below
    }
    try {
      if (typeof document !== 'undefined') {
        const ta = document.createElement('textarea');
        ta.value = value;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.focus();
        ta.select();
        const ok = document.execCommand('copy');
        document.body.removeChild(ta);
        return ok;
      }
    } catch {
      // Ignore fallback errors
    }
    return false;
  };

  const handleCopyClick = async () => {
    const value = getCopyContent();
    setMenuOpen(false);
    if (!value) return;
    await copyTextToClipboard(value);
  };

  const isStickerMessage = Boolean(message.text && parsePetSticker(message.text));

  const canCopy = !isStickerMessage && Boolean(getCopyContent());

  const canEdit = Boolean(
    !isStickerMessage &&
      isOwn &&
      onEdit &&
      !message.isDeleted &&
      message.type === 'text'
  );

  const handleOpenEdit = () => {
    setMenuOpen(false);
    setDraftText(message.text || '');
    setIsEditing(true);
  };

  const handleCancelEdit = () => {
    setIsEditing(false);
    setDraftText(message.text || '');
  };

  const handleSaveEdit = async () => {
    if (!onEdit) return;
    const trimmed = draftText.trim();
    if (!trimmed) return;
    if (trimmed === (message.text || '').trim()) {
      setIsEditing(false);
      return;
    }
    setSavingEdit(true);
    try {
      await onEdit(message, trimmed);
      setIsEditing(false);
    } finally {
      setSavingEdit(false);
    }
  };

  return (
    <div
      className={`flex w-full ${isOwn ? 'justify-end' : 'justify-start'} group relative`}
    >
      <div
        className={`relative max-w-[85%] sm:max-w-[70%] rounded-2xl px-3.5 py-2 shadow-2xs transition-colors ${
          isOwn
            ? 'bg-[#D9FDD3] text-[#111B21] rounded-tr-sm'
            : 'bg-white text-[#111B21] rounded-tl-sm border border-black/5'
        }`}
      >
        {/* Hover / Tap Action Trigger */}
        {!message.isDeleted && (
          <div
            className={`absolute top-1.5 right-1.5 z-10 flex items-center gap-1 transition-opacity ${
              menuOpen ? 'opacity-100' : 'opacity-0 group-hover:opacity-100 focus-within:opacity-100'
            }`}
          >
            <button
              type="button"
              onClick={() => setMenuOpen((prev) => !prev)}
              aria-label={t.msgOptionsAria}
              className={`w-7 h-7 rounded-full flex items-center justify-center shadow-xs cursor-pointer ${
                isOwn
                  ? 'bg-[#D9FDD3]/95 hover:bg-[#c8f5c0] text-[#3B4A54]'
                  : 'bg-white/95 hover:bg-[#F0F2F5] text-[#3B4A54]'
              }`}
            >
              <ChevronDown className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Dropdown Action Menu */}
        {menuOpen && !message.isDeleted && (
          <>
            <div
              className="fixed inset-0 z-20"
              onClick={() => setMenuOpen(false)}
              aria-hidden="true"
            />
            <div
              className={`absolute top-8 z-30 min-w-[140px] bg-white rounded-xl shadow-lg border border-black/10 py-1 ${
                isOwn ? 'right-1' : 'left-1'
              }`}
            >
              <button
                type="button"
                onClick={handleReplyClick}
                className="w-full px-3.5 py-2 text-left text-sm text-[#111B21] hover:bg-[#F0F2F5] flex items-center gap-2.5 cursor-pointer min-h-[40px]"
              >
                <Reply className="w-4 h-4 text-[#008069]" />
                <span>{t.reply}</span>
              </button>
              {canCopy && (
                <button
                  type="button"
                  onClick={handleCopyClick}
                  className="w-full px-3.5 py-2 text-left text-sm text-[#111B21] hover:bg-[#F0F2F5] flex items-center gap-2.5 cursor-pointer min-h-[40px]"
                >
                  <Copy className="w-4 h-4 text-[#008069]" />
                  <span>{language === 'en' ? 'Copy' : 'Salin'}</span>
                </button>
              )}
              {canEdit && (
                <button
                  type="button"
                  onClick={handleOpenEdit}
                  className="w-full px-3.5 py-2 text-left text-sm text-[#111B21] hover:bg-[#F0F2F5] flex items-center gap-2.5 cursor-pointer min-h-[40px]"
                >
                  <Pencil className="w-4 h-4 text-[#008069]" />
                  <span>{language === 'en' ? 'Edit' : 'Edit'}</span>
                </button>
              )}
              {isOwn && (
                <button
                  type="button"
                  onClick={handleDeleteClick}
                  className="w-full px-3.5 py-2 text-left text-sm text-red-600 hover:bg-red-50 flex items-center gap-2.5 cursor-pointer min-h-[40px]"
                >
                  <Trash2 className="w-4 h-4" />
                  <span>{t.delete}</span>
                </button>
              )}
            </div>
          </>
        )}

        {/* Quoted Reply Preview */}
        {!message.isDeleted && message.replyTo && (
          <div className="mb-1.5 rounded-lg bg-black/[0.055] border border-black/[0.06] px-2.5 py-1.5 text-xs">
            <p className="font-semibold text-[#008069] truncate">
              {message.replyTo.senderName}
            </p>
            <p className="text-[#54656F] line-clamp-2 break-words">
              {message.replyTo.text && /\[\[PET_STICKER:/i.test(message.replyTo.text)
                ? (language === 'en' ? '🐾 Sticker' : '🐾 Stiker')
                : message.replyTo.text}
            </p>
          </div>
        )}

        {/* Message Body */}
        {message.isDeleted ? (
          <p className="text-sm italic text-[#667781] pr-2">{t.msgDeletedText}</p>
        ) : (
          <div className="space-y-1.5">
            {message.type === 'image' && message.imageData && (
              <button
                type="button"
                onClick={() => onImageClick(message.imageData!)}
                className="block rounded-xl overflow-hidden bg-black/5 focus:outline-none focus:ring-2 focus:ring-[#008069] cursor-pointer"
                aria-label={`${t.msgPhotoAlt} - ${senderName}`}
              >
                <img
                  src={message.imageData}
                  alt={t.msgPhotoAlt}
                  referrerPolicy="no-referrer"
                  className="max-h-72 w-full object-cover rounded-xl"
                />
              </button>
            )}

            {message.type === 'location' && message.location && (
              <div className="rounded-xl bg-black/[0.04] border border-black/[0.07] p-3 min-w-[220px] space-y-2.5">
                <div className="flex items-start gap-2.5">
                  <div className="w-9 h-9 rounded-full bg-[#008069] text-white flex items-center justify-center shrink-0">
                    <MapPin className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[#111B21]">
                      {t.msgSharedLocation}
                    </p>
                    <p className="font-mono-pin text-[11px] text-[#54656F] mt-0.5">
                      {message.location.lat.toFixed(5)}, {message.location.lng.toFixed(5)}
                    </p>
                  </div>
                </div>
                <a
                  href={`https://www.google.com/maps?q=${message.location.lat},${message.location.lng}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full py-2 px-3 rounded-lg bg-[#008069] hover:bg-[#006B57] text-white text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors min-h-[38px]"
                >
                  <span>{t.msgOpenMaps}</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
            )}

            {isEditing ? (
              <div className="space-y-2 pt-0.5 pr-2">
                <textarea
                  value={draftText}
                  onChange={(e) => setDraftText(e.target.value)}
                  rows={2}
                  disabled={savingEdit}
                  className="w-full rounded-xl bg-white/95 border border-black/15 px-2.5 py-1.5 text-[14px] text-[#111B21] focus:outline-none focus:ring-2 focus:ring-[#008069] resize-y"
                />
                <div className="flex items-center justify-end gap-1.5">
                  <button
                    type="button"
                    disabled={savingEdit}
                    onClick={handleCancelEdit}
                    className="px-2.5 py-1 rounded-lg text-xs font-semibold text-[#54656F] hover:bg-black/5 cursor-pointer"
                  >
                    {t.cancel}
                  </button>
                  <button
                    type="button"
                    disabled={savingEdit || !draftText.trim()}
                    onClick={handleSaveEdit}
                    className="px-3 py-1 rounded-lg text-xs font-bold bg-[#008069] hover:bg-[#006B57] disabled:opacity-50 text-white cursor-pointer"
                  >
                    {savingEdit ? t.saving : t.save}
                  </button>
                </div>
              </div>
            ) : (
              message.text && message.type !== 'location' && (() => {
                const sticker = parsePetSticker(message.text);
                if (sticker) {
                  return (
                    <div className="py-1 px-2 flex flex-col items-center">
                      <PetVectorCharacter
                        species={sticker.species}
                        level={sticker.level}
                        isHappy={sticker.mood === 'happy'}
                        isSad={sticker.mood === 'sad'}
                        isExplorer={sticker.mood === 'explorer'}
                        equippedAccessory={sticker.mood === 'explorer' ? null : sticker.accessory}
                        size={92}
                      />
                    </div>
                  );
                }
                return (
                  <p className="text-[14.5px] leading-relaxed whitespace-pre-wrap break-words pr-4">
                    {message.text}
                  </p>
                );
              })()
            )}
          </div>
        )}

        {/* Timestamp & Read Receipt */}
        <div className="mt-1 flex items-center justify-end gap-1 select-none">
          <span className="font-mono-pin text-[10.5px] text-[#667781] leading-none">
            {formatMessageTime(message.timestamp, locale)}
          </span>
          {isOwn && !message.isDeleted && (
            <span
              className="inline-flex items-center"
              aria-label={message.status === 'read' ? t.msgReadStatus : t.msgSentStatus}
              title={message.status === 'read' ? t.msgReadStatus : t.msgSentStatus}
            >
              {message.status === 'read' ? (
                <CheckCheck className="w-4 h-4 text-sky-500" />
              ) : (
                <Check className="w-4 h-4 text-gray-400" />
              )}
            </span>
          )}
        </div>
      </div>
    </div>
  );
};
