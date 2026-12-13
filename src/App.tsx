import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, signOut } from 'firebase/auth';
import {
  collection,
  limit,
  onSnapshot,
  query,
  where,
} from 'firebase/firestore';
import { auth, db, isFirebaseConfigured } from './firebase.js';
import type { ChatThread, UserProfile } from './types/chat';
import { ensureUserProfile, updatePresence } from './services/ssmService';
import {
  enterDemoMode,
  exitDemoMode,
  getDemoChats,
  getDemoUser,
  isDemoModeActive,
  subscribeDemoChanges,
} from './services/demoService';
import { OperationType, handleFirestoreError } from './utils/firestoreErrors';
import {
  playNotificationSound,
  requestNotificationPermission,
  showBrowserNotification,
} from './utils/notificationUtils';
import { AddContactModal } from './components/AddContactModal';
import { AuthScreen } from './components/AuthScreen';
import { ChatSidebar } from './components/ChatSidebar';
import { ChatWindow } from './components/ChatWindow';
import { ErrorBoundary } from './components/ErrorBoundary';
import { ProfileDrawer } from './components/ProfileDrawer';
import { SsmLogo } from './components/SsmLogo';

interface SsmHistoryState {
  ssmNav: true;
  activeChatId: string | null;
  isProfileOpen: boolean;
  isAddContactOpen: boolean;
  lightboxImage: string | null;
}

const BASE_HISTORY_STATE: SsmHistoryState = {
  ssmNav: true,
  activeChatId: null,
  isProfileOpen: false,
  isAddContactOpen: false,
  lightboxImage: null,
};

function MessengerApp() {
  const [isDemoMode, setIsDemoMode] = useState<boolean>(() => isDemoModeActive());
  const [authReady, setAuthReady] = useState<boolean>(() =>
    isDemoModeActive() || !isFirebaseConfigured
  );
  const [currentUser, setCurrentUser] = useState<UserProfile | null>(() =>
    isDemoModeActive() ? getDemoUser() : null
  );
  const [profileLoading, setProfileLoading] = useState(false);
  const [chats, setChats] = useState<ChatThread[]>(() =>
    isDemoModeActive() ? getDemoChats() : []
  );
  const [activeChatId, setActiveChatId] = useState<string | null>(null);
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [isAddContactOpen, setIsAddContactOpen] = useState(false);
  const [lightboxImage, setLightboxImage] = useState<string | null>(null);

  const pendingDisplayNameRef = useRef<string | undefined>(undefined);
  const currentUserRef = useRef<UserProfile | null>(null);
  const activeChatIdRef = useRef<string | null>(null);
  const navStateRef = useRef<SsmHistoryState>(BASE_HISTORY_STATE);
  const chatsInitializedRef = useRef<boolean>(false);
  const chatBaselineRef = useRef<Map<string, { unread: number; lastTs: number }>>(
    new Map()
  );

  useEffect(() => {
    currentUserRef.current = currentUser;
  }, [currentUser]);

  useEffect(() => {
    activeChatIdRef.current = activeChatId;
  }, [activeChatId]);

  useEffect(() => {
    navStateRef.current = {
      ssmNav: true,
      activeChatId,
      isProfileOpen,
      isAddContactOpen,
      lightboxImage,
    };
  }, [activeChatId, isProfileOpen, isAddContactOpen, lightboxImage]);

  const applyHistoryState = useCallback((state: Partial<SsmHistoryState> | null | undefined) => {
    if (state && state.ssmNav) {
      setActiveChatId(state.activeChatId ?? null);
      setIsProfileOpen(Boolean(state.isProfileOpen));
      setIsAddContactOpen(Boolean(state.isAddContactOpen));
      setLightboxImage(state.lightboxImage ?? null);
    } else {
      setActiveChatId(null);
      setIsProfileOpen(false);
      setIsAddContactOpen(false);
      setLightboxImage(null);
    }
  }, []);

  const commitNavState = useCallback(
    (next: SsmHistoryState, replace = false) => {
      if (replace) {
        window.history.replaceState(next, '');
      } else {
        window.history.pushState(next, '');
      }
      applyHistoryState(next);
    },
    [applyHistoryState]
  );

  // Initialize base History API state & handle Android/WebView Back button (popstate)
  useEffect(() => {
    const existingState = window.history.state as Partial<SsmHistoryState> | null;
    if (!existingState || !existingState.ssmNav) {
      window.history.replaceState(BASE_HISTORY_STATE, '');
    } else {
      applyHistoryState(existingState);
    }

    const handlePopState = (event: PopStateEvent) => {
      applyHistoryState(event.state as Partial<SsmHistoryState> | null);
    };

    window.addEventListener('popstate', handlePopState);
    return () => {
      window.removeEventListener('popstate', handlePopState);
    };
  }, [applyHistoryState]);

  const handleOpenChat = useCallback(
    (chatId: string) => {
      const current = navStateRef.current;
      if (
        current.activeChatId === chatId &&
        !current.isProfileOpen &&
        !current.isAddContactOpen &&
        !current.lightboxImage
      ) {
        return;
      }
      commitNavState({
        ssmNav: true,
        activeChatId: chatId,
        isProfileOpen: false,
        isAddContactOpen: false,
        lightboxImage: null,
      });
    },
    [commitNavState]
  );

  const handleChatStartedFromModal = useCallback(
    (chatId: string) => {
      const state = window.history.state as Partial<SsmHistoryState> | null;
      const shouldReplace = Boolean(state?.ssmNav && state?.isAddContactOpen);
      commitNavState(
        {
          ssmNav: true,
          activeChatId: chatId,
          isProfileOpen: false,
          isAddContactOpen: false,
          lightboxImage: null,
        },
        shouldReplace
      );
    },
    [commitNavState]
  );

  const handleOpenProfile = useCallback(() => {
    const current = navStateRef.current;
    if (current.isProfileOpen) return;
    commitNavState({
      ...current,
      ssmNav: true,
      isProfileOpen: true,
      isAddContactOpen: false,
      lightboxImage: null,
    });
  }, [commitNavState]);

  const handleCloseProfile = useCallback(() => {
    const state = window.history.state as Partial<SsmHistoryState> | null;
    if (state?.ssmNav && state.isProfileOpen) {
      window.history.back();
    } else {
      setIsProfileOpen(false);
    }
  }, []);

  const handleOpenAddContact = useCallback(() => {
    const current = navStateRef.current;
    if (current.isAddContactOpen) return;
    commitNavState({
      ...current,
      ssmNav: true,
      isAddContactOpen: true,
      isProfileOpen: false,
      lightboxImage: null,
    });
  }, [commitNavState]);

  const handleCloseAddContact = useCallback(() => {
    const state = window.history.state as Partial<SsmHistoryState> | null;
    if (state?.ssmNav && state.isAddContactOpen) {
      window.history.back();
    } else {
      setIsAddContactOpen(false);
    }
  }, []);

  const handleOpenLightbox = useCallback(
    (imageSrc: string) => {
      const current = navStateRef.current;
      if (current.lightboxImage === imageSrc) return;
      commitNavState({
        ...current,
        ssmNav: true,
        lightboxImage: imageSrc,
      });
    },
    [commitNavState]
  );

  const handleCloseLightbox = useCallback(() => {
    const state = window.history.state as Partial<SsmHistoryState> | null;
    if (state?.ssmNav && state.lightboxImage) {
      window.history.back();
    } else {
      setLightboxImage(null);
    }
  }, []);

  const handleBackMobile = useCallback(() => {
    const state = window.history.state as Partial<SsmHistoryState> | null;
    if (state?.ssmNav && state.activeChatId) {
      window.history.back();
    } else {
      setActiveChatId(null);
    }
  }, []);

  // Firebase Auth listener (skipped in Demo Mode or when placeholders are active)
  useEffect(() => {
    if (isDemoMode) {
      setCurrentUser(getDemoUser());
      setAuthReady(true);
      setProfileLoading(false);
      return;
    }

    if (!isFirebaseConfigured) {
      setCurrentUser(null);
      setChats([]);
      commitNavState(BASE_HISTORY_STATE, true);
      setAuthReady(true);
      setProfileLoading(false);
      return;
    }

    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      if (!firebaseUser) {
        setCurrentUser(null);
        setChats([]);
        commitNavState(BASE_HISTORY_STATE, true);
        setAuthReady(true);
        setProfileLoading(false);
        return;
      }

      setProfileLoading(true);
      try {
        const profile = await ensureUserProfile(
          firebaseUser,
          pendingDisplayNameRef.current
        );
        pendingDisplayNameRef.current = undefined;
        setCurrentUser(profile);
      } finally {
        setProfileLoading(false);
        setAuthReady(true);
      }
    });

    return unsubscribe;
  }, [commitNavState, isDemoMode]);

  // Live online/offline presence tracking (Firebase mode)
  useEffect(() => {
    if (isDemoMode || !isFirebaseConfigured) return;
    if (!currentUser?.uid || !currentUser?.pin) return;

    const handleVisibilityChange = () => {
      const user = currentUserRef.current;
      if (!user) return;
      void updatePresence(user.uid, user.pin, !document.hidden);
    };

    const handlePageHide = () => {
      const user = currentUserRef.current;
      if (!user) return;
      void updatePresence(user.uid, user.pin, false);
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('pagehide', handlePageHide);

    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('pagehide', handlePageHide);
    };
  }, [currentUser?.pin, currentUser?.uid, isDemoMode]);

  // Request browser Notification permission right after login
  useEffect(() => {
    if (!currentUser?.uid) {
      chatsInitializedRef.current = false;
      chatBaselineRef.current.clear();
      return;
    }
    void requestNotificationPermission();
  }, [currentUser?.uid]);

  // Real-time chat threads listener (Demo LocalStorage or Firestore) + Incoming Message Notifications
  useEffect(() => {
    if (!authReady || !currentUser?.uid) return;

    const uid = currentUser.uid;
    chatsInitializedRef.current = false;
    chatBaselineRef.current.clear();

    const processIncomingNotifications = (list: ChatThread[]) => {
      if (!chatsInitializedRef.current) {
        const initialMap = new Map<string, { unread: number; lastTs: number }>();
        list.forEach((chat) => {
          initialMap.set(chat.id, {
            unread: chat.unreadCount?.[uid] ?? 0,
            lastTs: chat.lastMessageTimestamp?.toMillis?.() ?? 0,
          });
        });
        chatBaselineRef.current = initialMap;
        chatsInitializedRef.current = true;
        return;
      }

      const nextMap = new Map<string, { unread: number; lastTs: number }>();
      let shouldPlaySound = false;

      list.forEach((chat) => {
        const prev = chatBaselineRef.current.get(chat.id);
        const currentUnread = chat.unreadCount?.[uid] ?? 0;
        const currentTs = chat.lastMessageTimestamp?.toMillis?.() ?? 0;

        nextMap.set(chat.id, { unread: currentUnread, lastTs: currentTs });

        // Detect new incoming message from the other participant (never self-sent, never historical)
        if (currentUnread > (prev?.unread ?? 0)) {
          shouldPlaySound = true;

          const isInactiveChat =
            activeChatIdRef.current !== chat.id || document.hidden;
          if (isInactiveChat) {
            const otherUid = chat.participants.find((p) => p !== uid) || '';
            const senderName =
              chat.participantDetails?.[otherUid]?.displayName || 'Pesan Baru';
            const messageBody = chat.lastMessage || 'Mengirim pesan baru';
            showBrowserNotification(senderName, messageBody, () => {
              handleOpenChat(chat.id);
            });
          }
        }
      });

      chatBaselineRef.current = nextMap;

      if (shouldPlaySound) {
        playNotificationSound();
      }
    };

    if (isDemoMode) {
      const loadDemoChats = () => {
        const list = getDemoChats();
        setChats(list);
        processIncomingNotifications(list);
        const latestUser = getDemoUser();
        if (latestUser) setCurrentUser(latestUser);
      };
      loadDemoChats();
      return subscribeDemoChanges(loadDemoChats);
    }

    if (!isFirebaseConfigured) return;

    const path = 'chats';
    const chatsQuery = query(
      collection(db, path),
      where('participants', 'array-contains', uid),
      limit(50)
    );

    const unsubscribe = onSnapshot(
      chatsQuery,
      (snapshot) => {
        const list: ChatThread[] = snapshot.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<ChatThread, 'id'>),
        }));
        setChats(list);
        processIncomingNotifications(list);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, path);
      }
    );

    return unsubscribe;
  }, [authReady, currentUser?.uid, handleOpenChat, isDemoMode]);

  const activeChat = useMemo(
    () => chats.find((c) => c.id === activeChatId) || null,
    [chats, activeChatId]
  );

  const handleEnterDemoMode = () => {
    const demoUser = enterDemoMode();
    setIsDemoMode(true);
    setCurrentUser(demoUser);
    const demoChats = getDemoChats();
    setChats(demoChats);
    commitNavState(BASE_HISTORY_STATE, true);
    setAuthReady(true);
  };

  const handleLogout = async () => {
    if (isDemoMode) {
      exitDemoMode();
      setIsDemoMode(false);
      setCurrentUser(null);
      setChats([]);
      commitNavState(BASE_HISTORY_STATE, true);
      return;
    }

    if (currentUser) {
      await updatePresence(currentUser.uid, currentUser.pin, false);
    }
    commitNavState(BASE_HISTORY_STATE, true);
    await signOut(auth);
  };

  if (!authReady || profileLoading) {
    return (
      <div className="min-h-screen bg-[#EAE6DF] flex flex-col items-center justify-center p-4">
        <SsmLogo size={56} className="rounded-2xl shadow-sm" />
        <p className="font-display text-base font-bold text-[#111B21] mt-4">
          SSM — Sapa Sapa Messenger
        </p>
        <p className="text-xs text-[#54656F] mt-1">
          Menyiapkan koneksi aman dan PIN Anda...
        </p>
      </div>
    );
  }

  if (!currentUser) {
    return (
      <AuthScreen
        onPendingDisplayName={(name) => {
          pendingDisplayNameRef.current = name;
        }}
        onEnterDemoMode={handleEnterDemoMode}
      />
    );
  }

  return (
    <div className="h-screen w-screen overflow-hidden bg-[#EAE6DF] md:p-3 lg:p-4 flex items-center justify-center">
      <main className="w-full h-full max-w-[1440px] bg-white md:rounded-2xl md:shadow-xl md:border md:border-black/5 overflow-hidden flex">
        {/* Left Sidebar (Hidden on < 768px when a chat is active) */}
        <div
          className={`${
            activeChatId ? 'hidden md:flex' : 'flex'
          } w-full md:w-auto h-full`}
        >
          <ChatSidebar
            currentUser={currentUser}
            chats={chats}
            activeChatId={activeChatId}
            onSelectChat={handleOpenChat}
            onOpenProfile={handleOpenProfile}
            onOpenAddContact={handleOpenAddContact}
            onLogout={handleLogout}
          />
        </div>

        {/* Right Chat Window (Hidden on < 768px when no chat is selected) */}
        <div
          className={`${
            activeChatId ? 'flex' : 'hidden md:flex'
          } flex-1 min-w-0 h-full`}
        >
          <ChatWindow
            isDemoMode={isDemoMode}
            currentUser={currentUser}
            activeChat={activeChat}
            lightboxImage={lightboxImage}
            onOpenLightbox={handleOpenLightbox}
            onCloseLightbox={handleCloseLightbox}
            onBackMobile={handleBackMobile}
            onOpenAddContact={handleOpenAddContact}
            onOpenProfile={handleOpenProfile}
          />
        </div>
      </main>

      <ProfileDrawer
        isOpen={isProfileOpen}
        isDemoMode={isDemoMode}
        user={currentUser}
        onClose={handleCloseProfile}
        onProfileUpdated={(updated) =>
          setCurrentUser((prev) => (prev ? { ...prev, ...updated } : prev))
        }
      />

      <AddContactModal
        isOpen={isAddContactOpen}
        isDemoMode={isDemoMode}
        currentUser={currentUser}
        onClose={handleCloseAddContact}
        onChatStarted={handleChatStartedFromModal}
      />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <MessengerApp />
    </ErrorBoundary>
  );
}
