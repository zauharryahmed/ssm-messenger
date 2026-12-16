import React, { useEffect, useRef, useState } from 'react';
import {
  addDoc,
  collection,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  type Timestamp,
} from 'firebase/firestore';
import { Globe, Send, X } from 'lucide-react';
import { db, isFirebaseConfigured } from '../firebase.js';
import type { UserProfile } from '../types/chat';
import { Avatar } from './Avatar';

interface GlobalChatModalProps {
  isOpen: boolean;
  currentUser: UserProfile;
  onClose: () => void;
}

interface UniversalMessage {
  id: string;
  senderUid: string;
  senderName: string;
  senderPhotoURL?: string | null;
  senderAvatarColor?: string;
  kind?: 'text';
  text: string;
  createdAt?: Timestamp | null;
}

const COOLDOWN_SECONDS = 10;
const MAX_TEXT_LENGTH = 500;

function formatMessageTime(ts?: Timestamp | null): string {
  if (!ts) return '';
  try {
    return ts.toDate().toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    });
  } catch {
    return '';
  }
}

export const GlobalChatModal: React.FC<GlobalChatModalProps> = ({
  isOpen,
  currentUser,
  onClose,
}) => {
  const [messages, setMessages] = useState<UniversalMessage[]>([]);
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [cooldownLeft, setCooldownLeft] = useState(0);
  const [lastSentAtMs, setLastSentAtMs] = useState<number>(0);

  const listEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!isOpen || !isFirebaseConfigured) return;

    const q = query(
      collection(db, 'universalChatMessages'),
      orderBy('createdAt', 'desc'),
      limit(100)
    );

    const unsubscribe = onSnapshot(
      q,
      (snap) => {
        const items: UniversalMessage[] = snap.docs
          .map((d) => {
            const data = d.data() as Omit<UniversalMessage, 'id'>;
            return {
              id: d.id,
              senderUid: data.senderUid || '',
              senderName:
                (data.senderName && data.senderName.trim()) || 'User',
              senderPhotoURL: data.senderPhotoURL ?? null,
              senderAvatarColor: data.senderAvatarColor || '#008069',
              kind: data.kind || 'text',
              text: data.text || '',
              createdAt: data.createdAt ?? null,
            };
          })
          .reverse();
        setMessages(items);
        setErrorMsg(null);
      },
      (err) => {
        console.error('Universal chat listener error:', err);
        setErrorMsg('Gagal memuat pesan Chat Universal.');
      }
    );

    return () => unsubscribe();
  }, [isOpen]);

  useEffect(() => {
    if (!lastSentAtMs) return;

    const updateTimer = () => {
      const elapsedSec = Math.floor((Date.now() - lastSentAtMs) / 1000);
      const remaining = Math.max(0, COOLDOWN_SECONDS - elapsedSec);
      setCooldownLeft(remaining);
    };

    updateTimer();
    const intervalId = window.setInterval(updateTimer, 250);
    return () => window.clearInterval(intervalId);
  }, [lastSentAtMs]);

  useEffect(() => {
    if (!isOpen) return;
    listEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length, isOpen]);

  if (!isOpen) return null;

  const trimmedText = draft.trim();
  const isSendDisabled =
    sending ||
    cooldownLeft > 0 ||
    !trimmedText ||
    trimmedText.length > MAX_TEXT_LENGTH ||
    !currentUser?.uid;

  const handleSend = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (isSendDisabled) return;

    setSending(true);
    setErrorMsg(null);

    const safeName =
      (currentUser.displayName && currentUser.displayName.trim()) ||
      currentUser.email?.split('@')[0] ||
      'User';

    const payload: Record<string, unknown> = {
      senderUid: currentUser.uid,
      senderName: safeName.slice(0, 60),
      senderAvatarColor: currentUser.avatarColor || '#008069',
      kind: 'text',
      text: trimmedText.slice(0, MAX_TEXT_LENGTH),
      createdAt: serverTimestamp(),
    };

    if (currentUser.photoURL) {
      payload.senderPhotoURL = currentUser.photoURL;
    }

    try {
      await addDoc(collection(db, 'universalChatMessages'), payload);
      setDraft('');
      setLastSentAtMs(Date.now());
      setCooldownLeft(COOLDOWN_SECONDS);
    } catch (err) {
      console.error('Failed to send universal message:', err);
      setErrorMsg('Pesan gagal dikirim. Coba lagi.');
    } finally {
      setSending(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Chat Universal"
    >
      <div
        className="fixed inset-0 bg-black/50 backdrop-blur-[1px]"
        onClick={onClose}
      />

      <div className="relative z-10 w-full max-w-lg h-[82vh] max-h-[680px] bg-white rounded-2xl shadow-2xl flex flex-col overflow-hidden border border-[#E2E6E9]">
        {/* Header */}
        <div className="bg-[#008069] text-white px-4 py-3 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-full bg-white/15 flex items-center justify-center shrink-0">
              <Globe className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2 className="font-display text-base font-bold leading-tight truncate">
                Chat Universal
              </h2>
              <p className="text-[11px] text-white/85 truncate">
                Teks saja · Cooldown {COOLDOWN_SECONDS} detik · Profil non-interaktif
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup Chat Universal"
            className="w-8 h-8 rounded-full hover:bg-white/15 flex items-center justify-center transition-colors cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Messages Area */}
        <div className="flex-1 overflow-y-auto p-3.5 space-y-3 bg-[#EFEAE2]">
          {errorMsg && (
            <div className="px-3 py-2 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700">
              {errorMsg}
            </div>
          )}

          {messages.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center px-6">
              <p className="text-sm font-semibold text-[#3B4A54]">
                Belum ada pesan di Chat Universal
              </p>
              <p className="text-xs text-[#667781] mt-1">
                Kirim pesan pertama untuk mulai mengobrol dengan semua pengguna.
              </p>
            </div>
          ) : (
            messages.map((msg) => {
              const isMe = msg.senderUid === currentUser.uid;
              const displayName =
                (msg.senderName && msg.senderName.trim()) ||
                (isMe ? currentUser.displayName : 'User') ||
                'User';
              const avatarPhoto =
                msg.senderPhotoURL ?? (isMe ? currentUser.photoURL : null);
              const avatarColor =
                msg.senderAvatarColor ||
                (isMe ? currentUser.avatarColor : '#008069') ||
                '#008069';
              const timeStr = formatMessageTime(msg.createdAt);

              return (
                <div
                  key={msg.id}
                  className={`flex flex-col ${isMe ? 'items-end' : 'items-start'}`}
                >
                  {/* Mini non-interactive profile header */}
                  <div
                    className={`flex items-center gap-1.5 mb-1 px-0.5 select-none pointer-events-none ${
                      isMe ? 'flex-row-reverse' : 'flex-row'
                    }`}
                  >
                    <div className="w-5 h-5 rounded-full overflow-hidden shrink-0 flex items-center justify-center [&>div]:!w-5 [&>div]:!h-5 [&>div]:!text-[10px] [&>img]:!w-5 [&>img]:!h-5 [&>img]:!object-cover">
                      <Avatar
                        name={displayName}
                        color={avatarColor}
                        photoURL={avatarPhoto}
                        size="sm"
                      />
                    </div>
                    <span className="text-[11px] font-semibold text-[#3B4A54] max-w-[160px] truncate leading-none">
                      {displayName}
                    </span>
                    {timeStr && (
                      <span className="text-[10px] text-[#667781] leading-none">
                        {timeStr}
                      </span>
                    )}
                  </div>

                  {/* Bubble */}
                  <div
                    className={`max-w-[82%] px-3.5 py-2 rounded-2xl shadow-2xs text-sm leading-relaxed break-words whitespace-pre-wrap ${
                      isMe
                        ? 'bg-[#D9FDD3] text-[#111B21] rounded-tr-sm'
                        : 'bg-white text-[#111B21] rounded-tl-sm'
                    }`}
                  >
                    {msg.text}
                  </div>
                </div>
              );
            })
          )}
          <div ref={listEndRef} />
        </div>

        {/* Input Bar */}
        <form
          onSubmit={(e) => void handleSend(e)}
          className="p-3 bg-[#F0F2F5] border-t border-[#E2E6E9] flex items-center gap-2 shrink-0"
        >
          <input
            type="text"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            maxLength={MAX_TEXT_LENGTH}
            placeholder={
              cooldownLeft > 0
                ? `Tunggu ${cooldownLeft} detik...`
                : 'Ketik pesan teks...'
            }
            disabled={sending}
            className="flex-1 px-3.5 py-2.5 rounded-xl bg-white border border-[#D1D7DB] text-sm text-[#111B21] placeholder:text-[#667781] focus:outline-none focus:border-[#008069]"
          />

          <button
            type="submit"
            disabled={isSendDisabled}
            className="px-4 py-2.5 rounded-xl bg-[#008069] hover:bg-[#006B57] disabled:bg-[#8696A0] disabled:opacity-70 text-white text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer disabled:cursor-not-allowed shrink-0"
          >
            <Send className="w-4 h-4" />
            <span>
              {cooldownLeft > 0 ? `${cooldownLeft}s` : sending ? '...' : 'Kirim'}
            </span>
          </button>
        </form>
      </div>
    </div>
  );
};