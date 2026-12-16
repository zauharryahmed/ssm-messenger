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

export interface UniversalChatMessage {
  id: string;
  senderUid: string;
  senderName: string;
  senderPhotoURL?: string | null;
  kind: 'text';
  text: string;
  createdAt?: Timestamp | null;
}

interface GlobalChatModalProps {
  isOpen: boolean;
  currentUser: UserProfile;
  onClose: () => void;
}

const MAX_MESSAGE_LENGTH = 500;
const COOLDOWN_MS = 10_000;

export const GlobalChatModal: React.FC<GlobalChatModalProps> = ({
  isOpen,
  currentUser,
  onClose,
}) => {
  const [messages, setMessages] = useState<UniversalChatMessage[]>([]);
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [remainingCooldownSec, setRemainingCooldownSec] = useState(0);

  const lastSentAtRef = useRef<number>(0);
  const bottomRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!isOpen || !isFirebaseConfigured) return;

    const q = query(
      collection(db, 'universalChatMessages'),
      orderBy('createdAt', 'desc'),
      limit(60)
    );

    const unsubscribe = onSnapshot(
      q,
      (snap) => {
        const list: UniversalChatMessage[] = snap.docs
          .map((d) => {
            const data = d.data();
            return {
              id: d.id,
              senderUid: String(data.senderUid ?? ''),
              senderName: String(data.senderName ?? 'User'),
              senderPhotoURL:
                typeof data.senderPhotoURL === 'string' ? data.senderPhotoURL : null,
              kind: 'text' as const,
              text: String(data.text ?? ''),
              createdAt: (data.createdAt as Timestamp | null) ?? null,
            };
          })
          .reverse();
        setMessages(list);
        setErrorMsg(null);
      },
      () => {
        setErrorMsg('Gagal memuat pesan chat universal.');
      }
    );

    return () => unsubscribe();
  }, [isOpen]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length]);

  useEffect(() => {
    if (remainingCooldownSec <= 0) return;

    const timerId = window.setInterval(() => {
      const elapsed = Date.now() - lastSentAtRef.current;
      const leftSec = Math.max(0, Math.ceil((COOLDOWN_MS - elapsed) / 1000));
      setRemainingCooldownSec(leftSec);
    }, 250);

    return () => window.clearInterval(timerId);
  }, [remainingCooldownSec]);

  useEffect(() => {
    if (!isOpen) {
      setErrorMsg(null);
      setRemainingCooldownSec(0);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    const cleanText = draft.trim();
    if (!cleanText || sending) return;

    if (cleanText.length > MAX_MESSAGE_LENGTH) {
      setErrorMsg(`Maksimal ${MAX_MESSAGE_LENGTH} karakter.`);
      return;
    }

    const now = Date.now();
    const elapsed = now - lastSentAtRef.current;
    if (lastSentAtRef.current > 0 && elapsed < COOLDOWN_MS) {
      const leftSec = Math.ceil((COOLDOWN_MS - elapsed) / 1000);
      setRemainingCooldownSec(leftSec);
      setErrorMsg(`Tunggu ${leftSec} detik lagi sebelum mengirim pesan.`);
      return;
    }

    lastSentAtRef.current = now;
    setRemainingCooldownSec(10);
    setSending(true);
    setDraft('');

    try {
      await addDoc(collection(db, 'universalChatMessages'), {
        senderUid: currentUser.uid,
        senderName: currentUser.displayName,
        senderPhotoURL: currentUser.photoURL ?? null,
        kind: 'text',
        text: cleanText,
        createdAt: serverTimestamp(),
      });
    } catch {
      setDraft(cleanText);
      setErrorMsg('Pesan gagal terkirim.');
    } finally {
      setSending(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="universal-chat-title"
    >
      <div
        className="fixed inset-0 bg-black/45 backdrop-blur-[1px]"
        onClick={onClose}
        aria-hidden="true"
      />

      <div className="relative z-10 w-full max-w-lg h-[82vh] max-h-[680px] bg-white rounded-2xl shadow-2xl border border-black/5 flex flex-col overflow-hidden">
        <header className="bg-[#008069] text-white px-4 py-3.5 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <Globe className="w-5 h-5 shrink-0" />
            <div className="min-w-0">
              <h2
                id="universal-chat-title"
                className="font-display text-sm font-semibold truncate"
              >
                Chat Universal
              </h2>
              <p className="text-[11px] text-white/80 truncate">
                Teks saja · Cooldown 10 detik · Profil non-interaktif
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup chat universal"
            className="w-9 h-9 rounded-full flex items-center justify-center hover:bg-white/15 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </header>

        {errorMsg && (
          <div className="px-4 py-2 bg-red-50 border-b border-red-200 text-xs text-red-700">
            {errorMsg}
          </div>
        )}

        <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-[#EFEAE2]">
          {messages.length === 0 ? (
            <div className="h-full flex items-center justify-center text-xs text-[#54656F] text-center px-6">
              Belum ada pesan di ruang obrolan universal. Mulai sapa pengguna lain!
            </div>
          ) : (
            messages.map((msg) => {
              const isMine = msg.senderUid === currentUser.uid;
              return (
                <div
                  key={msg.id}
                  className={`flex items-end gap-2 ${isMine ? 'justify-end' : 'justify-start'}`}
                >
                  {!isMine && (
                    <div className="shrink-0 select-none pointer-events-none">
                      <Avatar
                        name={msg.senderName}
                        color="#54656F"
                        photoURL={msg.senderPhotoURL}
                        size="sm"
                      />
                    </div>
                  )}

                  <div
                    className={`max-w-[78%] rounded-2xl px-3.5 py-2 shadow-2xs ${
                      isMine
                        ? 'bg-[#D9FDD3] text-[#111B21] rounded-br-sm'
                        : 'bg-white text-[#111B21] rounded-bl-sm'
                    }`}
                  >
                    {!isMine && (
                      <span className="block text-[11px] font-bold text-[#008069] mb-0.5 select-none pointer-events-none">
                        {msg.senderName}
                      </span>
                    )}
                    <p className="text-sm whitespace-pre-wrap break-words">{msg.text}</p>
                  </div>
                </div>
              );
            })
          )}
          <div ref={bottomRef} />
        </div>

        <form
          onSubmit={(e) => void handleSend(e)}
          className="p-3 bg-[#F0F2F5] border-t border-[#E6ECE9] flex items-center gap-2"
        >
          <input
            type="text"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            maxLength={MAX_MESSAGE_LENGTH}
            placeholder={
              remainingCooldownSec > 0
                ? `Cooldown ${remainingCooldownSec} detik...`
                : 'Ketik pesan teks...'
            }
            className="flex-1 rounded-xl bg-white border border-[#D1D7DB] px-3.5 py-2.5 text-sm text-[#111B21] focus:outline-none focus:border-[#008069]"
          />
          <button
            type="submit"
            disabled={!draft.trim() || sending || remainingCooldownSec > 0}
            aria-label="Kirim pesan"
            className="min-h-[42px] px-4 rounded-xl bg-[#008069] hover:bg-[#006B57] disabled:bg-[#B8C4C2] text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer disabled:cursor-not-allowed shrink-0"
          >
            <Send className="w-4 h-4" />
            <span>{remainingCooldownSec > 0 ? `${remainingCooldownSec}d` : 'Kirim'}</span>
          </button>
        </form>
      </div>
    </div>
  );
};
