import React, { useEffect, useRef, useState } from 'react';
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  type Timestamp,
} from 'firebase/firestore';
import { Ban, Globe, Send, Shield, Unlock, X } from 'lucide-react';
import { db, isFirebaseConfigured } from '../firebase.js';
import type { UserProfile } from '../types/chat';
import { Avatar } from './Avatar';

const UNIVERSAL_CHAT_ADMIN_UID = 'gUY7D3URPJPYVgjp66v9YqZi49M2';
const MODERATOR_DISPLAY_NAME = 'Moderator Global';
const MODERATOR_AVATAR_COLOR = '#1F2937';
const COOLDOWN_SECONDS = 10;
const MAX_TEXT_LENGTH = 500;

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
  isModerator?: boolean;
  kind?: 'text';
  text: string;
  createdAt?: Timestamp | null;
}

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
  const isAdmin = currentUser?.uid === UNIVERSAL_CHAT_ADMIN_UID;

  const [messages, setMessages] = useState<UniversalMessage[]>([]);
  const [bannedUids, setBannedUids] = useState<Record<string, boolean>>({});
  const [myBanDocExists, setMyBanDocExists] = useState(false);
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const [togglingBanUid, setTogglingBanUid] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [cooldownLeft, setCooldownLeft] = useState(0);
  const [lastSentAtMs, setLastSentAtMs] = useState<number>(0);
  const [viewportStyle, setViewportStyle] = useState<{
    top: number;
    height: number;
  }>(() => ({
    top: 0,
    height: typeof window !== 'undefined' ? window.innerHeight : 700,
  }));

  const listEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!isOpen) return;

    const updateViewport = () => {
      const vv = window.visualViewport;
      if (vv) {
        setViewportStyle({
          top: vv.offsetTop,
          height: vv.height,
        });
      } else {
        setViewportStyle({
          top: 0,
          height: window.innerHeight,
        });
      }
    };

    updateViewport();
    const vv = window.visualViewport;
    vv?.addEventListener('resize', updateViewport);
    vv?.addEventListener('scroll', updateViewport);
    window.addEventListener('resize', updateViewport);

    return () => {
      vv?.removeEventListener('resize', updateViewport);
      vv?.removeEventListener('scroll', updateViewport);
      window.removeEventListener('resize', updateViewport);
    };
  }, [isOpen]);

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
            const senderUid = data.senderUid || '';
            const fromAdmin =
              Boolean(data.isModerator) || senderUid === UNIVERSAL_CHAT_ADMIN_UID;
            return {
              id: d.id,
              senderUid,
              senderName: fromAdmin
                ? MODERATOR_DISPLAY_NAME
                : (data.senderName && data.senderName.trim()) || 'User',
              senderPhotoURL: fromAdmin ? null : (data.senderPhotoURL ?? null),
              senderAvatarColor: fromAdmin
                ? MODERATOR_AVATAR_COLOR
                : (data.senderAvatarColor || '#008069'),
              isModerator: fromAdmin,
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
    if (!isOpen || !isFirebaseConfigured || !currentUser?.uid) return;

    if (isAdmin) {
      const unsubBans = onSnapshot(
        collection(db, 'universalChatBans'),
        (snap) => {
          const map: Record<string, boolean> = {};
          snap.docs.forEach((d) => {
            map[d.id] = true;
          });
          setBannedUids(map);
        },
        (err) => {
          console.error('Universal chat bans listener error:', err);
        }
      );
      return () => unsubBans();
    }

    const unsubMyBan = onSnapshot(
      doc(db, 'universalChatBans', currentUser.uid),
      (snap) => {
        setMyBanDocExists(snap.exists());
      },
      (err) => {
        console.error('My universal chat ban listener error:', err);
      }
    );

    return () => unsubMyBan();
  }, [isOpen, isAdmin, currentUser?.uid]);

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
  }, [messages.length, isOpen, viewportStyle.height]);

  if (!isOpen) return null;

  const isBlockedFromChat = !isAdmin && myBanDocExists;
  const trimmedText = draft.trim();
  const isSendDisabled =
    isBlockedFromChat ||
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

    const payload: Record<string, unknown> = isAdmin
      ? {
          senderUid: currentUser.uid,
          senderName: MODERATOR_DISPLAY_NAME,
          senderPhotoURL: null,
          senderAvatarColor: MODERATOR_AVATAR_COLOR,
          isModerator: true,
          kind: 'text',
          text: trimmedText.slice(0, MAX_TEXT_LENGTH),
          createdAt: serverTimestamp(),
        }
      : {
          senderUid: currentUser.uid,
          senderName: safeName.slice(0, 60),
          senderAvatarColor: currentUser.avatarColor || '#008069',
          isModerator: false,
          kind: 'text',
          text: trimmedText.slice(0, MAX_TEXT_LENGTH),
          createdAt: serverTimestamp(),
        };

    if (!isAdmin && currentUser.photoURL) {
      payload.senderPhotoURL = currentUser.photoURL;
    }

    try {
      await addDoc(collection(db, 'universalChatMessages'), payload);
      setDraft('');
      setLastSentAtMs(Date.now());
      setCooldownLeft(COOLDOWN_SECONDS);
    } catch (err) {
      console.error('Failed to send universal message:', err);
      setErrorMsg(
        isBlockedFromChat
          ? 'Akses chat universal Anda sedang diblokir oleh Moderator Global.'
          : 'Pesan gagal dikirim. Coba lagi.'
      );
    } finally {
      setSending(false);
    }
  };

  const handleToggleBanUser = async (targetUid: string, targetName: string) => {
    if (!isAdmin || !targetUid || targetUid === UNIVERSAL_CHAT_ADMIN_UID) return;
    if (togglingBanUid) return;

    setTogglingBanUid(targetUid);
    setErrorMsg(null);

    const banRef = doc(db, 'universalChatBans', targetUid);
    const currentlyBanned = Boolean(bannedUids[targetUid]);

    try {
      if (currentlyBanned) {
        await deleteDoc(banRef);
      } else {
        await setDoc(banRef, {
          uid: targetUid,
          targetName: targetName.slice(0, 60),
          bannedBy: UNIVERSAL_CHAT_ADMIN_UID,
          createdAt: serverTimestamp(),
        });
      }
    } catch (err) {
      console.error('Failed to toggle universal chat ban:', err);
      setErrorMsg('Gagal mengubah status blokir pengguna.');
    } finally {
      setTogglingBanUid(null);
    }
  };

  const modalCardHeight = Math.max(260, Math.min(680, viewportStyle.height - 20));

  return (
    <div
      style={{
        top: `${viewportStyle.top}px`,
        height: `${viewportStyle.height}px`,
      }}
      className="fixed left-0 right-0 z-50 flex items-center justify-center p-2.5 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Chat Universal"
    >
      <div
        className="fixed inset-0 bg-black/50 backdrop-blur-[1px]"
        onClick={onClose}
      />

      <div
        style={{ height: `${modalCardHeight}px` }}
        className="relative z-10 w-full max-w-lg bg-white rounded-2xl shadow-2xl flex flex-col overflow-hidden border border-[#E2E6E9]"
      >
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
                {isAdmin
                  ? `Mode Admin · Tampil sebagai ${MODERATOR_DISPLAY_NAME}`
                  : `Teks saja · Cooldown ${COOLDOWN_SECONDS} detik · Profil non-interaktif`}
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

          {isBlockedFromChat && (
            <div className="px-3.5 py-2.5 rounded-xl bg-amber-50 border border-amber-300 text-xs text-amber-900 font-medium">
              Anda diblokir dari Chat Universal oleh Moderator Global sehingga tidak dapat mengirim pesan.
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
              const isMsgModerator =
                Boolean(msg.isModerator) || msg.senderUid === UNIVERSAL_CHAT_ADMIN_UID;
              const displayName = isMsgModerator
                ? MODERATOR_DISPLAY_NAME
                : (msg.senderName && msg.senderName.trim()) || 'User';
              const avatarPhoto = isMsgModerator ? null : (msg.senderPhotoURL ?? null);
              const avatarColor = isMsgModerator
                ? MODERATOR_AVATAR_COLOR
                : (msg.senderAvatarColor || '#008069');
              const timeStr = formatMessageTime(msg.createdAt);
              const canModerateTarget =
                isAdmin &&
                Boolean(msg.senderUid) &&
                msg.senderUid !== UNIVERSAL_CHAT_ADMIN_UID;
              const isTargetBanned = Boolean(bannedUids[msg.senderUid]);
              const isBanBusy = togglingBanUid === msg.senderUid;

              return (
                <div
                  key={msg.id}
                  className={`flex flex-col ${isMe ? 'items-end' : 'items-start'}`}
                >
                  {/* Non-interactive profile header */}
                  <div
                    className={`flex items-center gap-1.5 mb-1 px-0.5 ${
                      isMe ? 'flex-row-reverse' : 'flex-row'
                    }`}
                  >
                    <div className="w-5 h-5 rounded-full overflow-hidden shrink-0 flex items-center justify-center select-none pointer-events-none [&>div]:!w-5 [&>div]:!h-5 [&>div]:!text-[10px] [&>img]:!w-5 [&>img]:!h-5 [&>img]:!object-cover">
                      {isMsgModerator ? (
                        <div
                          className="w-5 h-5 rounded-full flex items-center justify-center text-white"
                          style={{ backgroundColor: MODERATOR_AVATAR_COLOR }}
                        >
                          <Shield className="w-3 h-3" />
                        </div>
                      ) : (
                        <Avatar
                          name={displayName}
                          color={avatarColor}
                          photoURL={avatarPhoto}
                          size="sm"
                        />
                      )}
                    </div>

                    <span className="text-[11px] font-semibold text-[#3B4A54] max-w-[160px] truncate leading-none select-none pointer-events-none">
                      {displayName}
                    </span>

                    {timeStr && (
                      <span className="text-[10px] text-[#667781] leading-none select-none pointer-events-none">
                        {timeStr}
                      </span>
                    )}

                    {canModerateTarget && (
                      <button
                        type="button"
                        disabled={isBanBusy}
                        onClick={() => void handleToggleBanUser(msg.senderUid, displayName)}
                        title={
                          isTargetBanned
                            ? `Buka blokir chat universal untuk ${displayName}`
                            : `Blokir chat universal untuk ${displayName}`
                        }
                        className={`ml-1 px-1.5 py-0.5 rounded text-[10px] font-bold inline-flex items-center gap-1 transition-colors cursor-pointer disabled:opacity-50 ${
                          isTargetBanned
                            ? 'bg-emerald-100 text-emerald-800 hover:bg-emerald-200'
                            : 'bg-red-100 text-red-700 hover:bg-red-200'
                        }`}
                      >
                        {isTargetBanned ? (
                          <>
                            <Unlock className="w-2.5 h-2.5" />
                            <span>{isBanBusy ? '...' : 'Buka Blokir'}</span>
                          </>
                        ) : (
                          <>
                            <Ban className="w-2.5 h-2.5" />
                            <span>{isBanBusy ? '...' : 'Blokir'}</span>
                          </>
                        )}
                      </button>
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
            onFocus={() => {
              window.setTimeout(() => {
                listEndRef.current?.scrollIntoView({ behavior: 'smooth' });
              }, 200);
            }}
            onChange={(e) => setDraft(e.target.value)}
            maxLength={MAX_TEXT_LENGTH}
            placeholder={
              isBlockedFromChat
                ? 'Akses chat universal diblokir...'
                : cooldownLeft > 0
                ? `Tunggu ${cooldownLeft} detik...`
                : 'Ketik pesan teks...'
            }
            disabled={sending || isBlockedFromChat}
            className="flex-1 px-3.5 py-2.5 rounded-xl bg-white border border-[#D1D7DB] text-sm text-[#111B21] placeholder:text-[#667781] focus:outline-none focus:border-[#008069] disabled:bg-gray-100"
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