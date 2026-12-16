import React, { useEffect, useMemo, useRef, useState } from 'react';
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
  ArrowDown,
  ArrowLeft,
  Ban,
  Check,
  Clock,
  Loader2,
  MapPin,
  MoreVertical,
  QrCode,
  Send,
  Smile,
  ShieldOff,
  UserPlus,
  X,
} from 'lucide-react';
import { db } from '../firebase.js';
import type {
  ChatMessage,
  ChatThread,
  FriendRequest,
  MessageReplyTo,
  PetSpecies,
  PinDirectoryEntry,
  UserProfile,
} from '../types/chat';
import {
  acceptFriendRequest,
  blockUser,
  deleteOwnMessage,
  editOwnMessage,
  markMessagesAsRead,
  removeFriend,
  sendChatMessage,
  sendFriendRequest,
  unblockUser,
} from '../services/ssmService';
import { OperationType, handleFirestoreError } from '../utils/firestoreErrors';
import {
  formatContactPresence,
  isContactEffectivelyOnline,
} from '../utils/presenceUtils';
import { useTranslation } from '../i18n/LanguageContext';
import { Avatar } from './Avatar';
import { MessageBubble } from './MessageBubble';
import { PetVectorCharacter } from './PetVectorArt';
import { SsmLogo } from './SsmLogo';

export interface ChatSelectInteraction {
  chatId: string;
  seq: number;
  timestamp: number;
}

interface ChatWindowProps {
  currentUser: UserProfile;
  activeChat: ChatThread | null;
  incomingFriendRequests: FriendRequest[];
  outgoingFriendRequests: FriendRequest[];
  selectInteraction: ChatSelectInteraction | null;
  isChatVisible: boolean;
  lightboxImage: string | null;
  onOpenLightbox: (src: string) => void;
  onCloseLightbox: () => void;
  onBackMobile: () => void;
  onOpenAddContact: () => void;
  onOpenProfile: () => void;
  onProfileUpdated: (updated: Partial<UserProfile>) => void;
}

const MAX_MESSAGE_LENGTH = 4000;
const CHAR_COUNTER_THRESHOLD = 3800;

export const ChatWindow: React.FC<ChatWindowProps> = ({
  currentUser,
  activeChat,
  incomingFriendRequests,
  outgoingFriendRequests,
  selectInteraction,
  isChatVisible,
  lightboxImage,
  onOpenLightbox,
  onCloseLightbox,
  onBackMobile,
  onOpenAddContact,
  onOpenProfile,
  onProfileUpdated,
}) => {
  const { t, language } = useTranslation();
  const locale = language === 'id' ? 'id-ID' : 'en-US';

  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const clearedAtMillis = activeChat?.clearedAt?.[currentUser.uid]?.toMillis?.() ?? 0;
  const filteredMessages = useMemo(() => {
    if (!clearedAtMillis) return messages;
    return messages.filter((msg) => (msg.timestamp?.toMillis?.() ?? 0) > clearedAtMillis);
  }, [messages, clearedAtMillis]);
  const [loadedChatId, setLoadedChatId] = useState<string | null>(null);
  const [contactPresence, setContactPresence] = useState<PinDirectoryEntry | null>(null);
  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const [textInput, setTextInput] = useState('');
  const [replyTo, setReplyTo] = useState<MessageReplyTo | null>(null);
  const [sending, setSending] = useState(false);
  const [isPetPickerOpen, setIsPetPickerOpen] = useState(false);
  const [sharingLocation, setSharingLocation] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [isInputFocused, setIsInputFocused] = useState(false);
  const [needsKeyboardPadding, setNeedsKeyboardPadding] = useState(false);
  const [headerMenuOpen, setHeaderMenuOpen] = useState(false);
  const [togglingBlock, setTogglingBlock] = useState(false);
  const [showContactProfileModal, setShowContactProfileModal] = useState(false);
  const [friendActionLoading, setFriendActionLoading] = useState(false);
  const [showScrollBottomBtn, setShowScrollBottomBtn] = useState(false);
  const [unseenBelowCount, setUnseenBelowCount] = useState(0);

  const chatSectionRef = useRef<HTMLElement | null>(null);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const messagesContainerRef = useRef<HTMLDivElement | null>(null);
  const textInputRef = useRef<HTMLInputElement | null>(null);
  const focusTimerRef = useRef<number | null>(null);
  const initialHeightRef = useRef<number>(
    typeof window !== 'undefined'
      ? window.visualViewport?.height || window.innerHeight
      : 0
  );
  const isInputFocusedRef = useRef<boolean>(false);
  const lastInputInteractionAtRef = useRef<number>(0);
  const consumedSelectSeqRef = useRef<number | null>(null);
  const prevMessageCountRef = useRef<number>(0);

  const otherUid =
    activeChat?.participants.find((uid) => uid !== currentUser.uid) || '';
  const fallbackContact = activeChat?.participantDetails?.[otherUid] || {
    displayName: t.contactFallbackName,
    pin: '',
    avatarColor: '#008069',
    about: '',
    photoURL: null,
  };

  const isContactBlocked = Boolean(
    otherUid && (currentUser.blockedUsers || []).includes(otherUid)
  );

  // Tick local clock every 5s so stale >45s contacts automatically switch from Online to Last seen
  useEffect(() => {
    const id = window.setInterval(() => {
      setNowMs(Date.now());
    }, 5_000);
    return () => window.clearInterval(id);
  }, []);

  // Real-time messages listener + clean state reset when switching chats
  useEffect(() => {
    if (!activeChat?.id) {
      setMessages([]);
      setLoadedChatId(null);
      setShowScrollBottomBtn(false);
      setUnseenBelowCount(0);
      setIsPetPickerOpen(false);
      setShowContactProfileModal(false);
      prevMessageCountRef.current = 0;
      return;
    }

    const currentChatId = activeChat.id;
    setMessages([]);
    setLoadedChatId(null);
    setReplyTo(null);
    setActionError(null);
    setHeaderMenuOpen(false);
    setShowScrollBottomBtn(false);
    setUnseenBelowCount(0);
    setIsPetPickerOpen(false);
    setShowContactProfileModal(false);
    prevMessageCountRef.current = 0;

    const path = `chats/${currentChatId}/messages`;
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
        setLoadedChatId(currentChatId);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, path);
      }
    );

    return unsubscribe;
  }, [activeChat?.id]);

  // Escape key closes sticker picker first, or cancels active reply
  useEffect(() => {
    if (!isPetPickerOpen && !replyTo) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      if (isPetPickerOpen) {
        event.preventDefault();
        setIsPetPickerOpen(false);
      } else if (replyTo) {
        event.preventDefault();
        setReplyTo(null);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isPetPickerOpen, replyTo]);

  // Clear reply/picker/focus state if contact gets blocked
  useEffect(() => {
    if (isContactBlocked) {
      setReplyTo(null);
      setIsPetPickerOpen(false);
      setIsInputFocused(false);
      setNeedsKeyboardPadding(false);
      isInputFocusedRef.current = false;
    }
  }, [isContactBlocked]);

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

  const updateScrollBottomButton = () => {
    const container = messagesContainerRef.current;
    if (!container) return;
    const distanceFromBottom =
      container.scrollHeight - container.scrollTop - container.clientHeight;
    const isScrolledUp = distanceFromBottom > 140;
    setShowScrollBottomBtn(isScrolledUp);
    if (!isScrolledUp) {
      setUnseenBelowCount(0);
    }
  };

  const scrollToBottomInstant = () => {
    const container = messagesContainerRef.current;
    if (container) {
      container.scrollTop = container.scrollHeight;
    }
    messagesEndRef.current?.scrollIntoView({ behavior: 'auto' });
    setShowScrollBottomBtn(false);
    setUnseenBelowCount(0);
  };

  const handleScrollToBottomClick = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    setShowScrollBottomBtn(false);
    setUnseenBelowCount(0);
  };

  // Capture initial viewport height on component mount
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

  // Auto-scroll on new messages when near bottom, or increment unseen counter when scrolled up
  useEffect(() => {
    const prevCount = prevMessageCountRef.current;
    const currentCount = filteredMessages.length;
    prevMessageCountRef.current = currentCount;

    const addedCount = currentCount > prevCount ? currentCount - prevCount : 0;
    const latestMsg = currentCount > 0 ? filteredMessages[currentCount - 1] : null;
    const isLatestOwn = latestMsg?.senderId === currentUser.uid;

    const container = messagesContainerRef.current;
    if (!container) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
      return;
    }

    const distanceFromBottom =
      container.scrollHeight - container.scrollTop - container.clientHeight;

    if (isLatestOwn || distanceFromBottom <= 180) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
      setShowScrollBottomBtn(false);
      setUnseenBelowCount(0);
    } else if (addedCount > 0 && loadedChatId === activeChat?.id) {
      setShowScrollBottomBtn(true);
      setUnseenBelowCount((prev) => prev + addedCount);
    }
  }, [filteredMessages, activeChat?.id, currentUser.uid, loadedChatId]);

  // Strict read-receipt helper: only marks opponent's unread messages as read when:
  // 1. document.visibilityState === 'visible' AND document.hasFocus() === true
  // 2. ChatWindow and composer input are mounted and visible
  // 3. Either user just tapped this contact (unconsumed selectInteraction within 5s)
  //    OR the message composer input is actively receiving user focus / click / touchstart
  const attemptMarkMessagesAsRead = (
    reason: 'select_contact' | 'input_interaction' | 'active_input'
  ) => {
    if (
      !activeChat?.id ||
      !otherUid ||
      !activeChat.participants.includes(otherUid) ||
      loadedChatId !== activeChat.id ||
      isContactBlocked ||
      !isChatVisible
    ) {
      return;
    }

    if (document.visibilityState !== 'visible' || document.hasFocus() !== true) {
      return;
    }

    const inputEl = textInputRef.current;
    if (!inputEl || !inputEl.isConnected || inputEl.offsetParent === null) {
      return;
    }

    const hasUnconsumedFreshSelect = Boolean(
      selectInteraction &&
        selectInteraction.chatId === activeChat.id &&
        consumedSelectSeqRef.current !== selectInteraction.seq &&
        Date.now() - selectInteraction.timestamp <= 5_000
    );

    const hasActiveInputFocusOrTouch =
      reason === 'input_interaction' ||
      (isInputFocusedRef.current && document.activeElement === inputEl) ||
      Date.now() - lastInputInteractionAtRef.current <= 3_000;

    if (!hasUnconsumedFreshSelect && !hasActiveInputFocusOrTouch) {
      return;
    }

    const unreadIncoming = messages.filter(
      (m) =>
        m.senderId === otherUid &&
        (m.status === 'sent' || (m as unknown as { read?: boolean }).read === false)
    );
    const currentUnreadCount = activeChat.unreadCount?.[currentUser.uid] ?? 0;

    if (unreadIncoming.length === 0 && currentUnreadCount === 0) {
      return;
    }

    if (hasUnconsumedFreshSelect && selectInteraction) {
      consumedSelectSeqRef.current = selectInteraction.seq;
    }

    void markMessagesAsRead(
      activeChat.id,
      otherUid,
      currentUser.uid,
      unreadIncoming,
      currentUnreadCount
    );
  };

  // Clear input focus/touch flags if window loses focus or goes hidden (prevents stale focus in HyperOS 2 WebView)
  useEffect(() => {
    const clearInteractionOnBlurOrHidden = () => {
      if (document.visibilityState === 'hidden' || !document.hasFocus()) {
        isInputFocusedRef.current = false;
        lastInputInteractionAtRef.current = 0;
        setIsInputFocused(false);
        setNeedsKeyboardPadding(false);
        textInputRef.current?.blur();
      }
    };

    document.addEventListener('visibilitychange', clearInteractionOnBlurOrHidden);
    window.addEventListener('blur', clearInteractionOnBlurOrHidden);
    return () => {
      document.removeEventListener('visibilitychange', clearInteractionOnBlurOrHidden);
      window.removeEventListener('blur', clearInteractionOnBlurOrHidden);
    };
  }, []);

  // Run markMessagesAsRead ONLY when triggered by a fresh onSelectContact tap or active input focus/touch
  useEffect(() => {
    attemptMarkMessagesAsRead('select_contact');

    const handleWindowFocus = () => {
      if (document.visibilityState === 'visible' && document.hasFocus()) {
        attemptMarkMessagesAsRead('select_contact');
      }
    };

    window.addEventListener('focus', handleWindowFocus);
    return () => {
      window.removeEventListener('focus', handleWindowFocus);
    };
  }, [
    activeChat?.id,
    activeChat?.participants,
    activeChat?.unreadCount,
    currentUser.uid,
    isChatVisible,
    isContactBlocked,
    loadedChatId,
    messages,
    otherUid,
    selectInteraction,
  ]);

  if (!activeChat) {
    return (
      <section className="hidden md:flex flex-1 flex-col items-center justify-center bg-[#F8F9FA] p-8 text-center border-b-4 border-[#008069]">
        <div className="max-w-md space-y-5">
          <div className="flex justify-center">
            <SsmLogo size={72} className="rounded-[22px] shadow-sm" />
          </div>
          <div>
            <h2 className="font-display text-2xl font-bold text-[#111B21]">
              {t.welcomeTitle}
            </h2>
            <p className="text-sm font-medium text-[#008069] mt-1">
              {t.appTagline}
            </p>
            <p className="text-sm text-[#54656F] mt-3 leading-relaxed">
              {t.welcomeDesc}
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={onOpenAddContact}
              className="px-4 py-2.5 rounded-xl bg-[#008069] hover:bg-[#006B57] text-white text-sm font-semibold flex items-center gap-2 transition-colors cursor-pointer min-h-[44px] whitespace-nowrap"
            >
              <UserPlus className="w-4 h-4" />
              <span>{t.addContactOrScanQr}</span>
            </button>
            <button
              type="button"
              onClick={onOpenProfile}
              className="px-4 py-2.5 rounded-xl border border-[#D1D7DB] bg-white hover:bg-[#F0F2F5] text-[#111B21] text-sm font-semibold flex items-center gap-2 transition-colors cursor-pointer min-h-[44px] whitespace-nowrap"
            >
              <QrCode className="w-4 h-4 text-[#008069]" />
              <span>{t.viewMyPinQr}</span>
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
  const displayContactPhoto =
    contactPresence?.photoURL ?? fallbackContact.photoURL ?? null;

  const recipientDetails = {
    displayName: displayContactName,
    pin: displayContactPin,
    avatarColor: displayContactColor,
    about: displayContactAbout,
    photoURL: displayContactPhoto,
  };

  const handleToggleBlock = async () => {
    if (!otherUid || togglingBlock) return;
    setHeaderMenuOpen(false);
    setTogglingBlock(true);
    setActionError(null);
    try {
      const currentBlocked = currentUser.blockedUsers || [];
      if (isContactBlocked) {
        await unblockUser(currentUser.uid, otherUid);
        onProfileUpdated({
          blockedUsers: currentBlocked.filter((id) => id !== otherUid),
        });
      } else {
        await blockUser(currentUser.uid, otherUid);
        onProfileUpdated({
          blockedUsers: currentBlocked.includes(otherUid)
            ? currentBlocked
            : [...currentBlocked, otherUid],
        });
      }
    } catch (err) {
      setActionError(err instanceof Error ? err.message : t.errBlockActionFailed);
    } finally {
      setTogglingBlock(false);
    }
  };

  const activePetSpecies: PetSpecies = (currentUser.pet?.species as PetSpecies) || 'cat';
  const activePetLevel = Math.max(1, Number(currentUser.pet?.level) || 1);
  const activePetAccessory = currentUser.pet?.equippedAccessory ?? null;

  const petStickerPresets: Array<{
    id: 'happy' | 'sad' | 'explorer' | 'chill';
    label: string;
    isHappy?: boolean;
    isSad?: boolean;
    isExplorer?: boolean;
  }> = [
    { id: 'happy', label: language === 'en' ? 'Happy' : 'Senang', isHappy: true },
    { id: 'sad', label: language === 'en' ? 'Sad' : 'Sedih', isSad: true },
    { id: 'explorer', label: language === 'en' ? 'Explore' : 'Jelajah', isExplorer: true },
    { id: 'chill', label: language === 'en' ? 'Chill' : 'Santai' },
  ];

  const handleSendPetSticker = async (mood: 'happy' | 'sad' | 'explorer' | 'chill') => {
    if (isContactBlocked || sending) return;
    setIsPetPickerOpen(false);
    setActionError(null);
    setSending(true);
    const activeReply = replyTo;
    setReplyTo(null);

    const accPart = activePetAccessory || 'none';
    const moodLabel = petStickerPresets.find((p) => p.id === mood)?.label || mood;
    const stickerToken = `[[PET_STICKER:${mood}:${activePetSpecies}:${activePetLevel}:${accPart}]]`;

    try {
      await sendChatMessage({
        chatId: activeChat.id,
        sender: currentUser,
        recipientUid: otherUid,
        recipientDetails,
        type: 'text',
        text: stickerToken,
        replyTo: activeReply,
      });
    } catch (err) {
      setActionError(err instanceof Error ? err.message : t.errSendFailed);
      setReplyTo(activeReply);
    } finally {
      setSending(false);
    }
  };

  const handleSendText = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isContactBlocked) return;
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
      setActionError(err instanceof Error ? err.message : t.errSendFailed);
      setTextInput(trimmed);
      setReplyTo(activeReply);
    } finally {
      setSending(false);
      textInputRef.current?.focus();
    }
  };

  const handleShareLocation = () => {
    if (isContactBlocked) return;
    if (!navigator.geolocation) {
      setActionError(t.errGeoUnsupported);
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
            text: t.msgSharedLocation,
            location: {
              lat: position.coords.latitude,
              lng: position.coords.longitude,
            },
            replyTo: activeReply,
          });
        } catch (err) {
          setActionError(err instanceof Error ? err.message : t.errShareLocationFailed);
        } finally {
          setSharingLocation(false);
        }
      },
      (geoError) => {
        setSharingLocation(false);
        if (geoError.code === geoError.PERMISSION_DENIED) {
          setActionError(t.errLocationPermissionDenied);
        } else {
          setActionError(t.errLocationUnavailable);
        }
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 30000 }
    );
  };

  const handleReply = (message: ChatMessage) => {
    if (isContactBlocked) return;
    const senderName =
      message.senderId === currentUser.uid ? currentUser.displayName : displayContactName;
    let preview = message.text;
    if (message.type === 'image') {
      preview = message.text ? `胴 ${message.text}` : t.photoLabel;
    } else if (message.type === 'location') {
      preview = `桃 ${t.msgSharedLocation}`;
    } else if (message.text && /\[\[PET_STICKER:/i.test(message.text)) {
      preview = language === 'en' ? '誓 Sticker' : '誓 Stiker';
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
      setActionError(err instanceof Error ? err.message : t.errDeleteMessageFailed);
    }
  };

  const handleEdit = async (message: ChatMessage, newText: string) => {
    if (message.senderId !== currentUser.uid || message.isDeleted || message.type !== 'text') return;
    const trimmed = newText.trim();
    if (!trimmed) return;
    const isLast = messages[messages.length - 1]?.id === message.id;
    try {
      await editOwnMessage(activeChat.id, message.id, trimmed, isLast);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : t.errSendFailed);
    }
  };

  const handleInputTouchOrClick = () => {
    lastInputInteractionAtRef.current = Date.now();
    attemptMarkMessagesAsRead('input_interaction');
    requestAnimationFrame(() => {
      attemptMarkMessagesAsRead('input_interaction');
    });
  };

  const handleInputFocus = () => {
    setIsInputFocused(true);
    isInputFocusedRef.current = true;
    lastInputInteractionAtRef.current = Date.now();
    attemptMarkMessagesAsRead('input_interaction');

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
    lastInputInteractionAtRef.current = 0;
    if (focusTimerRef.current !== null) {
      window.clearTimeout(focusTimerRef.current);
      focusTimerRef.current = null;
    }
    setIsInputFocused(false);
    setNeedsKeyboardPadding(false);
  };

  const remainingChars = MAX_MESSAGE_LENGTH - textInput.length;
  const showCharCounter = textInput.length >= CHAR_COUNTER_THRESHOLD;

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
      <header className="bg-[#F0F2F5] px-3 sm:px-4 py-2.5 border-b border-[#E2E6E9] flex items-center justify-between gap-3 shrink-0 relative">
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            type="button"
            onClick={onBackMobile}
            aria-label={t.backToChats}
            className="md:hidden w-11 h-11 -ml-1.5 rounded-full flex items-center justify-center text-[#3B4A54] hover:bg-black/5 cursor-pointer shrink-0"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>

          <div
            onClick={() => setShowContactProfileModal(true)}
            className="flex items-center gap-2.5 min-w-0 cursor-pointer hover:opacity-85 transition-opacity"
          >
            <Avatar
              name={displayContactName}
              color={displayContactColor}
              photoURL={displayContactPhoto}
              size="md"
              isOnline={
                !isContactBlocked &&
                isContactEffectivelyOnline(
                  contactPresence?.isOnline,
                  contactPresence?.lastSeen,
                  nowMs
                )
              }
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
                <span aria-hidden="true">ﾂｷ</span>
                <span
                  className={`truncate ${
                    !isContactBlocked &&
                    isContactEffectivelyOnline(
                      contactPresence?.isOnline,
                      contactPresence?.lastSeen,
                      nowMs
                    )
                      ? 'text-[#008069] font-medium'
                      : ''
                  }`}
                >
                  {isContactBlocked
                    ? t.blockedBadge
                    : formatContactPresence(contactPresence, t, locale, nowMs)}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Top-right 3-dot Menu (Block / Unblock) */}
        <div className="relative shrink-0">
          <button
            type="button"
            onClick={() => setHeaderMenuOpen((prev) => !prev)}
            aria-label={t.moreOptionsAria}
            aria-expanded={headerMenuOpen}
            className="w-11 h-11 rounded-full flex items-center justify-center text-[#54656F] hover:text-[#111B21] hover:bg-black/5 transition-colors cursor-pointer"
          >
            <MoreVertical className="w-5 h-5" />
          </button>

          {headerMenuOpen && (
            <>
              <div
                className="fixed inset-0 z-20"
                onClick={() => setHeaderMenuOpen(false)}
                aria-hidden="true"
              />
              <div className="absolute right-0 top-12 z-30 min-w-[190px] bg-white rounded-xl shadow-lg border border-black/10 py-1">
                <button
                  type="button"
                  onClick={handleToggleBlock}
                  disabled={togglingBlock}
                  className={`w-full px-4 py-2.5 text-left text-sm font-medium flex items-center gap-2.5 cursor-pointer min-h-[44px] ${
                    isContactBlocked
                      ? 'text-[#008069] hover:bg-[#F0F2F5]'
                      : 'text-red-600 hover:bg-red-50'
                  }`}
                >
                  {isContactBlocked ? (
                    <>
                      <ShieldOff className="w-4 h-4 shrink-0" />
                      <span>{t.unblockUserBtn}</span>
                    </>
                  ) : (
                    <>
                      <Ban className="w-4 h-4 shrink-0" />
                      <span>{t.blockUserBtn}</span>
                    </>
                  )}
                </button>
              </div>
            </>
          )}
        </div>
      </header>

      {/* Message Stream */}
      <div className="relative flex-1 min-h-0 flex flex-col">
        <div
          ref={messagesContainerRef}
          onScroll={updateScrollBottomButton}
          className="flex-1 min-h-0 overflow-y-auto ssm-scroll ssm-chat-wallpaper px-3 sm:px-6 py-4 space-y-2"
        >
          {filteredMessages.length === 0 ? (
            <div className="h-full flex items-center justify-center">
              <div className="bg-white/90 backdrop-blur-xs border border-black/5 rounded-2xl px-5 py-3.5 text-center max-w-xs shadow-2xs">
                <p className="text-xs font-semibold text-[#111B21]">
                  {t.chatConnectedTitle}
                </p>
                <p className="text-xs text-[#667781] mt-1">{t.chatConnectedDesc}</p>
              </div>
            </div>
          ) : (
            filteredMessages.map((msg) => (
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
                onEdit={handleEdit}
                onDelete={handleDelete}
                onImageClick={onOpenLightbox}
              />
            ))
          )}
          <div ref={messagesEndRef} />
        </div>

        {showScrollBottomBtn && (
          <button
            type="button"
            onClick={handleScrollToBottomClick}
            aria-label={language === 'en' ? 'Scroll to latest messages' : 'Gulir ke pesan terbaru'}
            title={language === 'en' ? 'Scroll to latest messages' : 'Gulir ke pesan terbaru'}
            className="absolute bottom-3 right-3 sm:right-5 z-20 w-10 h-10 rounded-full bg-white hover:bg-[#F8FAFB] text-[#3B4A54] border border-black/10 shadow-md flex items-center justify-center transition-all cursor-pointer"
          >
            <ArrowDown className="w-4 h-4" />
            {unseenBelowCount > 0 && (
              <span className=" -top-1.5 -right-1.5 absolute min-w-[18px] h-[18px] px-1 rounded-full bg-[#008069] text-white text-[10px] font-bold flex items-center justify-center tabular-nums shadow-xs">
                {unseenBelowCount > 99 ? '99+' : unseenBelowCount}
              </span>
            )}
          </button>
        )}
      </div>

      {/* Contact Profile Modal */}
      {showContactProfileModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" role="dialog">
          <div className="fixed inset-0 bg-black/45 backdrop-blur-[1px]" onClick={() => setShowContactProfileModal(false)} />
          <div className="relative z-10 w-full max-w-sm bg-white rounded-2xl shadow-2xl p-5 space-y-4 text-center">
            <div className="flex justify-end -mr-2 -mt-2">
              <button
                type="button"
                onClick={() => setShowContactProfileModal(false)}
                className="w-8 h-8 rounded-full flex items-center justify-center hover:bg-[#F0F2F5] text-[#54656F]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="flex flex-col items-center">
              <Avatar
                name={displayContactName}
                color={displayContactColor}
                photoURL={displayContactPhoto}
                size="xl"
                isOnline={
                  !isContactBlocked &&
                  isContactEffectivelyOnline(
                    contactPresence?.isOnline,
                    contactPresence?.lastSeen,
                    nowMs
                  )
                }
                showOnlineIndicator
              />
              <h3 className="font-display text-base font-bold text-[#111B21] mt-3">
                {displayContactName}
              </h3>
              <p className="font-mono-pin text-xs font-semibold text-[#008069] mt-0.5">
                PIN: {displayContactPin}
              </p>
              <p className="text-xs text-[#667781] mt-1.5 px-2">
                {contactPresence?.about || displayContactAbout || t.defaultAbout}
              </p>
            </div>

            {(() => {
              const isFriend = (currentUser.friends || []).some((f) => f.uid === otherUid);
              const outgoingReq = outgoingFriendRequests.find(
                (r) => r.toUid === otherUid && r.status === 'pending'
              );
              const incomingReq = incomingFriendRequests.find(
                (r) => r.fromUid === otherUid && r.status === 'pending'
              );

              return (
                <div className="pt-2 space-y-2">
                  {isFriend ? (
                    <>
                      <div className="w-full py-2 px-4 rounded-xl bg-[#D9FDD3] text-[#005C4B] border border-[#008069]/30 text-xs font-semibold flex items-center justify-center gap-2">
                        <Check className="w-4 h-4 shrink-0" />
                        <span>{t.alreadyFriends}</span>
                      </div>
                      <button
                        type="button"
                        disabled={friendActionLoading}
                        onClick={async () => {
                          setFriendActionLoading(true);
                          try {
                            await removeFriend(currentUser.uid, otherUid);
                          } catch (err) {
                            console.error('Failed to remove friend:', err);
                          } finally {
                            setFriendActionLoading(false);
                          }
                        }}
                        className="w-full py-2.5 px-4 rounded-xl border border-red-200 bg-red-50 hover:bg-red-100 disabled:opacity-60 text-red-700 text-xs font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer"
                      >
                        <span>
                          {friendActionLoading ? t.deleting : t.removeFromFriends}
                        </span>
                      </button>
                    </>
                  ) : incomingReq ? (
                    <button
                      type="button"
                      disabled={friendActionLoading}
                      onClick={async () => {
                        setFriendActionLoading(true);
                        try {
                          await acceptFriendRequest(currentUser, incomingReq);
                        } catch (err) {
                          console.error('Failed to accept friend request:', err);
                        } finally {
                          setFriendActionLoading(false);
                        }
                      }}
                      className="w-full py-2.5 px-4 rounded-xl bg-[#25D366] hover:bg-[#1FB858] disabled:opacity-60 text-white text-xs font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer"
                    >
                      <Check className="w-4 h-4 shrink-0" />
                      <span>
                        {friendActionLoading
                          ? t.processing
                          : t.acceptFriendRequestBtn}
                      </span>
                    </button>
                  ) : outgoingReq ? (
                    <button
                      type="button"
                      disabled
                      className="w-full py-2.5 px-4 rounded-xl bg-[#F0F2F5] text-[#54656F] border border-[#D1D7DB] text-xs font-semibold flex items-center justify-center gap-2 cursor-not-allowed"
                    >
                      <Clock className="w-4 h-4 shrink-0" />
                      <span>{t.friendRequestPending}</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={friendActionLoading}
                      onClick={async () => {
                        setFriendActionLoading(true);
                        try {
                          await sendFriendRequest(currentUser, {
                            uid: otherUid,
                            pin: displayContactPin,
                            displayName: displayContactName,
                            avatarColor: displayContactColor,
                            photoURL: displayContactPhoto ?? null,
                            about: contactPresence?.about || displayContactAbout || '',
                          });
                        } catch (err) {
                          console.error('Failed to send friend request:', err);
                        } finally {
                          setFriendActionLoading(false);
                        }
                      }}
                      className="w-full py-2.5 px-4 rounded-xl bg-[#008069] hover:bg-[#006B57] disabled:opacity-60 text-white text-xs font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer"
                    >
                      <UserPlus className="w-4 h-4" />
                      <span>
                        {friendActionLoading ? t.sendingRequest : t.addFriendBtn}
                      </span>
                    </button>
                  )}
                </div>
              );
            })()}
          </div>
        </div>
      )}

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
            aria-label={t.closeAlert}
            className="w-7 h-7 rounded-full flex items-center justify-center hover:bg-red-100 shrink-0 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Reply Preview Bar */}
      {replyTo && !isContactBlocked && (
        <div className="bg-[#F0F2F5] px-4 pt-2.5 pb-1 border-t border-[#E2E6E9]">
          <div className="bg-white rounded-xl border border-black/8 px-3.5 py-2 flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="text-xs font-semibold text-[#008069] truncate">
                {t.replyingTo.replace('{name}', replyTo.senderName)}
              </p>
              <p className="text-xs text-[#54656F] truncate mt-0.5">{replyTo.text}</p>
            </div>
            <button
              type="button"
              onClick={() => setReplyTo(null)}
              aria-label={t.cancelReply}
              className="w-8 h-8 rounded-full flex items-center justify-center text-[#667781] hover:text-[#111B21] hover:bg-[#F0F2F5] cursor-pointer shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Blocked Banner OR Message Composer */}
      {isContactBlocked ? (
        <div className="bg-[#F0F2F5] px-4 py-3 border-t border-[#E2E6E9] shrink-0">
          <button
            type="button"
            onClick={handleToggleBlock}
            disabled={togglingBlock}
            className="w-full py-3 px-4 rounded-xl bg-white hover:bg-[#F8FAF9] border border-[#D1D7DB] text-xs sm:text-sm font-medium text-[#3B4A54] flex items-center justify-center gap-2 transition-colors cursor-pointer min-h-[46px]"
          >
            {togglingBlock ? (
              <Loader2 className="w-4 h-4 animate-spin text-[#008069] shrink-0" />
            ) : (
              <Ban className="w-4 h-4 text-red-600 shrink-0" />
            )}
            <span>{t.blockedBannerText}</span>
          </button>
        </div>
      ) : (
        <div className="relative bg-[#F0F2F5] border-t border-[#E2E6E9] shrink-0">
          {showCharCounter && (
            <div className="px-4 pt-1.5 flex justify-end">
              <span
                className={`text-[11px] font-semibold tabular-nums ${
                  remainingChars <= 50 ? 'text-red-600' : 'text-[#54656F]'
                }`}
              >
                {language === 'en'
                  ? `${remainingChars} characters left`
                  : `${remainingChars} karakter tersisa`}
              </span>
            </div>
          )}

          {isPetPickerOpen && (
            <>
              <div
                className="fixed inset-0 z-20"
                onClick={() => setIsPetPickerOpen(false)}
                aria-hidden="true"
              />
              <div className="absolute bottom-full left-2.5 sm:left-4 mb-2 z-30 w-[276px] sm:w-[300px] bg-white rounded-2xl shadow-xl border border-black/10 p-3">
                <div className="flex items-center justify-between mb-2 px-1">
                  <span className="text-xs font-bold text-[#111B21]">
                    {currentUser.pet?.name
                      ? `${currentUser.pet.name} (Lv.${activePetLevel})`
                      : language === 'en'
                        ? 'Pet Stickers'
                        : 'Stiker Pet'}
                  </span>
                  <button
                    type="button"
                    onClick={() => setIsPetPickerOpen(false)}
                    className="w-6 h-6 rounded-full flex items-center justify-center text-[#667781] hover:bg-[#F0F2F5] cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
                <div className="grid grid-cols-4 gap-1.5">
                  {petStickerPresets.map((preset) => (
                    <button
                      key={preset.id}
                      type="button"
                      disabled={sending}
                      onClick={() => handleSendPetSticker(preset.id)}
                      className="flex flex-col items-center justify-center p-1.5 rounded-xl hover:bg-[#F0F2F5] active:scale-95 transition-all cursor-pointer group"
                    >
                      <PetVectorCharacter
                        species={activePetSpecies}
                        level={activePetLevel}
                        isHappy={preset.isHappy}
                        isSad={preset.isSad}
                        isExplorer={preset.isExplorer}
                        equippedAccessory={preset.isExplorer ? null : activePetAccessory}
                        size={48}
                      />
                      <span className="text-[10.5px] font-medium text-[#3B4A54] mt-0.5 truncate max-w-full">
                        {preset.label}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            </>
          )}

          <form
            onSubmit={handleSendText}
            className="px-2.5 sm:px-4 py-2.5 flex items-center gap-1.5 sm:gap-2"
          >
            <button
              type="button"
              onClick={() => setIsPetPickerOpen((prev) => !prev)}
              disabled={sending}
              title={language === 'en' ? 'Pet stickers' : 'Stiker Pet'}
              aria-label={language === 'en' ? 'Pet stickers' : 'Stiker Pet'}
              className={`w-11 h-11 rounded-full flex items-center justify-center transition-colors cursor-pointer shrink-0 ${
                isPetPickerOpen
                  ? 'bg-[#008069]/15 text-[#008069]'
                  : 'text-[#54656F] hover:text-[#008069] hover:bg-black/5'
              }`}
            >
              <Smile className="w-5 h-5" />
            </button>

            <button
              type="button"
              onClick={handleShareLocation}
              disabled={sharingLocation}
              title={t.shareLocationTitle}
              aria-label={t.shareLocationTitle}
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
              onTouchStart={handleInputTouchOrClick}
              onClick={handleInputTouchOrClick}
              onFocus={handleInputFocus}
              onBlur={handleInputBlur}
              placeholder={t.typeMessagePlaceholder}
              maxLength={MAX_MESSAGE_LENGTH}
              className="flex-1 min-w-0 px-4 py-2.5 rounded-xl bg-white border border-black/5 text-sm text-[#111B21] placeholder:text-[#8696A0] focus:outline-none focus:ring-2 focus:ring-[#008069]/20 min-h-[44px]"
            />

            <button
              type="submit"
              disabled={!textInput.trim() || sending}
              aria-label={t.sendMessageAria}
              className="w-11 h-11 rounded-full bg-[#008069] hover:bg-[#006B57] disabled:bg-[#D1D7DB] text-white flex items-center justify-center transition-colors cursor-pointer disabled:cursor-not-allowed shrink-0"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      )}

      {/* Lightbox Modal for Photos */}
      {lightboxImage && (
        <div
          className="fixed inset-0 z-50 bg-black/85 flex items-center justify-center p-4"
          onClick={onCloseLightbox}
          role="dialog"
          aria-modal="true"
          aria-label={t.photoFullAlt}
        >
          <button
            type="button"
            onClick={onCloseLightbox}
            aria-label={t.closePhotoPreview}
            className="absolute top-4 right-4 w-11 h-11 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center cursor-pointer"
          >
            <X className="w-6 h-6" />
          </button>
          <img
            src={lightboxImage}
            alt={t.photoFullAlt}
            referrerPolicy="no-referrer"
            className="max-w-full max-h-[88vh] rounded-xl object-contain"
            onClick={(e) => e.stopPropagation()}
          />
        </div>
      )}
    </section>
  );
};