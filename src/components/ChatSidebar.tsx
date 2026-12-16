import React, { useEffect, useMemo, useRef, useState } from 'react';
import { doc, onSnapshot } from 'firebase/firestore';
import { Check, Gamepad2, Globe, LogOut, Plus, QrCode, Radar, Search, Trash2, UserPlus, Users, X } from 'lucide-react';
import { db, isFirebaseConfigured } from '../firebase.js';
import type {
  ChatThread,
  FriendRequest,
  PinDirectoryEntry,
  StoryGroup,
  UserProfile,
} from '../types/chat';
import {
  acceptFriendRequest,
  clearAndHideChat,
  createOrOpenChat,
  declineFriendRequest,
  removeFriend,
} from '../services/ssmService';
import { useTranslation } from '../i18n/LanguageContext';
import {
  formatContactPresence,
  isContactEffectivelyOnline,
} from '../utils/presenceUtils';
import {
  applyPetDecay,
  getPetEvolutionStage,
  normalizePet,
} from '../utils/petUtils';
import { Avatar } from './Avatar';
import { GlobalChatModal } from './GlobalChatModal';
import { SsmLogo } from './SsmLogo';

interface ChatSidebarProps {
  currentUser: UserProfile;
  chats: ChatThread[];
  storyGroups: StoryGroup[];
  incomingFriendRequests: FriendRequest[];
  pendingGameInvitesCount: number;
  pendingPetInvitesCount?: number;
  activeChatId: string | null;
  onSelectChat: (chatId: string) => void;
  onOpenProfile: () => void;
  onOpenAddContact: () => void;
  onOpenGameHub: () => void;
  onOpenMyPet: () => void;
  onOpenNearby: () => void;
  onOpenStoryCreator: () => void;
  onOpenStoryViewer: (groupIndex: number) => void;
  onLogout: () => void;
}

function formatChatTime(
  timestamp: ChatThread['lastMessageTimestamp'],
  locale: string,
  yesterdayLabel: string
): string {
  if (!timestamp) return '';
  try {
    const date = timestamp.toDate();
    const now = new Date();
    const isToday =
      date.getDate() === now.getDate() &&
      date.getMonth() === now.getMonth() &&
      date.getFullYear() === now.getFullYear();

    if (isToday) {
      return date.toLocaleTimeString(locale, {
        hour: '2-digit',
        minute: '2-digit',
        hour12: false,
      });
    }

    const yesterday = new Date(now);
    yesterday.setDate(now.getDate() - 1);
    const isYesterday =
      date.getDate() === yesterday.getDate() &&
      date.getMonth() === yesterday.getMonth() &&
      date.getFullYear() === yesterday.getFullYear();

    if (isYesterday) return yesterdayLabel;

    return date.toLocaleDateString(locale, {
      day: '2-digit',
      month: '2-digit',
      year: '2-digit',
    });
  } catch {
    return '';
  }
}

export const ChatSidebar: React.FC<ChatSidebarProps> = ({
  currentUser,
  chats,
  storyGroups,
  incomingFriendRequests,
  pendingGameInvitesCount,
  pendingPetInvitesCount = 0,
  activeChatId,
  onSelectChat,
  onOpenProfile,
  onOpenAddContact,
  onOpenGameHub,
  onOpenMyPet,
  onOpenNearby,
  onOpenStoryCreator,
  onOpenStoryViewer,
  onLogout,
}) => {
  const { t, language } = useTranslation();
  const [searchQuery, setSearchQuery] = useState('');
  const [activeTab, setActiveTab] = useState<'chats' | 'friends'>('chats');
  const [isUniversalChatOpen, setIsUniversalChatOpen] = useState(false);
  const [presenceByPin, setPresenceByPin] = useState<Record<string, PinDirectoryEntry>>({});
  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const [chatToDelete, setChatToDelete] = useState<ChatThread | null>(null);
  const [deletingChat, setDeletingChat] = useState(false);
  const [startingChatUid, setStartingChatUid] = useState<string | null>(null);
  const [processingRequestId, setProcessingRequestId] = useState<string | null>(null);
  const [removingFriendUid, setRemovingFriendUid] = useState<string | null>(null);

  const longPressTimerRef = useRef<number | null>(null);
  const locale = language === 'id' ? 'id-ID' : 'en-US';
  const blockedSet = useMemo(
    () => new Set(currentUser.blockedUsers || []),
    [currentUser.blockedUsers]
  );

  const headerPetInfo = useMemo(() => {
    if (!currentUser.pet) {
      return { emoji: '🐾', needsAttention: false, label: t.myPetLabel };
    }
    const effective = applyPetDecay(normalizePet(currentUser.pet, nowMs), nowMs).pet;
    const stage = getPetEvolutionStage(effective.species, effective.level, language);
    return {
      emoji: stage.emoji,
      needsAttention: effective.hunger < 30 || effective.happiness < 30,
      label: t.myPetWithName.replace('{name}', effective.name),
    };
  }, [currentUser.pet, language, nowMs, t.myPetLabel, t.myPetWithName]);

  useEffect(() => {
    const id = window.setInterval(() => {
      setNowMs(Date.now());
    }, 5_000);
    return () => window.clearInterval(id);
  }, []);

  const contactPinsKey = useMemo(() => {
    const pins = new Set<string>();
    chats.forEach((chat) => {
      const otherUid = chat.participants.find((uid) => uid !== currentUser.uid) || '';
      const pin = chat.participantDetails?.[otherUid]?.pin;
      if (pin) pins.add(pin);
    });
    return Array.from(pins).sort().join(',');
  }, [chats, currentUser.uid]);

  useEffect(() => {
    if (!isFirebaseConfigured || !contactPinsKey) {
      setPresenceByPin({});
      return;
    }

    const pins = contactPinsKey.split(',').filter(Boolean);
    const unsubscribes = pins.map((pin) =>
      onSnapshot(
        doc(db, 'pinDirectory', pin),
        (snap) => {
          if (!snap.exists()) return;
          const entry = snap.data() as PinDirectoryEntry;
          setPresenceByPin((prev) => ({ ...prev, [pin]: entry }));
        },
        () => {}
      )
    );

    return () => {
      unsubscribes.forEach((unsub) => unsub());
    };
  }, [contactPinsKey]);

  const filteredChats = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const sorted = [...chats].sort((a, b) => {
      const timeA = a.lastMessageTimestamp?.toMillis?.() ?? 0;
      const timeB = b.lastMessageTimestamp?.toMillis?.() ?? 0;
      return timeB - timeA;
    });

    const visibleChats = sorted.filter((chat) => {
      const hiddenFor = chat.hiddenFor || [];
      if (!hiddenFor.includes(currentUser.uid)) return true;

      const clearedTs = chat.clearedAt?.[currentUser.uid]?.toMillis?.() ?? 0;
      const lastTs = chat.lastMessageTimestamp?.toMillis?.() ?? 0;
      if (lastTs > clearedTs) {
        return true;
      }
      return false;
    });

    if (!q) return visibleChats;

    return visibleChats.filter((chat) => {
      const otherUid = chat.participants.find((p) => p !== currentUser.uid) || '';
      const detail = chat.participantDetails?.[otherUid];
      const name = detail?.displayName || '';
      const lastMsg = chat.lastMessage || '';
      return name.toLowerCase().includes(q) || lastMsg.toLowerCase().includes(q);
    });
  }, [chats, currentUser.uid, searchQuery]);

  const filteredFriends = useMemo(() => {
    const friends = currentUser.friends || [];
    const q = searchQuery.trim().toLowerCase();
    if (!q) return friends;
    return friends.filter(
      (f) =>
        f.displayName.toLowerCase().includes(q) ||
        f.pin.toLowerCase().includes(q)
    );
  }, [currentUser.friends, searchQuery]);

  const handleTouchStart = (chat: ChatThread) => {
    longPressTimerRef.current = window.setTimeout(() => {
      setChatToDelete(chat);
    }, 500);
  };

  const handleTouchEnd = () => {
    if (longPressTimerRef.current !== null) {
      window.clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
  };

  const confirmDeleteChat = async () => {
    if (!chatToDelete) return;
    setDeletingChat(true);
    try {
      await clearAndHideChat(chatToDelete.id, currentUser.uid);
      setChatToDelete(null);
    } catch (err) {
      console.error('Failed to delete chat:', err);
    } finally {
      setDeletingChat(false);
    }
  };

  const handleStartChatWithFriend = async (friend: { uid: string; pin: string; displayName: string; avatarColor: string; photoURL?: string | null; about: string }) => {
    setStartingChatUid(friend.uid);
    try {
      const chatId = await createOrOpenChat(currentUser, {
        uid: friend.uid,
        pin: friend.pin,
        displayName: friend.displayName,
        avatarColor: friend.avatarColor,
        photoURL: friend.photoURL ?? null,
        about: friend.about,
        isOnline: false,
        lastSeen: null,
      });
      onSelectChat(chatId);
    } catch (err) {
      console.error('Failed to start chat with friend:', err);
    } finally {
      setStartingChatUid(null);
    }
  };

  const handleAcceptRequest = async (request: FriendRequest) => {
    setProcessingRequestId(request.id);
    try {
      await acceptFriendRequest(currentUser, request);
    } catch (err) {
      console.error('Failed to accept friend request:', err);
    } finally {
      setProcessingRequestId(null);
    }
  };

  const handleDeclineRequest = async (requestId: string) => {
    setProcessingRequestId(requestId);
    try {
      await declineFriendRequest(requestId);
    } catch (err) {
      console.error('Failed to decline friend request:', err);
    } finally {
      setProcessingRequestId(null);
    }
  };

  const handleRemoveFriend = async (friendUid: string) => {
    setRemovingFriendUid(friendUid);
    try {
      await removeFriend(currentUser.uid, friendUid);
    } catch (err) {
      console.error('Failed to remove friend:', err);
    } finally {
      setRemovingFriendUid(null);
    }
  };

  return (
    <aside className="w-full md:w-[360px] lg:w-[390px] shrink-0 bg-white border-r border-[#E6ECE9] flex flex-col h-full">
      {/* Top Header */}
      <header className="bg-[#F0F2F5] px-3.5 py-2.5 border-b border-[#E2E6E9] flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            type="button"
            onClick={onOpenProfile}
            aria-label={t.openMyProfile}
            title={t.openMyProfile}
            className="rounded-full focus:outline-none focus:ring-2 focus:ring-[#008069] cursor-pointer shrink-0"
          >
            <Avatar
              name={currentUser.displayName}
              color={currentUser.avatarColor}
              photoURL={currentUser.photoURL}
              size="md"
              isOnline={
                isContactEffectivelyOnline(
                  currentUser.isOnline,
                  currentUser.lastSeen,
                  nowMs
                ) ||
                (currentUser.isOnline && document.visibilityState === 'visible')
              }
              showOnlineIndicator
            />
          </button>
          <div className="min-w-0 flex-1 flex items-center gap-2">
            <SsmLogo size={26} className="shrink-0 rounded-lg" />
            <div className="min-w-0 flex-1">
              <p className="font-display text-sm font-bold text-[#111B21] leading-tight truncate">
                {t.appName}
              </p>
              <p className="text-[11px] text-[#54656F] font-medium leading-tight truncate mt-0.5">
                {currentUser.displayName}
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-0.5 sm:gap-1 shrink-0">
          <button
            type="button"
            onClick={onOpenGameHub}
            aria-label={t.openGameArenaAria}
            title={t.openGameArenaTitle}
            className="relative w-9 h-9 sm:w-10 sm:h-10 rounded-full flex items-center justify-center text-[#54656F] hover:text-[#008069] hover:bg-black/5 transition-colors cursor-pointer"
          >
            <Gamepad2 className="w-5 h-5" />
            {pendingGameInvitesCount > 0 && (
              <span
                aria-label={t.pendingGameInvitesAria.replace('{n}', String(pendingGameInvitesCount))}
                className="absolute top-1 right-1 min-w-[16px] h-4 px-1 rounded-full bg-red-600 text-white text-[10px] font-bold flex items-center justify-center ring-2 ring-[#F0F2F5]"
              >
                {pendingGameInvitesCount}
              </span>
            )}
          </button>
          <button
            type="button"
            onClick={onOpenMyPet}
            aria-label={headerPetInfo.label}
            title={headerPetInfo.label}
            className="relative w-9 h-9 sm:w-10 sm:h-10 rounded-full flex items-center justify-center text-[#54656F] hover:text-[#008069] hover:bg-black/5 transition-colors cursor-pointer"
          >
            <span className="text-[19px] leading-none select-none" aria-hidden="true">
              {headerPetInfo.emoji}
            </span>
            {pendingPetInvitesCount > 0 ? (
              <span
                aria-label={t.pendingPetInvitesAria.replace('{n}', String(pendingPetInvitesCount))}
                className="absolute top-1 right-1 min-w-[16px] h-4 px-1 rounded-full bg-red-600 text-white text-[10px] font-bold flex items-center justify-center ring-2 ring-[#F0F2F5]"
              >
                {pendingPetInvitesCount}
              </span>
            ) : headerPetInfo.needsAttention ? (
              <span
                aria-label={t.petNeedsAttentionAria}
                className="absolute top-1.5 right-1.5 w-2.5 h-2.5 rounded-full bg-amber-500 ring-2 ring-[#F0F2F5]"
              />
            ) : null}
          </button>
          <button
            type="button"
            onClick={onOpenNearby}
            aria-label={t.nearbyUsersAria}
            title={t.nearbyUsersTitle}
            className="w-9 h-9 sm:w-10 sm:h-10 rounded-full flex items-center justify-center text-[#54656F] hover:text-[#008069] hover:bg-black/5 transition-colors cursor-pointer"
          >
            <Radar className="w-5 h-5" />
          </button>
          <button
            type="button"
            onClick={onOpenProfile}
            aria-label={t.myPinAndQr}
            title={t.myPinAndQr}
            className="w-9 h-9 sm:w-10 sm:h-10 rounded-full flex items-center justify-center text-[#54656F] hover:text-[#008069] hover:bg-black/5 transition-colors cursor-pointer"
          >
            <QrCode className="w-5 h-5" />
          </button>
          <button
            type="button"
            onClick={onOpenAddContact}
            aria-label={t.addContactOrScanQr}
            title={t.addContactOrScanQr}
            className="w-9 h-9 sm:w-10 sm:h-10 rounded-full flex items-center justify-center text-[#54656F] hover:text-[#008069] hover:bg-black/5 transition-colors cursor-pointer"
          >
            <UserPlus className="w-5 h-5" />
          </button>
          <button
            type="button"
            onClick={onLogout}
            aria-label={t.logout}
            title={t.logout}
            className="w-9 h-9 sm:w-10 sm:h-10 rounded-full flex items-center justify-center text-[#54656F] hover:text-red-600 hover:bg-red-50 transition-colors cursor-pointer"
          >
            <LogOut className="w-5 h-5" />
          </button>
        </div>
      </header>

      {/* Search Bar & Add Contact CTA Strip */}
      <div className="p-2.5 bg-white border-b border-[#F0F2F5] space-y-2 shrink-0">
        <div className="relative flex items-center">
          <Search className="w-4 h-4 text-[#667781] absolute left-3.5 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={activeTab === 'chats' ? t.searchChatsPlaceholder : t.searchFriendsPlaceholder}
            aria-label={activeTab === 'chats' ? t.searchChatsPlaceholder : t.searchFriendsPlaceholder}
            className="w-full pl-10 pr-9 py-2 rounded-xl bg-[#F0F2F5] text-sm text-[#111B21] placeholder:text-[#667781] focus:outline-none focus:bg-white focus:ring-2 focus:ring-[#008069]/20 transition-all min-h-[40px]"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label={t.clearSearch}
              className="absolute right-2 w-7 h-7 rounded-full flex items-center justify-center text-[#667781] hover:text-[#111B21] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Tabs: Chats / Universal / Friends */}
        <div className="grid grid-cols-3 p-1 bg-[#F0F2F5] rounded-xl gap-1">
          <button
            type="button"
            onClick={() => setActiveTab('chats')}
            className={`py-2 px-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer truncate ${
              activeTab === 'chats' ? 'bg-white text-[#008069] shadow-xs' : 'text-[#54656F] hover:text-[#111B21]'
            }`}
          >
            {t.tabChatsCount.replace('{n}', String(filteredChats.length))}
          </button>
          <button
            type="button"
            onClick={() => setIsUniversalChatOpen(true)}
            aria-label={language === 'en' ? 'Universal Chat' : 'Chat Universal'}
            title={language === 'en' ? 'Universal Chat' : 'Chat Universal'}
            className="py-2 px-1.5 rounded-lg text-xs font-bold text-[#54656F] hover:text-[#008069] hover:bg-white/70 transition-all cursor-pointer flex items-center justify-center gap-1 truncate"
          >
            <Globe className="w-3.5 h-3.5 shrink-0 text-[#008069]" />
            <span className="truncate">Universal</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('friends')}
            className={`py-2 px-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-1 truncate ${
              activeTab === 'friends' ? 'bg-white text-[#008069] shadow-xs' : 'text-[#54656F] hover:text-[#111B21]'
            }`}
          >
            <span className="truncate">{t.tabFriendsCount.replace('{n}', String(currentUser.friends?.length || 0))}</span>
            {incomingFriendRequests.length > 0 && (
              <span className="min-w-[18px] h-[18px] px-1 rounded-full bg-[#25D366] text-white text-[10px] font-bold flex items-center justify-center shrink-0">
                {incomingFriendRequests.length}
              </span>
            )}
          </button>
        </div>
      </div>

      {activeTab === 'chats' ? (
        <>
          {/* 24-Hour Text Stories Strip */}
          <div
            className="px-3 py-2.5 bg-white border-b border-[#F0F2F5] shrink-0"
            aria-label={t.storiesTitle}
          >
            <div className="flex items-center gap-3 overflow-x-auto ssm-scroll pb-0.5">
              <button
                type="button"
                onClick={onOpenStoryCreator}
                className="flex flex-col items-center gap-1 shrink-0 w-14 group cursor-pointer"
                aria-label={t.addStoryLabel}
                title={t.addStoryLabel}
              >
                <div className="relative p-0.5">
                  <Avatar
                    name={currentUser.displayName}
                    color={currentUser.avatarColor}
                    photoURL={currentUser.photoURL}
                    size="md"
                  />
                  <span className="absolute bottom-0 right-0 w-5 h-5 rounded-full bg-[#008069] group-hover:bg-[#006B57] text-white border-2 border-white flex items-center justify-center shadow-xs transition-colors">
                    <Plus className="w-3 h-3" />
                  </span>
                </div>
                <span className="text-[11px] font-medium text-[#3B4A54] truncate w-full text-center">
                  {t.addStoryLabel}
                </span>
              </button>

              {storyGroups.map((group, idx) => {
                const isOwn = group.uid === currentUser.uid;
                return (
                  <button
                    key={group.uid}
                    type="button"
                    onClick={() => onOpenStoryViewer(idx)}
                    className="flex flex-col items-center gap-1 shrink-0 w-14 group cursor-pointer"
                    aria-label={isOwn ? t.myStoryLabel : group.displayName}
                  >
                    <div className="p-0.5 rounded-full ring-2 ring-[#25D366] group-hover:ring-[#008069] transition-colors">
                      <Avatar
                        name={group.displayName}
                        color={group.avatarColor}
                        photoURL={group.photoURL}
                        size="md"
                      />
                    </div>
                    <span className="text-[11px] font-medium text-[#111B21] truncate w-full text-center">
                      {isOwn ? t.myStoryLabel : group.displayName}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Real-time Chat List */}
          <div className="flex-1 overflow-y-auto ssm-scroll divide-y divide-[#F0F2F5]">
            {filteredChats.length === 0 ? (
              <div className="px-6 py-12 text-center">
                <p className="text-sm font-semibold text-[#111B21]">
                  {searchQuery ? t.noChatsFound : t.noChatsYet}
                </p>
                <p className="text-xs text-[#667781] mt-1.5 leading-relaxed">
                  {searchQuery ? t.tryOtherKeyword : t.addFriendHint}
                </p>
              </div>
            ) : (
              filteredChats.map((chat) => {
                const otherUid =
                  chat.participants.find((uid) => uid !== currentUser.uid) || '';
                const other = chat.participantDetails?.[otherUid] || {
                  displayName: t.contactFallbackName,
                  pin: '',
                  avatarColor: '#008069',
                  about: '',
                  photoURL: null,
                };
                const isBlocked = blockedSet.has(otherUid);
                const unread = isBlocked ? 0 : chat.unreadCount?.[currentUser.uid] ?? 0;
                const isActive = chat.id === activeChatId;
                const contactPresence = other.pin ? presenceByPin[other.pin] : undefined;
                const contactIsOnline =
                  !isBlocked &&
                  isContactEffectivelyOnline(
                    contactPresence?.isOnline,
                    contactPresence?.lastSeen,
                    nowMs
                  );
                const presenceLabel =
                  !isBlocked && contactPresence
                    ? formatContactPresence(contactPresence, t, locale, nowMs)
                    : null;

                return (
                  <div
                    key={chat.id}
                    onTouchStart={() => handleTouchStart(chat)}
                    onTouchEnd={handleTouchEnd}
                    onMouseDown={() => handleTouchStart(chat)}
                    onMouseUp={handleTouchEnd}
                    onContextMenu={(e) => {
                      e.preventDefault();
                      setChatToDelete(chat);
                    }}
                    onClick={() => onSelectChat(chat.id)}
                    className={`w-full px-3.5 py-3 flex items-center gap-3 text-left transition-colors cursor-pointer min-h-[72px] ${
                      isActive ? 'bg-[#F0F2F5]' : 'bg-white hover:bg-[#F7F9F8]'
                    }`}
                  >
                    <Avatar
                      name={other.displayName}
                      color={other.avatarColor}
                      photoURL={other.photoURL}
                      size="lg"
                      isOnline={contactIsOnline}
                      showOnlineIndicator
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2 mb-0.5">
                        <h3 className="font-display text-sm font-bold text-[#111B21] truncate">
                          {other.displayName}
                        </h3>
                        {chat.lastMessageTimestamp && (
                          <span className="text-[11px] text-[#667781] shrink-0 font-medium">
                            {formatChatTime(
                              chat.lastMessageTimestamp,
                              locale,
                              t.yesterday
                            )}
                          </span>
                        )}
                      </div>
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-xs text-[#667781] truncate">
                          {chat.lastMessage && /\[\[PET_STICKER:/i.test(chat.lastMessage)
                            ? (language === 'en' ? '🐾 Sticker' : '🐾 Stiker')
                            : (chat.lastMessage || t.defaultAbout)}
                        </p>
                        {unread > 0 && (
                          <span className="min-w-[20px] h-5 px-1.5 rounded-full bg-[#25D366] text-white text-[11px] font-bold flex items-center justify-center shrink-0">
                            {unread}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </>
      ) : (
        /* Friends & Friend Requests Tab */
        <div className="flex-1 overflow-y-auto ssm-scroll">
          {/* Permintaan Pertemanan Section */}
          {incomingFriendRequests.length > 0 && (
            <div className="border-b border-[#E6ECE9] bg-[#F7FBF8]">
              <div className="px-4 py-2.5 flex items-center justify-between border-b border-[#E6ECE9]/70">
                <span className="text-[11px] font-bold uppercase tracking-wider text-[#008069]">
                  {t.friendRequestsTitle}
                </span>
                <span className="min-w-[20px] h-5 px-1.5 rounded-full bg-[#25D366] text-white text-[11px] font-bold flex items-center justify-center">
                  {incomingFriendRequests.length}
                </span>
              </div>
              <div className="divide-y divide-[#E6ECE9]/70">
                {incomingFriendRequests.map((req) => {
                  const isBusy = processingRequestId === req.id;
                  return (
                    <div
                      key={req.id}
                      className="px-4 py-3 flex items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <Avatar
                          name={req.fromName}
                          color={req.fromAvatarColor}
                          photoURL={req.fromPhotoURL}
                          size="md"
                        />
                        <div className="min-w-0">
                          <h3 className="font-display text-sm font-bold text-[#111B21] truncate">
                            {req.fromName}
                          </h3>
                          <p className="font-mono-pin text-[11px] text-[#008069] font-semibold truncate">
                            {req.fromPin}
                          </p>
                          <p className="text-[11px] text-[#667781] truncate mt-0.5">
                            {req.fromAbout || t.defaultAbout}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => void handleAcceptRequest(req)}
                          disabled={isBusy}
                          aria-label={t.acceptFriendRequestAria}
                          title={t.accept}
                          className="px-3 py-1.5 rounded-xl bg-[#25D366] hover:bg-[#1FB858] disabled:opacity-60 text-white text-xs font-semibold flex items-center gap-1 transition-colors cursor-pointer"
                        >
                          <Check className="w-3.5 h-3.5" />
                          <span>{isBusy ? '...' : t.accept}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleDeclineRequest(req.id)}
                          disabled={isBusy}
                          aria-label={t.declineFriendRequestAria}
                          title={t.decline}
                          className="px-2.5 py-1.5 rounded-xl border border-[#D1D7DB] bg-white hover:bg-red-50 hover:border-red-200 hover:text-red-600 disabled:opacity-60 text-[#54656F] text-xs font-semibold flex items-center gap-1 transition-colors cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5" />
                          <span>{t.decline}</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Daftar Teman Tersimpan */}
          {incomingFriendRequests.length > 0 && filteredFriends.length > 0 && (
            <div className="px-4 py-2 bg-[#F8FAFB] border-b border-[#F0F2F5]">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#54656F]">
                {t.friendsListCount.replace('{n}', String(filteredFriends.length))}
              </span>
            </div>
          )}

          {filteredFriends.length === 0 ? (
            incomingFriendRequests.length === 0 || searchQuery.trim() ? (
              <div className="px-6 py-12 text-center">
                <Users className="w-10 h-10 text-[#8696A0] mx-auto mb-3" />
                <p className="text-sm font-semibold text-[#111B21]">
                  {searchQuery.trim() ? t.noFriendsFoundTitle : t.noFriendsSavedTitle}
                </p>
                <p className="text-xs text-[#667781] mt-1.5 leading-relaxed">
                  {searchQuery.trim() ? t.tryOtherNameOrPin : t.addFriendViaMenuHint}
                </p>
              </div>
            ) : null
          ) : (
            <div className="divide-y divide-[#F0F2F5]">
              {filteredFriends.map((friend) => (
                <div
                  key={friend.uid}
                  className="px-4 py-3 flex items-center justify-between gap-3 bg-white hover:bg-[#F7F9F8] transition-colors"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <Avatar
                      name={friend.displayName}
                      color={friend.avatarColor}
                      photoURL={friend.photoURL}
                      size="lg"
                    />
                    <div className="min-w-0">
                      <h3 className="font-display text-sm font-bold text-[#111B21] truncate">
                        {friend.displayName}
                      </h3>
                      <p className="font-mono-pin text-xs text-[#008069] font-semibold truncate">
                        {friend.pin}
                      </p>
                      <p className="text-xs text-[#667781] truncate mt-0.5">
                        {friend.about || t.defaultAbout}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => void handleStartChatWithFriend(friend)}
                      disabled={startingChatUid === friend.uid}
                      className="px-3.5 py-2 rounded-xl bg-[#008069] hover:bg-[#006B57] disabled:opacity-60 text-white text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
                    >
                      <span>{startingChatUid === friend.uid ? t.openingBtn : t.chatBtn}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleRemoveFriend(friend.uid)}
                      disabled={removingFriendUid === friend.uid}
                      aria-label={t.removeFriendAria.replace('{name}', friend.displayName)}
                      title={t.removeFromFriends}
                      className="w-9 h-9 rounded-xl border border-[#E2E6E9] hover:border-red-200 hover:bg-red-50 text-[#667781] hover:text-red-600 disabled:opacity-50 flex items-center justify-center transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Universal Chat Modal */}
      <GlobalChatModal
        isOpen={isUniversalChatOpen}
        currentUser={currentUser}
        onClose={() => setIsUniversalChatOpen(false)}
      />

      {/* Delete Chat Confirmation Modal */}
      {chatToDelete && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div
            className="fixed inset-0 bg-black/45 backdrop-blur-[1px]"
            onClick={() => setChatToDelete(null)}
          />
          <div className="relative z-10 w-full max-w-sm bg-white rounded-2xl shadow-2xl p-5 space-y-4">
            <h3 className="font-display text-base font-bold text-[#111B21]">
              {t.deleteChatTitle}
            </h3>
            <p className="text-xs text-[#54656F] leading-relaxed">
              {t.deleteChatConfirmDesc}
            </p>
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setChatToDelete(null)}
                className="px-4 py-2.5 rounded-xl border border-[#D1D7DB] text-xs font-semibold text-[#111B21] cursor-pointer"
              >
                {t.cancel}
              </button>
              <button
                type="button"
                onClick={confirmDeleteChat}
                disabled={deletingChat}
                className="px-4 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 disabled:opacity-60 text-white text-xs font-semibold cursor-pointer"
              >
                {deletingChat ? t.deleting : t.delete}
              </button>
            </div>
          </div>
        </div>
      )}
    </aside>
  );
};