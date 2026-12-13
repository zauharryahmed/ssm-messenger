import React, { useEffect, useRef, useState } from 'react';
import {
  collection,
  doc,
  limitToLast,
  onSnapshot,
  orderBy,
  query,
} from 'firebase/firestore';
import {
  AlertCircle,
  ArrowLeft,
  Image as ImageIcon,
  Loader2,
  MapPin,
  QrCode,
  Send,
  UserPlus,
  X,
} from 'lucide-react';
import { db } from '../firebase.js';
import type {
  ChatMessage,
  ChatThread,
  MessageReplyTo,
  PinDirectoryEntry,
  UserProfile,
} from '../types/chat';
import {
  deleteOwnMessage,
  markChatAsRead,
  sendChatMessage,
} from '../services/ssmService';
import { OperationType, handleFirestoreError } from '../utils/firestoreErrors';
import { compressImageToBase64 } from '../utils/imageUtils';
import { Avatar } from './Avatar';
import { MessageBubble } from './MessageBubble';
import { SsmLogo } from './SsmLogo';

interface ChatWindowProps {
  currentUser: UserProfile;
  activeChat: ChatThread | null;
  lightboxImage: string | null;
  onOpenLightbox: (src: string) => void;
  onCloseLightbox: () => void;
  onBackMobile: () => void;
  onOpenAddContact: () => void;
  onOpenProfile: () => void;
}

function formatLastSeen(entry: PinDirectoryEntry | null): string {
  if (!entry) return 'Menghubungkan...';
  if (entry.isOnline) return 'Online';
  if (!entry.lastSeen) return 'Offline';
  try {
    const date = entry.lastSeen.toDate();
    const time = date.toLocaleTimeString('id-ID', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    });
    const now = new Date();
    const isToday =
      date.getDate() === now.getDate() &&
      date.getMonth() === now.getMonth() &&
      date.getFullYear() === now.getFullYear();

    if (isToday) {
      return `Terakhir dilihat hari ini pukul ${time}`;
    }
    const dayStr = date.toLocaleDateString('id-ID', {
      day: 'numeric',
      month: 'short',
    });
    return `Terakhir dilihat ${dayStr}, ${time}`;
  } catch {
    return 'Offline';
  }
}

export const ChatWindow: React.FC<ChatWindowProps> = ({
  currentUser,
  activeChat,
  lightboxImage,
  onOpenLightbox,
  onCloseLightbox,
  onBackMobile,
  onOpenAddContact,
  onOpenProfile,
}) => {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [contactPresence, setContactPresence] = useState<PinDirectoryEntry | null>(null);
  const [textInput, setTextInput] = useState('');
  const [replyTo, setReplyTo] = useState<MessageReplyTo | null>(null);
  const [sending, setSending] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [sharingLocation, setSharingLocation] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [isInputFocused, setIsInputFocused] = useState(false);
  const [needsKeyboardPadding, setNeedsKeyboardPadding] = useState(false);

  const chatSectionRef = useRef<HTMLElement | null>(null);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const messagesContainerRef = useRef<HTMLDivElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const textInputRef = useRef<HTMLInputElement | null>(null);
  const focusTimerRef = useRef<number | null>(null);
  const initialHeightRef = useRef<number>(
    typeof window !== 'undefined'
      ? window.visualViewport?.height || window.innerHeight
      : 0
  );
  const isInputFocusedRef = useRef<boolean>(false);

  const otherUid =
    activeChat?.participants.find((uid) => uid !== currentUser.uid) || '';
  const fallbackContact = activeChat?.participantDetails?.[otherUid] || {
    displayName: 'Kontak SSM',
    pin: '',
    avatarColor: '#008069',
    about: '',
  };

  // Real-time messages listener
  useEffect(() => {
    if (!activeChat?.id) {
      setMessages([]);
      return;
    }

    setReplyTo(null);
    setActionError(null);

    const path = `chats/${activeChat.id}/messages`;
    const msgQuery = query(
      collection(db, path),
      orderBy('timestamp', 'asc'),
      limitToLast(150)
    );

    const unsubscribe = onSnapshot(
      msgQuery,
      (snapshot) => {
        const list: ChatMessage[] = snapshot.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<ChatMessage, 'id'>),
        }));
        setMessages(list);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, path);
      }
    );

    return unsubscribe;
  }, [activeChat?.id]);

  // Real-time contact online presence listener via pinDirectory/{pin}
  useEffect(() => {
    const contactPin = fallbackContact.pin;
    if (!contactPin) {
      setContactPresence(null);
      return;
    }

    const path = `pinDirectory/${contactPin}`;
    const unsubscribe = onSnapshot(
      doc(db, 'pinDirectory', contactPin),
      (snap) => {
        if (snap.exists()) {
          setContactPresence(snap.data() as PinDirectoryEntry);
        }
      },
      (error) => {
        handleFirestoreError(error, OperationType.GET, path);
      }
    );

    return unsubscribe;
  }, [fallbackContact.pin]);

  const scrollToBottomInstant = () => {
    const container = messagesContainerRef.current;
    if (container) {
      container.scrollTop = container.scrollHeight;
    }
    messagesEndRef.current?.scrollIntoView({ behavior: 'auto' });
  };

  // Capture initial viewport height on component mount (and refresh if viewport grows when unfocused)
  useEffect(() => {
    initialHeightRef.current = window.visualViewport?.height || window.innerHeight;
  }, []);

  // Handle virtual keyboard resize/scroll in Android WebView via visualViewport
  useEffect(() => {
    const vv = window.visualViewport;

    const syncViewportMetrics = () => {
      const heightPx = Math.round(vv ? vv.height : window.innerHeight);
      const topPx = Math.round(vv ? vv.offsetTop : 0);

      if (!isInputFocusedRef.current && heightPx > initialHeightRef.current) {
        initialHeightRef.current = heightPx;
      }

      document.documentElement.style.setProperty('--ssm-vv-height', `${heightPx}px`);
      document.documentElement.style.setProperty('--ssm-vv-top', `${topPx}px`);

      if (chatSectionRef.current) {
        if (window.innerWidth < 768) {
          chatSectionRef.current.style.height = `${heightPx}px`;
        } else {
          chatSectionRef.current.style.height = '100%';
        }
      }

      // If viewport already shrank > 120px vs initial height, disable fallback padding to prevent double space
      if (initialHeightRef.current - heightPx > 120) {
        setNeedsKeyboardPadding(false);
      }

      requestAnimationFrame(() => {
        scrollToBottomInstant();
      });
    };

    syncViewportMetrics();

    if (vv) {
      vv.addEventListener('resize', syncViewportMetrics);
      vv.addEventListener('scroll', syncViewportMetrics);
    }
    window.addEventListener('resize', syncViewportMetrics);

    return () => {
      if (vv) {
        vv.removeEventListener('resize', syncViewportMetrics);
        vv.removeEventListener('scroll', syncViewportMetrics);
      }
      window.removeEventListener('resize', syncViewportMetrics);
      if (focusTimerRef.current !== null) {
        window.clearTimeout(focusTimerRef.current);
        focusTimerRef.current = null;
      }
    };
  }, [activeChat?.id]);

  // Re-scroll when stubborn keyboard fallback padding changes
  useEffect(() => {
    if (isInputFocused && needsKeyboardPadding) {
      requestAnimationFrame(() => {
        scrollToBottomInstant();
      });
    }
  }, [isInputFocused, needsKeyboardPadding]);

  // Auto-scroll to bottom on new messages
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length, activeChat?.id]);

  // Automatically mark incoming sent messages as read when the chat is visible
  useEffect(() => {
    if (!activeChat?.id) return;

    const flushReadReceipts = () => {
      if (document.hidden) return;
      const unreadIncoming = messages.filter(
        (m) => m.senderId !== currentUser.uid && m.status === 'sent'
      );
      const currentUnreadCount = activeChat.unreadCount?.[currentUser.uid] ?? 0;

      if (unreadIncoming.length > 0 || currentUnreadCount > 0) {
        void markChatAsRead(
          activeChat.id,
          currentUser.uid,
          unreadIncoming,
          currentUnreadCount
        );
      }
    };

    flushReadReceipts();
    document.addEventListener('visibilitychange', flushReadReceipts);
    return () => {
      document.removeEventListener('visibilitychange', flushReadReceipts);
    };
  }, [activeChat?.id, activeChat?.unreadCount, currentUser.uid, messages]);

  if (!activeChat) {
    return (
      <section className="hidden md:flex flex-1 flex-col items-center justify-center bg-[#F8F9FA] p-8 text-center border-b-4 border-[#008069]">
        <div className="max-w-md space-y-5">
          <div className="flex justify-center">
            <SsmLogo size={72} className="rounded-[22px] shadow-sm" />
          </div>
          <div>
            <h2 className="font-display text-2xl font-bold text-[#111B21]">
              SSM — Sapa Sapa Messenger
            </h2>
            <p className="text-sm font-medium text-[#008069] mt-1">
              Sapa Aman Pakai PIN &amp; QR
            </p>
            <p className="text-sm text-[#54656F] mt-3 leading-relaxed">
              Pilih percakapan di sebelah kiri atau tambahkan teman baru menggunakan PIN 10 karakter dan pemindai kode QR.
            </p>
          </div>

          <div className="bg-white rounded-2xl border border-[#E6ECE9] p-4 shadow-2xs">
            <p className="text-xs text-[#667781]">PIN SSM Anda</p>
            <p className="font-mono-pin text-lg font-bold tracking-[0.16em] text-[#008069] mt-1">
              {currentUser.pin}
            </p>
          </div>

          <div className="flex items-center justify-center gap-3 pt-1">
            <button
              type="button"
              onClick={onOpenAddContact}
              className="px-4 py-2.5 rounded-xl bg-[#008069] hover:bg-[#006B57] text-white text-sm font-semibold flex items-center gap-2 transition-colors cursor-pointer min-h-[44px]"
            >
              <UserPlus className="w-4 h-4" />
              <span>Tambah Kontak / Scan QR</span>
            </button>
            <button
              type="button"
              onClick={onOpenProfile}
              className="px-4 py-2.5 rounded-xl border border-[#D1D7DB] bg-white hover:bg-[#F0F2F5] text-[#111B21] text-sm font-semibold flex items-center gap-2 transition-colors cursor-pointer min-h-[44px]"
            >
              <QrCode className="w-4 h-4 text-[#008069]" />
              <span>PIN Saya</span>
            </button>
          </div>
        </div>
      </section>
    );
  }

  const displayContactName = contactPresence?.displayName || fallbackContact.displayName;
  const displayContactColor = contactPresence?.avatarColor || fallbackContact.avatarColor;
  const displayContactPin = contactPresence?.pin || fallbackContact.pin;
  const displayContactAbout = contactPresence?.about || fallbackContact.about;

  const recipientDetails = {
    displayName: displayContactName,
    pin: displayContactPin,
    avatarColor: displayContactColor,
    about: displayContactAbout,
  };

  const handleSendText = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = textInput.trim();
    if (!trimmed || sending) return;

    setActionError(null);
    setSending(true);
    setTextInput('');
    const activeReply = replyTo;
    setReplyTo(null);

    try {
      await sendChatMessage({
        chatId: activeChat.id,
        sender: currentUser,
        recipientUid: otherUid,
        recipientDetails,
        type: 'text',
        text: trimmed,
        replyTo: activeReply,
      });
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Gagal mengirim pesan.');
      setTextInput(trimmed);
      setReplyTo(activeReply);
    } finally {
      setSending(false);
      textInputRef.current?.focus();
    }
  };

  const handleImageSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setActionError(null);
    setUploadingImage(true);
    try {
      const compressedBase64 = await compressImageToBase64(file);
      const caption = textInput.trim();
      const activeReply = replyTo;
      setTextInput('');
      setReplyTo(null);

      await sendChatMessage({
        chatId: activeChat.id,
        sender: currentUser,
        recipientUid: otherUid,
        recipientDetails,
        type: 'image',
        text: caption,
        imageData: compressedBase64,
        replyTo: activeReply,
      });
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : 'Gagal memproses atau mengirim foto.'
      );
    } finally {
      setUploadingImage(false);
    }
  };

  const handleShareLocation = () => {
    if (!navigator.geolocation) {
      setActionError('Peramban Anda tidak mendukung fitur lokasi GPS.');
      return;
    }

    setActionError(null);
    setSharingLocation(true);

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        try {
          const activeReply = replyTo;
          setReplyTo(null);
          await sendChatMessage({
            chatId: activeChat.id,
            sender: currentUser,
            recipientUid: otherUid,
            recipientDetails,
            type: 'location',
            text: 'Lokasi terkini',
            location: {
              lat: position.coords.latitude,
              lng: position.coords.longitude,
            },
            replyTo: activeReply,
          });
        } catch (err) {
          setActionError(
            err instanceof Error ? err.message : 'Gagal membagikan lokasi.'
          );
        } finally {
          setSharingLocation(false);
        }
      },
      (geoError) => {
        setSharingLocation(false);
        if (geoError.code === geoError.PERMISSION_DENIED) {
          setActionError(
            'Izin lokasi ditolak. Aktifkan izin lokasi di peramban untuk menggunakan Bagikan Lokasi.'
          );
        } else {
          setActionError('Lokasi GPS tidak dapat dideteksi saat ini. Coba lagi nanti.');
        }
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 30000 }
    );
  };

  const handleReply = (message: ChatMessage) => {
    const senderName =
      message.senderId === currentUser.uid ? currentUser.displayName : displayContactName;
    let preview = message.text;
    if (message.type === 'image') {
      preview = message.text ? `📷 ${message.text}` : '📷 Foto';
    } else if (message.type === 'location') {
      preview = '📍 Lokasi Dibagikan';
    }
    setReplyTo({
      id: message.id,
      senderName,
      text: preview,
    });
    textInputRef.current?.focus();
  };

  const handleDelete = async (message: ChatMessage) => {
    if (message.senderId !== currentUser.uid || message.isDeleted) return;
    const isLast = messages[messages.length - 1]?.id === message.id;
    try {
      await deleteOwnMessage(activeChat.id, message.id, isLast);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Gagal menghapus pesan.');
    }
  };

  const handleInputFocus = () => {
    setIsInputFocused(true);
    isInputFocusedRef.current = true;
    if (focusTimerRef.current !== null) {
      window.clearTimeout(focusTimerRef.current);
    }

    focusTimerRef.current = window.setTimeout(() => {
      if (!isInputFocusedRef.current) return;
      const currentHeight = window.visualViewport?.height || window.innerHeight;
      const isMobileOrTouch = window.innerWidth < 768 || navigator.maxTouchPoints > 0;
      const didShrinkSignificantly = initialHeightRef.current - currentHeight > 120;

      if (didShrinkSignificantly) {
        setNeedsKeyboardPadding(false);
      } else if (isMobileOrTouch) {
        setNeedsKeyboardPadding(true);
      }
      scrollToBottomInstant();
    }, 350);
  };

  const handleInputBlur = () => {
    isInputFocusedRef.current = false;
    if (focusTimerRef.current !== null) {
      window.clearTimeout(focusTimerRef.current);
      focusTimerRef.current = null;
    }
    setIsInputFocused(false);
    setNeedsKeyboardPadding(false);
  };

  return (
    <section
      ref={chatSectionRef}
      style={{
        paddingBottom:
          isInputFocused && needsKeyboardPadding ? 'min(290px, 38vh)' : '0px',
      }}
      className="flex-1 flex flex-col h-full min-h-0 min-w-0 bg-[#EFEAE2]"
    >
      {/* Active Contact Header */}
      <header className="bg-[#F0F2F5] px-3 sm:px-4 py-2.5 border-b border-[#E2E6E9] flex items-center justify-between gap-3 shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            type="button"
            onClick={onBackMobile}
            aria-label="Kembali ke daftar obrolan"
            className="md:hidden w-11 h-11 -ml-1.5 rounded-full flex items-center justify-center text-[#3B4A54] hover:bg-black/5 cursor-pointer shrink-0"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>

          <Avatar
            name={displayContactName}
            color={displayContactColor}
            size="md"
            isOnline={Boolean(contactPresence?.isOnline)}
            showOnlineIndicator
          />

          <div className="min-w-0">
            <h2 className="font-display text-[15px] font-bold text-[#111B21] truncate">
              {displayContactName}
            </h2>
            <div className="flex items-center gap-1.5 text-xs text-[#54656F] truncate">
              <span className="font-mono-pin font-semibold text-[#008069] shrink-0">
                PIN: {displayContactPin}
              </span>
              <span aria-hidden="true">·</span>
              <span className="truncate">{formatLastSeen(contactPresence)}</span>
            </div>
          </div>
        </div>
      </header>

      {/* Message Stream */}
      <div
        ref={messagesContainerRef}
        className="flex-1 min-h-0 overflow-y-auto ssm-scroll ssm-chat-wallpaper px-3 sm:px-6 py-4 space-y-2"
      >
        {messages.length === 0 ? (
          <div className="h-full flex items-center justify-center">
            <div className="bg-white/90 backdrop-blur-xs border border-black/5 rounded-2xl px-5 py-3.5 text-center max-w-xs shadow-2xs">
              <p className="text-xs font-semibold text-[#111B21]">
                Obrolan terhubung melalui PIN SSM
              </p>
              <p className="text-xs text-[#667781] mt-1">
                Kirim pesan teks, foto terkompresi, atau bagikan lokasi terkini Anda.
              </p>
            </div>
          </div>
        ) : (
          messages.map((msg) => (
            <MessageBubble
              key={msg.id}
              message={msg}
              isOwn={msg.senderId === currentUser.uid}
              senderName={
                msg.senderId === currentUser.uid
                  ? currentUser.displayName
                  : displayContactName
              }
              onReply={handleReply}
              onDelete={handleDelete}
              onImageClick={onOpenLightbox}
            />
          ))
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Inline Error Banner */}
      {actionError && (
        <div className="px-4 py-2 bg-red-50 border-t border-red-200 flex items-center justify-between gap-2 text-xs text-red-700">
          <div className="flex items-center gap-2 min-w-0">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span className="truncate">{actionError}</span>
          </div>
          <button
            type="button"
            onClick={() => setActionError(null)}
            aria-label="Tutup peringatan"
            className="w-7 h-7 rounded-full flex items-center justify-center hover:bg-red-100 shrink-0 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Reply Preview Bar */}
      {replyTo && (
        <div className="bg-[#F0F2F5] px-4 pt-2.5 pb-1 border-t border-[#E2E6E9]">
          <div className="bg-white rounded-xl border border-black/8 px-3.5 py-2 flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="text-xs font-semibold text-[#008069] truncate">
                Membalas {replyTo.senderName}
              </p>
              <p className="text-xs text-[#54656F] truncate mt-0.5">{replyTo.text}</p>
            </div>
            <button
              type="button"
              onClick={() => setReplyTo(null)}
              aria-label="Batalkan balasan"
              className="w-8 h-8 rounded-full flex items-center justify-center text-[#667781] hover:text-[#111B21] hover:bg-[#F0F2F5] cursor-pointer shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Message Composer */}
      <form
        onSubmit={handleSendText}
        className="bg-[#F0F2F5] px-2.5 sm:px-4 py-2.5 border-t border-[#E2E6E9] flex items-center gap-1.5 sm:gap-2 shrink-0"
      >
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          onChange={handleImageSelected}
          className="hidden"
        />

        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          disabled={uploadingImage}
          title="Kirim Foto"
          aria-label="Kirim Foto"
          className="w-11 h-11 rounded-full flex items-center justify-center text-[#54656F] hover:text-[#008069] hover:bg-black/5 disabled:opacity-50 transition-colors cursor-pointer shrink-0"
        >
          {uploadingImage ? (
            <Loader2 className="w-5 h-5 animate-spin text-[#008069]" />
          ) : (
            <ImageIcon className="w-5 h-5" />
          )}
        </button>

        <button
          type="button"
          onClick={handleShareLocation}
          disabled={sharingLocation}
          title="Bagikan Lokasi"
          aria-label="Bagikan Lokasi"
          className="w-11 h-11 rounded-full flex items-center justify-center text-[#54656F] hover:text-[#008069] hover:bg-black/5 disabled:opacity-50 transition-colors cursor-pointer shrink-0"
        >
          {sharingLocation ? (
            <Loader2 className="w-5 h-5 animate-spin text-[#008069]" />
          ) : (
            <MapPin className="w-5 h-5" />
          )}
        </button>

        <input
          ref={textInputRef}
          type="text"
          value={textInput}
          onChange={(e) => setTextInput(e.target.value)}
          onFocus={handleInputFocus}
          onBlur={handleInputBlur}
          placeholder="Ketik pesan..."
          maxLength={4000}
          className="flex-1 min-w-0 px-4 py-2.5 rounded-xl bg-white border border-black/5 text-sm text-[#111B21] placeholder:text-[#8696A0] focus:outline-none focus:ring-2 focus:ring-[#008069]/20 min-h-[44px]"
        />

        <button
          type="submit"
          disabled={!textInput.trim() || sending}
          aria-label="Kirim pesan"
          className="w-11 h-11 rounded-full bg-[#008069] hover:bg-[#006B57] disabled:bg-[#D1D7DB] text-white flex items-center justify-center transition-colors cursor-pointer disabled:cursor-not-allowed shrink-0"
        >
          <Send className="w-4 h-4" />
        </button>
      </form>

      {/* Lightbox Modal for Photos */}
      {lightboxImage && (
        <div
          className="fixed inset-0 z-50 bg-black/85 flex items-center justify-center p-4"
          onClick={onCloseLightbox}
          role="dialog"
          aria-modal="true"
          aria-label="Pratinjau foto"
        >
          <button
            type="button"
            onClick={onCloseLightbox}
            aria-label="Tutup pratinjau foto"
            className="absolute top-4 right-4 w-11 h-11 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center cursor-pointer"
          >
            <X className="w-6 h-6" />
          </button>
          <img
            src={lightboxImage}
            alt="Foto ukuran penuh"
            referrerPolicy="no-referrer"
            className="max-w-full max-h-[88vh] rounded-xl object-contain"
            onClick={(e) => e.stopPropagation()}
          />
        </div>
      )}
    </section>
  );
};
