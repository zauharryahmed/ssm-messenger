import React, { useEffect, useMemo, useRef, useState } from 'react';
import { doc, onSnapshot } from 'firebase/firestore';
import { LogOut, Plus, QrCode, Search, Trash2, UserPlus, Users, X } from 'lucide-react';
import { db, isFirebaseConfigured } from '../firebase.js';
import type {
  ChatThread,
  PinDirectoryEntry,
  StoryGroup,
  UserProfile,
} from '../types/chat';
import { clearAndHideChat, createOrOpenChat, removeFriend } from '../services/ssmService';
import { useTranslation } from '../i18n/LanguageContext';
import {
  formatContactPresence,
  isContactEffectivelyOnline,
} from '../utils/presenceUtils';
import { Avatar } from './Avatar';
import { SsmLogo } from './SsmLogo';

interface ChatSidebarProps {
  currentUser: UserProfile;
  chats: ChatThread[];
  storyGroups: StoryGroup[];
  activeChatId: string | null;
  onSelectChat: (chatId: string) => void;
  onOpenProfile: () => void;
  onOpenAddContact: () => void;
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
  activeChatId,
  onSelectChat,
  onOpenProfile,
  onOpenAddContact,
  onOpenStoryCreator,
  onOpenStoryViewer,
  onLogout,
}) => {
  const { t, language } = useTranslation();
  const [searchQuery, setSearchQuery] = useState('');
  const [activeTab, setActiveTab] = useState<'chats' | 'friends'>('chats');
  const [presenceByPin, setPresenceByPin] = useState<Record<string, PinDirectoryEntry>>({});
  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const [chatToDelete, setChatToDelete] = useState<ChatThread | null>(null);
  const [deletingChat, setDeletingChat] = useState(false);
  const [startingChatUid, setStartingChatUid] = useState<string | null>(null);

  const longPressTimerRef = useRef<number | null>(null);
  const locale = language === 'id' ? 'id-ID' : 'en-US';
  const blockedSet = useMemo(
    () => new Set(currentUser.blockedUsers || []),
    [currentUser.blockedUsers]
  );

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
          <div className="min-w-0 flex items-center gap-2">
            <SsmLogo size={26} className="shrink-0 rounded-lg" />
            <div className="min-w-0">
              <p className="font-display text-sm font-bold text-[#111B21] leading-tight truncate">
                {t.appName}
              </p>
              <p className="font-mono-pin text-[11px] text-[#008069] font-semibold leading-tight truncate">
                {currentUser.pin}
              </p>
              <p className="text-[11px] text-[#54656F] font-medium leading-tight truncate mt-0.5">
                {currentUser.displayName}
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={onOpenProfile}
            aria-label={t.myPinAndQr}
            title={t.myPinAndQr}
            className="w-10 h-10 rounded-full flex items-center justify-center text-[#54656F] hover:text-[#008069] hover:bg-black/5 transition-colors cursor-pointer"
          >
            <QrCode className="w-5 h-5" />
          </button>
          <button
            type="button"
            onClick={onOpenAddContact}
            aria-label={t.addContactOrScanQr}
            title={t.addContactOrScanQr}
            className="w-10 h-10 rounded-full flex items-center justify-center text-[#54656F] hover:text-[#008069] hover:bg-black/5 transition-colors cursor-pointer"
          >
            <UserPlus className="w-5 h-5" />
          </button>
          <button
            type="button"
            onClick={onLogout}
            aria-label={t.logout}
            title={t.logout}
            className="w-10 h-10 rounded-full flex items-center justify-center text-[#54656F] hover:text-red-600 hover:bg-red-50 transition-colors cursor-pointer"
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
            placeholder={activeTab === 'chats' ? t.searchChatsPlaceholder : 'Cari teman tersimpan...'}
            aria-label={t.searchChatsPlaceholder}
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

        {/* Tabs: Chats / Friends */}
        <div className="grid grid-cols-2 p-1 bg-[#F0F2F5] rounded-xl">
          <button
            type="button"
            onClick={() => setActiveTab('chats')}
            className={`py-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${
              activeTab === 'chats' ? 'bg-white text-[#008069] shadow-xs' : 'text-[#54656F] hover:text-[#111B21]'
            }`}
          >
            Chats ({filteredChats.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('friends')}
            className={`py-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${
              activeTab === 'friends' ? 'bg-white text-[#008069] shadow-xs' : 'text-[#54656F] hover:text-[#111B21]'
            }`}
          >
            Friends ({currentUser.friends?.length || 0})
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
                  displayName: 'Kontak SSM',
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
                          {chat.lastMessage || t.defaultAbout}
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
        /* Friends List Tab */
        <div className="flex-1 overflow-y-auto ssm-scroll divide-y divide-[#F0F2F5]">
          {filteredFriends.length === 0 ? (
            <div className="px-6 py-12 text-center">
              <Users className="w-10 h-10 text-[#8696A0] mx-auto mb-3" />
              <p className="text-sm font-semibold text-[#111B21]">Belum ada teman tersimpan</p>
              <p className="text-xs text-[#667781] mt-1.5 leading-relaxed">
                Tambahkan teman melalui menu Add Contact dengan PIN atau scan QR.
              </p>
            </div>
          ) : (
            filteredFriends.map((friend) => (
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
                    <span>{startingChatUid === friend.uid ? 'Membuka...' : 'Chat'}</span>
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}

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
            <h3 className="font-display text-base font-bold text-[#111B21]">Hapus Chat</h3>
            <p className="text-xs text-[#54656F] leading-relaxed">
              Apakah Anda yakin ingin menghapus riwayat obrolan ini dari perangkat Anda? Obrolan di perangkat lawan bicara akan tetap utuh.
            </p>
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setChatToDelete(null)}
                className="px-4 py-2.5 rounded-xl border border-[#D1D7DB] text-xs font-semibold text-[#111B21] cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={confirmDeleteChat}
                disabled={deletingChat}
                className="px-4 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 disabled:opacity-60 text-white text-xs font-semibold cursor-pointer"
              >
                {deletingChat ? 'Menghapus...' : 'Hapus'}
              </button>
            </div>
          </div>
        </div>
      )}
    </aside>
  );
};
