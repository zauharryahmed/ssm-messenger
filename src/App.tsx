import React, { useEffect, useMemo, useRef, useState } from 'react';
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
import { AddContactModal } from './components/AddContactModal';
import { AuthScreen } from './components/AuthScreen';
import { ChatSidebar } from './components/ChatSidebar';
import { ChatWindow } from './components/ChatWindow';
import { ErrorBoundary } from './components/ErrorBoundary';
import { ProfileDrawer } from './components/ProfileDrawer';
import { SsmLogo } from './components/SsmLogo';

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

  const pendingDisplayNameRef = useRef<string | undefined>(undefined);
  const currentUserRef = useRef<UserProfile | null>(null);

  useEffect(() => {
    currentUserRef.current = currentUser;
  }, [currentUser]);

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
      setActiveChatId(null);
      setAuthReady(true);
      setProfileLoading(false);
      return;
    }

    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      if (!firebaseUser) {
        setCurrentUser(null);
        setChats([]);
        setActiveChatId(null);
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
  }, [isDemoMode]);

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

  // Real-time chat threads listener (Demo LocalStorage or Firestore)
  useEffect(() => {
    if (!authReady || !currentUser?.uid) return;

    if (isDemoMode) {
      const loadDemoChats = () => {
        setChats(getDemoChats());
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
      where('participants', 'array-contains', currentUser.uid),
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
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, path);
      }
    );

    return unsubscribe;
  }, [authReady, currentUser?.uid, isDemoMode]);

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
    setActiveChatId(null);
    setAuthReady(true);
  };

  const handleLogout = async () => {
    if (isDemoMode) {
      exitDemoMode();
      setIsDemoMode(false);
      setCurrentUser(null);
      setChats([]);
      setActiveChatId(null);
      return;
    }

    if (currentUser) {
      await updatePresence(currentUser.uid, currentUser.pin, false);
    }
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
            onSelectChat={(chatId) => setActiveChatId(chatId)}
            onOpenProfile={() => setIsProfileOpen(true)}
            onOpenAddContact={() => setIsAddContactOpen(true)}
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
            onBackMobile={() => setActiveChatId(null)}
            onOpenAddContact={() => setIsAddContactOpen(true)}
            onOpenProfile={() => setIsProfileOpen(true)}
          />
        </div>
      </main>

      <ProfileDrawer
        isOpen={isProfileOpen}
        isDemoMode={isDemoMode}
        user={currentUser}
        onClose={() => setIsProfileOpen(false)}
        onProfileUpdated={(updated) =>
          setCurrentUser((prev) => (prev ? { ...prev, ...updated } : prev))
        }
      />

      <AddContactModal
        isOpen={isAddContactOpen}
        isDemoMode={isDemoMode}
        currentUser={currentUser}
        onClose={() => setIsAddContactOpen(false)}
        onChatStarted={(chatId) => setActiveChatId(chatId)}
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
