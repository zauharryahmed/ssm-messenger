import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, signOut } from 'firebase/auth';
import {
  Timestamp,
  collection,
  doc,
  limit,
  limitToLast,
  onSnapshot,
  orderBy,
  query,
  where,
} from 'firebase/firestore';
import { auth, db, isFirebaseConfigured } from './firebase.js';
import type { ChatMessage, ChatThread, FriendRequest, GameInvite, StoryGroup, TextStory, UserProfile } from './types/chat';
import {
  acceptGameInvite,
  acceptMiniChessInvite,
  acceptPetBattleInvite,
  declineGameInvite,
  ensureUserProfile,
  finishGameInvite,
  saveAppMintPushRegistration,
  updatePresence,
} from './services/ssmService';
import { buildBattlePetSnapshot } from './utils/petBattleUtils';
import { OperationType, handleFirestoreError } from './utils/firestoreErrors';
import {
  playNotificationSound,
  requestNotificationPermission,
  showBrowserNotification,
} from './utils/notificationUtils';
import {
  registerAppMintNativeBridge,
  resolveNativeBridgeToken,
  type PushNotificationStatus,
} from './utils/pushTokenUtils';
import { unlockGameAudio } from './utils/ticTacToeUtils';
import { normalizePet } from './utils/petUtils';
import { LanguageProvider, useTranslation } from './i18n/LanguageContext';
import { AddContactModal } from './components/AddContactModal';
import { AuthScreen } from './components/AuthScreen';
import { Avatar } from './components/Avatar';
import { ChatSidebar } from './components/ChatSidebar';
import { ChatWindow } from './components/ChatWindow';
import { ErrorBoundary } from './components/ErrorBoundary';
import { GameHubModal } from './components/GameHubModal';
import { MyPetModal } from './components/MyPetModal';
import { NearbyUsersModal } from './components/NearbyUsersModal';
import { ProfileDrawer } from './components/ProfileDrawer';
import { SsmLogo } from './components/SsmLogo';
import { StoryCreatorModal } from './components/StoryCreatorModal';
import { StoryViewerModal } from './components/StoryViewerModal';

interface SsmHistoryState {
  ssmNav: true;
  activeChatId: string | null;
  isProfileOpen: boolean;
  isAddContactOpen: boolean;
  isGameHubOpen: boolean;
  isMyPetOpen: boolean;
  isNearbyOpen: boolean;
  lightboxImage: string | null;
  isStoryCreatorOpen: boolean;
  storyViewerGroupIndex: number | null;
}

const BASE_HISTORY_STATE: SsmHistoryState = {
  ssmNav: true,
  activeChatId: null,
  isProfileOpen: false,
  isAddContactOpen: false,
  isGameHubOpen: false,
  isMyPetOpen: false,
  isNearbyOpen: false,
  lightboxImage: null,
  isStoryCreatorOpen: false,
  storyViewerGroupIndex: null,
};

interface LiveFriendMeta {
  displayName?: string;
  about?: string;
  photoURL?: string | null;
  avatarColor?: string;
  isOnline?: boolean;
}

function MessengerApp() {
  const { t } = useTranslation();
  const [authReady, setAuthReady] = useState<boolean>(() => !isFirebaseConfigured);
  const [currentUser, setCurrentUser] = useState<UserProfile | null>(null);
  const [liveFriendProfiles, setLiveFriendProfiles] = useState<Record<string, LiveFriendMeta>>({});
  const [profileLoading, setProfileLoading] = useState(false);
  const [chats, setChats] = useState<ChatThread[]>([]);
  const [stories, setStories] = useState<TextStory[]>([]);
  const [incomingFriendRequests, setIncomingFriendRequests] = useState<FriendRequest[]>([]);
  const [outgoingFriendRequests, setOutgoingFriendRequests] = useState<FriendRequest[]>([]);
  const [incomingGameDocs, setIncomingGameDocs] = useState<GameInvite[]>([]);
  const [outgoingGameDocs, setOutgoingGameDocs] = useState<GameInvite[]>([]);
  const [pinnedGameId, setPinnedGameId] = useState<string | null>(null);
  const [activeMiniChessRoomId, setActiveMiniChessRoomId] = useState<string | null>(null);
  const [activeChatId, setActiveChatId] = useState<string | null>(null);
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [isAddContactOpen, setIsAddContactOpen] = useState(false);
  const [isGameHubOpen, setIsGameHubOpen] = useState(false);
  const [isMyPetOpen, setIsMyPetOpen] = useState(false);
  const [isNearbyOpen, setIsNearbyOpen] = useState(false);
  const [lightboxImage, setLightboxImage] = useState<string | null>(null);
  const [isStoryCreatorOpen, setIsStoryCreatorOpen] = useState(false);
  const [storyViewerGroupIndex, setStoryViewerGroupIndex] = useState<number | null>(null);
  const [bannerProcessingId, setBannerProcessingId] = useState<string | null>(null);
  const [chatSelectInteraction, setChatSelectInteraction] = useState<{
    chatId: string;
    seq: number;
    timestamp: number;
  } | null>(null);
  const [pushStatus, setPushStatus] = useState<PushNotificationStatus>({ state: 'idle' });
  const [isMobileViewport, setIsMobileViewport] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth < 768 : false
  );

  const lastAutoStartedMiniChessRef = useRef<string | null>(null);
  const pendingDisplayNameRef = useRef<string | undefined>(undefined);
  const pendingPasswordHintRef = useRef<string | undefined>(undefined);
  const currentUserRef = useRef<UserProfile | null>(null);
  const activeChatIdRef = useRef<string | null>(null);
  const appShellRef = useRef<HTMLDivElement | null>(null);
  const tRef = useRef(t);
  const navStateRef = useRef<SsmHistoryState>(BASE_HISTORY_STATE);
  const selectSeqRef = useRef<number>(0);
  const chatsInitializedRef = useRef<boolean>(false);
  const lastAutoStartedGameIdRef = useRef<string | null>(null);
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
      isGameHubOpen,
      isMyPetOpen,
    isNearbyOpen,
      lightboxImage,
      isStoryCreatorOpen,
      storyViewerGroupIndex,
    };
  }, [
    activeChatId,
    isAddContactOpen,
    isGameHubOpen,
    isMyPetOpen,
    isNearbyOpen,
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
        setIsGameHubOpen(Boolean(state.isGameHubOpen));
        setIsMyPetOpen(Boolean(state.isMyPetOpen));
        setIsNearbyOpen(Boolean(state.isNearbyOpen));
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
        setIsGameHubOpen(false);
        setIsMyPetOpen(false);
        setIsNearbyOpen(false);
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
        !current.isGameHubOpen &&
        !current.isMyPetOpen &&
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
        isGameHubOpen: false,
        isMyPetOpen: false,
      isNearbyOpen: false,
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
          isGameHubOpen: false,
          isMyPetOpen: false,
      isNearbyOpen: false,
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
      isGameHubOpen: false,
      isMyPetOpen: false,
      isNearbyOpen: false,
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
      isGameHubOpen: false,
      isMyPetOpen: false,
      isNearbyOpen: false,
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

  const handleOpenGameHub = useCallback(() => {
    unlockGameAudio();
    const current = navStateRef.current;
    if (current.isGameHubOpen) return;
    commitNavState({
      ...current,
      ssmNav: true,
      isGameHubOpen: true,
      isMyPetOpen: false,
      isNearbyOpen: false,
      isProfileOpen: false,
      isAddContactOpen: false,
      lightboxImage: null,
      isStoryCreatorOpen: false,
      storyViewerGroupIndex: null,
    });
  }, [commitNavState]);

  const handleCloseGameHub = useCallback(() => {
    const state = window.history.state as Partial<SsmHistoryState> | null;
    if (state?.ssmNav && state.isGameHubOpen) {
      window.history.back();
    } else {
      setIsGameHubOpen(false);
    }
  }, []);

  const handleOpenMyPet = useCallback(() => {
    const current = navStateRef.current;
    if (current.isMyPetOpen) return;
    commitNavState({
      ...current,
      ssmNav: true,
      isMyPetOpen: true,
      isGameHubOpen: false,
      isProfileOpen: false,
      isAddContactOpen: false,
      lightboxImage: null,
      isStoryCreatorOpen: false,
      storyViewerGroupIndex: null,
    });
  }, [commitNavState]);

  const handleCloseMyPet = useCallback(() => {
    const state = window.history.state as Partial<SsmHistoryState> | null;
    if (state?.ssmNav && state.isMyPetOpen) {
      window.history.back();
    } else {
      setIsMyPetOpen(false);
    }
  }, []);

  const handleOpenNearby = useCallback(() => {
    const current = navStateRef.current;
    if (current.isNearbyOpen) return;
    commitNavState({
      ...current,
      ssmNav: true,
      isNearbyOpen: true,
      isMyPetOpen: false,
      isGameHubOpen: false,
      isProfileOpen: false,
      isAddContactOpen: false,
      lightboxImage: null,
      isStoryCreatorOpen: false,
      storyViewerGroupIndex: null,
    });
  }, [commitNavState]);

  const handleCloseNearby = useCallback(() => {
    const state = window.history.state as Partial<SsmHistoryState> | null;
    if (state?.ssmNav && state.isNearbyOpen) {
      window.history.back();
    } else {
      setIsNearbyOpen(false);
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
    setLiveFriendProfiles({});
    setChats([]);
    setStories([]);
    setIncomingFriendRequests([]);
    setOutgoingFriendRequests([]);
    setIncomingGameDocs([]);
    setOutgoingGameDocs([]);
    setPinnedGameId(null);
    lastAutoStartedGameIdRef.current = null;
    setChatSelectInteraction(null);
    setPushStatus({ state: 'idle' });
    chatsInitializedRef.current = false;
   chatBaselineRef.current?.clear();
    commitNavState(BASE_HISTORY_STATE, true);
  }, [commitNavState]);

  // Firebase Auth listener
  useEffect(() => {
    if (!isFirebaseConfigured) {
      setCurrentUser(null);
      setLiveFriendProfiles({});
      setChats([]);
      setStories([]);
      setIncomingFriendRequests([]);
      setOutgoingFriendRequests([]);
      setIncomingGameDocs([]);
      setOutgoingGameDocs([]);
      setPinnedGameId(null);
      lastAutoStartedGameIdRef.current = null;
      commitNavState(BASE_HISTORY_STATE, true);
      setAuthReady(true);
      setProfileLoading(false);
      return;
    }

    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      if (!firebaseUser) {
        setCurrentUser(null);
        setLiveFriendProfiles({});
        setChats([]);
        setStories([]);
        setIncomingFriendRequests([]);
        setOutgoingFriendRequests([]);
        setIncomingGameDocs([]);
        setOutgoingGameDocs([]);
        setPinnedGameId(null);
        lastAutoStartedGameIdRef.current = null;
        commitNavState(BASE_HISTORY_STATE, true);
        setAuthReady(true);
        setProfileLoading(false);
        return;
      }

      setProfileLoading(true);
      try {
        const profile = await ensureUserProfile(
          firebaseUser,
          pendingDisplayNameRef.current,
          pendingPasswordHintRef.current
        );
        pendingDisplayNameRef.current = undefined;
        pendingPasswordHintRef.current = undefined;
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
          passwordHint: data.passwordHint ?? null,
          photoURL: data.photoURL ?? null,
          fcmToken: data.fcmToken ?? null,
          pushRegistered: Boolean(data.pushRegistered),
          pushTopic: data.pushTopic ?? null,
          blockedUsers: Array.isArray(data.blockedUsers) ? data.blockedUsers : [],
          friends: Array.isArray(data.friends) ? data.friends : [],
          pet: data.pet ? normalizePet(data.pet) : null,
        });
      },
      (error) => {
        handleFirestoreError(error, OperationType.GET, path);
      }
    );

    return unsubscribe;
  }, [authReady, currentUser?.uid]);

  // Real-time listeners for friends' live profiles (about/status, displayName, photoURL, isOnline)
  const friendUidsKey = useMemo(() => {
    const uidSet = new Set<string>();
    (currentUser?.friends || []).forEach((f) => {
      if (f?.uid && f.uid !== currentUser?.uid) uidSet.add(f.uid);
    });
    chats.forEach((c) => {
      c.participants.forEach((pUid) => {
        if (pUid && pUid !== currentUser?.uid) uidSet.add(pUid);
      });
    });
    return Array.from(uidSet).sort().join(',');
  }, [chats, currentUser?.friends, currentUser?.uid]);

  useEffect(() => {
    if (!isFirebaseConfigured || !authReady || !currentUser?.uid || !friendUidsKey) {
      setLiveFriendProfiles({});
      return;
    }

    const uids = friendUidsKey.split(',').filter(Boolean);
    const unsubscribers = uids.map((fUid) =>
      onSnapshot(
        doc(db, 'users', fUid),
        (snap) => {
          if (!snap.exists()) return;
          const data = snap.data() as UserProfile;
          setLiveFriendProfiles((prev) => ({
            ...prev,
            [fUid]: {
              displayName: data.displayName,
              about: data.about,
              photoURL: data.photoURL ?? null,
              avatarColor: data.avatarColor,
              isOnline: Boolean(data.isOnline),
            },
          }));
        },
        () => {
          // Abaikan error per-dokumen jika teman belum ada
        }
      )
    );

    return () => {
      unsubscribers.forEach((unsub) => unsub());
    };
  }, [authReady, currentUser?.uid, friendUidsKey]);

  // Merge live friend profile fields into currentUser.friends
  const effectiveCurrentUser = useMemo<UserProfile | null>(() => {
    if (!currentUser) return null;
    if (!Array.isArray(currentUser.friends) || currentUser.friends.length === 0) {
      return currentUser;
    }
    return {
      ...currentUser,
      friends: currentUser.friends.map((friend) => {
        const live = liveFriendProfiles[friend.uid];
        if (!live) return friend;
        return {
          ...friend,
          displayName: live.displayName ?? friend.displayName,
          about: live.about ?? friend.about,
          photoURL: live.photoURL !== undefined ? live.photoURL : friend.photoURL,
          avatarColor: live.avatarColor ?? friend.avatarColor,
        };
      }),
    };
  }, [currentUser, liveFriendProfiles]);

  // Merge live friend profile fields into chat participantDetails
  const effectiveChats = useMemo<ChatThread[]>(() => {
    if (!currentUser) return chats;
    return chats.map((chat) => {
      const otherUid = chat.participants.find((p) => p !== currentUser.uid);
      if (!otherUid) return chat;
      const live = liveFriendProfiles[otherUid];
      const existingDetail = chat.participantDetails?.[otherUid];
      if (!live || !existingDetail) return chat;
      return {
        ...chat,
        participantDetails: {
          ...chat.participantDetails,
          [otherUid]: {
            ...existingDetail,
            displayName: live.displayName ?? existingDetail.displayName,
            about: live.about ?? existingDetail.about,
            photoURL: live.photoURL !== undefined ? live.photoURL : existingDetail.photoURL,
            avatarColor: live.avatarColor ?? existingDetail.avatarColor,
          },
        },
      };
    });
  }, [chats, currentUser, liveFriendProfiles]);

  // Real-time two-way friendRequests listeners (incoming & outgoing pending requests)
  useEffect(() => {
    if (!isFirebaseConfigured || !authReady || !currentUser?.uid) {
      setIncomingFriendRequests([]);
      setOutgoingFriendRequests([]);
      return;
    }

    const uid = currentUser.uid;
    const incomingQuery = query(
      collection(db, 'friendRequests'),
      where('toUid', '==', uid)
    );
    const outgoingQuery = query(
      collection(db, 'friendRequests'),
      where('fromUid', '==', uid)
    );

    const unsubIncoming = onSnapshot(
      incomingQuery,
      (snapshot) => {
        const list: FriendRequest[] = snapshot.docs
          .map((d) => ({
            id: d.id,
            ...(d.data() as Omit<FriendRequest, 'id'>),
          }))
          .filter((req) => req.status === 'pending');
        setIncomingFriendRequests(list);
      },
      (error) => {
        console.warn('Incoming friend requests listener error:', error);
      }
    );

    const unsubOutgoing = onSnapshot(
      outgoingQuery,
      (snapshot) => {
        const list: FriendRequest[] = snapshot.docs
          .map((d) => ({
            id: d.id,
            ...(d.data() as Omit<FriendRequest, 'id'>),
          }))
          .filter((req) => req.status === 'pending');
        setOutgoingFriendRequests(list);
      },
      (error) => {
        console.warn('Outgoing friend requests listener error:', error);
      }
    );

    return () => {
      unsubIncoming();
      unsubOutgoing();
    };
  }, [authReady, currentUser?.uid]);

  // Real-time gameInvites listeners (incoming & outgoing Tic-Tac-Toe invites/games)
  useEffect(() => {
    if (!isFirebaseConfigured || !authReady || !currentUser?.uid) {
      setIncomingGameDocs([]);
      setOutgoingGameDocs([]);
      return;
    }

    const uid = currentUser.uid;
    const incomingGameQuery = query(
      collection(db, 'gameInvites'),
      where('toUid', '==', uid)
    );
    const outgoingGameQuery = query(
      collection(db, 'gameInvites'),
      where('fromUid', '==', uid)
    );

    const unsubIn = onSnapshot(
      incomingGameQuery,
      (snapshot) => {
        const docs: GameInvite[] = snapshot.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<GameInvite, 'id'>),
        }));
        setIncomingGameDocs(docs);
      },
      (error) => {
        console.warn('Incoming gameInvites listener error:', error);
      }
    );

    const unsubOut = onSnapshot(
      outgoingGameQuery,
      (snapshot) => {
        const docs: GameInvite[] = snapshot.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<GameInvite, 'id'>),
        }));
        setOutgoingGameDocs(docs);
      },
      (error) => {
        console.warn('Outgoing gameInvites listener error:', error);
      }
    );

    return () => {
      unsubIn();
      unsubOut();
    };
  }, [authReady, currentUser?.uid]);

  const pendingIncomingGameInvites = useMemo(
    () => incomingGameDocs.filter((g) => g.status === 'pending'),
    [incomingGameDocs]
  );

  const pendingIncomingTicTacToeInvites = useMemo(
    () => pendingIncomingGameInvites.filter((g) => g.gameType !== 'petbattle'),
    [pendingIncomingGameInvites]
  );

  const pendingIncomingPetBattleInvites = useMemo(
    () => pendingIncomingGameInvites.filter((g) => g.gameType === 'petbattle'),
    [pendingIncomingGameInvites]
  );

  const pendingOutgoingTicTacToeInvite = useMemo(
    () =>
      outgoingGameDocs.find(
        (g) =>
          g.status === 'pending' &&
          g.gameType !== 'petbattle' &&
          g.gameType !== 'minichess'
      ) || null,
    [outgoingGameDocs]
  );

  const outgoingMiniChessInvites = useMemo(
    () => outgoingGameDocs.filter((g) => g.gameType === 'minichess'),
    [outgoingGameDocs]
  );

  const pendingOutgoingPetBattleInvite = useMemo(
    () =>
      outgoingGameDocs.find(
        (g) => g.status === 'pending' && g.gameType === 'petbattle'
      ) || null,
    [outgoingGameDocs]
  );

  const playingGame = useMemo(
    () =>
      [...incomingGameDocs, ...outgoingGameDocs].find(
        (g) => g.status === 'playing' && g.gameType !== 'minichess'
      ) || null,
    [incomingGameDocs, outgoingGameDocs]
  );

  const acceptedIncomingMiniChessInvite = useMemo(
    () =>
      incomingGameDocs.find(
        (g) => g.status === 'playing' && g.gameType === 'minichess' && Boolean(g.roomId)
      ) || null,
    [incomingGameDocs]
  );

  const activeTicTacToeForModal = useMemo(() => {
    if (
      playingGame &&
      playingGame.gameType !== 'petbattle' &&
      playingGame.gameType !== 'minichess'
    ) {
      return playingGame;
    }
    if (!pinnedGameId) return null;
    return (
      [...incomingGameDocs, ...outgoingGameDocs].find(
        (g) =>
          g.id === pinnedGameId &&
          g.gameType !== 'petbattle' &&
          g.gameType !== 'minichess' &&
          g.status === 'finished'
      ) || null
    );
  }, [incomingGameDocs, outgoingGameDocs, pinnedGameId, playingGame]);

  const activePetBattleForModal = useMemo(() => {
    if (playingGame && playingGame.gameType === 'petbattle') return playingGame;
    if (!pinnedGameId) return null;
    return (
      [...incomingGameDocs, ...outgoingGameDocs].find(
        (g) =>
          g.id === pinnedGameId &&
          g.gameType === 'petbattle' &&
          g.status === 'finished'
      ) || null
    );
  }, [incomingGameDocs, outgoingGameDocs, pinnedGameId, playingGame]);

  // Auto-open Arena Game or My Pet once a 1v1 invite becomes 'playing'
  useEffect(() => {
    if (!playingGame) return;
    if (lastAutoStartedGameIdRef.current === playingGame.id) return;

    lastAutoStartedGameIdRef.current = playingGame.id;
    setPinnedGameId(playingGame.id);
    if (playingGame.gameType === 'petbattle') {
      handleOpenMyPet();
    } else {
      handleOpenGameHub();
    }
  }, [playingGame, handleOpenGameHub, handleOpenMyPet]);

  // Auto-open SSM Mini Chess Waiting Room for invited friends who accepted an invite
  useEffect(() => {
    if (!acceptedIncomingMiniChessInvite?.roomId) return;
    if (lastAutoStartedMiniChessRef.current === acceptedIncomingMiniChessInvite.id) return;

    lastAutoStartedMiniChessRef.current = acceptedIncomingMiniChessInvite.id;
    setActiveMiniChessRoomId(acceptedIncomingMiniChessInvite.roomId);
    handleOpenGameHub();
  }, [acceptedIncomingMiniChessInvite, handleOpenGameHub]);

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
      // 1. Official AppMint (window.WebToApk) / OneSignal native bridge registration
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

      // 2. Request browser Notification permission for foreground desktop web alerts
      await requestNotificationPermission();
      setPushStatus({ state: 'active', source: 'web' });
    } catch (err) {
      const code = (err as { code?: string })?.code;
      const message = err instanceof Error ? err.message : String(err);
      const errorDetail = code ? `${code}: ${message}` : message;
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
     chatBaselineRef.current?.clear();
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

  // Real-time chat threads listener (updating chat threads state)
  useEffect(() => {
    if (!authReady || !currentUser?.uid) return;

    const uid = currentUser.uid;
    chatsInitializedRef.current = false;
   chatBaselineRef.current?.clear();

    const processChatThreads = (list: ChatThread[]) => {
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
      list.forEach((chat) => {
        const currentUnread = chat.unreadCount?.[uid] ?? 0;
        const currentTs = chat.lastMessageTimestamp?.toMillis?.() ?? 0;
        nextMap.set(chat.id, { unread: currentUnread, lastTs: currentTs });
      });
      chatBaselineRef.current = nextMap;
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
        processChatThreads(list);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, path);
      }
    );

    return unsubscribe;
  }, [authReady, currentUser?.uid]);

  // Top-level global incoming message listener on messages subcollections of user's chats
  useEffect(() => {
    if (!isFirebaseConfigured || !currentUser?.uid || chats.length === 0) return;
    const uid = currentUser.uid;
    const listenerStartedAt = Date.now();
    const notifiedMessageIds = new Set<string>();

    const unsubscribers = chats.map((chat) => {
      const chatId = chat.id;
      const otherUid = chat.participants.find((p) => p !== uid) || '';
      const blockedSet = new Set(currentUserRef.current?.blockedUsers || []);
      if (!otherUid || blockedSet.has(otherUid)) return () => {};

      const msgQuery = query(
        collection(db, 'chats', chatId, 'messages'),
        orderBy('timestamp', 'asc'),
        limitToLast(15)
      );

      let isInitialChatLoad = true;

      return onSnapshot(
        msgQuery,
        (snapshot) => {
          if (isInitialChatLoad) {
            isInitialChatLoad = false;
            return;
          }

          snapshot.docChanges().forEach((change) => {
            // Rule 1: change.type === 'added' strictly (ignoring modified status/read updates)
            if (change.type === 'added') {
              const msgData = change.doc.data() as ChatMessage;
              const msgId = change.doc.id;

              if (notifiedMessageIds.has(msgId)) return;
              notifiedMessageIds.add(msgId);

              // Rule 2: data.senderId !== currentUser.uid (not sent by current user)
              if (msgData.senderId && msgData.senderId !== uid) {
                // Rule 3: Message must be genuinely new after listener first loaded (not old data)
                const msgTime = msgData.timestamp?.toMillis?.() ?? 0;
                if (msgTime >= listenerStartedAt - 2000) {
                  const isChatOpen =
                    activeChatIdRef.current === chatId &&
                    document.visibilityState === 'visible' &&
                    !document.hidden;

                  if (!isChatOpen) {
                    const detail = chat.participantDetails?.[otherUid];
                    const senderName = detail?.displayName || tRef.current.notifNewMessageTitle;
                    const messageBody = msgData.text || tRef.current.notifNewMessageBody;

                    playNotificationSound();

                    // Only show browser Notification on desktop/web (native Android APK receives push from OneSignal)
                    const hasNativeApkBridge =
                      typeof window !== 'undefined' &&
                      Boolean(window.WebToApk || window.AppMint || window.Android);
                    if (!hasNativeApkBridge) {
                      showBrowserNotification(senderName, messageBody, () => {
                        handleOpenChat(chatId);
                      });
                    }
                  }
                }
              }
            }
          });
        },
        (error) => {
          console.warn('Global messages listener error:', error);
        }
      );
    });

    return () => {
      unsubscribers.forEach((unsub) => unsub());
    };
  }, [chats, currentUser?.uid, handleOpenChat]);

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
    if (!effectiveCurrentUser) return [];
    const nowMs = Date.now();
    const blockedSet = new Set(effectiveCurrentUser.blockedUsers || []);
    const contactSet = new Set<string>();
    const contactMeta = new Map<
      string,
      { displayName: string; photoURL?: string | null; avatarColor?: string }
    >();

    effectiveChats.forEach((chat) => {
      const otherUid = chat.participants.find((uid) => uid !== effectiveCurrentUser.uid);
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

      const isSelf = story.uid === effectiveCurrentUser.uid;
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
            ? effectiveCurrentUser.displayName
            : meta?.displayName || story.displayName,
          photoURL: isSelf
            ? effectiveCurrentUser.photoURL ?? null
            : meta?.photoURL ?? story.photoURL ?? null,
          avatarColor: isSelf
            ? effectiveCurrentUser.avatarColor
            : meta?.avatarColor || story.avatarColor || '#008069',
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
      if (a.uid === effectiveCurrentUser.uid) return -1;
      if (b.uid === effectiveCurrentUser.uid) return 1;
      const latestA = a.stories[a.stories.length - 1]?.createdAt?.toMillis?.() ?? 0;
      const latestB = b.stories[b.stories.length - 1]?.createdAt?.toMillis?.() ?? 0;
      return latestB - latestA;
    });

    return result;
  }, [effectiveChats, effectiveCurrentUser, stories]);

  const activeChat = useMemo(
    () => effectiveChats.find((c) => c.id === activeChatId) || null,
    [effectiveChats, activeChatId]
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

  if (!effectiveCurrentUser) {
    return (
      <AuthScreen
        onPendingDisplayName={(name) => {
          pendingDisplayNameRef.current = name;
        }}
        onPendingPasswordHint={(hint) => {
          pendingPasswordHintRef.current = hint;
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
            currentUser={effectiveCurrentUser}
            chats={effectiveChats}
            storyGroups={storyGroups}
            incomingFriendRequests={incomingFriendRequests}
            pendingGameInvitesCount={pendingIncomingTicTacToeInvites.length}
            pendingPetInvitesCount={pendingIncomingPetBattleInvites.length}
            activeChatId={activeChatId}
            onSelectChat={handleOpenChat}
            onOpenProfile={handleOpenProfile}
            onOpenAddContact={handleOpenAddContact}
            onOpenGameHub={handleOpenGameHub}
            onOpenMyPet={handleOpenMyPet}
            onOpenNearby={handleOpenNearby}
            onOpenStoryCreator={handleOpenStoryCreator}
            onOpenStoryViewer={handleOpenStoryViewer}
            onLogout={handleLogout}
          />
        </div>

        {/* Right Chat Window (Completely unmounted on mobile < 768px when no chat is selected) */}
        {(!isMobileViewport || Boolean(activeChat)) && (
          <div className="flex flex-1 min-w-0 h-full">
            <ChatWindow
              currentUser={effectiveCurrentUser}
              activeChat={activeChat}
              incomingFriendRequests={incomingFriendRequests}
              outgoingFriendRequests={outgoingFriendRequests}
              selectInteraction={chatSelectInteraction}
              isChatVisible={
                Boolean(activeChat) &&
                !isProfileOpen &&
                !isAddContactOpen &&
                !isGameHubOpen &&
                !isMyPetOpen &&
                !isNearbyOpen &&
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

      {/* Home Floating Banner for Incoming Game / Pet Battle Invites */}
      {(() => {
        const bannerInvite = pendingIncomingGameInvites.find((inv) =>
          inv.gameType === 'petbattle' ? !isMyPetOpen : !isGameHubOpen
        );
        if (!bannerInvite) return null;
        return (
          <div
            role="alert"
            className="fixed top-3 left-1/2 -translate-x-1/2 z-40 w-[calc(100%-24px)] max-w-md bg-white border border-[#008069]/35 rounded-2xl shadow-xl px-3.5 py-2.5 flex items-center justify-between gap-3"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <Avatar
                name={bannerInvite.fromName}
                color="#008069"
                photoURL={bannerInvite.fromPhotoURL}
                size="sm"
              />
              <p className="text-xs font-semibold text-[#111B21] line-clamp-2 leading-snug">
                {(bannerInvite.gameType === 'petbattle'
                  ? t.inviteBannerPetBattle
                  : bannerInvite.gameType === 'snakesladders'
                    ? t.inviteBannerSnakes
                    : bannerInvite.gameType === 'minichess'
                      ? t.inviteBannerMiniChess
                      : t.inviteBannerTicTacToe
                ).replace('{name}', bannerInvite.fromName)}
              </p>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                disabled={bannerProcessingId === bannerInvite.id}
                onClick={async () => {
                  unlockGameAudio();
                  setBannerProcessingId(bannerInvite.id);
                  try {
                    if (bannerInvite.gameType === 'petbattle') {
                      const myBattlePet = buildBattlePetSnapshot(effectiveCurrentUser?.pet);
                      await acceptPetBattleInvite(bannerInvite.id, myBattlePet);
                    } else if (bannerInvite.gameType === 'minichess' && effectiveCurrentUser) {
                      const roomId = await acceptMiniChessInvite(bannerInvite, effectiveCurrentUser);
                      lastAutoStartedMiniChessRef.current = bannerInvite.id;
                      setActiveMiniChessRoomId(roomId);
                      handleOpenGameHub();
                    } else {
                      await acceptGameInvite(bannerInvite.id);
                    }
                  } catch (err) {
                    console.warn('Accept invite failed:', err);
                  } finally {
                    setBannerProcessingId(null);
                  }
                }}
                className="px-3 py-1.5 rounded-xl bg-[#25D366] hover:bg-[#1FB858] disabled:opacity-60 text-white text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap min-h-[34px]"
              >
                {t.accept}
              </button>
              <button
                type="button"
                disabled={bannerProcessingId === bannerInvite.id}
                onClick={async () => {
                  setBannerProcessingId(bannerInvite.id);
                  try {
                    await declineGameInvite(bannerInvite.id);
                  } finally {
                    setBannerProcessingId(null);
                  }
                }}
                className="px-2.5 py-1.5 rounded-xl border border-[#D1D7DB] bg-white hover:bg-red-50 hover:border-red-200 hover:text-red-600 disabled:opacity-60 text-[#54656F] text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap min-h-[34px]"
              >
                {t.decline}
              </button>
            </div>
          </div>
        );
      })()}

      <ProfileDrawer
        isOpen={isProfileOpen}
        user={effectiveCurrentUser}
        chats={effectiveChats}
        pushStatus={pushStatus}
        onRetryPushSetup={() => void syncDevicePushToken()}
        onClose={handleCloseProfile}
        onProfileUpdated={handleProfileUpdated}
        onAccountDeleted={handleAccountDeleted}
      />

      <AddContactModal
        isOpen={isAddContactOpen}
        currentUser={effectiveCurrentUser}
        incomingFriendRequests={incomingFriendRequests}
        outgoingFriendRequests={outgoingFriendRequests}
        onClose={handleCloseAddContact}
        onChatStarted={handleChatStartedFromModal}
      />

      <GameHubModal
        isOpen={isGameHubOpen}
        currentUser={effectiveCurrentUser}
        incomingGameInvites={pendingIncomingTicTacToeInvites}
        outgoingPendingInvite={pendingOutgoingTicTacToeInvite}
        outgoingMiniChessInvites={outgoingMiniChessInvites}
        activeMiniChessRoomId={activeMiniChessRoomId}
        activeGame={activeTicTacToeForModal}
        onClose={handleCloseGameHub}
        onClearFinishedGame={() => {
          setPinnedGameId(null);
          lastAutoStartedGameIdRef.current = null;
        }}
        onClearMiniChessRoom={() => {
          if (acceptedIncomingMiniChessInvite) {
            void finishGameInvite(acceptedIncomingMiniChessInvite.id).catch(() => {});
          }
          setActiveMiniChessRoomId(null);
          lastAutoStartedMiniChessRef.current = null;
        }}
      />

      <MyPetModal
        isOpen={isMyPetOpen}
        currentUser={effectiveCurrentUser}
        incomingPetInvites={pendingIncomingPetBattleInvites}
        outgoingPendingPetInvite={pendingOutgoingPetBattleInvite}
        activePetBattle={activePetBattleForModal}
        onClose={handleCloseMyPet}
        onClearFinishedPetBattle={() => {
          setPinnedGameId(null);
          lastAutoStartedGameIdRef.current = null;
        }}
      />

      <NearbyUsersModal
        isOpen={isNearbyOpen}
        currentUser={effectiveCurrentUser}
        incomingFriendRequests={incomingFriendRequests}
        outgoingFriendRequests={outgoingFriendRequests}
        onClose={handleCloseNearby}
        onChatStarted={handleChatStartedFromModal}
      />

      <StoryCreatorModal
        isOpen={isStoryCreatorOpen}
        currentUser={effectiveCurrentUser}
        onClose={handleCloseStoryCreator}
      />

      <StoryViewerModal
        groups={storyGroups}
        initialGroupIndex={storyViewerGroupIndex}
        currentUserId={effectiveCurrentUser.uid}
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