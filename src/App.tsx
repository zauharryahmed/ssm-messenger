import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { getApp, getApps } from 'firebase/app';
import { onAuthStateChanged, signOut } from 'firebase/auth';
import {
  Timestamp,
  collection,
  doc,
  limit,
  onSnapshot,
  query,
  where,
} from 'firebase/firestore';
import { getMessaging, getToken, isSupported } from 'firebase/messaging';
import { auth, db, isFirebaseConfigured } from './firebase.js';
import type { ChatThread, StoryGroup, TextStory, UserProfile } from './types/chat';
import {
  ensureUserProfile,
  saveAppMintPushRegistration,
  saveUserFcmToken,
  updatePresence,
} from './services/ssmService';
import { OperationType, handleFirestoreError } from './utils/firestoreErrors';
import {
  playNotificationSound,
  requestNotificationPermission,
  showBrowserNotification,
} from './utils/notificationUtils';
import {
  DEFAULT_FIREBASE_VAPID_KEY,
  registerAppMintNativeBridge,
  resolveNativeBridgeToken,
  showAppMintNativeNotification,
  type PushNotificationStatus,
} from './utils/pushTokenUtils';
import { LanguageProvider, useTranslation } from './i18n/LanguageContext';
import { AddContactModal } from './components/AddContactModal';
import { AuthScreen } from './components/AuthScreen';
import { ChatSidebar } from './components/ChatSidebar';
import { ChatWindow } from './components/ChatWindow';
import { ErrorBoundary } from './components/ErrorBoundary';
import { ProfileDrawer } from './components/ProfileDrawer';
import { SsmLogo } from './components/SsmLogo';
import { StoryCreatorModal } from './components/StoryCreatorModal';
import { StoryViewerModal } from './components/StoryViewerModal';

interface SsmHistoryState {
  ssmNav: true;
  activeChatId: string | null;
  isProfileOpen: boolean;
  isAddContactOpen: boolean;
  lightboxImage: string | null;
  isStoryCreatorOpen: boolean;
  storyViewerGroupIndex: number | null;
}

const BASE_HISTORY_STATE: SsmHistoryState = {
  ssmNav: true,
  activeChatId: null,
  isProfileOpen: false,
  isAddContactOpen: false,
  lightboxImage: null,
  isStoryCreatorOpen: false,
  storyViewerGroupIndex: null,
};

function MessengerApp() {
  const { t } = useTranslation();
  const [authReady, setAuthReady] = useState<boolean>(() => !isFirebaseConfigured);
  const [currentUser, setCurrentUser] = useState<UserProfile | null>(null);
  const [profileLoading, setProfileLoading] = useState(false);
  const [chats, setChats] = useState<ChatThread[]>([]);
  const [stories, setStories] = useState<TextStory[]>([]);
  const [activeChatId, setActiveChatId] = useState<string | null>(null);
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [isAddContactOpen, setIsAddContactOpen] = useState(false);
  const [lightboxImage, setLightboxImage] = useState<string | null>(null);
  const [isStoryCreatorOpen, setIsStoryCreatorOpen] = useState(false);
  const [storyViewerGroupIndex, setStoryViewerGroupIndex] = useState<number | null>(null);
  const [chatSelectInteraction, setChatSelectInteraction] = useState<{
    chatId: string;
    seq: number;
    timestamp: number;
  } | null>(null);
  const [pushStatus, setPushStatus] = useState<PushNotificationStatus>({ state: 'idle' });
  const [isMobileViewport, setIsMobileViewport] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth < 768 : false
  );

  const pendingDisplayNameRef = useRef<string | undefined>(undefined);
  const currentUserRef = useRef<UserProfile | null>(null);
  const activeChatIdRef = useRef<string | null>(null);
  const appShellRef = useRef<HTMLDivElement | null>(null);
  const tRef = useRef(t);
  const navStateRef = useRef<SsmHistoryState>(BASE_HISTORY_STATE);
  const selectSeqRef = useRef<number>(0);
  const chatsInitializedRef = useRef<boolean>(false);
  const chatBaselineRef = useRef<Map<string, { unread: number; lastTs: number }>>(
    new Map()
  );

  useEffect(() => {
    tRef.current = t;
  }, [t]);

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
      isStoryCreatorOpen,
      storyViewerGroupIndex,
    };
  }, [
    activeChatId,
    isAddContactOpen,
    isProfileOpen,
    isStoryCreatorOpen,
    lightboxImage,
    storyViewerGroupIndex,
  ]);

  const applyHistoryState = useCallback(
    (state: Partial<SsmHistoryState> | null | undefined) => {
      if (state && state.ssmNav) {
        setActiveChatId(state.activeChatId ?? null);
        setIsProfileOpen(Boolean(state.isProfileOpen));
        setIsAddContactOpen(Boolean(state.isAddContactOpen));
        setLightboxImage(state.lightboxImage ?? null);
        setIsStoryCreatorOpen(Boolean(state.isStoryCreatorOpen));
        setStoryViewerGroupIndex(
          typeof state.storyViewerGroupIndex === 'number'
            ? state.storyViewerGroupIndex
            : null
        );
      } else {
        setActiveChatId(null);
        setIsProfileOpen(false);
        setIsAddContactOpen(false);
        setLightboxImage(null);
        setIsStoryCreatorOpen(false);
        setStoryViewerGroupIndex(null);
      }
    },
    []
  );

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
      selectSeqRef.current += 1;
      setChatSelectInteraction({
        chatId,
        seq: selectSeqRef.current,
        timestamp: Date.now(),
      });

      const current = navStateRef.current;
      if (
        current.activeChatId === chatId &&
        !current.isProfileOpen &&
        !current.isAddContactOpen &&
        !current.lightboxImage &&
        !current.isStoryCreatorOpen &&
        current.storyViewerGroupIndex === null
      ) {
        return;
      }
      commitNavState({
        ssmNav: true,
        activeChatId: chatId,
        isProfileOpen: false,
        isAddContactOpen: false,
        lightboxImage: null,
        isStoryCreatorOpen: false,
        storyViewerGroupIndex: null,
      });
    },
    [commitNavState]
  );

  const handleChatStartedFromModal = useCallback(
    (chatId: string) => {
      selectSeqRef.current += 1;
      setChatSelectInteraction({
        chatId,
        seq: selectSeqRef.current,
        timestamp: Date.now(),
      });

      const state = window.history.state as Partial<SsmHistoryState> | null;
      const shouldReplace = Boolean(state?.ssmNav && state?.isAddContactOpen);
      commitNavState(
        {
          ssmNav: true,
          activeChatId: chatId,
          isProfileOpen: false,
          isAddContactOpen: false,
          lightboxImage: null,
          isStoryCreatorOpen: false,
          storyViewerGroupIndex: null,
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
      isStoryCreatorOpen: false,
      storyViewerGroupIndex: null,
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
      isStoryCreatorOpen: false,
      storyViewerGroupIndex: null,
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

  const handleOpenStoryCreator = useCallback(() => {
    const current = navStateRef.current;
    if (current.isStoryCreatorOpen) return;
    commitNavState({
      ...current,
      ssmNav: true,
      isStoryCreatorOpen: true,
      storyViewerGroupIndex: null,
    });
  }, [commitNavState]);

  const handleCloseStoryCreator = useCallback(() => {
    const state = window.history.state as Partial<SsmHistoryState> | null;
    if (state?.ssmNav && state.isStoryCreatorOpen) {
      window.history.back();
    } else {
      setIsStoryCreatorOpen(false);
    }
  }, []);

  const handleOpenStoryViewer = useCallback(
    (groupIndex: number) => {
      const current = navStateRef.current;
      commitNavState({
        ...current,
        ssmNav: true,
        storyViewerGroupIndex: groupIndex,
        isStoryCreatorOpen: false,
      });
    },
    [commitNavState]
  );

  const handleCloseStoryViewer = useCallback(() => {
    const state = window.history.state as Partial<SsmHistoryState> | null;
    if (state?.ssmNav && typeof state.storyViewerGroupIndex === 'number') {
      window.history.back();
    } else {
      setStoryViewerGroupIndex(null);
    }
  }, []);

  const handleBackMobile = useCallback(() => {
    setChatSelectInteraction(null);
    const state = window.history.state as Partial<SsmHistoryState> | null;
    if (state?.ssmNav && state.activeChatId) {
      window.history.back();
    } else {
      setActiveChatId(null);
    }
  }, []);

  // Reset active chat back to ChatSidebar immediately when app goes hidden (prevents background blue-tick bugs on HyperOS 2 WebView)
  useEffect(() => {
    const resetActiveChatInBackground = () => {
      setChatSelectInteraction(null);
      if (activeChatIdRef.current !== null) {
        const current = navStateRef.current;
        commitNavState(
          {
            ...current,
            ssmNav: true,
            activeChatId: null,
            lightboxImage: null,
          },
          true
        );
      } else {
        setActiveChatId(null);
      }
    };

    const handleVisibilityReset = () => {
      if (document.visibilityState === 'hidden') {
        resetActiveChatInBackground();
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityReset);
    window.addEventListener('pagehide', resetActiveChatInBackground);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityReset);
      window.removeEventListener('pagehide', resetActiveChatInBackground);
    };
  }, [commitNavState]);

  const handleProfileUpdated = useCallback((updated: Partial<UserProfile>) => {
    setCurrentUser((prev) => (prev ? { ...prev, ...updated } : prev));
  }, []);

  const handleAccountDeleted = useCallback(() => {
    setCurrentUser(null);
    setChats([]);
    setStories([]);
    setChatSelectInteraction(null);
    setPushStatus({ state: 'idle' });
    chatsInitializedRef.current = false;
    chatBaselineRef.current.clear();
    commitNavState(BASE_HISTORY_STATE, true);
  }, [commitNavState]);

  // Firebase Auth listener
  useEffect(() => {
    if (!isFirebaseConfigured) {
      setCurrentUser(null);
      setChats([]);
      setStories([]);
      commitNavState(BASE_HISTORY_STATE, true);
      setAuthReady(true);
      setProfileLoading(false);
      return;
    }

    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      if (!firebaseUser) {
        setCurrentUser(null);
        setChats([]);
        setStories([]);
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
  }, [commitNavState]);

  // Live snapshot on users/{uid} so blockedUsers, photoURL, displayName stay in sync
  useEffect(() => {
    if (!isFirebaseConfigured || !authReady || !currentUser?.uid) return;
    const uid = currentUser.uid;
    const path = `users/${uid}`;
    const unsubscribe = onSnapshot(
      doc(db, 'users', uid),
      (snap) => {
        if (!snap.exists()) return;
        const data = snap.data() as UserProfile;
        setCurrentUser({
          ...data,
          photoURL: data.photoURL ?? null,
          fcmToken: data.fcmToken ?? null,
          pushRegistered: Boolean(data.pushRegistered),
          pushTopic: data.pushTopic ?? null,
          blockedUsers: Array.isArray(data.blockedUsers) ? data.blockedUsers : [],
        });
      },
      (error) => {
        handleFirestoreError(error, OperationType.GET, path);
      }
    );

    return unsubscribe;
  }, [authReady, currentUser?.uid]);

  // Live online/offline presence tracking with 25s foreground heartbeat
  useEffect(() => {
    if (!isFirebaseConfigured) return;
    if (!currentUser?.uid || !currentUser?.pin) return;

    let heartbeatId: number | null = null;

    const stopHeartbeat = () => {
      if (heartbeatId !== null) {
        window.clearInterval(heartbeatId);
        heartbeatId = null;
      }
    };

    const startHeartbeat = () => {
      stopHeartbeat();
      heartbeatId = window.setInterval(() => {
        const user = currentUserRef.current;
        if (!user || document.visibilityState !== 'visible') return;
        void updatePresence(user.uid, user.pin, true);
      }, 25_000);
    };

    const markOnline = () => {
      const user = currentUserRef.current;
      if (!user) return;
      void updatePresence(user.uid, user.pin, true);
      startHeartbeat();
    };

    const markOffline = () => {
      stopHeartbeat();
      const user = currentUserRef.current;
      if (!user) return;
      void updatePresence(user.uid, user.pin, false);
    };

    // Initial check when app loads in foreground
    if (document.visibilityState === 'visible') {
      markOnline();
    } else {
      markOffline();
    }

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        markOnline();
      } else {
        markOffline();
      }
    };

    const handlePageHide = () => {
      markOffline();
    };

    const handleWindowBlur = () => {
      markOffline();
    };

    const handleWindowFocus = () => {
      if (document.visibilityState === 'visible') {
        markOnline();
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('pagehide', handlePageHide);
    window.addEventListener('blur', handleWindowBlur);
    window.addEventListener('focus', handleWindowFocus);

    return () => {
      stopHeartbeat();
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('pagehide', handlePageHide);
      window.removeEventListener('blur', handleWindowBlur);
      window.removeEventListener('focus', handleWindowFocus);
    };
  }, [currentUser?.pin, currentUser?.uid]);

  const syncDevicePushToken = useCallback(async () => {
    const uid = currentUserRef.current?.uid;
    if (!uid) return;

    setPushStatus({ state: 'registering' });

    try {
      // 1. Official AppMint (window.WebToApk) native bridge registration
      if (typeof window !== 'undefined' && window.WebToApk) {
        registerAppMintNativeBridge(uid);
        const nativeToken = await resolveNativeBridgeToken();
        const expectedTopic = `user_${uid}`;
        const needsUpdate =
          !currentUserRef.current?.pushRegistered ||
          currentUserRef.current?.pushTopic !== expectedTopic ||
          (Boolean(nativeToken) && currentUserRef.current?.fcmToken !== nativeToken);

        if (needsUpdate) {
          await saveAppMintPushRegistration(uid, nativeToken);
        }
        setPushStatus({ state: 'active', source: 'appmint' });
        return;
      }

      // 2. Other native Android WebView bridges (window.Android / window.AppMint)
      const nativeToken = await resolveNativeBridgeToken();
      if (nativeToken) {
        if (currentUserRef.current?.fcmToken !== nativeToken) {
          await saveUserFcmToken(uid, nativeToken);
        }
        setPushStatus({ state: 'active', source: 'native' });
        return;
      }

      // 2. Request browser/WebView Notification permission
      await requestNotificationPermission();
      if (typeof Notification !== 'undefined' && Notification.permission === 'denied') {
        setPushStatus({
          state: 'error',
          errorDetail: 'Izin notifikasi ditolak (Notification.permission === denied).',
        });
        return;
      }

      // 3. Verify Service Worker & Firebase Messaging support
      if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) {
        setPushStatus({
          state: 'error',
          errorDetail: 'navigator.serviceWorker tidak tersedia di WebView/browser ini.',
        });
        return;
      }

      const supported = await isSupported().catch(() => false);
      if (!supported || getApps().length === 0) {
        setPushStatus({
          state: 'error',
          errorDetail: 'Firebase Web Messaging (Push API) tidak didukung di WebView/browser ini.',
        });
        return;
      }

      // 4. Register firebase-messaging-sw.js & request FCM Web Push token with VAPID Key
      const registration = await navigator.serviceWorker.register('/firebase-messaging-sw.js');
      const serviceWorkerRegistration = registration.active
        ? registration
        : await navigator.serviceWorker.ready;

      const messaging = getMessaging(getApp());
      const vapidKey =
        import.meta.env.VITE_FIREBASE_VAPID_KEY?.trim() || DEFAULT_FIREBASE_VAPID_KEY;

      const token = await getToken(messaging, {
        vapidKey,
        serviceWorkerRegistration,
      });

      if (!token) {
        setPushStatus({
          state: 'error',
          errorDetail: 'getToken() tidak mengembalikan token FCM (kosong).',
        });
        return;
      }

      if (currentUserRef.current?.fcmToken !== token) {
        await saveUserFcmToken(uid, token);
      }
      setPushStatus({ state: 'active', source: 'web' });
    } catch (err) {
      const code = (err as { code?: string })?.code;
      const message = err instanceof Error ? err.message : String(err);
      const errorDetail = code ? `${code}: ${message}` : message;
      console.warn('[FCM] Gagal mengambil/menyimpan token push:', errorDetail);
      setPushStatus({
        state: 'error',
        errorDetail,
      });
    }
  }, []);

  // Request browser Notification permission and register device FCM token right after login
  useEffect(() => {
    if (!currentUser?.uid) {
      chatsInitializedRef.current = false;
      chatBaselineRef.current.clear();
      setPushStatus({ state: 'idle' });
      return;
    }

    void syncDevicePushToken();

    // Check URL query parameters for AppMint push registration identifiers
    const urlParams = typeof window !== 'undefined' ? new URLSearchParams(window.location.search) : null;
    const oneSignalId = urlParams?.get('onesignal_id') || urlParams?.get('onesignalId') || '';
    const playerId = urlParams?.get('player_id') || urlParams?.get('playerId') || '';
    const subscriptionId = urlParams?.get('subscription_id') || urlParams?.get('subscriptionId') || '';

    // Call backend /api/register-push automatically on login
    void (async () => {
      try {
        const idToken = await auth.currentUser?.getIdToken().catch(() => '');
        await fetch('/api/register-push', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            ...(idToken ? { Authorization: `Bearer ${idToken}` } : {}),
          },
          body: JSON.stringify({
            uid: currentUser.uid,
            oneSignalId,
            playerId,
            subscriptionId,
          }),
          keepalive: true,
        });
      } catch {
        // Ignore registration network errors
      }
    })();

    // Retry every 3 seconds for up to 15 seconds until bridge is detected
    let attempts = 0;
    const maxAttempts = 5;
    let timer: number | null = null;

    const runBridgeSetup = () => {
      attempts++;
      try {
        const w = window as any;
        w.WebToApk?.setPushUser?.(currentUser.uid);
        w.WebToApk?.setPushTag?.('user_id', currentUser.uid);
        w.AppMint?.setPushUser?.(currentUser.uid);
        w.AppMint?.setPushTag?.('user_id', currentUser.uid);
        w.OneSignal?.login?.(currentUser.uid);
        w.OneSignal?.User?.addAlias?.('external_id', currentUser.uid);
        w.OneSignal?.User?.addTag?.('user_id', currentUser.uid);
      } catch {
        // Ignore bridge errors
      }

      if (attempts < maxAttempts) {
        timer = window.setTimeout(runBridgeSetup, 3000);
      }
    };

    runBridgeSetup();

    return () => {
      if (timer !== null) {
        window.clearTimeout(timer);
      }
    };
  }, [currentUser?.uid, syncDevicePushToken]);

  // Real-time chat threads listener + Incoming Message Notifications (ignoring blocked users)
  useEffect(() => {
    if (!authReady || !currentUser?.uid) return;

    const uid = currentUser.uid;
    chatsInitializedRef.current = false;
    chatBaselineRef.current.clear();

    const processIncomingNotifications = (list: ChatThread[]) => {
      const blockedSet = new Set(currentUserRef.current?.blockedUsers || []);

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

        const otherUid = chat.participants.find((p) => p !== uid) || '';
        if (blockedSet.has(otherUid)) {
          return;
        }

        // Detect new incoming message from the other participant (never self-sent, never historical)
        if (currentUnread > (prev?.unread ?? 0)) {
          shouldPlaySound = true;

          const isInactiveChat =
            activeChatIdRef.current !== chat.id ||
            document.visibilityState !== 'visible' ||
            document.hidden;
          if (isInactiveChat) {
            const senderName =
              chat.participantDetails?.[otherUid]?.displayName ||
              tRef.current.notifNewMessageTitle;
            const messageBody =
              chat.lastMessage || tRef.current.notifNewMessageBody;

            // Fire instant native Android notification via AppMint background service if available
            showAppMintNativeNotification(senderName, messageBody);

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
  }, [authReady, currentUser?.uid, handleOpenChat]);

  // Top-level global incoming message listener (active immediately when currentUser logs in, regardless of selectedContact or background state)
  useEffect(() => {
    if (!isFirebaseConfigured || !currentUser?.uid) return;
    const uid = currentUser.uid;
    let isInitialLoad = true;

    const path = 'chats';
    const chatsQuery = query(
      collection(db, path),
      where('participants', 'array-contains', uid),
      limit(50)
    );

    const unsubscribe = onSnapshot(
      chatsQuery,
      (snapshot) => {
        if (isInitialLoad) {
          isInitialLoad = false;
          return;
        }

        const blockedSet = new Set(currentUserRef.current?.blockedUsers || []);

        snapshot.docChanges().forEach((change) => {
          if (change.type === 'modified' || change.type === 'added') {
            const chatData = change.doc.data() as Omit<ChatThread, 'id'>;
            const chatId = change.doc.id;
            const participants = Array.isArray(chatData.participants) ? chatData.participants : [];
            const otherUid = participants.find((p) => p !== uid) || '';

            if (!otherUid || blockedSet.has(otherUid)) return;

            const unreadMap = chatData.unreadCount || {};
            const myUnreadCount = unreadMap[uid] ?? 0;
            const isChatOpen =
              activeChatIdRef.current === chatId &&
              document.visibilityState === 'visible' &&
              !document.hidden;

            // Trigger if unreadCount > 0 or chat is not currently open/visible
            if (myUnreadCount > 0 || !isChatOpen) {
              const detail = chatData.participantDetails?.[otherUid];
              const senderName = detail?.displayName || tRef.current.notifNewMessageTitle;
              const lastMessageText = chatData.lastMessage || tRef.current.notifNewMessageBody;

              try {
                if (typeof window !== 'undefined' && window.WebToApk) {
                  window.WebToApk.showNotification?.(senderName, lastMessageText);
                  window.WebToApk.notify?.(senderName, lastMessageText);
                  window.WebToApk.vibrate?.(300);
                }
              } catch {
                // Ignore native bridge errors
              }

              showBrowserNotification(senderName, lastMessageText, () => {
                handleOpenChat(chatId);
              });
            }
          }
        });
      },
      (error) => {
        console.warn('Global message listener error:', error);
      }
    );

    return unsubscribe;
  }, [currentUser?.uid, handleOpenChat]);

  // Real-time 24-hour Text Stories listener
  useEffect(() => {
    if (!isFirebaseConfigured || !authReady || !currentUser?.uid) {
      setStories([]);
      return;
    }

    const path = 'stories';
    const storiesQuery = query(
      collection(db, path),
      where('expiresAt', '>', Timestamp.now()),
      limit(100)
    );

    const unsubscribe = onSnapshot(
      storiesQuery,
      (snapshot) => {
        const list: TextStory[] = snapshot.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<TextStory, 'id'>),
        }));
        setStories(list);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, path);
      }
    );

    return unsubscribe;
  }, [authReady, currentUser?.uid]);

  // Group active stories (expiresAt > now) for self & contacts, excluding blocked users
  const storyGroups = useMemo<StoryGroup[]>(() => {
    if (!currentUser) return [];
    const nowMs = Date.now();
    const blockedSet = new Set(currentUser.blockedUsers || []);
    const contactSet = new Set<string>();
    const contactMeta = new Map<
      string,
      { displayName: string; photoURL?: string | null; avatarColor?: string }
    >();

    chats.forEach((chat) => {
      const otherUid = chat.participants.find((uid) => uid !== currentUser.uid);
      if (!otherUid) return;
      contactSet.add(otherUid);
      const detail = chat.participantDetails?.[otherUid];
      if (detail) {
        contactMeta.set(otherUid, {
          displayName: detail.displayName,
          photoURL: detail.photoURL ?? null,
          avatarColor: detail.avatarColor,
        });
      }
    });

    const grouped = new Map<string, StoryGroup>();

    stories.forEach((story) => {
      const expiresMs = story.expiresAt?.toMillis?.() ?? 0;
      if (expiresMs <= nowMs) return;

      const isSelf = story.uid === currentUser.uid;
      if (!isSelf && (blockedSet.has(story.uid) || !contactSet.has(story.uid))) {
        return;
      }

      const existing = grouped.get(story.uid);
      if (existing) {
        existing.stories.push(story);
      } else {
        const meta = contactMeta.get(story.uid);
        grouped.set(story.uid, {
          uid: story.uid,
          displayName: isSelf
            ? currentUser.displayName
            : meta?.displayName || story.displayName,
          photoURL: isSelf
            ? currentUser.photoURL ?? null
            : story.photoURL ?? meta?.photoURL ?? null,
          avatarColor: isSelf
            ? currentUser.avatarColor
            : story.avatarColor || meta?.avatarColor || '#008069',
          stories: [story],
        });
      }
    });

    const result = Array.from(grouped.values()).map((group) => ({
      ...group,
      stories: [...group.stories].sort(
        (a, b) =>
          (a.createdAt?.toMillis?.() ?? 0) - (b.createdAt?.toMillis?.() ?? 0)
      ),
    }));

    // Put own story group first, then contacts sorted by most recent story
    result.sort((a, b) => {
      if (a.uid === currentUser.uid) return -1;
      if (b.uid === currentUser.uid) return 1;
      const latestA = a.stories[a.stories.length - 1]?.createdAt?.toMillis?.() ?? 0;
      const latestB = b.stories[b.stories.length - 1]?.createdAt?.toMillis?.() ?? 0;
      return latestB - latestA;
    });

    return result;
  }, [chats, currentUser, stories]);

  const activeChat = useMemo(
    () => chats.find((c) => c.id === activeChatId) || null,
    [chats, activeChatId]
  );

  const handleLogout = async () => {
    if (currentUser) {
      await updatePresence(currentUser.uid, currentUser.pin, false);
    }
    commitNavState(BASE_HISTORY_STATE, true);
    await signOut(auth);
  };

  // Explicitly resize & position fixed main container on Android WebView visualViewport changes
  useEffect(() => {
    const syncAppViewport = () => {
      const el = appShellRef.current;
      const vv = window.visualViewport;
      const heightPx = vv ? Math.round(vv.height) : window.innerHeight;
      const topPx = vv ? Math.round(vv.offsetTop) : 0;

      if (el) {
        el.style.height = `${heightPx}px`;
        el.style.top = `${topPx}px`;
      }
      document.documentElement.style.setProperty('--ssm-vv-height', `${heightPx}px`);
      document.documentElement.style.setProperty('--ssm-vv-top', `${topPx}px`);
    };

    syncAppViewport();

    const vv = window.visualViewport;
    if (vv) {
      vv.addEventListener('resize', syncAppViewport);
      vv.addEventListener('scroll', syncAppViewport);
    }
    window.addEventListener('resize', syncAppViewport);

    return () => {
      if (vv) {
        vv.removeEventListener('resize', syncAppViewport);
        vv.removeEventListener('scroll', syncAppViewport);
      }
      window.removeEventListener('resize', syncAppViewport);
    };
  }, [authReady, profileLoading, currentUser?.uid]);

  // Track mobile (<768px) vs desktop viewport so ChatWindow is completely unmounted on mobile chat list
  useEffect(() => {
    const updateViewportMode = () => {
      setIsMobileViewport(window.innerWidth < 768);
    };
    updateViewportMode();
    window.addEventListener('resize', updateViewportMode);
    return () => {
      window.removeEventListener('resize', updateViewportMode);
    };
  }, []);

  if (!authReady || profileLoading) {
    return (
      <div className="min-h-screen bg-[#EAE6DF] flex flex-col items-center justify-center p-4">
        <SsmLogo size={56} className="rounded-2xl shadow-sm" />
        <p className="font-display text-base font-bold text-[#111B21] mt-4">
          {t.welcomeTitle}
        </p>
        <p className="text-xs text-[#54656F] mt-1">{t.loadingConnection}</p>
      </div>
    );
  }

  if (!currentUser) {
    return (
      <AuthScreen
        onPendingDisplayName={(name) => {
          pendingDisplayNameRef.current = name;
        }}
      />
    );
  }

  return (
    <div
      ref={appShellRef}
      className="fixed inset-0 w-full overflow-hidden bg-[#EAE6DF] md:p-3 lg:p-4 flex items-center justify-center"
    >
      <main className="w-full h-full max-w-[1440px] bg-white md:rounded-2xl md:shadow-xl md:border md:border-black/5 overflow-hidden flex min-h-0">
        {/* Left Sidebar (Hidden on < 768px when a chat is active) */}
        <div
          className={`${
            activeChatId ? 'hidden md:flex' : 'flex'
          } w-full md:w-auto h-full`}
        >
          <ChatSidebar
            currentUser={currentUser}
            chats={chats}
            storyGroups={storyGroups}
            activeChatId={activeChatId}
            onSelectChat={handleOpenChat}
            onOpenProfile={handleOpenProfile}
            onOpenAddContact={handleOpenAddContact}
            onOpenStoryCreator={handleOpenStoryCreator}
            onOpenStoryViewer={handleOpenStoryViewer}
            onLogout={handleLogout}
          />
        </div>

        {/* Right Chat Window (Completely unmounted on mobile < 768px when no chat is selected) */}
        {(!isMobileViewport || Boolean(activeChat)) && (
          <div className="flex flex-1 min-w-0 h-full">
            <ChatWindow
              currentUser={currentUser}
              activeChat={activeChat}
              selectInteraction={chatSelectInteraction}
              isChatVisible={
                Boolean(activeChat) &&
                !isProfileOpen &&
                !isAddContactOpen &&
                !isStoryCreatorOpen &&
                storyViewerGroupIndex === null &&
                !lightboxImage
              }
              lightboxImage={lightboxImage}
              onOpenLightbox={handleOpenLightbox}
              onCloseLightbox={handleCloseLightbox}
              onBackMobile={handleBackMobile}
              onOpenAddContact={handleOpenAddContact}
              onOpenProfile={handleOpenProfile}
              onProfileUpdated={handleProfileUpdated}
            />
          </div>
        )}
      </main>

      <ProfileDrawer
        isOpen={isProfileOpen}
        user={currentUser}
        chats={chats}
        pushStatus={pushStatus}
        onRetryPushSetup={() => void syncDevicePushToken()}
        onClose={handleCloseProfile}
        onProfileUpdated={handleProfileUpdated}
        onAccountDeleted={handleAccountDeleted}
      />

      <AddContactModal
        isOpen={isAddContactOpen}
        currentUser={currentUser}
        onClose={handleCloseAddContact}
        onChatStarted={handleChatStartedFromModal}
      />

      <StoryCreatorModal
        isOpen={isStoryCreatorOpen}
        currentUser={currentUser}
        onClose={handleCloseStoryCreator}
      />

      <StoryViewerModal
        groups={storyGroups}
        initialGroupIndex={storyViewerGroupIndex}
        currentUserId={currentUser.uid}
        onClose={handleCloseStoryViewer}
      />
    </div>
  );
}

export default function App() {
  return (
    <LanguageProvider>
      <ErrorBoundary>
        <MessengerApp />
      </ErrorBoundary>
    </LanguageProvider>
  );
}
