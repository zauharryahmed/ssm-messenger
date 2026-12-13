import React, { useMemo, useState } from 'react';
import { LogOut, QrCode, Search, UserPlus, X } from 'lucide-react';
import type { ChatThread, UserProfile } from '../types/chat';
import { Avatar } from './Avatar';
import { SsmLogo } from './SsmLogo';

interface ChatSidebarProps {
  currentUser: UserProfile;
  chats: ChatThread[];
  activeChatId: string | null;
  onSelectChat: (chatId: string) => void;
  onOpenProfile: () => void;
  onOpenAddContact: () => void;
  onLogout: () => void;
}

function formatChatTime(timestamp: ChatThread['lastMessageTimestamp']): string {
  if (!timestamp) return '';
  try {
    const date = timestamp.toDate();
    const now = new Date();
    const isToday =
      date.getDate() === now.getDate() &&
      date.getMonth() === now.getMonth() &&
      date.getFullYear() === now.getFullYear();

    if (isToday) {
      return date.toLocaleTimeString('id-ID', {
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

    if (isYesterday) return 'Kemarin';

    return date.toLocaleDateString('id-ID', {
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
  activeChatId,
  onSelectChat,
  onOpenProfile,
  onOpenAddContact,
  onLogout,
}) => {
  const [searchQuery, setSearchQuery] = useState('');

  const filteredChats = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const sorted = [...chats].sort((a, b) => {
      const timeA = a.lastMessageTimestamp?.toMillis?.() ?? 0;
      const timeB = b.lastMessageTimestamp?.toMillis?.() ?? 0;
      return timeB - timeA;
    });

    if (!q) return sorted;

    return sorted.filter((chat) => {
      const otherUid = chat.participants.find((uid) => uid !== currentUser.uid) || '';
      const other = chat.participantDetails?.[otherUid];
      const nameMatch = other?.displayName?.toLowerCase().includes(q);
      const pinMatch = other?.pin?.toLowerCase().includes(q);
      const msgMatch = chat.lastMessage?.toLowerCase().includes(q);
      return Boolean(nameMatch || pinMatch || msgMatch);
    });
  }, [chats, currentUser.uid, searchQuery]);

  return (
    <aside className="w-full md:w-[360px] lg:w-[390px] shrink-0 bg-white border-r border-[#E6ECE9] flex flex-col h-full">
      {/* Top Header */}
      <header className="bg-[#F0F2F5] px-3.5 py-2.5 border-b border-[#E2E6E9] flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            type="button"
            onClick={onOpenProfile}
            aria-label="Buka Profil Saya"
            title="Profil Saya"
            className="rounded-full focus:outline-none focus:ring-2 focus:ring-[#008069] cursor-pointer shrink-0"
          >
            <Avatar
              name={currentUser.displayName}
              color={currentUser.avatarColor}
              size="md"
              isOnline={true}
              showOnlineIndicator
            />
          </button>
          <div className="min-w-0 flex items-center gap-2">
            <SsmLogo size={26} className="shrink-0 rounded-lg" />
            <div className="min-w-0">
              <p className="font-display text-sm font-bold text-[#111B21] leading-tight truncate">
                SSM
              </p>
              <p className="font-mono-pin text-[11px] text-[#008069] font-semibold leading-tight truncate">
                {currentUser.pin}
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={onOpenProfile}
            aria-label="PIN Saya & QR Code"
            title="PIN Saya & QR Code"
            className="w-10 h-10 rounded-full flex items-center justify-center text-[#54656F] hover:text-[#008069] hover:bg-black/5 transition-colors cursor-pointer"
          >
            <QrCode className="w-5 h-5" />
          </button>
          <button
            type="button"
            onClick={onOpenAddContact}
            aria-label="Tambah Kontak / Scan QR"
            title="Tambah Kontak / Scan QR"
            className="w-10 h-10 rounded-full flex items-center justify-center text-[#54656F] hover:text-[#008069] hover:bg-black/5 transition-colors cursor-pointer"
          >
            <UserPlus className="w-5 h-5" />
          </button>
          <button
            type="button"
            onClick={onLogout}
            aria-label="Keluar dari akun"
            title="Keluar"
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
            placeholder="Cari obrolan atau PIN..."
            aria-label="Cari obrolan atau PIN"
            className="w-full pl-10 pr-9 py-2 rounded-xl bg-[#F0F2F5] text-sm text-[#111B21] placeholder:text-[#667781] focus:outline-none focus:bg-white focus:ring-2 focus:ring-[#008069]/20 transition-all min-h-[40px]"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label="Bersihkan pencarian"
              className="absolute right-2 w-7 h-7 rounded-full flex items-center justify-center text-[#667781] hover:text-[#111B21] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        <button
          type="button"
          onClick={onOpenAddContact}
          className="w-full py-2 px-3 rounded-xl bg-[#008069]/10 hover:bg-[#008069]/15 text-[#008069] text-xs font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer min-h-[40px]"
        >
          <UserPlus className="w-4 h-4" />
          <span>Tambah Kontak / Scan QR</span>
        </button>
      </div>

      {/* Real-time Chat List */}
      <div className="flex-1 overflow-y-auto ssm-scroll divide-y divide-[#F0F2F5]">
        {filteredChats.length === 0 ? (
          <div className="px-6 py-12 text-center">
            <p className="text-sm font-semibold text-[#111B21]">
              {searchQuery ? 'Obrolan tidak ditemukan' : 'Belum ada percakapan'}
            </p>
            <p className="text-xs text-[#667781] mt-1.5 leading-relaxed">
              {searchQuery
                ? 'Coba kata kunci nama atau PIN 10 karakter lain.'
                : 'Tambahkan teman menggunakan PIN 10 karakter atau pindai QR Code mereka untuk mulai menyapa.'}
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
            };
            const unread = chat.unreadCount?.[currentUser.uid] ?? 0;
            const isActive = chat.id === activeChatId;

            return (
              <button
                key={chat.id}
                type="button"
                onClick={() => onSelectChat(chat.id)}
                className={`w-full px-3.5 py-3 flex items-center gap-3 text-left transition-colors cursor-pointer min-h-[68px] ${
                  isActive ? 'bg-[#F0F2F5]' : 'bg-white hover:bg-[#F7F9F8]'
                }`}
              >
                <Avatar
                  name={other.displayName}
                  color={other.avatarColor}
                  size="md"
                />
                <div className="min-w-0 flex-1">
                  <div className="flex items-baseline justify-between gap-2">
                    <p className="font-display text-[15px] font-semibold text-[#111B21] truncate">
                      {other.displayName}
                    </p>
                    <span
                      className={`font-mono-pin text-[11px] shrink-0 ${
                        unread > 0 ? 'text-[#008069] font-semibold' : 'text-[#667781]'
                      }`}
                    >
                      {formatChatTime(chat.lastMessageTimestamp)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2 mt-0.5">
                    <p className="text-[13px] text-[#54656F] truncate">
                      {chat.lastMessage || `PIN: ${other.pin}`}
                    </p>
                    {unread > 0 && (
                      <span className="min-w-[20px] h-5 px-1.5 rounded-full bg-[#25D366] text-white font-mono-pin text-[11px] font-bold inline-flex items-center justify-center shrink-0">
                        {unread > 99 ? '99+' : unread}
                      </span>
                    )}
                  </div>
                </div>
              </button>
            );
          })
        )}
      </div>
    </aside>
  );
};
