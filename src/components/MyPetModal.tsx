import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { doc, onSnapshot } from 'firebase/firestore';
import {
  AlertCircle,
  Check,
  CheckSquare,
  ChevronRight,
  Clock,
  Coins,
  Compass,
  Crown,
  Dumbbell,
  Egg,
  Gift,
  Heart,
  Lock,
  Pencil,
  RefreshCw,
  ShoppingBag,
  Sparkles,
  Square,
  Star,
  Swords,
  Target,
  Trophy,
  Users,
  Utensils,
  Volume2,
  VolumeX,
  X,
  Zap,
} from 'lucide-react';
import { db, isFirebaseConfigured } from '../firebase.js';
import { useTranslation } from '../i18n/LanguageContext';
import type {
  BattlePetSnapshot,
  BattlePetSpecies,
  DailyBossRaid,
  FriendEntry,
  GameInvite,
  PetAccessoryId,
  PetBattleActionType,
  PetBattleLastAction,
  PetSpecies,
  PinDirectoryEntry,
  UserPet,
  UserProfile,
} from '../types/chat';
import {
  acceptPetBattleInvite,
  cancelGameInvite,
  createPetBattleInvite,
  declineGameInvite,
  fetchFriendPetProfiles,
  finishGameInvite,
  rematchPetBattleGame,
  saveUserPet,
  sendPetVisitChatNotification,
  submitPetBattleMove,
} from '../services/ssmService';
import { isContactEffectivelyOnline } from '../utils/presenceUtils';
import {
  DAILY_MISSIONS,
  DAILY_MISSION_BONUS_XP,
  DAILY_MONSTER_LIMIT,
  DAILY_TEAM_BATTLE_LIMIT,
  DAILY_TRAINING_LIMIT,
  EXPEDITION_DURATION_MS,
  PET_ACCESSORY_OPTIONS,
  PET_DECAY_INTERVAL_MS,
  PET_EGG_INCUBATION_MS,
  PET_EGG_PRICE,
  PET_SCENE_OPTIONS,
  PET_SPECIES_OPTIONS,
  TRAINING_COOLDOWN_MS,
  applyPetDecay,
  applyPetXpAndCoins,
  buyPetEgg,
  clampInt,
  createDefaultPet,
  formatCountdownHhMmSs,
  formatCountdownMmSs,
  getEffectiveDailyMonsterCount,
  getEffectiveDailyTeamBattleCount,
  getExpeditionSession,
  getPetEvolutionStage,
  getPetSpeciesMeta,
  getPetTimeOfDayInfo,
  getRequiredXpForLevel,
  getTodayLocalDateStr,
  getWibDateAndHour,
  hatchCompletedEgg,
  isStarterPetSpecies,
  loadSavedPetScene,
  normalizePet,
  savePetScene,
  startEggIncubation,
  switchMainPet,
  type DailyMissionId,
  type PetSceneId,
  type PetTimeOfDayInfo,
} from '../utils/petUtils';
import {
  buildBattlePetSnapshot,
  buildTeamBattleUnits,
  chooseMonsterBotAction,
  createTeamWildMonsters,
  createWildMonster,
  getWildMonsterDisplayName,
  resolveBattleTurn,
  type TeamBattleUnit,
} from '../utils/petBattleUtils';
import {
  playGameTone,
  startBattleBgm,
  stopGameBgm,
  unlockGameAudio,
} from '../utils/ticTacToeUtils';
import {
  BOSS_RAID_MAX_PARTICIPANTS,
  canClaimBossRaidReward,
  formatDurationHhMmSs,
  getBossDisplayName,
  getBossRaidTimeStatus,
} from '../utils/petBossRaidUtils';
import { Avatar } from './Avatar';
import { PetBattleArena } from './PetBattleArena';
import { PetBossRaidArena } from './PetBossRaidArena';
import { PetCentralShopModal } from './PetCentralShopModal';
import { PetRunnerGame } from './PetRunnerGame';
import { PetTeamBattleArena } from './PetTeamBattleArena';
import { PetTimingTraining } from './PetTimingTraining';
import {
  MysteryEggVector,
  PetHabitatBackground,
  PetVectorCharacter,
  WildMonsterVector,
} from './PetVectorArt';

// --- Relaxing Lo-Fi Music Box BGM (Web Audio API, zero external MP3 needed) ---
let cozyBgmCtx: AudioContext | null = null;
let cozyBgmTimer: number | null = null;
let cozyBgmStep = 0;

const COZY_MELODY_HZ = [
  523.25, 659.25, 783.99, 987.77,
  880.0, 659.25, 523.25, 493.88,
  349.23, 440.0, 523.25, 659.25,
  587.33, 493.88, 392.0, 440.0,
];

const COZY_BASS_HZ = [
  130.81, 0, 196.0, 0,
  110.0, 0, 164.81, 0,
  87.31, 0, 130.81, 0,
  98.0, 0, 146.83, 0,
];

function startCozyPetBgm() {
  if (typeof window === 'undefined' || cozyBgmTimer !== null) return;
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    if (!cozyBgmCtx) {
      cozyBgmCtx = new AudioCtx();
    }
    if (cozyBgmCtx.state === 'suspended') {
      void cozyBgmCtx.resume();
    }

    const playStep = () => {
      if (!cozyBgmCtx || cozyBgmCtx.state !== 'running') return;
      const idx = cozyBgmStep % COZY_MELODY_HZ.length;
      cozyBgmStep += 1;
      const now = cozyBgmCtx.currentTime;

      const melFreq = COZY_MELODY_HZ[idx];
      if (melFreq > 0) {
        const osc = cozyBgmCtx.createOscillator();
        const gain = cozyBgmCtx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(melFreq, now);
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.exponentialRampToValueAtTime(0.028, now + 0.03);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.55);
        osc.connect(gain);
        gain.connect(cozyBgmCtx.destination);
        osc.start(now);
        osc.stop(now + 0.58);
      }

      const bassFreq = COZY_BASS_HZ[idx];
      if (bassFreq > 0) {
        const bassOsc = cozyBgmCtx.createOscillator();
        const bassGain = cozyBgmCtx.createGain();
        bassOsc.type = 'triangle';
        bassOsc.frequency.setValueAtTime(bassFreq, now);
        bassGain.gain.setValueAtTime(0.0001, now);
        bassGain.gain.exponentialRampToValueAtTime(0.022, now + 0.05);
        bassGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.85);
        bassOsc.connect(bassGain);
        bassGain.connect(cozyBgmCtx.destination);
        bassOsc.start(now);
        bassOsc.stop(now + 0.9);
      }
    };

    playStep();
    cozyBgmTimer = window.setInterval(playStep, 520);
  } catch {
    // Ignore autoplay restrictions until first user tap
  }
}

function stopCozyPetBgm() {
  if (cozyBgmTimer !== null) {
    window.clearInterval(cozyBgmTimer);
    cozyBgmTimer = null;
  }
}

interface MyPetModalProps {
  isOpen: boolean;
  currentUser: UserProfile;
  incomingPetInvites: GameInvite[];
  outgoingPendingPetInvite: GameInvite | null;
  activePetBattle: GameInvite | null;
  onClose: () => void;
  onClearFinishedPetBattle: () => void;
}

type PetMood = 'idle' | 'cheer' | 'reject';
type PetMainTab = 'care' | 'train_mission' | 'battle' | 'friends';
type ActiveTrainingMiniGame = 'none' | 'runner' | 'timing';

interface SoloPetBattleState {
  playerPet: BattlePetSnapshot;
  monsterPet: BattlePetSnapshot;
  playerHp: number;
  monsterHp: number;
  playerCooldown: number;
  monsterCooldown: number;
  playerDefending: boolean;
  monsterDefending: boolean;
  turn: 'player' | 'bot';
  lastAction: PetBattleLastAction | null;
  lastLog: string;
  winner: 'player' | 'bot' | null;
  seq: number;
}

interface VisitingPetOverlayState {
  friendName: string;
  friendPetName: string;
  friendPetSpecies: PetSpecies;
  friendPetLevel: number;
  friendPetAccessory?: PetAccessoryId | null;
}

export const MyPetModal: React.FC<MyPetModalProps> = ({
  isOpen,
  currentUser,
  incomingPetInvites,
  outgoingPendingPetInvite,
  activePetBattle,
  onClose,
  onClearFinishedPetBattle,
}) => {
  const { t, language } = useTranslation();
  const [petState, setPetState] = useState<UserPet>(() =>
    currentUser.pet ? normalizePet(currentUser.pet) : createDefaultPet()
  );
  const petStateRef = useRef<UserPet>(petState);
  petStateRef.current = petState;

  const [activeTab, setActiveTab] = useState<PetMainTab>('care');
  const [activeTrainingGame, setActiveTrainingGame] = useState<ActiveTrainingMiniGame>('none');
  const [saving, setSaving] = useState(false);
  const [mood, setMood] = useState<PetMood>('idle');
  const [bubbleText, setBubbleText] = useState<string | null>(null);
  const [customizeOpen, setCustomizeOpen] = useState(false);
  const [shopOpen, setShopOpen] = useState(false);
  const [shopInitialCategory, setShopInitialCategory] = useState<'accessories' | 'eggs' | 'more'>('accessories');
  const [hatchedReveal, setHatchedReveal] = useState<{
    id: string;
    name: string;
    species: PetSpecies;
  } | null>(null);
  const [draftName, setDraftName] = useState(petState.name);
  const [draftSpecies, setDraftSpecies] = useState<PetSpecies>(petState.species);
  const [scene, setScene] = useState<PetSceneId>(() => loadSavedPetScene());
  const [timeInfo, setTimeInfo] = useState<PetTimeOfDayInfo>(() =>
    getPetTimeOfDayInfo(new Date(), language)
  );
  const [isSoundEnabled, setIsSoundEnabled] = useState(true);

  const [nowMs, setNowMs] = useState<number>(() => Date.now());

  const [bossRaidViewDate, setBossRaidViewDate] = useState<string | null>(null);
  const [todayBossRaid, setTodayBossRaid] = useState<DailyBossRaid | null>(null);
  const [pendingBossRaid, setPendingBossRaid] = useState<DailyBossRaid | null>(null);

  const [petBattleSoloActive, setPetBattleSoloActive] = useState(false);
  const [soloBattle, setSoloBattle] = useState<SoloPetBattleState | null>(null);
  const soloBattleScoredRef = useRef<boolean>(false);
  const lastMonsterSpeciesRef = useRef<BattlePetSpecies | null>(null);

  const [selectedTeamPetIds, setSelectedTeamPetIds] = useState<string[]>([]);
  const [teamBattleMatch, setTeamBattleMatch] = useState<{
    allies: TeamBattleUnit[];
    enemies: TeamBattleUnit[];
    rewardXp: number;
    rewardCoins: number;
  } | null>(null);

  const [presenceByPin, setPresenceByPin] = useState<Record<string, PinDirectoryEntry>>({});
  const [battleError, setBattleError] = useState<string | null>(null);
  const [invitingUid, setInvitingUid] = useState<string | null>(null);
  const [processingInviteId, setProcessingInviteId] = useState<string | null>(null);
  const [submittingMove, setSubmittingMove] = useState(false);
  const lastMultiBattleWinnerRef = useRef<string | null>(null);

  const [friendPetsByUid, setFriendPetsByUid] = useState<Record<string, UserPet | null>>({});
  const [loadingFriendPets, setLoadingFriendPets] = useState(false);
  const [visitingFriendUid, setVisitingFriendUid] = useState<string | null>(null);
  const [visitOverlay, setVisitOverlay] = useState<VisitingPetOverlayState | null>(null);
  const visitOverlayTimerRef = useRef<number | null>(null);

  const [rewardToast, setRewardToast] = useState<string | null>(null);
  const rewardToastTimerRef = useRef<number | null>(null);

  const reactionTimerRef = useRef<number | null>(null);
  const decayInitializedRef = useRef(false);

  const clearReactionTimer = () => {
    if (reactionTimerRef.current !== null) {
      window.clearTimeout(reactionTimerRef.current);
      reactionTimerRef.current = null;
    }
  };

  const clearRewardToastTimer = () => {
    if (rewardToastTimerRef.current !== null) {
      window.clearTimeout(rewardToastTimerRef.current);
      rewardToastTimerRef.current = null;
    }
  };

  const clearVisitOverlayTimer = () => {
    if (visitOverlayTimerRef.current !== null) {
      window.clearTimeout(visitOverlayTimerRef.current);
      visitOverlayTimerRef.current = null;
    }
  };

  const showToast = useCallback((message: string, durationMs = 3200) => {
    clearRewardToastTimer();
    setRewardToast(message);
    rewardToastTimerRef.current = window.setTimeout(() => {
      setRewardToast(null);
      rewardToastTimerRef.current = null;
    }, durationMs);
  }, []);

  const triggerReaction = (nextMood: Exclude<PetMood, 'idle'>, text: string) => {
    clearReactionTimer();
    setMood(nextMood);
    setBubbleText(text);
    reactionTimerRef.current = window.setTimeout(() => {
      setMood('idle');
      setBubbleText(null);
      reactionTimerRef.current = null;
    }, 2200);
  };

  const commitPetUpdate = useCallback(
    (updater: (prev: UserPet, now: number) => UserPet) => {
      const prev = petStateRef.current;
      const nextNow = Math.max(Date.now(), prev.lastUpdated + 1);
      const nextPet = normalizePet(updater(prev, nextNow), nextNow);
      petStateRef.current = nextPet;
      setPetState(nextPet);
      setSaving(true);
      void saveUserPet(currentUser.uid, nextPet).finally(() => {
        setSaving(false);
      });
      return nextPet;
    },
    [currentUser.uid]
  );

  const getLatestNormalizedPet = useCallback(
    (now: number = Date.now()): UserPet => {
      const fromUser = currentUser.pet ? normalizePet(currentUser.pet, now) : null;
      const current = normalizePet(petStateRef.current, now);
      const base =
        fromUser && fromUser.lastUpdated > current.lastUpdated ? fromUser : current;
      return applyPetDecay(base, now).pet;
    },
    [currentUser.pet]
  );

  const getLatestPetSnapshot = (): BattlePetSnapshot => {
    return buildBattlePetSnapshot(getLatestNormalizedPet());
  };

  const awardPetAfterBattle = useCallback(
    (params: {
      didWin: boolean;
      xpGain: number;
      coinsGain: number;
      isSoloMonster?: boolean;
    }) => {
      const { didWin, xpGain, coinsGain, isSoloMonster = false } = params;
      const nextNow = Math.max(Date.now(), petStateRef.current.lastUpdated + 1);
      const latestBase = getLatestNormalizedPet(nextNow);
      const hadCritBuff = (latestBase.critBuff ?? 0) > 0;

      let nextPet: UserPet = {
        ...latestBase,
        critBuff: 0,
      };

      if (didWin) {
        const res = applyPetXpAndCoins(nextPet, xpGain, coinsGain, nextNow);
        nextPet = {
          ...res.pet,
          missionMonsterWinCount: isSoloMonster
            ? (res.pet.missionMonsterWinCount ?? 0) + 1
            : res.pet.missionMonsterWinCount,
        };
        const normalized = normalizePet(nextPet, nextNow);
        petStateRef.current = normalized;
        setPetState(normalized);
        void saveUserPet(currentUser.uid, normalized);

        showToast(
          res.leveledUp
            ? t.petBattleRewardLevelUpToast
                .replace('{xp}', String(xpGain))
                .replace('{coins}', String(coinsGain))
                .replace('{name}', normalized.name)
                .replace('{level}', String(normalized.level))
            : t.petBattleRewardToast
                .replace('{xp}', String(xpGain))
                .replace('{coins}', String(coinsGain))
                .replace('{name}', normalized.name)
        );
      } else if (hadCritBuff) {
        const normalized = normalizePet({ ...nextPet, lastUpdated: nextNow }, nextNow);
        petStateRef.current = normalized;
        setPetState(normalized);
        void saveUserPet(currentUser.uid, normalized);
      }
    },
    [currentUser.uid, getLatestNormalizedPet, showToast, t]
  );

  const friendPinsKey = useMemo(() => {
    const pins = (currentUser.friends || [])
      .map((f) => f.pin)
      .filter(Boolean);
    return Array.from(new Set(pins)).sort().join(',');
  }, [currentUser.friends]);

  const friendUidsKey = useMemo(() => {
    const uids = (currentUser.friends || []).map((f) => f.uid).filter(Boolean);
    return Array.from(new Set(uids)).sort().join(',');
  }, [currentUser.friends]);

  const bossRaidTimeStatus = useMemo(() => getBossRaidTimeStatus(nowMs), [nowMs]);
  const todayBossDateStr = bossRaidTimeStatus.dateStr;

  useEffect(() => {
    if (!isOpen) return;
    setNowMs(Date.now());
    const id = window.setInterval(() => {
      setNowMs(Date.now());
    }, 1000);
    return () => window.clearInterval(id);
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen || !isFirebaseConfigured || !todayBossDateStr) {
      setTodayBossRaid(null);
      return;
    }

    const unsub = onSnapshot(
      doc(db, 'bossRaids', todayBossDateStr),
      (snap) => {
        if (!snap.exists()) {
          setTodayBossRaid(null);
          return;
        }
        setTodayBossRaid(snap.data() as DailyBossRaid);
      },
      () => {}
    );
    return unsub;
  }, [isOpen, todayBossDateStr]);

  useEffect(() => {
    const prevDate = petState.bossRaidDate;
    if (!isOpen || !isFirebaseConfigured || !prevDate || prevDate === todayBossDateStr) {
      setPendingBossRaid(null);
      return;
    }

    const unsub = onSnapshot(
      doc(db, 'bossRaids', prevDate),
      (snap) => {
        if (!snap.exists()) {
          setPendingBossRaid(null);
          return;
        }
        setPendingBossRaid(snap.data() as DailyBossRaid);
      },
      () => {}
    );
    return unsub;
  }, [isOpen, petState.bossRaidDate, todayBossDateStr]);

  useEffect(() => {
    if (!isOpen || activeTab !== 'battle' || !isFirebaseConfigured || !friendPinsKey) {
      setPresenceByPin({});
      return;
    }

    const pins = friendPinsKey.split(',').filter(Boolean);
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
  }, [isOpen, activeTab, friendPinsKey]);

  const loadFriendPets = useCallback(async () => {
    const uids = friendUidsKey ? friendUidsKey.split(',').filter(Boolean) : [];
    if (uids.length === 0 || !isFirebaseConfigured) {
      setFriendPetsByUid({});
      return;
    }
    setLoadingFriendPets(true);
    try {
      const map = await fetchFriendPetProfiles(uids);
      setFriendPetsByUid(map);
    } finally {
      setLoadingFriendPets(false);
    }
  }, [friendUidsKey]);

  useEffect(() => {
    if (!isOpen || activeTab !== 'friends') return;
    void loadFriendPets();
  }, [isOpen, activeTab, loadFriendPets]);

  const sortedFriendsWithPresence = useMemo(() => {
    const list = (currentUser.friends || []).map((friend) => {
      const entry = friend.pin ? presenceByPin[friend.pin] : undefined;
      const isOnline = isContactEffectivelyOnline(
        entry?.isOnline,
        entry?.lastSeen,
        nowMs
      );
      return { friend, isOnline };
    });

    list.sort((a, b) => {
      if (a.isOnline === b.isOnline) {
        return a.friend.displayName.localeCompare(b.friend.displayName);
      }
      return a.isOnline ? -1 : 1;
    });

    return list;
  }, [currentUser.friends, presenceByPin, nowMs]);

  const onlineFriendsCount = useMemo(
    () => sortedFriendsWithPresence.filter((item) => item.isOnline).length,
    [sortedFriendsWithPresence]
  );

  useEffect(() => {
    if (!isOpen) {
      decayInitializedRef.current = false;
      clearReactionTimer();
      clearRewardToastTimer();
      clearVisitOverlayTimer();
      setMood('idle');
      setBubbleText(null);
      setCustomizeOpen(false);
      setShopOpen(false);
      setHatchedReveal(null);
      setRewardToast(null);
      setVisitOverlay(null);
      setBattleError(null);
      setBossRaidViewDate(null);
      setPetBattleSoloActive(false);
      setSoloBattle(null);
      setTeamBattleMatch(null);
      setActiveTrainingGame('none');
      setActiveTab('care');
      stopGameBgm();
      stopCozyPetBgm();
      return;
    }
    if (decayInitializedRef.current) return;
    decayInitializedRef.current = true;

    const now = Date.now();
    const hasExisting = Boolean(currentUser.pet);
    const todayStr = getTodayLocalDateStr(new Date(now));
    const rawDateChanged =
      Boolean(currentUser.pet?.dailyMonsterDate && currentUser.pet.dailyMonsterDate !== todayStr) ||
      Boolean(currentUser.pet?.teamBattleDate && currentUser.pet.teamBattleDate !== todayStr) ||
      Boolean(currentUser.pet?.missionDate && currentUser.pet.missionDate !== todayStr) ||
      Boolean(currentUser.pet?.trainingDate && currentUser.pet.trainingDate !== todayStr) ||
      Boolean(currentUser.pet?.visitedFriendsDate && currentUser.pet.visitedFriendsDate !== todayStr);
    const basePet = currentUser.pet
      ? normalizePet(currentUser.pet, now)
      : createDefaultPet(now, { randomStarter: true });
    const decayed = applyPetDecay(basePet, now);

    petStateRef.current = decayed.pet;
    setPetState(decayed.pet);

    if (!hasExisting || decayed.changed || rawDateChanged) {
      void saveUserPet(currentUser.uid, decayed.pet);
    }
  }, [isOpen, currentUser.uid, currentUser.pet]);

  useEffect(() => {
    const pets = petState.pets ?? [];
    if (pets.length === 0) return;
    setSelectedTeamPetIds((prev) => {
      const validIds = prev.filter((id) => pets.some((p) => p.id === id));
      if (validIds.length >= Math.min(2, pets.length)) {
        return validIds.slice(0, 3);
      }
      const ordered = [
        ...(petState.activePetId ? [petState.activePetId] : []),
        ...pets.map((p) => p.id),
      ];
      return Array.from(new Set(ordered)).slice(0, 3);
    });
  }, [petState.pets, petState.activePetId]);

  useEffect(() => {
    if (!isOpen) return;
    const intervalId = window.setInterval(() => {
      const now = Date.now();
      const prev = petStateRef.current;
      if (now - prev.lastUpdated < 175_000) return;

      const effectiveNow = Math.max(now, prev.lastUpdated + PET_DECAY_INTERVAL_MS);
      const decayed = applyPetDecay(prev, effectiveNow);
      if (!decayed.changed) return;

      const syncedPet = normalizePet(
        {
          ...decayed.pet,
          lastUpdated: now,
        },
        now
      );
      petStateRef.current = syncedPet;
      setPetState(syncedPet);
      void saveUserPet(currentUser.uid, syncedPet);
    }, PET_DECAY_INTERVAL_MS);

    return () => {
      window.clearInterval(intervalId);
    };
  }, [isOpen, currentUser.uid]);

  useEffect(() => {
    if (!isOpen) return;
    setTimeInfo(getPetTimeOfDayInfo(new Date(), language));
    setScene(loadSavedPetScene());
    const id = window.setInterval(() => {
      setTimeInfo(getPetTimeOfDayInfo(new Date(), language));
    }, 60_000);
    return () => window.clearInterval(id);
  }, [isOpen, language]);

  useEffect(() => {
    if (!isOpen || !currentUser.pet) return;
    const incoming = normalizePet(currentUser.pet);
    if (incoming.lastUpdated > petStateRef.current.lastUpdated) {
      petStateRef.current = incoming;
      setPetState(incoming);
    }
  }, [isOpen, currentUser.pet]);

  useEffect(() => {
    if (customizeOpen) {
      setDraftName(petState.name);
      setDraftSpecies(petState.species);
    }
  }, [customizeOpen, petState.name, petState.species]);

  useEffect(() => {
    if (activePetBattle) {
      setBossRaidViewDate(null);
      setPetBattleSoloActive(false);
      setSoloBattle(null);
      setTeamBattleMatch(null);
      setActiveTrainingGame('none');
      setCustomizeOpen(false);
      setShopOpen(false);
      setBattleError(null);
      setActiveTab('battle');
    }
  }, [activePetBattle]);

  const isInBossRaidBattle =
    Boolean(bossRaidViewDate) &&
    bossRaidViewDate === todayBossDateStr &&
    bossRaidTimeStatus.isOpen &&
    todayBossRaid?.status !== 'cleared';

  const isInPetBattleArena =
    isOpen &&
    ((petBattleSoloActive && !activePetBattle) ||
      Boolean(teamBattleMatch) ||
      isInBossRaidBattle ||
      Boolean(activePetBattle && activePetBattle.status !== 'finished'));

  useEffect(() => {
    if (!isOpen || !isSoundEnabled || document.visibilityState !== 'visible') {
      stopGameBgm();
      stopCozyPetBgm();
    } else if (isInPetBattleArena) {
      stopCozyPetBgm();
      startBattleBgm();
    } else {
      stopGameBgm();
      startCozyPetBgm();
    }

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'hidden') {
        stopGameBgm();
        stopCozyPetBgm();
      } else if (isOpen && isSoundEnabled) {
        unlockGameAudio();
        if (isInPetBattleArena) {
          stopCozyPetBgm();
          startBattleBgm();
        } else {
          stopGameBgm();
          startCozyPetBgm();
        }
      }
    };

    const handleFirstGesture = () => {
      if (isOpen && isSoundEnabled && document.visibilityState === 'visible') {
        unlockGameAudio();
        if (!isInPetBattleArena) {
          startCozyPetBgm();
        }
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('pointerdown', handleFirstGesture, { once: true });
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('pointerdown', handleFirstGesture);
    };
  }, [isOpen, isInPetBattleArena, isSoundEnabled]);

  useEffect(() => {
    if (!isOpen || !petBattleSoloActive || activePetBattle || !soloBattle) return;
    if (soloBattle.turn !== 'bot' || soloBattle.winner !== null) return;

    const timerId = window.setTimeout(() => {
      setSoloBattle((prev) => {
        if (!prev || prev.turn !== 'bot' || prev.winner !== null) return prev;
        const botAction = chooseMonsterBotAction({
          botHp: prev.monsterHp,
          botMaxHp: prev.monsterPet.maxHp,
          botCooldown: prev.monsterCooldown,
          playerCooldown: prev.playerCooldown,
        });
        const nextSeq = prev.seq + 1;
        const res = resolveBattleTurn({
          attacker: prev.monsterPet,
          defender: prev.playerPet,
          attackerHp: prev.monsterHp,
          defenderHp: prev.playerHp,
          attackerCooldown: prev.monsterCooldown,
          defenderDefending: prev.playerDefending,
          action: botAction,
          actorUid: 'wild_monster',
          actorSide: 'right',
          seq: nextSeq,
          lang: language,
        });

        return {
          ...prev,
          monsterHp: res.nextAttackerHp,
          playerHp: res.nextDefenderHp,
          monsterCooldown: res.nextAttackerCooldown,
          monsterDefending: res.nextAttackerDefending,
          playerDefending: res.nextDefenderDefending,
          lastAction: res.lastAction,
          lastLog: res.logText,
          seq: nextSeq,
          winner: res.attackerWon ? 'bot' : null,
          turn: res.attackerWon ? 'bot' : 'player',
        };
      });
    }, 750);

    return () => window.clearTimeout(timerId);
  }, [isOpen, petBattleSoloActive, activePetBattle, soloBattle, language]);

  useEffect(() => {
    if (!petBattleSoloActive || !soloBattle?.winner) {
      soloBattleScoredRef.current = false;
      return;
    }
    if (soloBattleScoredRef.current) return;
    soloBattleScoredRef.current = true;

    const didWin = soloBattle.winner === 'player';
    const timerId = window.setTimeout(() => {
      if (isSoundEnabled) {
        playGameTone(didWin ? 'win' : 'lose');
      }
      awardPetAfterBattle({
        didWin,
        xpGain: 15,
        coinsGain: 15,
        isSoloMonster: true,
      });
    }, 420);

    return () => window.clearTimeout(timerId);
  }, [petBattleSoloActive, soloBattle?.winner, isSoundEnabled, awardPetAfterBattle]);

  useEffect(() => {
    if (!activePetBattle || !activePetBattle.winner) {
      lastMultiBattleWinnerRef.current = null;
      return;
    }

    const sig = `${activePetBattle.id}:${activePetBattle.winner}`;
    if (lastMultiBattleWinnerRef.current === sig) return;
    lastMultiBattleWinnerRef.current = sig;

    const didWin = activePetBattle.winner === currentUser.uid;
    const timerId = window.setTimeout(() => {
      if (isSoundEnabled) {
        playGameTone(didWin ? 'win' : 'lose');
      }
      awardPetAfterBattle({
        didWin,
        xpGain: 30,
        coinsGain: 25,
        isSoloMonster: false,
      });
    }, 420);

    return () => window.clearTimeout(timerId);
  }, [activePetBattle, currentUser.uid, isSoundEnabled, awardPetAfterBattle]);

  useEffect(() => {
    return () => {
      clearReactionTimer();
      clearRewardToastTimer();
      clearVisitOverlayTimer();
      stopGameBgm();
      stopCozyPetBgm();
    };
  }, []);

  if (!isOpen) return null;

  const stage = getPetEvolutionStage(petState.species, petState.level, language);
  const requiredXp = getRequiredXpForLevel(petState.level);
  const xpPercent = Math.min(100, Math.max(0, Math.round((petState.xp / requiredXp) * 100)));
  const isSad = petState.hunger < 30 || petState.happiness < 30;
  const isCheering = mood === 'cheer';
  const isRejecting = mood === 'reject';

  const isHungerFull = petState.hunger >= 100;
  const isHappinessFull = petState.happiness >= 100;
  const feedBlockedByCoins = petState.coins < 10 || saving;
  const playBlockedByCoins = petState.coins < 5 || saving;

  const ownedAccessoriesSet = new Set<PetAccessoryId>(petState.ownedAccessories ?? []);
  const equippedAccessory = petState.equippedAccessory ?? null;
  const petRoster = petState.pets ?? [];
  const ownedEggs = petState.ownedEggs ?? 0;
  const isEggIncubating =
    typeof petState.incubatingEggEndsAt === 'number' && petState.incubatingEggEndsAt > 0;
  const eggIncubationRemainingMs = isEggIncubating
    ? Math.max(0, (petState.incubatingEggEndsAt ?? 0) - nowMs)
    : 0;
  const isEggReadyToHatch = isEggIncubating && eggIncubationRemainingMs <= 0;
  const eggIncubationProgressPct = isEggIncubating
    ? Math.min(
        100,
        Math.max(
          0,
          Math.round(
            ((PET_EGG_INCUBATION_MS - eggIncubationRemainingMs) / PET_EGG_INCUBATION_MS) *
              100
          )
        )
      )
    : 0;
  const hasMultiplePets = petRoster.length >= 2;
  const activePetCompanion =
    petRoster.find((p) => p.id === petState.activePetId) ?? petRoster[0] ?? null;
  const canChangeCustomizeSpecies =
    activePetCompanion?.obtainedFrom !== 'egg' && isStarterPetSpecies(petState.species);

  const usedDailyMonster = getEffectiveDailyMonsterCount(petState);
  const remainingDailyMonster = Math.max(0, DAILY_MONSTER_LIMIT - usedDailyMonster);
  const usedDailyTeamBattle = getEffectiveDailyTeamBattleCount(petState);
  const remainingDailyTeamBattle = Math.max(
    0,
    DAILY_TEAM_BATTLE_LIMIT - usedDailyTeamBattle
  );

  const wibInfo = getWibDateAndHour(nowMs);
  const wibSession = getExpeditionSession(wibInfo.hour);
  const hasUnclaimedExpedition =
    typeof petState.expeditionEnd === 'number' &&
    petState.expeditionEnd > 0 &&
    petState.expeditionClaimed === false;
  const isExpeditionRunning =
    hasUnclaimedExpedition && (petState.expeditionEnd ?? 0) > nowMs;
  const isExpeditionReadyToClaim =
    hasUnclaimedExpedition && (petState.expeditionEnd ?? 0) <= nowMs;
  const expeditionRemainingMs = isExpeditionRunning
    ? Math.max(0, (petState.expeditionEnd ?? 0) - nowMs)
    : 0;
  const expeditionMorningUsed =
    petState.expeditionDate === wibInfo.dateStr && Boolean(petState.expeditionMorningUsed);
  const expeditionAfternoonUsed =
    petState.expeditionDate === wibInfo.dateStr && Boolean(petState.expeditionAfternoonUsed);
  const expeditionUsedCount =
    (expeditionMorningUsed ? 1 : 0) + (expeditionAfternoonUsed ? 1 : 0);
  const canStartCurrentSession =
    !hasUnclaimedExpedition &&
    ((wibSession === 'morning' && !expeditionMorningUsed) ||
      (wibSession === 'afternoon' && !expeditionAfternoonUsed));

  const runnerUsed = petState.runnerCount ?? 0;
  const runnerRemaining = Math.max(0, DAILY_TRAINING_LIMIT - runnerUsed);
  const runnerCooldownMs = Math.max(0, (petState.runnerCooldownUntil ?? 0) - nowMs);
  const timingUsed = petState.timingCount ?? 0;
  const timingRemaining = Math.max(0, DAILY_TRAINING_LIMIT - timingUsed);
  const timingCooldownMs = Math.max(0, (petState.timingCooldownUntil ?? 0) - nowMs);

  const getMissionProgress = (id: DailyMissionId): number => {
    if (id === 'feed') return petState.missionFeedCount ?? 0;
    if (id === 'play') return petState.missionPlayCount ?? 0;
    if (id === 'train') return petState.missionTrainCount ?? 0;
    return petState.missionMonsterWinCount ?? 0;
  };
  const claimedSet = new Set(petState.missionClaimed ?? []);
  const allFourMissionsClaimed = DAILY_MISSIONS.every((m) => claimedSet.has(m.id));
  const bonusMissionClaimed = claimedSet.has('bonus');
  const hasReadyMissionToClaim =
    DAILY_MISSIONS.some((m) => getMissionProgress(m.id) >= m.target && !claimedSet.has(m.id)) ||
    (allFourMissionsClaimed && !bonusMissionClaimed);

  const handleFeed = () => {
    if (petStateRef.current.hunger >= 100) {
      triggerReaction('reject', t.petHungryFullBubble);
      return;
    }
    if (petStateRef.current.coins < 10 || saving) return;

    unlockGameAudio();
    if (isSoundEnabled) playGameTone('match');
    commitPetUpdate((prev, now) => {
      const fed: UserPet = {
        ...prev,
        hunger: clampInt(prev.hunger + 25, 0, 100),
        missionFeedCount: (prev.missionFeedCount ?? 0) + 1,
      };
      return applyPetXpAndCoins(fed, 5, -10, now).pet;
    });
    triggerReaction('cheer', t.petFedBubble);
  };

  const handlePlay = () => {
    if (petStateRef.current.happiness >= 100) {
      triggerReaction('reject', t.petHappyFullBubble);
      return;
    }
    if (petStateRef.current.coins < 5 || saving) return;

    unlockGameAudio();
    if (isSoundEnabled) playGameTone('match');
    commitPetUpdate((prev, now) => {
      const played: UserPet = {
        ...prev,
        happiness: clampInt(prev.happiness + 20, 0, 100),
        missionPlayCount: (prev.missionPlayCount ?? 0) + 1,
      };
      return applyPetXpAndCoins(played, 5, -5, now).pet;
    });
    triggerReaction('cheer', t.petPlayedBubble);
  };

  const handleBuyOrToggleAccessory = (accessoryId: PetAccessoryId) => {
    const item = PET_ACCESSORY_OPTIONS.find((opt) => opt.id === accessoryId);
    if (!item || saving) return;
    const itemName = language === 'en' ? item.nameEn : item.name;

    const currentPet = petStateRef.current;
    const alreadyOwned = (currentPet.ownedAccessories ?? []).includes(accessoryId);

    unlockGameAudio();

    if (alreadyOwned) {
      const isEquipped = currentPet.equippedAccessory === accessoryId;
      if (isSoundEnabled) playGameTone('move');
      commitPetUpdate((prev, now) => ({
        ...prev,
        equippedAccessory: isEquipped ? null : accessoryId,
        lastUpdated: now,
      }));
      triggerReaction(
        'cheer',
        isEquipped
          ? t.petShopUnequippedBubble.replace('{item}', itemName)
          : t.petShopEquippedBubble.replace('{item}', itemName).replace('{emoji}', item.emoji)
      );
      return;
    }

    if (currentPet.coins < item.price) {
      showToast(t.petShopNotEnoughCoins.replace('{price}', String(item.price)));
      return;
    }

    if (isSoundEnabled) playGameTone('claim');
    commitPetUpdate((prev, now) => ({
      ...prev,
      coins: Math.max(0, prev.coins - item.price),
      ownedAccessories: Array.from(new Set([...(prev.ownedAccessories ?? []), accessoryId])),
      equippedAccessory: accessoryId,
      lastUpdated: now,
    }));
    triggerReaction(
      'cheer',
      t.petShopBoughtBubble.replace('{item}', itemName).replace('{emoji}', item.emoji)
    );
    showToast(
      t.petShopBoughtToast.replace('{item}', itemName).replace('{price}', String(item.price))
    );
  };

  const handleBuyEgg = () => {
    if (saving) return;
    if (petStateRef.current.coins < PET_EGG_PRICE) {
      showToast(t.petShopNotEnoughCoins.replace('{price}', String(PET_EGG_PRICE)));
      return;
    }

    unlockGameAudio();
    if (isSoundEnabled) playGameTone('claim');

    const wasIncubating =
      typeof petStateRef.current.incubatingEggEndsAt === 'number' &&
      petStateRef.current.incubatingEggEndsAt > 0;

    commitPetUpdate((prev, now) => buyPetEgg(prev, now).pet);
    showToast(
      wasIncubating ? t.petShopEggBoughtBagToast : t.petShopEggBoughtIncubatingToast
    );
  };

  const handleStartIncubation = () => {
    if (saving) return;
    const prev = petStateRef.current;
    if ((prev.ownedEggs ?? 0) <= 0 || prev.incubatingEggEndsAt) return;
    unlockGameAudio();
    if (isSoundEnabled) playGameTone('move');
    commitPetUpdate((cur, now) => startEggIncubation(cur, now).pet);
  };

  const handleHatchEgg = () => {
    if (saving) return;
    const nowCheck = Date.now();
    const cur = petStateRef.current;
    if (!cur.incubatingEggEndsAt || nowCheck < cur.incubatingEggEndsAt) return;

    unlockGameAudio();
    if (isSoundEnabled) playGameTone('win');

    let newborn: { id: string; name: string; species: PetSpecies } | null = null;
    commitPetUpdate((prev, now) => {
      const res = hatchCompletedEgg(prev, now);
      if (res.ok && res.hatchedPet) {
        newborn = {
          id: res.hatchedPet.id,
          name: res.hatchedPet.name,
          species: res.hatchedPet.species,
        };
      }
      return res.pet;
    });

    if (newborn) {
      const nb = newborn as { id: string; name: string; species: PetSpecies };
      const meta = getPetSpeciesMeta(nb.species);
      const spLabel = language === 'en' ? meta.labelEn : meta.label;
      setHatchedReveal(nb);
      triggerReaction('cheer', `🐣 ${nb.name}!`);
      showToast(
        t.petHatchedToast
          .replace('{name}', nb.name)
          .replace('{species}', spLabel),
        4500
      );
    }
  };

  const handleSwitchMainPet = (targetPetId: string) => {
    if (saving) return;
    const prev = petStateRef.current;
    if ((prev.pets?.length ?? 1) < 2 || prev.activePetId === targetPetId) return;

    unlockGameAudio();
    if (isSoundEnabled) playGameTone('move');

    let switchedName = '';
    const updated = commitPetUpdate((cur, now) => {
      const res = switchMainPet(cur, targetPetId, now);
      if (res.switchedTo) {
        switchedName = res.switchedTo.name;
      }
      return res.pet;
    });

    setDraftName(updated.name);
    setDraftSpecies(updated.species);
    triggerReaction('cheer', `★ ${switchedName || updated.name}`);
    showToast(t.petSwitchedMainToast.replace('{name}', switchedName || updated.name));
  };

  const handleStartExpedition = () => {
    const now = Date.now();
    const wib = getWibDateAndHour(now);
    const session = getExpeditionSession(wib.hour);
    if (session === 'closed') return;

    unlockGameAudio();
    if (isSoundEnabled) playGameTone('move');
    commitPetUpdate((prev, commitNow) => {
      const morningDone =
        prev.expeditionDate === wib.dateStr && Boolean(prev.expeditionMorningUsed);
      const afternoonDone =
        prev.expeditionDate === wib.dateStr && Boolean(prev.expeditionAfternoonUsed);
      return {
        ...prev,
        expeditionDate: wib.dateStr,
        expeditionMorningUsed: session === 'morning' ? true : morningDone,
        expeditionAfternoonUsed: session === 'afternoon' ? true : afternoonDone,
        expeditionEnd: commitNow + EXPEDITION_DURATION_MS,
        expeditionClaimed: false,
      };
    });
    triggerReaction('cheer', t.petExpStartedBubble);
  };

  const handleClaimExpedition = () => {
    if (!isExpeditionReadyToClaim) return;
    unlockGameAudio();
    if (isSoundEnabled) playGameTone('claim');

    let leveledUp = false;
    const updated = commitPetUpdate((prev, now) => {
      const res = applyPetXpAndCoins(
        {
          ...prev,
          expeditionEnd: null,
          expeditionClaimed: true,
        },
        25,
        15,
        now
      );
      leveledUp = res.leveledUp;
      return res.pet;
    });

    triggerReaction('cheer', t.petExpReturnedBubble);
    showToast(
      leveledUp
        ? t.petExpClaimLevelUpToast
            .replace('{name}', updated.name)
            .replace('{level}', String(updated.level))
        : t.petExpClaimToast
    );
  };

  const handleRunnerSuccess = () => {
    let leveledUp = false;
    const updated = commitPetUpdate((prev, now) => {
      const res = applyPetXpAndCoins(prev, 10, 5, now);
      leveledUp = res.leveledUp;
      return {
        ...res.pet,
        runnerCount: Math.min(DAILY_TRAINING_LIMIT, (prev.runnerCount ?? 0) + 1),
        runnerCooldownUntil: now + TRAINING_COOLDOWN_MS,
        missionTrainCount: (prev.missionTrainCount ?? 0) + 1,
      };
    });
    showToast(
      leveledUp
        ? t.petRunnerLevelUpToast
            .replace('{name}', updated.name)
            .replace('{level}', String(updated.level))
        : t.petRunnerDoneToast
    );
  };

  const handleTimingSuccess = () => {
    let leveledUp = false;
    const updated = commitPetUpdate((prev, now) => {
      const res = applyPetXpAndCoins(prev, 10, 0, now);
      leveledUp = res.leveledUp;
      return {
        ...res.pet,
        critBuff: 5,
        timingCount: Math.min(DAILY_TRAINING_LIMIT, (prev.timingCount ?? 0) + 1),
        timingCooldownUntil: now + TRAINING_COOLDOWN_MS,
        missionTrainCount: (prev.missionTrainCount ?? 0) + 1,
      };
    });
    showToast(
      leveledUp
        ? t.petTimingLevelUpToast
            .replace('{name}', updated.name)
            .replace('{level}', String(updated.level))
        : t.petTimingDoneToast
    );
  };

  const handleClaimMission = (missionId: DailyMissionId) => {
    const def = DAILY_MISSIONS.find((m) => m.id === missionId);
    if (!def) return;
    if (getMissionProgress(missionId) < def.target || claimedSet.has(missionId)) return;

    unlockGameAudio();
    if (isSoundEnabled) playGameTone('claim');
    let leveledUp = false;
    const updated = commitPetUpdate((prev, now) => {
      const nextClaimed = Array.from(new Set([...(prev.missionClaimed ?? []), missionId]));
      const res = applyPetXpAndCoins(
        { ...prev, missionClaimed: nextClaimed },
        def.xpReward,
        def.coinReward,
        now
      );
      leveledUp = res.leveledUp;
      return res.pet;
    });
    showToast(
      leveledUp
        ? t.petMissionClaimedLevelUpToast
            .replace('{xp}', String(def.xpReward))
            .replace('{coins}', String(def.coinReward))
            .replace('{level}', String(updated.level))
        : t.petMissionClaimedToast
            .replace('{xp}', String(def.xpReward))
            .replace('{coins}', String(def.coinReward))
    );
  };

  const handleClaimBonusMission = () => {
    if (!allFourMissionsClaimed || bonusMissionClaimed) return;
    unlockGameAudio();
    if (isSoundEnabled) playGameTone('win');

    let leveledUp = false;
    const updated = commitPetUpdate((prev, now) => {
      const nextClaimed = Array.from(new Set([...(prev.missionClaimed ?? []), 'bonus']));
      const res = applyPetXpAndCoins(
        { ...prev, missionClaimed: nextClaimed },
        DAILY_MISSION_BONUS_XP,
        0,
        now
      );
      leveledUp = res.leveledUp;
      return res.pet;
    });
    showToast(
      leveledUp
        ? t.petBonusClaimedLevelUpToast
            .replace('{name}', updated.name)
            .replace('{level}', String(updated.level))
        : t.petBonusClaimedToast
    );
  };

  const handleVisitFriendPet = async (friend: FriendEntry, friendPet: UserPet | null) => {
    if (!friendPet) {
      showToast(t.petNoPetToast);
      return;
    }

    const todayStr = getTodayLocalDateStr(new Date());
    const alreadyVisited =
      petStateRef.current.visitedFriendsDate === todayStr &&
      (petStateRef.current.visitedFriendsToday ?? []).includes(friend.uid);
    if (alreadyVisited || visitingFriendUid) return;

    unlockGameAudio();
    if (isSoundEnabled) playGameTone('match');

    setVisitingFriendUid(friend.uid);
    clearVisitOverlayTimer();
    setVisitOverlay({
      friendName: friend.displayName,
      friendPetName: friendPet.name,
      friendPetSpecies: friendPet.species,
      friendPetLevel: friendPet.level,
      friendPetAccessory: friendPet.equippedAccessory ?? null,
    });
    visitOverlayTimerRef.current = window.setTimeout(() => {
      setVisitOverlay(null);
      visitOverlayTimerRef.current = null;
    }, 2600);

    let leveledUp = false;
    const updated = commitPetUpdate((prev, now) => {
      const curTodayStr = getTodayLocalDateStr(new Date(now));
      const prevVisited =
        prev.visitedFriendsDate === curTodayStr ? (prev.visitedFriendsToday ?? []) : [];
      const nextVisited = Array.from(new Set([...prevVisited, friend.uid]));
      const res = applyPetXpAndCoins(
        {
          ...prev,
          visitedFriendsDate: curTodayStr,
          visitedFriendsToday: nextVisited,
        },
        10,
        0,
        now
      );
      leveledUp = res.leveledUp;
      return res.pet;
    });

    showToast(
      leveledUp
        ? t.petGreetLevelUpToast
            .replace('{pet}', friendPet.name)
            .replace('{myPet}', updated.name)
            .replace('{level}', String(updated.level))
        : t.petGreetToast.replace('{pet}', friendPet.name)
    );

    try {
      await sendPetVisitChatNotification({
        currentUser,
        friend,
        playerPetName: updated.name,
        friendPetName: friendPet.name,
      });
    } catch (err) {
      console.warn('Gagal mengirim notifikasi chat kunjungan pet:', err);
    } finally {
      setVisitingFriendUid(null);
    }
  };

  const handleSaveCustomize = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = draftName.trim().slice(0, 30) || 'Mochi';
    commitPetUpdate((prev, now) => {
      const currentActive = (prev.pets ?? []).find((p) => p.id === prev.activePetId);
      const allowSpeciesChange =
        currentActive?.obtainedFrom !== 'egg' && isStarterPetSpecies(prev.species);
      return {
        ...prev,
        name: cleanName,
        species: allowSpeciesChange ? draftSpecies : prev.species,
        lastUpdated: now,
      };
    });
    setCustomizeOpen(false);
    triggerReaction('cheer', t.petCustomizeSavedBubble.replace('{name}', cleanName));
  };

  const activeSceneMeta =
    PET_SCENE_OPTIONS.find((opt) => opt.id === scene) || PET_SCENE_OPTIONS[0];

  const handleCycleScene = () => {
    const currentIndex = PET_SCENE_OPTIONS.findIndex((opt) => opt.id === scene);
    const nextOption =
      PET_SCENE_OPTIONS[(currentIndex + 1) % PET_SCENE_OPTIONS.length];
    setScene(nextOption.id);
    savePetScene(nextOption.id);
  };

  const startSoloPetBattle = () => {
    unlockGameAudio();
    const nextNow = Math.max(Date.now(), petStateRef.current.lastUpdated + 1);
    const latestPet = getLatestNormalizedPet(nextNow);
    const todayStr = getTodayLocalDateStr(new Date(nextNow));
    const currentUsed = getEffectiveDailyMonsterCount(latestPet, todayStr);

    if (currentUsed >= DAILY_MONSTER_LIMIT) {
      setBattleError(t.petWildMonsterQuotaErr);
      return;
    }

    const updatedPet = normalizePet(
      {
        ...latestPet,
        dailyMonsterCount: currentUsed + 1,
        dailyMonsterDate: todayStr,
        lastUpdated: nextNow,
      },
      nextNow
    );
    petStateRef.current = updatedPet;
    setPetState(updatedPet);
    void saveUserPet(currentUser.uid, updatedPet);

    const playerPet = buildBattlePetSnapshot(updatedPet, nextNow);
    const monsterPet = createWildMonster(
      playerPet.level,
      playerPet.maxHp,
      lastMonsterSpeciesRef.current,
      language
    );
    lastMonsterSpeciesRef.current = monsterPet.species;
    soloBattleScoredRef.current = false;

    setSoloBattle({
      playerPet,
      monsterPet,
      playerHp: playerPet.maxHp,
      monsterHp: monsterPet.maxHp,
      playerCooldown: 0,
      monsterCooldown: 0,
      playerDefending: false,
      monsterDefending: false,
      turn: 'player',
      lastAction: null,
      lastLog: t.petMonsterAppeared
        .replace('{monster}', monsterPet.name)
        .replace('{pet}', playerPet.name),
      winner: null,
      seq: 0,
    });
    setPetBattleSoloActive(true);
    setBattleError(null);
    if (isSoundEnabled) {
      stopCozyPetBgm();
      startBattleBgm();
    }
  };

  const handleSoloBattleAction = (action: PetBattleActionType) => {
    if (!petBattleSoloActive || !soloBattle) return;
    if (soloBattle.turn !== 'player' || soloBattle.winner !== null) return;
    if (action === 'special' && soloBattle.playerCooldown > 0) return;

    unlockGameAudio();
    if (isSoundEnabled) {
      stopCozyPetBgm();
      startBattleBgm();
    }

    const nextSeq = soloBattle.seq + 1;
    const res = resolveBattleTurn({
      attacker: soloBattle.playerPet,
      defender: soloBattle.monsterPet,
      attackerHp: soloBattle.playerHp,
      defenderHp: soloBattle.monsterHp,
      attackerCooldown: soloBattle.playerCooldown,
      defenderDefending: soloBattle.monsterDefending,
      action,
      actorUid: currentUser.uid,
      actorSide: 'left',
      seq: nextSeq,
      lang: language,
    });

    setSoloBattle({
      ...soloBattle,
      playerHp: res.nextAttackerHp,
      monsterHp: res.nextDefenderHp,
      playerCooldown: res.nextAttackerCooldown,
      playerDefending: res.nextAttackerDefending,
      monsterDefending: res.nextDefenderDefending,
      lastAction: res.lastAction,
      lastLog: res.logText,
      seq: nextSeq,
      winner: res.attackerWon ? 'player' : null,
      turn: res.attackerWon ? 'player' : 'bot',
    });
  };

  const toggleTeamPetSelection = (petId: string) => {
    setSelectedTeamPetIds((prev) => {
      if (prev.includes(petId)) {
        if (prev.length <= 2) return prev;
        return prev.filter((id) => id !== petId);
      }
      if (prev.length >= 3) {
        return [...prev.slice(1), petId];
      }
      return [...prev, petId];
    });
  };

  const handleStartTeamBattle = () => {
    if (petRoster.length < 2) {
      setBattleError(t.petTeamBattleLockedHint);
      return;
    }
    const chosenIds =
      selectedTeamPetIds.length >= 2 && selectedTeamPetIds.length <= 3
        ? selectedTeamPetIds
        : petRoster.slice(0, 3).map((p) => p.id);
    if (chosenIds.length < 2) {
      setBattleError(t.petTeamBattleLockedHint);
      return;
    }

    unlockGameAudio();
    const nextNow = Math.max(Date.now(), petStateRef.current.lastUpdated + 1);
    const latestPet = getLatestNormalizedPet(nextNow);
    const todayStr = getTodayLocalDateStr(new Date(nextNow));
    const currentTeamUsed = getEffectiveDailyTeamBattleCount(latestPet, todayStr);

    if (currentTeamUsed >= DAILY_TEAM_BATTLE_LIMIT) {
      setBattleError(t.petTeamBattleQuotaFull);
      return;
    }

    const updatedPet = normalizePet(
      {
        ...latestPet,
        teamBattleCount: currentTeamUsed + 1,
        teamBattleDate: todayStr,
        lastUpdated: nextNow,
      },
      nextNow
    );
    petStateRef.current = updatedPet;
    setPetState(updatedPet);
    void saveUserPet(currentUser.uid, updatedPet);

    const allies = buildTeamBattleUnits(updatedPet, chosenIds, nextNow);
    const enemies = createTeamWildMonsters(allies, language);
    const isThree = allies.length === 3;

    setTeamBattleMatch({
      allies,
      enemies,
      rewardXp: isThree ? 30 : 20,
      rewardCoins: isThree ? 35 : 25,
    });
    setBattleError(null);
    if (isSoundEnabled) {
      stopCozyPetBgm();
      startBattleBgm();
    }
  };

  const handleInvitePetBattleFriend = async (target: {
    uid: string;
    displayName: string;
    photoURL?: string | null;
  }) => {
    unlockGameAudio();
    setBattleError(null);
    setInvitingUid(target.uid);
    try {
      const player1Pet = getLatestPetSnapshot();
      await createPetBattleInvite(currentUser, target, player1Pet);
    } catch (err) {
      setBattleError(err instanceof Error ? err.message : t.petErrSendDuel);
    } finally {
      setInvitingUid(null);
    }
  };

  const handleCancelPendingInvite = async () => {
    if (!outgoingPendingPetInvite) return;
    setProcessingInviteId(outgoingPendingPetInvite.id);
    setBattleError(null);
    try {
      await cancelGameInvite(outgoingPendingPetInvite.id);
    } catch (err) {
      setBattleError(err instanceof Error ? err.message : t.petErrCancelDuel);
    } finally {
      setProcessingInviteId(null);
    }
  };

  const handleAcceptInvite = async (invite: GameInvite) => {
    unlockGameAudio();
    setProcessingInviteId(invite.id);
    setBattleError(null);
    try {
      const player2Pet = getLatestPetSnapshot();
      await acceptPetBattleInvite(invite.id, player2Pet);
      if (isSoundEnabled) {
        stopCozyPetBgm();
        startBattleBgm();
      }
    } catch (err) {
      setBattleError(err instanceof Error ? err.message : t.petErrAcceptDuel);
    } finally {
      setProcessingInviteId(null);
    }
  };

  const handleDeclineInvite = async (inviteId: string) => {
    setProcessingInviteId(inviteId);
    setBattleError(null);
    try {
      await declineGameInvite(inviteId);
    } catch (err) {
      setBattleError(err instanceof Error ? err.message : t.petErrDeclineDuel);
    } finally {
      setProcessingInviteId(null);
    }
  };

  const handleMultiPetBattleAction = async (action: PetBattleActionType) => {
    if (!activePetBattle || submittingMove) return;
    if (activePetBattle.status !== 'playing' || activePetBattle.winner !== null) return;
    if (activePetBattle.turn !== currentUser.uid) return;
    if (!activePetBattle.player1Pet || !activePetBattle.player2Pet) return;

    const isP1 = activePetBattle.fromUid === currentUser.uid;
    const myCooldown = isP1
      ? (activePetBattle.cooldown1 ?? 0)
      : (activePetBattle.cooldown2 ?? 0);
    if (action === 'special' && myCooldown > 0) return;

    unlockGameAudio();
    if (isSoundEnabled) {
      stopCozyPetBgm();
      startBattleBgm();
    }

    const attacker = isP1 ? activePetBattle.player1Pet : activePetBattle.player2Pet;
    const defender = isP1 ? activePetBattle.player2Pet : activePetBattle.player1Pet;
    const attackerHp = isP1
      ? (activePetBattle.hp1 ?? attacker.maxHp)
      : (activePetBattle.hp2 ?? attacker.maxHp);
    const defenderHp = isP1
      ? (activePetBattle.hp2 ?? defender.maxHp)
      : (activePetBattle.hp1 ?? defender.maxHp);
    const defenderDefending = isP1
      ? Boolean(activePetBattle.defending2)
      : Boolean(activePetBattle.defending1);
    const opponentUid = isP1 ? activePetBattle.toUid : activePetBattle.fromUid;
    const nextSeq = (activePetBattle.lastAction?.seq ?? 0) + 1;

    const res = resolveBattleTurn({
      attacker,
      defender,
      attackerHp,
      defenderHp,
      attackerCooldown: myCooldown,
      defenderDefending,
      action,
      actorUid: currentUser.uid,
      actorSide: isP1 ? 'left' : 'right',
      seq: nextSeq,
      lang: language,
    });

    setSubmittingMove(true);
    try {
      await submitPetBattleMove(activePetBattle.id, {
        hp1: isP1 ? res.nextAttackerHp : res.nextDefenderHp,
        hp2: isP1 ? res.nextDefenderHp : res.nextAttackerHp,
        cooldown1: isP1 ? res.nextAttackerCooldown : (activePetBattle.cooldown1 ?? 0),
        cooldown2: isP1 ? (activePetBattle.cooldown2 ?? 0) : res.nextAttackerCooldown,
        defending1: isP1 ? res.nextAttackerDefending : res.nextDefenderDefending,
        defending2: isP1 ? res.nextDefenderDefending : res.nextAttackerDefending,
        turn: res.attackerWon ? currentUser.uid : opponentUid,
        winner: res.attackerWon ? currentUser.uid : null,
        lastAction: res.lastAction,
        lastLog: res.logText,
      });
    } catch (err) {
      setBattleError(err instanceof Error ? err.message : t.petErrSendBattleAction);
    } finally {
      setSubmittingMove(false);
    }
  };

  const handleMultiPetBattleRematch = async () => {
    if (!activePetBattle || submittingMove) return;
    if (!activePetBattle.player1Pet || !activePetBattle.player2Pet) return;
    unlockGameAudio();
    setSubmittingMove(true);
    try {
      const myLatest = getLatestPetSnapshot();
      const isP1 = activePetBattle.fromUid === currentUser.uid;
      const nextP1 = isP1 ? myLatest : activePetBattle.player1Pet;
      const nextP2 = isP1 ? activePetBattle.player2Pet : myLatest;
      const nextStarter =
        activePetBattle.winner === activePetBattle.fromUid
          ? activePetBattle.toUid
          : activePetBattle.fromUid;
      await rematchPetBattleGame(activePetBattle, nextP1, nextP2, nextStarter);
    } catch (err) {
      setBattleError(err instanceof Error ? err.message : t.petErrRematchDuel);
    } finally {
      setSubmittingMove(false);
    }
  };

  const handleMultiExit = async () => {
    if (!activePetBattle) return;
    stopGameBgm();
    setSubmittingMove(true);
    try {
      if (activePetBattle.status === 'playing') {
        await finishGameInvite(activePetBattle.id);
      }
      onClearFinishedPetBattle();
      setActiveTab('battle');
    } catch (err) {
      setBattleError(err instanceof Error ? err.message : t.petErrExitDuel);
    } finally {
      setSubmittingMove(false);
    }
  };

  const handleCloseModal = () => {
    clearReactionTimer();
    clearRewardToastTimer();
    clearVisitOverlayTimer();
    stopGameBgm();
    stopCozyPetBgm();
    if (activePetBattle) {
      if (activePetBattle.status === 'playing') {
        void finishGameInvite(activePetBattle.id);
      }
      onClearFinishedPetBattle();
    }
    setBossRaidViewDate(null);
    setPetBattleSoloActive(false);
    setSoloBattle(null);
    setTeamBattleMatch(null);
    setActiveTrainingGame('none');
    setActiveTab('care');
    onClose();
  };

  const renderMultiplayerPetBattle = (game: GameInvite) => {
    const isP1 = game.fromUid === currentUser.uid;
    const p1Pet = game.player1Pet ?? getLatestPetSnapshot();
    const p2Pet = game.player2Pet ?? p1Pet;
    const leftPet = isP1 ? p1Pet : p2Pet;
    const rightPet = isP1 ? p2Pet : p1Pet;
    const leftHp = isP1 ? (game.hp1 ?? leftPet.maxHp) : (game.hp2 ?? leftPet.maxHp);
    const rightHp = isP1 ? (game.hp2 ?? rightPet.maxHp) : (game.hp1 ?? rightPet.maxHp);
    const leftCooldown = isP1 ? (game.cooldown1 ?? 0) : (game.cooldown2 ?? 0);
    const rightCooldown = isP1 ? (game.cooldown2 ?? 0) : (game.cooldown1 ?? 0);
    const leftDefending = isP1 ? Boolean(game.defending1) : Boolean(game.defending2);
    const rightDefending = isP1 ? Boolean(game.defending2) : Boolean(game.defending1);
    const opponentName = isP1 ? game.toName : game.fromName;
    const isFinishedByExit = game.status === 'finished';
    const isFinished = Boolean(game.winner) || isFinishedByExit;
    const didIWin = game.winner === currentUser.uid;
    const isMyTurn = game.status === 'playing' && !game.winner && game.turn === currentUser.uid;

    const mappedLastAction: PetBattleLastAction | null = game.lastAction
      ? {
          ...game.lastAction,
          actorSide: game.lastAction.actorUid === currentUser.uid ? 'left' : 'right',
        }
      : null;

    return (
      <PetBattleArena
        mode="multi"
        leftPet={leftPet}
        rightPet={rightPet}
        leftHp={leftHp}
        rightHp={rightHp}
        leftCooldown={leftCooldown}
        rightCooldown={rightCooldown}
        leftDefending={leftDefending}
        rightDefending={rightDefending}
        leftOwnerLabel={t.youLabel}
        rightOwnerLabel={opponentName}
        isMyTurn={isMyTurn}
        isFinished={isFinished}
        isFinishedByExit={isFinishedByExit}
        didIWin={didIWin}
        lastAction={mappedLastAction}
        lastLog={game.lastLog ?? t.petDuelStarted}
        submitting={submittingMove}
        isSoundEnabled={isSoundEnabled}
        onAction={(action) => void handleMultiPetBattleAction(action)}
        onRematch={() => void handleMultiPetBattleRematch()}
        onExit={() => void handleMultiExit()}
      />
    );
  };

  const activeSceneLabel =
    language === 'en' ? activeSceneMeta.fullLabelEn : activeSceneMeta.fullLabel;
  const activeSceneShort =
    language === 'en' ? activeSceneMeta.shortLabelEn : activeSceneMeta.shortLabel;

  // TAB 1: RAWAT & JELAJAH ALAM
  const renderCareTab = () => (
    <div className="p-4 sm:p-5 space-y-4">
      {incomingPetInvites.length > 0 && (
        <button
          type="button"
          onClick={() => setActiveTab('battle')}
          className="w-full rounded-xl border border-[#008069]/35 bg-[#F4FBF7] hover:bg-[#E7F8F2] px-3.5 py-2.5 flex items-center justify-between gap-2 text-left transition-colors cursor-pointer"
        >
          <span className="text-xs font-bold text-[#005C4B] truncate">
            {t.petIncomingBanner
              .replace('{name}', incomingPetInvites[0].fromName)
              .replace('{count}', String(incomingPetInvites.length))}
          </span>
          <span className="text-[11px] font-bold text-[#008069] shrink-0">
            {t.petViewBtn}
          </span>
        </button>
      )}

      {/* Vector Pet Habitat Stage & Pacing Vector Pet */}
      <div className="space-y-2">
        <div className="relative h-[196px] rounded-2xl overflow-hidden border border-[#E6ECE9] bg-[#FAF6EE]">
          <PetHabitatBackground scene={scene} timeOfDay={timeInfo.id} />

          <div
            className={`absolute top-2 left-2 z-10 px-2.5 py-1 rounded-lg text-[11px] font-semibold shadow-xs backdrop-blur-xs pointer-events-none ${
              timeInfo.id === 'night'
                ? 'bg-slate-900/75 text-white border border-white/20'
                : 'bg-white/88 text-[#111B21] border border-black/10'
            }`}
          >
            {timeInfo.badgeText}
          </div>

          {isExpeditionRunning && (
            <div className="absolute top-2 left-1/2 -translate-x-1/2 z-10 px-2.5 py-1 rounded-lg bg-amber-50/95 border border-amber-300 text-amber-900 text-[11px] font-bold flex items-center gap-1.5 shadow-xs pointer-events-none tabular-nums">
              <Compass className="w-3.5 h-3.5 text-amber-700 ssm-compass-sway shrink-0" />
              <span>
                {t.petExpeditionBadge.replace('{time}', formatCountdownMmSs(expeditionRemainingMs))}
              </span>
            </div>
          )}

          <button
            type="button"
            onClick={handleCycleScene}
            aria-label={t.petSwitchHabitatAria.replace('{label}', activeSceneLabel)}
            title={t.petSwitchHabitatTitle.replace('{label}', activeSceneLabel)}
            className={`absolute top-2 right-2 z-10 min-h-[28px] px-2.5 py-1 rounded-lg text-[11px] font-semibold flex items-center gap-1 shadow-xs backdrop-blur-xs transition-colors cursor-pointer ${
              timeInfo.id === 'night'
                ? 'bg-slate-900/75 hover:bg-slate-900/90 text-white border border-white/20'
                : 'bg-white/90 hover:bg-white text-[#111B21] border border-black/10'
            }`}
          >
            <span aria-hidden="true">{activeSceneMeta.emoji}</span>
            <span>{activeSceneShort}</span>
            <ChevronRight className="w-3.5 h-3.5 opacity-75" />
          </button>

          {(bubbleText || isSad) && (
            <div className="absolute top-10 inset-x-0 flex justify-center px-3 pointer-events-none z-10">
              <div
                className={`px-3 py-1 rounded-xl text-xs font-bold shadow-sm border ${
                  isCheering
                    ? 'bg-[#D9FDD3] border-[#008069]/35 text-[#005C4B]'
                    : isRejecting
                      ? 'bg-amber-50 border-amber-300 text-amber-900'
                      : 'bg-red-50 border-red-200 text-red-700'
                }`}
              >
                {bubbleText || t.petSadBubble}
              </div>
            </div>
          )}

          <div
            className="absolute inset-x-0 bottom-2.5 flex justify-center pointer-events-none"
            role="img"
            aria-label={`${petState.name} (${stage.stageTitle})`}
          >
            <div
              className={
                isCheering || isRejecting || isSad
                  ? 'ssm-pet-pace-paused'
                  : 'ssm-pet-pace-track'
              }
            >
              <div
                className={
                  isCheering || isRejecting || isSad
                    ? 'ssm-pet-flip-paused'
                    : 'ssm-pet-flip'
                }
              >
                <div
                  className={
                    isCheering
                      ? 'ssm-pet-cheer'
                      : isRejecting
                        ? 'ssm-pet-shake'
                        : isSad
                          ? 'ssm-pet-droop'
                          : 'ssm-pet-walk-bob'
                  }
                >
                  <PetVectorCharacter
                    species={petState.species}
                    level={petState.level}
                    isHappy={isCheering}
                    isSad={isSad}
                    isExplorer={isExpeditionRunning}
                    equippedAccessory={equippedAccessory}
                    size={86}
                  />
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="flex items-center justify-between gap-2 px-1">
          <p className="font-display text-base font-bold text-[#111B21] truncate">
            {petState.name}
          </p>
          <span className="text-xs font-semibold text-[#008069] shrink-0">
            {stage.stageTitle}
          </span>
        </div>
      </div>

      {/* Stats Section */}
      <div className="space-y-3">
        <div className="bg-[#F8FAFB] border border-[#E6ECE9] rounded-xl p-3 space-y-1.5">
          <div className="flex items-center justify-between text-xs font-semibold tabular-nums">
            <span className="text-[#008069] font-bold">
              {t.levelLabel} {petState.level}
            </span>
            <span className="text-[#54656F]">
              {petState.xp} / {requiredXp} XP
            </span>
          </div>
          <div className="h-2 rounded-full bg-[#E6ECE9] overflow-hidden">
            <div
              className="h-full rounded-full bg-[#008069] transition-all duration-300"
              style={{ width: `${xpPercent}%` }}
            />
          </div>
        </div>

        <div className="space-y-1">
          <div className="flex items-center justify-between text-xs font-semibold tabular-nums">
            <span className="text-[#3B4A54] flex items-center gap-1.5">
              <Utensils className="w-3.5 h-3.5 text-[#008069]" />
              <span>{t.petStatHunger}</span>
            </span>
            <span className={petState.hunger < 30 ? 'text-red-600 font-bold' : 'text-[#111B21]'}>
              {petState.hunger}%
            </span>
          </div>
          <div className="h-2 rounded-full bg-[#E6ECE9] overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-300 ${
                petState.hunger < 30 ? 'bg-red-500' : 'bg-[#25D366]'
              }`}
              style={{ width: `${petState.hunger}%` }}
            />
          </div>
        </div>

        <div className="space-y-1">
          <div className="flex items-center justify-between text-xs font-semibold tabular-nums">
            <span className="text-[#3B4A54] flex items-center gap-1.5">
              <Heart className="w-3.5 h-3.5 text-[#D97706]" />
              <span>{t.petStatHappiness}</span>
            </span>
            <span className={petState.happiness < 30 ? 'text-red-600 font-bold' : 'text-[#111B21]'}>
              {petState.happiness}%
            </span>
          </div>
          <div className="h-2 rounded-full bg-[#E6ECE9] overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-300 ${
                petState.happiness < 30 ? 'bg-amber-500' : 'bg-[#008069]'
              }`}
              style={{ width: `${petState.happiness}%` }}
            />
          </div>
        </div>
      </div>

      {/* Care Buttons */}
      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          disabled={feedBlockedByCoins}
          aria-disabled={isHungerFull || feedBlockedByCoins}
          onClick={handleFeed}
          title={isHungerFull ? t.petFeedTitleFull : t.petFeedTitleGain}
          className={`min-h-[44px] px-3 py-2 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap ${
            feedBlockedByCoins
              ? 'bg-[#E6ECE9] text-[#667781] cursor-not-allowed'
              : isHungerFull
                ? 'bg-[#E6ECE9] text-[#667781] opacity-75 cursor-not-allowed'
                : 'bg-[#008069] hover:bg-[#006B57] text-white cursor-pointer'
          }`}
        >
          <span>{isHungerFull ? t.petFeedBtnFull : t.petFeedBtnAction}</span>
        </button>

        <button
          type="button"
          disabled={playBlockedByCoins}
          aria-disabled={isHappinessFull || playBlockedByCoins}
          onClick={handlePlay}
          title={isHappinessFull ? t.petPlayTitleFull : t.petPlayTitleGain}
          className={`min-h-[44px] px-3 py-2 rounded-xl border text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap ${
            playBlockedByCoins
              ? 'bg-[#F0F2F5] border-[#D1D7DB] text-[#667781] cursor-not-allowed'
              : isHappinessFull
                ? 'bg-[#F0F2F5] border-[#D1D7DB] text-[#667781] opacity-75 cursor-not-allowed'
                : 'bg-[#F4FBF7] hover:bg-[#E7F8F2] border-[#008069]/30 text-[#008069] cursor-pointer'
          }`}
        >
          <span>{isHappinessFull ? t.petPlayBtnFull : t.petPlayBtnAction}</span>
        </button>
      </div>

      {/* Jelajah Alam */}
      <section className="rounded-2xl border border-[#E6ECE9] bg-[#F8FAFB] p-3.5 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <div className="w-8 h-8 rounded-xl bg-amber-100 text-amber-800 flex items-center justify-center shrink-0">
              <Compass className={`w-4 h-4 ${isExpeditionRunning ? 'ssm-compass-sway' : ''}`} />
            </div>
            <div className="min-w-0">
              <h3 className="font-display text-xs font-bold text-[#111B21]">
                {t.petExpTitle}
              </h3>
              <p className="text-[11px] text-[#54656F] truncate">
                {t.petExpSchedule}
              </p>
            </div>
          </div>
          <span className="text-[11px] font-bold text-[#008069] shrink-0 tabular-nums">
            {t.petExpUsedToday.replace('{n}', String(expeditionUsedCount))}
          </span>
        </div>

        {isExpeditionReadyToClaim ? (
          <button
            type="button"
            onClick={handleClaimExpedition}
            className="w-full min-h-[44px] px-3 py-2.5 rounded-xl bg-[#25D366] hover:bg-[#1FB858] text-white text-xs font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
          >
            <Gift className="w-4 h-4 shrink-0" />
            <span>{t.petExpClaimBtn}</span>
          </button>
        ) : isExpeditionRunning ? (
          <div className="w-full min-h-[44px] px-3 py-2 rounded-xl bg-amber-50 border border-amber-200 text-amber-950 text-xs font-semibold flex items-center justify-between gap-2 tabular-nums">
            <span className="flex items-center gap-1.5">
              <Compass className="w-4 h-4 text-amber-700 ssm-compass-sway shrink-0" />
              <span>{t.petExpRunningLabel}</span>
            </span>
            <span className="font-mono-pin font-bold text-amber-800">
              {formatCountdownMmSs(expeditionRemainingMs)}
            </span>
          </div>
        ) : (
          <button
            type="button"
            disabled={!canStartCurrentSession || saving}
            onClick={handleStartExpedition}
            className={`w-full min-h-[44px] px-3 py-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-colors ${
              canStartCurrentSession
                ? 'bg-amber-500 hover:bg-amber-600 text-white cursor-pointer'
                : 'bg-[#E6ECE9] text-[#667781] cursor-not-allowed'
            }`}
          >
            <span>
              {wibSession === 'closed'
                ? t.petExpOpensMorning
                : expeditionUsedCount >= 2
                  ? t.petExpQuotaFull
                  : !canStartCurrentSession
                    ? wibSession === 'morning'
                      ? t.petExpSessionDoneMorning
                      : t.petExpSessionDoneAfternoon
                    : t.petExpStartBtn}
            </span>
          </button>
        )}
      </section>

      {/* Bottom Action Row: Toko Central & Ganti Nama/Hewan */}
      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={() => {
            setShopInitialCategory('accessories');
            setShopOpen(true);
          }}
          className="min-h-[42px] px-3 py-2 rounded-xl border border-[#008069]/35 bg-[#F4FBF7] hover:bg-[#E7F8F2] text-[#005C4B] text-xs font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
        >
          <ShoppingBag className="w-3.5 h-3.5 text-[#008069] shrink-0" />
          <span>{t.petShopBtn}</span>
        </button>

        <button
          type="button"
          onClick={() => setCustomizeOpen(true)}
          className="min-h-[42px] px-3 py-2 rounded-xl border border-[#D1D7DB] bg-white hover:bg-[#F0F2F5] text-[#111B21] text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
        >
          <Pencil className="w-3.5 h-3.5 shrink-0" />
          <span>{t.petCustomizeBtn}</span>
        </button>
      </div>

      {/* Egg Hatchery & Owned Pets Collection (Pet Utama Switcher) */}
      <section className="rounded-2xl border border-[#E6ECE9] bg-[#F8FAFB] p-3.5 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <div className="w-8 h-8 rounded-xl bg-amber-100 text-amber-800 flex items-center justify-center shrink-0">
              <Egg className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h3 className="font-display text-xs font-bold text-[#111B21] truncate">
                {t.petHatcheryTitle}
              </h3>
              <p className="text-[11px] text-[#54656F] truncate">
                {t.petHatcheryHint}
              </p>
            </div>
          </div>
          {ownedEggs > 0 && (
            <span className="px-2 py-0.5 rounded-md bg-amber-100 text-amber-900 text-[11px] font-bold shrink-0 tabular-nums">
              {t.petHatcheryBagCount.replace('{n}', String(ownedEggs))}
            </span>
          )}
        </div>

        {/* Hatched Egg Reveal Banner */}
        {hatchedReveal && (
          <div className="rounded-xl border border-emerald-300 bg-gradient-to-r from-emerald-50 to-amber-50 p-3 flex items-center justify-between gap-2.5">
            <div className="flex items-center gap-2.5 min-w-0">
              <PetVectorCharacter
                species={hatchedReveal.species}
                level={1}
                isHappy
                size={44}
                className="shrink-0"
              />
              <div className="min-w-0">
                <p className="text-xs font-bold text-[#005C4B] truncate">
                  🎉 {hatchedReveal.name} ({language === 'en' ? getPetSpeciesMeta(hatchedReveal.species).labelEn : getPetSpeciesMeta(hatchedReveal.species).label})
                </p>
                <p className="text-[11px] font-semibold text-amber-800">
                  🐣 {t.petEggOriginBadge}
                </p>
              </div>
            </div>
            {petState.activePetId !== hatchedReveal.id && (
              <button
                type="button"
                onClick={() => handleSwitchMainPet(hatchedReveal.id)}
                className="px-2.5 py-1.5 rounded-lg bg-[#008069] hover:bg-[#006B57] text-white text-[11px] font-bold shrink-0 cursor-pointer"
              >
                {t.petSetMainBtn}
              </button>
            )}
          </div>
        )}

        {/* Incubator Box */}
        {isEggReadyToHatch ? (
          <div className="rounded-xl border border-amber-300 bg-amber-50 p-3 flex items-center gap-3">
            <MysteryEggVector status="ready" size={50} className="shrink-0" />
            <div className="min-w-0 flex-1 space-y-1.5">
              <p className="text-xs font-bold text-amber-950">
                {t.petHatcheryReadyTitle}
              </p>
              <p className="text-[11px] text-amber-900 leading-snug">
                {t.petHatcheryReadyDesc}
              </p>
              <button
                type="button"
                disabled={saving}
                onClick={handleHatchEgg}
                className="w-full min-h-[38px] px-3 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold transition-colors cursor-pointer"
              >
                {t.petHatcheryHatchBtn}
              </button>
            </div>
          </div>
        ) : isEggIncubating ? (
          <div className="rounded-xl border border-amber-200 bg-white p-3 flex items-center gap-3">
            <MysteryEggVector status="incubating" size={48} className="shrink-0" />
            <div className="min-w-0 flex-1 space-y-1.5">
              <div className="flex items-center justify-between gap-2 text-xs font-bold text-[#111B21]">
                <span>{t.petHatcheryIncubatingTitle}</span>
                <span className="font-mono-pin text-amber-700 tabular-nums">
                  {formatCountdownHhMmSs(eggIncubationRemainingMs)}
                </span>
              </div>
              <div className="h-2 rounded-full bg-[#E6ECE9] overflow-hidden">
                <div
                  className="h-full rounded-full bg-amber-500 transition-all duration-300"
                  style={{ width: `${eggIncubationProgressPct}%` }}
                />
              </div>
              <p className="text-[11px] text-[#54656F] tabular-nums">
                {t.petHatcheryRemaining.replace(
                  '{time}',
                  formatCountdownHhMmSs(eggIncubationRemainingMs)
                )}
              </p>
            </div>
          </div>
        ) : ownedEggs > 0 ? (
          <div className="rounded-xl border border-amber-200 bg-white p-3 flex items-center gap-3">
            <MysteryEggVector status="idle" size={46} className="shrink-0" />
            <div className="min-w-0 flex-1 space-y-1.5">
              <p className="text-xs font-bold text-[#111B21]">
                {t.petHatcheryBagCount.replace('{n}', String(ownedEggs))}
              </p>
              <button
                type="button"
                disabled={saving}
                onClick={handleStartIncubation}
                className="w-full min-h-[38px] px-3 py-1.5 rounded-xl bg-[#008069] hover:bg-[#006B57] text-white text-xs font-bold transition-colors cursor-pointer"
              >
                {t.petHatcheryStartIncubateBtn}
              </button>
            </div>
          </div>
        ) : (
          <div className="rounded-xl border border-dashed border-[#D1D7DB] bg-white p-3 space-y-2">
            <p className="text-[11px] text-[#54656F] leading-relaxed">
              {t.petHatcheryNoEggHint}
            </p>
            <button
              type="button"
              onClick={() => {
                setShopInitialCategory('eggs');
                setShopOpen(true);
              }}
              className="w-full min-h-[36px] px-3 py-1.5 rounded-xl bg-amber-50 hover:bg-amber-100 border border-amber-200 text-amber-900 text-xs font-bold transition-colors cursor-pointer"
            >
              {t.petShopEggBuyBtn}
            </button>
          </div>
        )}

        {/* Owned Pet Roster & Main Pet Switcher (Unlocked once >= 2 hatched pets) */}
        {hasMultiplePets && (
          <div className="pt-1 space-y-2 border-t border-[#E6ECE9]">
            <div className="space-y-0.5">
              <p className="text-xs font-bold text-[#111B21]">
                {t.petRosterTitle.replace('{n}', String(petRoster.length))}
              </p>
              <p className="text-[11px] text-[#54656F]">
                {t.petRosterMainRuleHint}
              </p>
            </div>
            <div className="space-y-1.5 max-h-56 overflow-y-auto ssm-scroll">
              {petRoster.map((item) => {
                const isMain = item.id === petState.activePetId;
                const isFromEgg = item.obtainedFrom === 'egg';
                const itemStage = getPetEvolutionStage(item.species, item.level, language);
                return (
                  <div
                    key={item.id}
                    className={`rounded-xl border p-2.5 flex items-center justify-between gap-2.5 ${
                      isMain
                        ? 'bg-[#E7F8F2] border-[#008069]'
                        : isFromEgg
                          ? 'bg-amber-50/55 border-amber-200'
                          : 'bg-white border-[#E6ECE9]'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-10 h-10 rounded-xl bg-[#F8FAFB] border border-[#E6ECE9] flex items-center justify-center shrink-0">
                        <PetVectorCharacter
                          species={item.species}
                          level={item.level}
                          equippedAccessory={item.equippedAccessory ?? null}
                          size={36}
                        />
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <p className="text-xs font-bold text-[#111B21] truncate">
                            {item.name}
                          </p>
                          <span
                            className={`text-[10px] font-bold px-1.5 py-0.5 rounded shrink-0 ${
                              isFromEgg
                                ? 'bg-amber-100 text-amber-900 border border-amber-300/80'
                                : 'bg-[#F0F2F5] text-[#54656F]'
                            }`}
                          >
                            {isFromEgg
                              ? `🐣 ${t.petEggOriginBadge}`
                              : t.petStarterOriginBadge}
                          </span>
                        </div>
                        <p className="text-[11px] text-[#54656F] truncate">
                          {itemStage.stageTitle} · Lv. {item.level}
                        </p>
                      </div>
                    </div>

                    {isMain ? (
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#008069] text-white text-[11px] font-bold shrink-0">
                        <Star className="w-3 h-3 fill-amber-300 text-amber-300" />
                        <span>{t.petMainBadge}</span>
                      </span>
                    ) : (
                      <button
                        type="button"
                        disabled={saving}
                        onClick={() => handleSwitchMainPet(item.id)}
                        className="px-2.5 py-1.5 rounded-lg bg-white border border-[#008069] hover:bg-[#F4FBF7] text-[#008069] text-[11px] font-bold shrink-0 transition-colors cursor-pointer whitespace-nowrap"
                      >
                        {t.petSetMainBtn}
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </section>
    </div>
  );

  // TAB 2: LATIHAN & MISI
  const renderTrainAndMissionTab = () => (
    <div className="p-4 sm:p-5 space-y-4">
      {(petState.critBuff ?? 0) > 0 && (
        <div className="rounded-xl bg-[#E7F8F2] border border-[#008069]/30 px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs">
          <span className="font-bold text-[#005C4B] flex items-center gap-1.5">
            <Zap className="w-4 h-4 text-[#008069] shrink-0" />
            <span>{t.petCritBuffActive.replace('{n}', String(petState.critBuff))}</span>
          </span>
          <span className="text-[11px] text-[#008069] font-medium shrink-0">
            {t.petNextBattleLabel}
          </span>
        </div>
      )}

      <div className="space-y-3">
        <h3 className="text-xs font-bold uppercase tracking-wider text-[#54656F]">
          {t.petTrainHeader}
        </h3>

        <section className="rounded-2xl border border-[#E6ECE9] bg-[#F8FAFB] p-3.5 space-y-2.5">
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-[#008069]/10 text-[#008069] flex items-center justify-center shrink-0">
                <Dumbbell className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <h4 className="font-display text-sm font-bold text-[#111B21]">
                  {t.petRunnerCardTitle}
                </h4>
                <p className="text-[11px] text-[#54656F]">
                  {t.petRunnerCardDescPrefix}{' '}
                  <strong className="text-[#008069]">{t.petRunnerCardReward}</strong>
                </p>
              </div>
            </div>
            <span className="text-[11px] font-bold text-[#008069] shrink-0 tabular-nums">
              {runnerRemaining}/{DAILY_TRAINING_LIMIT}
            </span>
          </div>

          <button
            type="button"
            disabled={runnerRemaining <= 0 || runnerCooldownMs > 0}
            onClick={() => {
              unlockGameAudio();
              setActiveTrainingGame('runner');
            }}
            className={`w-full min-h-[42px] px-3 py-2 rounded-xl text-xs font-bold transition-colors tabular-nums ${
              runnerRemaining <= 0 || runnerCooldownMs > 0
                ? 'bg-[#E6ECE9] text-[#667781] cursor-not-allowed'
                : 'bg-[#008069] hover:bg-[#006B57] text-white cursor-pointer'
            }`}
          >
            {runnerRemaining <= 0
              ? t.petRunnerQuotaFull
              : runnerCooldownMs > 0
                ? t.petCooldownLabel.replace('{time}', formatCountdownMmSs(runnerCooldownMs))
                : t.petRunnerStartBtn.replace('{n}', String(runnerRemaining))}
          </button>
        </section>

        <section className="rounded-2xl border border-[#E6ECE9] bg-[#F8FAFB] p-3.5 space-y-2.5">
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-amber-100 text-amber-800 flex items-center justify-center shrink-0">
                <Target className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <h4 className="font-display text-sm font-bold text-[#111B21]">
                  {t.petTimingCardTitle}
                </h4>
                <p className="text-[11px] text-[#54656F]">
                  {t.petTimingCardDescPrefix}{' '}
                  <strong className="text-[#008069]">{t.petTimingCardReward}</strong>
                </p>
              </div>
            </div>
            <span className="text-[11px] font-bold text-[#008069] shrink-0 tabular-nums">
              {timingRemaining}/{DAILY_TRAINING_LIMIT}
            </span>
          </div>

          <button
            type="button"
            disabled={timingRemaining <= 0 || timingCooldownMs > 0}
            onClick={() => {
              unlockGameAudio();
              setActiveTrainingGame('timing');
            }}
            className={`w-full min-h-[42px] px-3 py-2 rounded-xl text-xs font-bold transition-colors tabular-nums ${
              timingRemaining <= 0 || timingCooldownMs > 0
                ? 'bg-[#E6ECE9] text-[#667781] cursor-not-allowed'
                : 'bg-amber-500 hover:bg-amber-600 text-white cursor-pointer'
            }`}
          >
            {timingRemaining <= 0
              ? t.petTimingQuotaFull
              : timingCooldownMs > 0
                ? t.petCooldownLabel.replace('{time}', formatCountdownMmSs(timingCooldownMs))
                : t.petTimingStartBtn.replace('{n}', String(timingRemaining))}
          </button>
        </section>
      </div>

      <div className="space-y-2.5">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-bold uppercase tracking-wider text-[#54656F]">
            {t.petMissionsSectionTitle}
          </h3>
          <span className="text-[11px] text-[#667781]">{t.petMissionsResetHint}</span>
        </div>

        <div className="space-y-2">
          {DAILY_MISSIONS.map((m) => {
            const current = Math.min(m.target, getMissionProgress(m.id));
            const pct = Math.round((current / m.target) * 100);
            const isClaimed = claimedSet.has(m.id);
            const canClaim = current >= m.target && !isClaimed;

            return (
              <div
                key={m.id}
                className="rounded-xl border border-[#E6ECE9] bg-white p-3 flex items-center justify-between gap-3"
              >
                <div className="min-w-0 flex-1 space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs font-bold text-[#111B21] truncate">
                      {language === 'en' ? m.titleEn : m.title}
                    </p>
                    <span className="text-[11px] font-bold text-[#54656F] tabular-nums shrink-0">
                      {current}/{m.target}
                    </span>
                  </div>
                  <div className="h-1.5 rounded-full bg-[#E6ECE9] overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${
                        isClaimed || canClaim ? 'bg-[#25D366]' : 'bg-[#008069]'
                      }`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <p className="text-[11px] font-medium text-[#008069]">
                    {t.petMissionRewardLine
                      .replace('{xp}', String(m.xpReward))
                      .replace('{coins}', String(m.coinReward))}
                  </p>
                </div>

                <button
                  type="button"
                  disabled={!canClaim}
                  onClick={() => handleClaimMission(m.id)}
                  className={`min-h-[38px] px-3 py-1.5 rounded-xl text-xs font-bold shrink-0 whitespace-nowrap transition-colors ${
                    isClaimed
                      ? 'bg-[#D9FDD3] text-[#005C4B] cursor-default'
                      : canClaim
                        ? 'bg-[#25D366] hover:bg-[#1FB858] text-white cursor-pointer'
                        : 'bg-[#F0F2F5] text-[#667781] cursor-not-allowed'
                  }`}
                >
                  {isClaimed ? t.claimedBtn : canClaim ? t.petMissionClaimIconBtn : t.petMissionProgressBtn}
                </button>
              </div>
            );
          })}
        </div>

        <button
          type="button"
          disabled={!allFourMissionsClaimed || bonusMissionClaimed}
          onClick={handleClaimBonusMission}
          className={`w-full min-h-[44px] px-3.5 py-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-colors ${
            bonusMissionClaimed
              ? 'bg-[#D9FDD3] text-[#005C4B] border border-[#008069]/25 cursor-default'
              : allFourMissionsClaimed
                ? 'bg-[#008069] hover:bg-[#006B57] text-white cursor-pointer'
                : 'bg-[#E6ECE9] text-[#667781] cursor-not-allowed'
          }`}
        >
          <Gift className="w-4 h-4 shrink-0" />
          <span>
            {bonusMissionClaimed ? t.petBonusClaimedBtn : t.petBonusClaimBtn}
          </span>
        </button>
      </div>
    </div>
  );

  // TAB 3: ADU PET
  const renderBattleHubTab = () => {
    const myBattlePreview = buildBattlePetSnapshot(petState);
    const canClaimTodayRaid = canClaimBossRaidReward(todayBossRaid, currentUser.uid, nowMs);
    const canClaimYesterdayRaid = canClaimBossRaidReward(pendingBossRaid, currentUser.uid, nowMs);
    const raidParticipantsCount = todayBossRaid?.participantUids?.length ?? 0;
    const isTodayBossCleared = todayBossRaid?.status === 'cleared';
    const bossHpPct =
      todayBossRaid && todayBossRaid.bossMaxHp > 0
        ? Math.max(0, Math.min(100, (todayBossRaid.bossHp / todayBossRaid.bossMaxHp) * 100))
        : 100;
    const bossNumberLocale = language === 'en' ? 'en-US' : 'id-ID';

    return (
      <div className="p-4 sm:p-5 space-y-4">
        <div className="flex items-center justify-between gap-2 bg-[#F8FAFB] border border-[#E6ECE9] rounded-xl px-3.5 py-2.5">
          <span className="text-xs font-semibold text-[#111B21]">
            {t.petBattleHubTitle}
          </span>
          <span className="text-[11px] font-bold text-[#008069] tabular-nums">
            {t.petDailyMonsterCounter
              .replace('{n}', String(remainingDailyMonster))
              .replace('{max}', String(DAILY_MONSTER_LIMIT))}
          </span>
        </div>

        {battleError && (
          <div className="rounded-xl bg-red-50 border border-red-200 p-3 text-xs text-red-700 flex items-start gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{battleError}</span>
          </div>
        )}

        {canClaimYesterdayRaid && pendingBossRaid && (
          <div className="rounded-xl border border-amber-300 bg-amber-50 p-3 flex items-center justify-between gap-2.5">
            <div className="flex items-center gap-2 min-w-0">
              <Trophy className="w-4 h-4 text-amber-600 shrink-0" />
              <p className="text-xs font-bold text-amber-950 truncate">
                {t.bossRaidPendingYesterdayNotice.replace('{date}', pendingBossRaid.dateStr)}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setBossRaidViewDate(pendingBossRaid.dateStr)}
              className="px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold shrink-0 whitespace-nowrap transition-colors cursor-pointer"
            >
              {t.bossRaidViewYesterdayBtn}
            </button>
          </div>
        )}

        {/* Daily Boss Monster Raid Card */}
        <section
          className={`rounded-2xl border p-4 space-y-3 ${
            bossRaidTimeStatus.isOpen && !isTodayBossCleared
              ? 'border-red-300 bg-gradient-to-b from-red-50/70 to-white'
              : canClaimTodayRaid
                ? 'border-[#008069]/40 bg-[#F4FBF7]'
                : 'border-[#E6ECE9] bg-[#F8FAFB]'
          }`}
        >
          <div className="flex items-start justify-between gap-2.5">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="relative w-11 h-11 rounded-xl bg-slate-900/90 border border-black/10 flex items-center justify-center shrink-0 overflow-hidden">
                <Crown className="w-3 h-3 text-amber-400 fill-amber-400 absolute top-0.5 right-0.5 z-10" />
                <WildMonsterVector
                  species={todayBossRaid?.bossSpecies ?? 'wolf'}
                  size={38}
                />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <h3 className="font-display text-sm font-bold text-[#111B21]">
                    {t.bossRaidCardTitle}
                  </h3>
                  {bossRaidTimeStatus.isOpen && !isTodayBossCleared ? (
                    <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-red-600 text-white text-[10px] font-extrabold">
                      <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />
                      {t.bossRaidLiveBadge}
                    </span>
                  ) : isTodayBossCleared ? (
                    <span className="px-1.5 py-0.5 rounded-md bg-[#D9FDD3] text-[#005C4B] text-[10px] font-bold">
                      {t.bossRaidClearedBadge}
                    </span>
                  ) : (
                    <span className="px-1.5 py-0.5 rounded-md bg-[#E6ECE9] text-[#54656F] text-[10px] font-bold">
                      {t.bossRaidClosedBadge}
                    </span>
                  )}
                </div>
                <p className="text-[11px] text-[#54656F] truncate">
                  {t.bossRaidScheduleLabel}
                </p>
              </div>
            </div>

            <span className="text-[11px] font-bold text-[#008069] shrink-0 tabular-nums">
              {t.bossRaidSlotsLabel.replace('{n}', String(raidParticipantsCount))}
            </span>
          </div>

          {todayBossRaid ? (
            <div className="rounded-xl bg-white border border-[#E6ECE9] p-2.5 space-y-1.5">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="font-bold text-[#111B21] truncate">
                  {t.bossRaidLevelTag.replace('{level}', String(todayBossRaid.bossLevel))} ·{' '}
                  {getBossDisplayName(todayBossRaid.bossSpecies, language)}
                </span>
                <span className="text-[11px] font-bold text-red-700 shrink-0 tabular-nums">
                  {todayBossRaid.bossHp.toLocaleString(bossNumberLocale)} /{' '}
                  {todayBossRaid.bossMaxHp.toLocaleString(bossNumberLocale)} HP
                </span>
              </div>
              <div className="h-2 rounded-full bg-[#E6ECE9] overflow-hidden">
                <div
                  className="h-full rounded-full bg-red-600 transition-all duration-300"
                  style={{ width: `${bossHpPct}%` }}
                />
              </div>
            </div>
          ) : (
            <p className="text-[11px] text-[#54656F] leading-relaxed">
              {t.bossRaidMysteryBossDesc} · {t.bossRaidHpScaleHint}
            </p>
          )}

          <div className="flex items-center justify-between gap-2 text-[11px] font-semibold text-[#54656F] tabular-nums">
            <span>
              {bossRaidTimeStatus.isOpen
                ? t.bossRaidEndsIn.replace(
                    '{time}',
                    formatDurationHhMmSs(bossRaidTimeStatus.msUntilClose)
                  )
                : t.bossRaidOpensIn.replace(
                    '{time}',
                    formatDurationHhMmSs(bossRaidTimeStatus.msUntilOpen)
                  )}
            </span>
          </div>

          <button
            type="button"
            onClick={() => {
              unlockGameAudio();
              setBossRaidViewDate(todayBossDateStr);
            }}
            className={`w-full min-h-[44px] px-4 py-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
              canClaimTodayRaid
                ? 'bg-[#25D366] hover:bg-[#1FB858] text-white'
                : bossRaidTimeStatus.isOpen && !isTodayBossCleared
                  ? 'bg-red-600 hover:bg-red-700 text-white'
                  : 'bg-white border border-[#008069]/35 hover:bg-[#E7F8F2] text-[#005C4B]'
            }`}
          >
            {canClaimTodayRaid
              ? t.bossRaidClaimReadyBtn
              : bossRaidTimeStatus.isOpen && !isTodayBossCleared
                ? t.bossRaidOpenArenaBtn.replace('{n}', String(raidParticipantsCount))
                : t.bossRaidViewLeaderboardBtn}
          </button>
        </section>

        {incomingPetInvites.length > 0 && (
          <section className="space-y-2">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#008069]">
              {t.petIncomingDuelCount.replace('{n}', String(incomingPetInvites.length))}
            </h3>
            <div className="space-y-2">
              {incomingPetInvites.map((invite) => {
                const isBusy = processingInviteId === invite.id;
                return (
                  <div
                    key={invite.id}
                    className="rounded-xl border border-[#008069]/30 bg-[#F4FBF7] p-3.5 flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <Avatar
                        name={invite.fromName}
                        color="#008069"
                        photoURL={invite.fromPhotoURL}
                        size="md"
                      />
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-[#111B21] truncate">
                          {t.petIncomingDuelFrom.replace('{name}', invite.fromName)}
                        </p>
                        <p className="text-[11px] text-[#54656F] mt-0.5">
                          {t.petIncomingDuelReward}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => void handleAcceptInvite(invite)}
                        className="px-3 py-2 rounded-xl bg-[#25D366] hover:bg-[#1FB858] disabled:opacity-60 text-white text-xs font-semibold flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap"
                      >
                        <Check className="w-3.5 h-3.5" />
                        <span>{t.accept}</span>
                      </button>
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => void handleDeclineInvite(invite.id)}
                        className="px-3 py-2 rounded-xl border border-[#D1D7DB] bg-white hover:bg-red-50 hover:border-red-200 hover:text-red-600 disabled:opacity-60 text-[#54656F] text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
                      >
                        {t.decline}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {outgoingPendingPetInvite && (
          <section className="rounded-xl border border-amber-200 bg-amber-50 p-3.5 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <Clock className="w-5 h-5 text-amber-700 shrink-0" />
              <p className="text-xs font-semibold text-amber-950 truncate">
                {t.petOutgoingDuelWaiting.replace('{name}', outgoingPendingPetInvite.toName)}
              </p>
            </div>
            <button
              type="button"
              disabled={processingInviteId === outgoingPendingPetInvite.id}
              onClick={() => void handleCancelPendingInvite()}
              className="px-3 py-1.5 rounded-lg bg-white border border-amber-300 hover:bg-amber-100 text-xs font-semibold text-amber-900 shrink-0 transition-colors cursor-pointer whitespace-nowrap"
            >
              {t.gameCancelInviteBtn}
            </button>
          </section>
        )}

        <section className="rounded-2xl border border-[#E6ECE9] bg-[#F8FAFB] p-4 space-y-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#008069]/10 text-[#008069] flex items-center justify-center shrink-0">
              <Swords className="w-5 h-5" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-display text-sm font-bold text-[#111B21]">
                  {t.petWildMonsterCardTitle}
                </h3>
                <div className="flex items-center gap-1.5 shrink-0">
                  {myBattlePreview.isFitBonus && (
                    <span className="text-[11px] font-bold text-amber-700">
                      {t.petFitBonusBadge}
                    </span>
                  )}
                  {(myBattlePreview.critBuffPct ?? 0) > 0 && (
                    <span className="text-[11px] font-bold text-emerald-700">
                      +{myBattlePreview.critBuffPct}% Crit ⚡
                    </span>
                  )}
                </div>
              </div>
              <p className="text-xs text-[#54656F] tabular-nums truncate">
                {myBattlePreview.name} (Lv. {myBattlePreview.level}) · HP {myBattlePreview.maxHp} · ATK {myBattlePreview.effectiveAtk}
              </p>
            </div>
          </div>

          <p className="text-[11px] text-[#54656F] leading-relaxed">
            {t.petWildMonsterRulePrefix}{' '}
            <strong className="text-[#008069]">{t.petWildMonsterRuleReward}</strong>{' '}
            {t.petWildMonsterRuleLimit}
          </p>

          <button
            type="button"
            disabled={remainingDailyMonster <= 0}
            onClick={startSoloPetBattle}
            className="w-full py-2.5 px-4 rounded-xl bg-[#008069] hover:bg-[#006B57] disabled:bg-[#E6ECE9] disabled:text-[#667781] text-white text-xs font-semibold transition-colors cursor-pointer disabled:cursor-not-allowed whitespace-nowrap min-h-[42px] tabular-nums"
          >
            {remainingDailyMonster > 0
              ? t.petWildMonsterRemainingBtn.replace('{n}', String(remainingDailyMonster))
              : t.petWildMonsterEmptyBtn}
          </button>
        </section>

        {/* Team Battle (2–3 Pets) Card */}
        <section className="rounded-2xl border border-[#E6ECE9] bg-[#F8FAFB] p-4 space-y-3">
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-amber-100 text-amber-800 flex items-center justify-center shrink-0">
                <Sparkles className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <h3 className="font-display text-sm font-bold text-[#111B21]">
                  {t.petTeamBattleTitle}
                </h3>
                <p className="text-[11px] text-[#54656F] leading-snug">
                  {hasMultiplePets ? t.petTeamBattleDesc : t.petTeamBattleLockedHint}
                </p>
              </div>
            </div>
            {hasMultiplePets ? (
              <span className="text-[11px] font-bold text-[#008069] shrink-0 tabular-nums">
                {t.petTeamBattleQuotaCount
                  .replace('{n}', String(remainingDailyTeamBattle))
                  .replace('{max}', String(DAILY_TEAM_BATTLE_LIMIT))}
              </span>
            ) : (
              <Lock className="w-4 h-4 text-[#667781] shrink-0 mt-1" />
            )}
          </div>

          {hasMultiplePets ? (
            <>
              <p className="text-[11px] font-bold text-[#3B4A54]">
                {t.petTeamBattleSelectHint.replace('{n}', String(selectedTeamPetIds.length))}
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 max-h-44 overflow-y-auto ssm-scroll">
                {petRoster.map((p) => {
                  const selected = selectedTeamPetIds.includes(p.id);
                  const isMain = p.id === petState.activePetId;
                  return (
                    <button
                      key={`team-${p.id}`}
                      type="button"
                      onClick={() => toggleTeamPetSelection(p.id)}
                      className={`rounded-xl border p-2 flex items-center justify-between gap-2 text-left transition-colors cursor-pointer ${
                        selected
                          ? 'bg-[#E7F8F2] border-[#008069]'
                          : 'bg-white border-[#E6ECE9] hover:border-[#008069]/45'
                      }`}
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <PetVectorCharacter
                          species={p.species}
                          level={p.level}
                          equippedAccessory={p.equippedAccessory ?? null}
                          size={30}
                          className="shrink-0"
                        />
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-[#111B21] truncate">
                            {isMain ? `★ ${p.name}` : p.name}
                          </p>
                          <p className="text-[10px] text-[#54656F]">Lv.{p.level}</p>
                        </div>
                      </div>
                      {selected ? (
                        <CheckSquare className="w-4 h-4 text-[#008069] shrink-0" />
                      ) : (
                        <Square className="w-4 h-4 text-[#8696A0] shrink-0" />
                      )}
                    </button>
                  );
                })}
              </div>

              <div className="text-[11px] font-semibold text-[#008069] flex flex-wrap gap-x-3 gap-y-0.5">
                <span>
                  {selectedTeamPetIds.length >= 3
                    ? t.petTeamBattleReward3
                    : t.petTeamBattleReward2}
                </span>
              </div>

              <button
                type="button"
                disabled={remainingDailyTeamBattle <= 0 || selectedTeamPetIds.length < 2}
                onClick={handleStartTeamBattle}
                className="w-full min-h-[42px] py-2.5 px-4 rounded-xl bg-amber-500 hover:bg-amber-600 disabled:bg-[#E6ECE9] disabled:text-[#667781] text-white text-xs font-bold transition-colors cursor-pointer disabled:cursor-not-allowed tabular-nums"
              >
                {remainingDailyTeamBattle <= 0
                  ? t.petTeamBattleQuotaFull
                  : t.petTeamBattleStartBtn.replace(
                      '{n}',
                      String(Math.min(3, Math.max(2, selectedTeamPetIds.length)))
                    )}
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={() => {
                setShopInitialCategory('eggs');
                setShopOpen(true);
              }}
              className="w-full min-h-[40px] px-4 py-2 rounded-xl bg-amber-50 hover:bg-amber-100 border border-amber-200 text-amber-900 text-xs font-bold transition-colors cursor-pointer"
            >
              {t.petShopEggBuyBtn}
            </button>
          )}
        </section>

        <section className="rounded-2xl border border-[#E6ECE9] bg-white p-4 space-y-3.5">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#008069]/10 text-[#008069] flex items-center justify-center shrink-0">
              <Users className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-display text-sm font-bold text-[#111B21]">
                {t.petInviteFriendTitle}
              </h3>
              <p className="text-xs text-[#54656F]">
                {t.petInviteFriendDescPrefix}{' '}
                <strong className="text-[#008069]">{t.petInviteFriendDescReward}</strong>
              </p>
            </div>
          </div>

          {(sortedFriendsWithPresence.length === 0 || onlineFriendsCount === 0) && (
            <div className="rounded-xl bg-[#F8FAFB] border border-[#E6ECE9] px-3.5 py-3 text-xs text-[#54656F] leading-relaxed text-center">
              {t.petNoOnlineFriends}
            </div>
          )}

          {sortedFriendsWithPresence.length > 0 && (
            <div className="divide-y divide-[#F0F2F5] max-h-52 overflow-y-auto ssm-scroll">
              {sortedFriendsWithPresence.map(({ friend, isOnline }) => {
                const isWaitingThisFriend = outgoingPendingPetInvite?.toUid === friend.uid;
                const isInviting = invitingUid === friend.uid;
                const canInvite =
                  isOnline &&
                  !Boolean(outgoingPendingPetInvite) &&
                  !isInviting;

                return (
                  <div
                    key={`pb-${friend.uid}`}
                    className="py-2.5 flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <Avatar
                        name={friend.displayName}
                        color={friend.avatarColor}
                        photoURL={friend.photoURL}
                        size="sm"
                        isOnline={isOnline}
                        showOnlineIndicator
                      />
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-[#111B21] truncate">
                          {friend.displayName}
                        </p>
                        <div className="flex items-center gap-1.5 mt-0.5">
                          <span
                            className={`w-2 h-2 rounded-full shrink-0 ${
                              isOnline ? 'bg-[#25D366]' : 'bg-[#8696A0]'
                            }`}
                            aria-hidden="true"
                          />
                          <span
                            className={`text-[11px] font-medium ${
                              isOnline ? 'text-[#008069]' : 'text-[#667781]'
                            }`}
                          >
                            {isOnline ? t.online : t.offline}
                          </span>
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={!canInvite}
                      onClick={() =>
                        void handleInvitePetBattleFriend({
                          uid: friend.uid,
                          displayName: friend.displayName,
                          photoURL: friend.photoURL ?? null,
                        })
                      }
                      className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap shrink-0 min-h-[36px] ${
                        !isOnline
                          ? 'bg-[#F0F2F5] text-[#667781] cursor-not-allowed'
                          : 'bg-[#008069] hover:bg-[#006B57] disabled:opacity-50 text-white cursor-pointer disabled:cursor-not-allowed'
                      }`}
                    >
                      {!isOnline
                        ? t.offline
                        : isWaitingThisFriend
                          ? t.gameWaitingStatus
                          : isInviting
                            ? t.gameInvitingStatus
                            : t.petInviteDuelBtn}
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>
    );
  };

  // TAB 4: PET TEMAN
  const renderFriendPetsTab = () => {
    const friends = currentUser.friends || [];
    const todayStr = getTodayLocalDateStr(new Date(nowMs));
    const visitedTodayList =
      petState.visitedFriendsDate === todayStr ? (petState.visitedFriendsToday ?? []) : [];

    return (
      <div className="p-4 sm:p-5 space-y-4">
        <div className="flex items-center justify-between gap-2 bg-[#F8FAFB] border border-[#E6ECE9] rounded-xl px-3.5 py-2.5">
          <div>
            <h3 className="text-xs font-bold text-[#111B21]">{t.visitFriendsHeaderTitle}</h3>
            <p className="text-[11px] text-[#54656F]">
              {t.petFriendsPetHint}
            </p>
          </div>
          <button
            type="button"
            onClick={() => void loadFriendPets()}
            disabled={loadingFriendPets}
            aria-label={t.petFriendsRefreshAria}
            className="w-8 h-8 rounded-lg border border-[#D1D7DB] bg-white hover:bg-[#F0F2F5] text-[#54656F] flex items-center justify-center transition-colors cursor-pointer shrink-0"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loadingFriendPets ? 'animate-spin' : ''}`} />
          </button>
        </div>

        {visitOverlay && (
          <div className="relative rounded-2xl border border-[#008069]/30 bg-gradient-to-b from-[#E7F8F2] to-[#F4FBF7] p-4 text-center overflow-hidden">
            <div className="flex items-center justify-center gap-4 py-1">
              <div className="ssm-pet-cheer">
                <PetVectorCharacter
                  species={petState.species}
                  level={petState.level}
                  equippedAccessory={equippedAccessory}
                  isHappy
                  size={68}
                />
              </div>
              <div className="flex flex-col items-center">
                <span className="text-xl ssm-greet-float" aria-hidden="true">
                  💖
                </span>
                <span className="text-[11px] font-bold text-[#008069]">{t.petHeartBubble}</span>
              </div>
              <div className="scale-x-[-1] ssm-pet-cheer">
                <PetVectorCharacter
                  species={visitOverlay.friendPetSpecies}
                  level={visitOverlay.friendPetLevel}
                  equippedAccessory={visitOverlay.friendPetAccessory ?? null}
                  isHappy
                  size={68}
                />
              </div>
            </div>
            <p className="text-xs font-bold text-[#005C4B] mt-1">
              {t.petGreetBanner
                .replace('{myPet}', petState.name)
                .replace('{friendPet}', visitOverlay.friendPetName)
                .replace('{friendName}', visitOverlay.friendName)}
            </p>
          </div>
        )}

        {friends.length === 0 ? (
          <div className="rounded-2xl border border-[#E6ECE9] bg-[#F8FAFB] p-6 text-center space-y-1.5">
            <p className="text-sm font-bold text-[#111B21]">{t.noFriendsYetPet}</p>
            <p className="text-xs text-[#54656F]">
              {t.petNoFriendsDesc}
            </p>
          </div>
        ) : loadingFriendPets ? (
          <div className="space-y-2.5">
            {friends.slice(0, 3).map((f) => (
              <div
                key={`skel-${f.uid}`}
                className="h-20 rounded-2xl border border-[#E6ECE9] bg-[#F8FAFB] animate-pulse"
              />
            ))}
          </div>
        ) : (
          <div className="space-y-2.5">
            {friends.map((friend) => {
              const friendPet = friendPetsByUid[friend.uid] ?? null;
              const hasPet = Boolean(friendPet);
              const friendStage = friendPet
                ? getPetEvolutionStage(friendPet.species, friendPet.level, language)
                : null;
              const visitedToday = visitedTodayList.includes(friend.uid);
              const isBusy = visitingFriendUid === friend.uid;

              return (
                <div
                  key={`fp-${friend.uid}`}
                  className="rounded-2xl border border-[#E6ECE9] bg-white p-3.5 flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`w-12 h-12 rounded-xl bg-[#F8FAFB] border border-[#E6ECE9] flex items-center justify-center shrink-0 overflow-hidden ${
                        hasPet ? '' : 'opacity-40 grayscale'
                      }`}
                    >
                      {friendPet ? (
                        <PetVectorCharacter
                          species={friendPet.species}
                          level={friendPet.level}
                          equippedAccessory={friendPet.equippedAccessory ?? null}
                          size={44}
                        />
                      ) : (
                        <span className="text-2xl select-none" aria-hidden="true">
                          🐾
                        </span>
                      )}
                    </div>

                    <div className="min-w-0">
                      <p className="text-xs font-bold text-[#111B21] truncate">
                        {friend.displayName}
                      </p>
                      {friendPet && friendStage ? (
                        <>
                          <p className="text-xs font-semibold text-[#008069] truncate">
                            {friendPet.name} · Lv. {friendPet.level}
                          </p>
                          <p className="text-[11px] text-[#667781] truncate">
                            {friendStage.stageTitle}
                          </p>
                        </>
                      ) : (
                        <p className="text-[11px] text-[#667781] mt-0.5">
                          {t.noFriendPet}
                        </p>
                      )}
                    </div>
                  </div>

                  {hasPet ? (
                    <button
                      type="button"
                      disabled={visitedToday || isBusy}
                      onClick={() => void handleVisitFriendPet(friend, friendPet)}
                      className={`min-h-[40px] px-3 py-2 rounded-xl text-xs font-bold shrink-0 whitespace-nowrap transition-colors ${
                        visitedToday
                          ? 'bg-[#D9FDD3] text-[#005C4B] cursor-default'
                          : 'bg-[#008069] hover:bg-[#006B57] disabled:opacity-60 text-white cursor-pointer'
                      }`}
                    >
                      {visitedToday
                        ? t.alreadyVisited
                        : isBusy
                          ? t.petVisitingBtn
                          : t.petVisitActionBtn}
                    </button>
                  ) : (
                    <button
                      type="button"
                      aria-disabled="true"
                      onClick={() => showToast(t.petNoPetToast)}
                      className="min-h-[40px] px-3 py-2 rounded-xl bg-[#F0F2F5] text-[#667781] text-xs font-semibold shrink-0 whitespace-nowrap opacity-80 cursor-not-allowed"
                    >
                      {t.petNoPetBtn}
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    );
  };

  const isInActiveSubView =
    Boolean(activePetBattle) ||
    Boolean(bossRaidViewDate) ||
    Boolean(teamBattleMatch) ||
    (petBattleSoloActive && Boolean(soloBattle)) ||
    activeTrainingGame !== 'none';

  const modalWidthClass =
    activePetBattle ||
    bossRaidViewDate ||
    teamBattleMatch ||
    petBattleSoloActive ||
    activeTrainingGame !== 'none'
      ? 'max-w-lg'
      : 'max-w-md';

  const headerTitle = activePetBattle
    ? t.petBattleTab
    : bossRaidViewDate
      ? t.bossRaidArenaTitle
      : teamBattleMatch
        ? t.petTeamArenaTitle
        : petBattleSoloActive
          ? t.wildMonsterArena
          : activeTrainingGame === 'runner'
            ? t.runnerGameTitle
            : activeTrainingGame === 'timing'
              ? t.timingGameTitle
              : t.myPetTitle;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="ssm-my-pet-title"
    >
      <div
        className="fixed inset-0 bg-black/45 backdrop-blur-[1px]"
        onClick={activePetBattle ? undefined : handleCloseModal}
        aria-hidden="true"
      />

      <div
        className={`relative z-10 w-full ${modalWidthClass} bg-white rounded-2xl shadow-2xl border border-black/5 overflow-hidden flex flex-col max-h-[92vh]`}
      >
        {/* Header */}
        <header className="bg-[#008069] text-white px-4 sm:px-5 py-3.5 flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-full bg-white/15 flex items-center justify-center shrink-0 overflow-hidden">
              <PetVectorCharacter
                species={petState.species}
                level={petState.level}
                isExplorer={isExpeditionRunning}
                equippedAccessory={equippedAccessory}
                size={28}
              />
            </div>
            <div className="min-w-0">
              <h2
                id="ssm-my-pet-title"
                className="font-display text-base font-semibold truncate"
              >
                {headerTitle}
              </h2>
              <p className="text-[11px] text-white/85 truncate">
                {stage.stageTitle} · Lv. {petState.level}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <div className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white/15 text-white text-xs font-bold tabular-nums">
              <Coins className="w-3.5 h-3.5 text-amber-300 shrink-0" />
              <span>{t.petCoinsDisplay.replace('{n}', String(petState.coins))}</span>
            </div>
            <button
              type="button"
              onClick={() => {
                setIsSoundEnabled((prev) => {
                  const next = !prev;
                  if (next) {
                    unlockGameAudio();
                    if (isInPetBattleArena) {
                      startBattleBgm();
                    } else {
                      startCozyPetBgm();
                    }
                  } else {
                    stopGameBgm();
                    stopCozyPetBgm();
                  }
                  return next;
                });
              }}
              aria-label={isSoundEnabled ? t.petSoundMuteAria : t.petSoundUnmuteAria}
              title={isSoundEnabled ? t.gameSoundOnTitle : t.gameSoundOffTitle}
              className="w-8 h-8 rounded-full flex items-center justify-center hover:bg-white/15 transition-colors cursor-pointer"
            >
              {isSoundEnabled ? (
                <Volume2 className="w-4 h-4" />
              ) : (
                <VolumeX className="w-4 h-4" />
              )}
            </button>
            <button
              type="button"
              onClick={handleCloseModal}
              aria-label={t.petCloseAria}
              className="w-9 h-9 -mr-1.5 rounded-full flex items-center justify-center hover:bg-white/15 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </header>

        {/* 4-Tab Bar */}
        {!isInActiveSubView && (
          <nav
            aria-label={t.petNavAria}
            className="grid grid-cols-4 bg-[#F0F2F5] border-b border-[#E6ECE9] shrink-0"
          >
            {(
              [
                { id: 'care', label: `🐾 ${t.petCareTab}`, badge: isExpeditionReadyToClaim ? '!' : null },
                {
                  id: 'train_mission',
                  label: `🏋️ ${t.petTrainTab}`,
                  badge: hasReadyMissionToClaim ? '!' : null,
                },
                {
                  id: 'battle',
                  label: `⚔️ ${t.petBattleTab}`,
                  badge:
                    incomingPetInvites.length > 0
                      ? String(incomingPetInvites.length)
                      : canClaimBossRaidReward(todayBossRaid, currentUser.uid, nowMs) ||
                          canClaimBossRaidReward(pendingBossRaid, currentUser.uid, nowMs) ||
                          (bossRaidTimeStatus.isOpen && todayBossRaid?.status !== 'cleared')
                        ? '!'
                        : null,
                },
                { id: 'friends', label: `👋 ${t.petFriendsTab}`, badge: null },
              ] as const
            ).map((tab) => {
              const isSelected = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    setBattleError(null);
                    setActiveTab(tab.id);
                  }}
                  className={`relative min-h-[44px] px-1.5 py-2.5 text-[11px] sm:text-xs font-bold flex items-center justify-center gap-1 whitespace-nowrap border-b-2 transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-white text-[#008069] border-[#008069]'
                      : 'text-[#54656F] border-transparent hover:text-[#111B21] hover:bg-white/50'
                  }`}
                >
                  <span>{tab.label}</span>
                  {tab.badge && (
                    <span className="min-w-[16px] h-4 px-1 rounded-full bg-red-600 text-white text-[10px] font-bold flex items-center justify-center">
                      {tab.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        )}

        {/* Active Body Content */}
        <div className="flex-1 overflow-y-auto ssm-scroll">
          {activePetBattle
            ? renderMultiplayerPetBattle(activePetBattle)
            : bossRaidViewDate
              ? (
                <PetBossRaidArena
                  currentUser={currentUser}
                  petState={petState}
                  raid={
                    bossRaidViewDate === todayBossDateStr
                      ? todayBossRaid
                      : pendingBossRaid
                  }
                  targetDateStr={bossRaidViewDate}
                  timeStatus={bossRaidTimeStatus}
                  nowMs={nowMs}
                  isSoundEnabled={isSoundEnabled}
                  onPetUpdated={(nextPet) => {
                    const normalized = normalizePet(nextPet, Date.now());
                    petStateRef.current = normalized;
                    setPetState(normalized);
                  }}
                  onParticipatedDate={(dateStr) => {
                    commitPetUpdate((prev, now) => ({
                      ...prev,
                      bossRaidDate: dateStr,
                      lastUpdated: now,
                    }));
                  }}
                  onShowToast={(msg) => showToast(msg)}
                  onBack={() => {
                    setBossRaidViewDate(null);
                    setActiveTab('battle');
                  }}
                />
              )
              : teamBattleMatch
                ? (
                  <PetTeamBattleArena
                    initialAllies={teamBattleMatch.allies}
                    initialEnemies={teamBattleMatch.enemies}
                    mainPetName={petState.name}
                    rewardXp={teamBattleMatch.rewardXp}
                    rewardCoins={teamBattleMatch.rewardCoins}
                    isSoundEnabled={isSoundEnabled}
                    onFinish={(didWin) => {
                      awardPetAfterBattle({
                        didWin,
                        xpGain: teamBattleMatch.rewardXp,
                        coinsGain: teamBattleMatch.rewardCoins,
                        isSoloMonster: false,
                      });
                    }}
                    onExit={() => {
                      setTeamBattleMatch(null);
                      setActiveTab('battle');
                    }}
                  />
                )
              : petBattleSoloActive && soloBattle
              ? (
                <PetBattleArena
                  mode="bot"
                  leftPet={soloBattle.playerPet}
                  rightPet={soloBattle.monsterPet}
                  leftHp={soloBattle.playerHp}
                  rightHp={soloBattle.monsterHp}
                  leftCooldown={soloBattle.playerCooldown}
                  rightCooldown={soloBattle.monsterCooldown}
                  leftDefending={soloBattle.playerDefending}
                  rightDefending={soloBattle.monsterDefending}
                  leftOwnerLabel={t.youLabel}
                  rightOwnerLabel={t.petWildMonsterOwner}
                  isMyTurn={soloBattle.turn === 'player'}
                  isBotThinking={soloBattle.turn === 'bot' && !soloBattle.winner}
                  isFinished={Boolean(soloBattle.winner)}
                  didIWin={soloBattle.winner === 'player'}
                  lastAction={soloBattle.lastAction}
                  lastLog={
                    soloBattle.lastAction === null
                      ? t.petMonsterAppeared
                          .replace(
                            '{monster}',
                            getWildMonsterDisplayName(
                              soloBattle.monsterPet.species,
                              soloBattle.monsterPet.name,
                              language
                            )
                          )
                          .replace('{pet}', soloBattle.playerPet.name)
                      : soloBattle.lastLog
                  }
                  rematchDisabled={remainingDailyMonster <= 0}
                  rematchLabel={
                    remainingDailyMonster > 0
                      ? t.petRematchCount.replace('{n}', String(remainingDailyMonster))
                      : t.petRematchQuotaEmpty
                  }
                  isSoundEnabled={isSoundEnabled}
                  onAction={handleSoloBattleAction}
                  onRematch={startSoloPetBattle}
                  onExit={() => {
                    setPetBattleSoloActive(false);
                    setSoloBattle(null);
                    setActiveTab('battle');
                  }}
                />
              )
              : activeTrainingGame === 'runner'
                ? (
                  <PetRunnerGame
                    petName={petState.name}
                    species={petState.species}
                    level={petState.level}
                    isSoundEnabled={isSoundEnabled}
                    onSuccess={handleRunnerSuccess}
                    onBack={() => setActiveTrainingGame('none')}
                  />
                )
                : activeTrainingGame === 'timing'
                  ? (
                    <PetTimingTraining
                      petName={petState.name}
                      species={petState.species}
                      level={petState.level}
                      isSoundEnabled={isSoundEnabled}
                      onSuccess={handleTimingSuccess}
                      onBack={() => setActiveTrainingGame('none')}
                    />
                  )
                  : activeTab === 'care'
                    ? renderCareTab()
                    : activeTab === 'train_mission'
                      ? renderTrainAndMissionTab()
                      : activeTab === 'battle'
                        ? renderBattleHubTab()
                        : renderFriendPetsTab()}
        </div>

        {/* Floating Non-Intrusive Toast */}
        {rewardToast && (
          <div
            role="status"
            aria-live="polite"
            className="pointer-events-none absolute top-16 left-1/2 -translate-x-1/2 z-30 max-w-[90%] px-3.5 py-2 rounded-xl bg-[#111B21]/92 text-white text-xs font-semibold shadow-lg text-center"
          >
            {rewardToast}
          </div>
        )}
      </div>

      {/* Toko Central (Accessories, Pet Eggs, More) */}
      <PetCentralShopModal
        key={`${shopOpen ? 'open' : 'closed'}-${shopInitialCategory}`}
        isOpen={shopOpen}
        petState={petState}
        saving={saving}
        nowMs={nowMs}
        initialCategory={shopInitialCategory}
        onClose={() => setShopOpen(false)}
        onBuyOrToggleAccessory={handleBuyOrToggleAccessory}
        onBuyEgg={handleBuyEgg}
      />

      {/* Rename & Species Picker Sub-Modal */}
      {customizeOpen && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="ssm-pet-customize-title"
        >
          <div
            className="fixed inset-0 bg-black/45"
            onClick={() => setCustomizeOpen(false)}
            aria-hidden="true"
          />
          <form
            onSubmit={handleSaveCustomize}
            className="relative z-10 w-full max-w-sm bg-white rounded-2xl shadow-2xl border border-black/10 overflow-hidden"
          >
            <header className="bg-[#008069] text-white px-4 py-3.5 flex items-center justify-between">
              <h4
                id="ssm-pet-customize-title"
                className="font-display text-sm font-semibold"
              >
                {t.petCustomizeHeader}
              </h4>
              <button
                type="button"
                onClick={() => setCustomizeOpen(false)}
                aria-label={t.petCustomizeCloseAria}
                className="w-8 h-8 -mr-1 rounded-full flex items-center justify-center hover:bg-white/15 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </header>

            <div className="p-4 space-y-4">
              <div className="space-y-1.5">
                <label
                  htmlFor="ssm-pet-name-input"
                  className="block text-xs font-semibold text-[#3B4A54]"
                >
                  {t.petCustomizeNameLabel}
                </label>
                <input
                  id="ssm-pet-name-input"
                  type="text"
                  maxLength={30}
                  value={draftName}
                  onChange={(e) => setDraftName(e.target.value)}
                  placeholder={t.petCustomizeNamePlaceholder}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#D1D7DB] focus:outline-none focus:border-[#008069] text-sm text-[#111B21]"
                />
              </div>

              {canChangeCustomizeSpecies ? (
                <div className="space-y-1.5">
                  <p className="text-xs font-semibold text-[#3B4A54]">
                    {t.petCustomizeSpeciesLabel}
                  </p>
                  <div className="grid grid-cols-2 gap-2">
                    {PET_SPECIES_OPTIONS.map((opt) => {
                      const previewStage = getPetEvolutionStage(opt.id, petState.level, language);
                      const isSelected = draftSpecies === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => setDraftSpecies(opt.id)}
                          className={`p-2 rounded-xl border text-left flex items-center gap-2 transition-all cursor-pointer ${
                            isSelected
                              ? 'bg-[#E7F8F2] border-[#008069] ring-1 ring-[#008069]'
                              : 'bg-[#F8FAFB] border-[#E6ECE9] hover:bg-[#F0F2F5]'
                          }`}
                        >
                          <PetVectorCharacter
                            species={opt.id}
                            level={petState.level}
                            equippedAccessory={equippedAccessory}
                            size={40}
                            className="shrink-0"
                          />
                          <div className="min-w-0">
                            <p className="text-xs font-bold text-[#111B21] truncate">
                              {language === 'en' ? opt.labelEn : opt.label}
                            </p>
                            <p className="text-[10px] text-[#54656F] truncate">
                              {previewStage.stageTitle}
                            </p>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ) : (
                <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 flex items-center gap-2.5">
                  <PetVectorCharacter
                    species={petState.species}
                    level={petState.level}
                    equippedAccessory={equippedAccessory}
                    size={42}
                    className="shrink-0"
                  />
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-[#111B21]">
                      {language === 'en'
                        ? getPetSpeciesMeta(petState.species).labelEn
                        : getPetSpeciesMeta(petState.species).label}{' '}
                      ({stage.stageTitle})
                    </p>
                    <p className="text-[11px] text-amber-900 leading-snug">
                      {t.petCustomizeEggSpeciesLocked}
                    </p>
                  </div>
                </div>
              )}

              <div className="flex items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setCustomizeOpen(false)}
                  className="flex-1 min-h-[40px] py-2 px-3 rounded-xl border border-[#D1D7DB] bg-white hover:bg-[#F0F2F5] text-xs font-semibold text-[#111B21] transition-colors cursor-pointer"
                >
                  {t.cancel}
                </button>
                <button
                  type="submit"
                  className="flex-1 min-h-[40px] py-2 px-3 rounded-xl bg-[#008069] hover:bg-[#006B57] text-white text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                >
                  <Check className="w-4 h-4" />
                  <span>{t.save}</span>
                </button>
              </div>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
```[cite: 15]

---

### 2. `PetCentralShopModal.tsx`

```tsx
import React, { useState } from 'react';
import { Egg, ShoppingBag, Sparkles, X } from 'lucide-react';
import { useTranslation } from '../i18n/LanguageContext';
import type { PetAccessoryId, UserPet } from '../types/chat';
import {
  EGG_PET_SPECIES_OPTIONS,
  PET_ACCESSORY_OPTIONS,
  PET_EGG_PRICE,
  formatCountdownHhMmSs,
} from '../utils/petUtils';
import { MysteryEggVector, PetVectorCharacter } from './PetVectorArt';

type CentralShopCategory = 'accessories' | 'eggs' | 'more';

interface PetCentralShopModalProps {
  isOpen: boolean;
  petState: UserPet;
  saving: boolean;
  nowMs: number;
  initialCategory?: CentralShopCategory;
  onClose: () => void;
  onBuyOrToggleAccessory: (accessoryId: PetAccessoryId) => void;
  onBuyEgg: () => void;
}

export const PetCentralShopModal: React.FC<PetCentralShopModalProps> = ({
  isOpen,
  petState,
  saving,
  nowMs,
  initialCategory = 'accessories',
  onClose,
  onBuyOrToggleAccessory,
  onBuyEgg,
}) => {
  const { t, language } = useTranslation();
  const [category, setCategory] = useState<CentralShopCategory>(initialCategory);

  if (!isOpen) return null;

  const ownedAccessoriesSet = new Set<PetAccessoryId>(petState.ownedAccessories ?? []);
  const equippedAccessory = petState.equippedAccessory ?? null;
  const isActivePetFromEgg = petState.obtainedFrom === 'egg';
  const ownedEggs = petState.ownedEggs ?? 0;
  const isIncubating =
    typeof petState.incubatingEggEndsAt === 'number' && petState.incubatingEggEndsAt > 0;
  const incubationRemainingMs = isIncubating
    ? Math.max(0, (petState.incubatingEggEndsAt ?? 0) - nowMs)
    : 0;
  const canAffordEgg = petState.coins >= PET_EGG_PRICE;

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="ssm-pet-shop-title"
    >
      <div
        className="fixed inset-0 bg-black/45"
        onClick={onClose}
        aria-hidden="true"
      />
      <div className="relative z-10 w-full max-w-sm bg-white rounded-2xl shadow-2xl border border-black/10 overflow-hidden flex flex-col max-h-[86vh]">
        <header className="bg-[#008069] text-white px-4 py-3.5 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2">
            <ShoppingBag className="w-4 h-4" />
            <h4
              id="ssm-pet-shop-title"
              className="font-display text-sm font-semibold"
            >
              {t.shopModalTitle}
            </h4>
          </div>
          <div className="flex items-center gap-2">
            <span className="px-2 py-0.5 rounded-md bg-white/15 text-xs font-bold tabular-nums">
              🪙 {petState.coins}
            </span>
            <button
              type="button"
              onClick={onClose}
              aria-label={t.petShopCloseAria}
              className="w-8 h-8 -mr-1 rounded-full flex items-center justify-center hover:bg-white/15 transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </header>

        {/* Category Tabs */}
        <div className="grid grid-cols-3 bg-[#F0F2F5] border-b border-[#E6ECE9] shrink-0">
          {(
            [
              { id: 'accessories', label: t.petShopTabAccessories },
              { id: 'eggs', label: t.petShopTabEggs },
              { id: 'more', label: t.petShopTabMore },
            ] as const
          ).map((tab) => {
            const active = category === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setCategory(tab.id)}
                className={`min-h-[40px] px-2 py-2 text-[11px] font-bold border-b-2 transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? 'bg-white text-[#008069] border-[#008069]'
                    : 'text-[#54656F] border-transparent hover:text-[#111B21]'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {category === 'accessories' && (
          <>
            {/* Live Preview Banner */}
            <div className="bg-gradient-to-b from-[#E7F8F2] to-[#F8FAFB] border-b border-[#E6ECE9] px-4 py-3 flex items-center gap-3 shrink-0">
              <div className="w-16 h-16 rounded-2xl bg-white border border-[#E6ECE9] flex items-center justify-center shrink-0">
                <PetVectorCharacter
                  species={petState.species}
                  level={petState.level}
                  equippedAccessory={equippedAccessory}
                  isHappy
                  size={56}
                />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <p className="text-xs font-bold text-[#111B21] truncate">
                    {petState.name}
                  </p>
                  {isActivePetFromEgg && (
                    <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-amber-100 text-amber-900 border border-amber-300/80 shrink-0">
                      🐣 {t.petEggOriginBadge}
                    </span>
                  )}
                </div>
                <p className="text-[11px] text-[#008069] font-semibold">
                  {equippedAccessory
                    ? (() => {
                        const found = PET_ACCESSORY_OPTIONS.find(
                          (a) => a.id === equippedAccessory
                        );
                        const accName = found
                          ? language === 'en'
                            ? found.nameEn
                            : found.name
                          : '';
                        return t.petShopWearing.replace('{item}', accName);
                      })()
                    : t.petShopNotWearing}
                </p>
                <p className="text-[10px] text-[#54656F] mt-0.5">
                  {t.petShopPreviewHint}
                </p>
              </div>
            </div>

            {/* Accessory Catalog */}
            <div className="p-3.5 space-y-2 overflow-y-auto ssm-scroll">
              {PET_ACCESSORY_OPTIONS.map((item) => {
                const isOwned = ownedAccessoriesSet.has(item.id);
                const isEquipped = equippedAccessory === item.id;
                const canAfford = petState.coins >= item.price;
                const itemName = language === 'en' ? item.nameEn : item.name;
                const itemDesc = language === 'en' ? item.descriptionEn : item.description;

                return (
                  <div
                    key={item.id}
                    className={`rounded-xl border p-2.5 flex items-center justify-between gap-2.5 transition-colors ${
                      isEquipped
                        ? 'bg-[#E7F8F2] border-[#008069]'
                        : 'bg-white border-[#E6ECE9]'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-11 h-11 rounded-xl bg-[#F8FAFB] border border-[#E6ECE9] flex items-center justify-center shrink-0">
                        <PetVectorCharacter
                          species={petState.species}
                          level={petState.level}
                          equippedAccessory={item.id}
                          size={38}
                        />
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-[#111B21] truncate">
                          {item.emoji} {itemName}
                        </p>
                        <p className="text-[11px] text-[#54656F] truncate">
                          {itemDesc}
                        </p>
                        {!isOwned && (
                          <p className="text-[11px] font-bold text-amber-700 mt-0.5 tabular-nums">
                            {t.petShopPrice.replace('{price}', String(item.price))}
                          </p>
                        )}
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={(!isOwned && !canAfford) || saving}
                      onClick={() => onBuyOrToggleAccessory(item.id)}
                      className={`min-h-[36px] px-3 py-1.5 rounded-xl text-xs font-bold shrink-0 whitespace-nowrap transition-colors ${
                        isEquipped
                          ? 'bg-white border border-[#008069] text-[#008069] hover:bg-red-50 hover:border-red-300 hover:text-red-600 cursor-pointer'
                          : isOwned
                            ? 'bg-[#008069] hover:bg-[#006B57] text-white cursor-pointer'
                            : canAfford
                              ? 'bg-amber-500 hover:bg-amber-600 text-white cursor-pointer'
                              : 'bg-[#F0F2F5] text-[#667781] cursor-not-allowed'
                      }`}
                    >
                      {isEquipped
                        ? t.petShopUnequipBtn
                        : isOwned
                          ? t.petShopEquipBtn
                          : t.petShopBuyBtn.replace('{price}', String(item.price))}
                    </button>
                  </div>
                );
              })}
            </div>
          </>
        )}

        {category === 'eggs' && (
          <div className="p-3.5 space-y-3 overflow-y-auto ssm-scroll">
            <div className="rounded-2xl border border-amber-200 bg-gradient-to-b from-amber-50 to-white p-3.5 space-y-3">
              <div className="flex items-center gap-3">
                <div className="w-16 h-16 rounded-2xl bg-white border border-amber-200 flex items-center justify-center shrink-0">
                  <MysteryEggVector status="idle" size={54} />
                </div>
                <div className="min-w-0 flex-1 space-y-1">
                  <h5 className="font-display text-sm font-bold text-[#111B21]">
                    {t.petShopEggCardTitle}
                  </h5>
                  <p className="text-[11px] text-[#54656F] leading-snug">
                    {t.petShopEggCardDesc}
                  </p>
                  <p className="text-[11px] font-bold text-amber-700 tabular-nums">
                    {t.petShopEggPriceTag}
                  </p>
                </div>
              </div>

              <div className="flex items-center justify-between gap-2 text-[11px] font-semibold bg-white/90 border border-amber-200/80 rounded-xl px-3 py-2">
                <span className="text-[#3B4A54] flex items-center gap-1.5">
                  <Egg className="w-3.5 h-3.5 text-amber-600" />
                  <span>{t.petShopEggOwnedLabel.replace('{n}', String(ownedEggs))}</span>
                </span>
                <span className="font-bold text-[#008069] tabular-nums">
                  🪙 {petState.coins}
                </span>
              </div>

              {isIncubating && (
                <p className="text-[11px] text-amber-900 bg-amber-100/70 border border-amber-200 rounded-xl px-3 py-2 font-medium tabular-nums">
                  {t.petShopEggIncubatingNote.replace(
                    '{time}',
                    incubationRemainingMs <= 0
                      ? '00:00:00'
                      : formatCountdownHhMmSs(incubationRemainingMs)
                  )}
                </p>
              )}

              <button
                type="button"
                disabled={!canAffordEgg || saving}
                onClick={onBuyEgg}
                className={`w-full min-h-[42px] px-4 py-2.5 rounded-xl text-xs font-bold transition-colors ${
                  canAffordEgg
                    ? 'bg-amber-500 hover:bg-amber-600 text-white cursor-pointer'
                    : 'bg-[#E6ECE9] text-[#667781] cursor-not-allowed'
                }`}
              >
                {t.petShopEggBuyBtn}
              </button>
            </div>

            <div className="rounded-2xl border border-amber-200/80 bg-[#F8FAFB] p-3 space-y-2.5">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-xs font-bold text-[#111B21]">
                    {t.petShopEggPoolTitle}
                  </p>
                  <p className="text-[11px] text-[#54656F] leading-snug">
                    {t.petShopEggPoolDesc}
                  </p>
                </div>
                <span className="shrink-0 px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[10px] font-extrabold tabular-nums">
                  {EGG_PET_SPECIES_OPTIONS.length} ???
                </span>
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                {EGG_PET_SPECIES_OPTIONS.map((sp, idx) => (
                  <div
                    key={sp.id}
                    className="rounded-xl border border-[#E6ECE9] bg-white px-2.5 py-2 flex items-center gap-2 select-none"
                    aria-label={
                      language === 'en'
                        ? `Mystery animal #${idx + 1}, hidden until hatched`
                        : `Hewan misteri #${idx + 1}, tersembunyi sampai menetas`
                    }
                  >
                    <div className="w-7 h-7 rounded-lg bg-amber-50 border border-amber-200/80 flex items-center justify-center shrink-0 text-xs font-black text-amber-700">
                      ?
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-[11px] font-bold text-[#3B4A54] truncate">
                        {language === 'en' ? `Mystery #${idx + 1}` : `Misteri #${idx + 1}`}
                      </p>
                      <p className="text-[10px] font-medium text-[#8696A0] truncate">
                        {language === 'en' ? '??? · Hatches from Egg' : '??? · Menetas dari Telur'}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {category === 'more' && (
          <div className="p-6 text-center space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-[#E7F8F2] text-[#008069] mx-auto flex items-center justify-center">
              <Sparkles className="w-6 h-6" />
            </div>
            <h5 className="font-display text-sm font-bold text-[#111B21]">
              {t.petShopMoreTitle}
            </h5>
            <p className="text-xs text-[#54656F] leading-relaxed">
              {t.petShopMoreDesc}
            </p>
          </div>
        )}
      </div>
    </div>
  );
};