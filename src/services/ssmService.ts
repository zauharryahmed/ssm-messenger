import {
  Timestamp,
  arrayRemove,
  arrayUnion,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  increment,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  EmailAuthProvider,
  deleteUser,
  reauthenticateWithCredential,
  type User,
} from 'firebase/auth';
import { auth, db } from '../firebase.js';
import type {
  ChatMessage,
  FriendEntry,
  FriendRequest,
  GameInvite,
  MessageLocation,
  MessageReplyTo,
  MessageType,
  PinDirectoryEntry,
  TicTacToeCell,
  TicTacToeWinner,
  UserPet,
  UserProfile,
} from '../types/chat';
import type {
  HeroId,
  MiniChessRoom,
  MiniChessRoomBot,
  MiniChessRoomBotState,
  MiniChessRoomParticipantState,
  MiniChessRoomPlayer,
} from '../games/ssmMiniChess/types';
import { OperationType, handleFirestoreError } from '../utils/firestoreErrors';
import { applyPetDecay, applyPetXpAndCoins, normalizePet } from '../utils/petUtils';
import {
  BOSS_MONSTER_ARCHETYPES,
  BOSS_RAID_HP_BY_LEVEL,
  BOSS_RAID_MAX_LEVEL,
  BOSS_RAID_MAX_PARTICIPANTS,
  calculateBossCounterAttack,
  calculateBossRaidHit,
  canClaimBossRaidReward,
  getBossRaidTimeStatus,
  getBossStrikeIntervalMs,
  getPetRaidMaxHp,
  getSortedBossRaidLeaderboard,
  isParticipantDefeated,
  pickRandomDailyBossRoster,
} from '../utils/petBossRaidUtils';
import { buildBattlePetSnapshot } from '../utils/petBattleUtils';
import {
  generateUniquePin,
  getSortedChatId,
  isValidPinFormat,
  normalizePinInput,
  pickAvatarColor,
} from '../utils/pinUtils';

const PASSWORD_HINT_LOCAL_PREFIX = 'ssm_pwd_hint_';

function sha256FallbackHex(input: string): string {
  const bytes = new TextEncoder().encode(input);
  const K = new Uint32Array([
    0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
    0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
    0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
    0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
    0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
    0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
    0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
    0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
  ]);
  const H = new Uint32Array([
    0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a,
    0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19,
  ]);
  const bitLen = bytes.length * 8;
  const paddedLen = Math.ceil((bytes.length + 9) / 64) * 64;
  const padded = new Uint8Array(paddedLen);
  padded.set(bytes);
  padded[bytes.length] = 0x80;
  const view = new DataView(padded.buffer);
  view.setUint32(paddedLen - 8, Math.floor(bitLen / 0x100000000), false);
  view.setUint32(paddedLen - 4, bitLen >>> 0, false);

  const w = new Uint32Array(64);
  const rotr = (x: number, n: number) => (x >>> n) | (x << (32 - n));

  for (let offset = 0; offset < paddedLen; offset += 64) {
    for (let i = 0; i < 16; i++) w[i] = view.getUint32(offset + i * 4, false);
    for (let i = 16; i < 64; i++) {
      const s0 = rotr(w[i - 15], 7) ^ rotr(w[i - 15], 18) ^ (w[i - 15] >>> 3);
      const s1 = rotr(w[i - 2], 17) ^ rotr(w[i - 2], 19) ^ (w[i - 2] >>> 10);
      w[i] = (w[i - 16] + s0 + w[i - 7] + s1) >>> 0;
    }
    let [a, b, c, d, e, f, g, h] = H;
    for (let i = 0; i < 64; i++) {
      const S1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25);
      const ch = (e & f) ^ (~e & g);
      const temp1 = (h + S1 + ch + K[i] + w[i]) >>> 0;
      const S0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22);
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const temp2 = (S0 + maj) >>> 0;
      h = g;
      g = f;
      f = e;
      e = (d + temp1) >>> 0;
      d = c;
      c = b;
      b = a;
      a = (temp1 + temp2) >>> 0;
    }
    H[0] = (H[0] + a) >>> 0;
    H[1] = (H[1] + b) >>> 0;
    H[2] = (H[2] + c) >>> 0;
    H[3] = (H[3] + d) >>> 0;
    H[4] = (H[4] + e) >>> 0;
    H[5] = (H[5] + f) >>> 0;
    H[6] = (H[6] + g) >>> 0;
    H[7] = (H[7] + h) >>> 0;
  }
  return Array.from(H)
    .map((x) => x.toString(16).padStart(8, '0'))
    .join('');
}

export async function hashEmailForHint(email: string): Promise<string> {
  const normalized = email.trim().toLowerCase();
  if (!normalized) return '';
  if (typeof window !== 'undefined' && window.crypto?.subtle) {
    try {
      const encoded = new TextEncoder().encode(normalized);
      const digest = await window.crypto.subtle.digest('SHA-256', encoded);
      return Array.from(new Uint8Array(digest))
        .map((b) => b.toString(16).padStart(2, '0'))
        .join('');
    } catch {
      // Fallback to pure JS SHA-256
    }
  }
  return sha256FallbackHex(normalized);
}

export async function savePasswordHint(
  uid: string,
  email: string,
  hint: string,
  alsoUpdateUserDoc = true
): Promise<string | null> {
  const cleanHint = hint.trim().slice(0, 120);
  const cleanEmail = email.trim().toLowerCase();
  const emailHash = cleanEmail ? await hashEmailForHint(cleanEmail) : '';

  if (typeof window !== 'undefined' && emailHash) {
    try {
      if (cleanHint) {
        window.localStorage.setItem(`${PASSWORD_HINT_LOCAL_PREFIX}${emailHash}`, cleanHint);
      } else {
        window.localStorage.removeItem(`${PASSWORD_HINT_LOCAL_PREFIX}${emailHash}`);
      }
    } catch {
      // Ignore storage quota errors
    }
  }

  if (uid && emailHash) {
    try {
      const hintRef = doc(db, 'passwordHints', emailHash);
      if (cleanHint) {
        await setDoc(hintRef, {
          uid,
          hint: cleanHint,
          updatedAt: serverTimestamp(),
        });
      } else {
        await deleteDoc(hintRef);
      }
    } catch (error) {
      console.warn('Sinkronisasi passwordHints tertunda:', error);
    }
  }

  if (uid && alsoUpdateUserDoc) {
    try {
      await updateDoc(doc(db, 'users', uid), {
        passwordHint: cleanHint || null,
        lastSeen: serverTimestamp(),
      });
    } catch (error) {
      console.warn('Pembaruan passwordHint profil tertunda:', error);
    }
  }

  return cleanHint || null;
}

export async function lookupPasswordHintByEmail(email: string): Promise<string | null> {
  const cleanEmail = email.trim().toLowerCase();
  if (!cleanEmail) return null;
  const emailHash = await hashEmailForHint(cleanEmail);
  if (!emailHash) return null;

  try {
    const snap = await getDoc(doc(db, 'passwordHints', emailHash));
    if (snap.exists()) {
      const data = snap.data() as { hint?: unknown };
      if (typeof data.hint === 'string' && data.hint.trim()) {
        const cleanHint = data.hint.trim().slice(0, 120);
        if (typeof window !== 'undefined') {
          try {
            window.localStorage.setItem(`${PASSWORD_HINT_LOCAL_PREFIX}${emailHash}`, cleanHint);
          } catch {
            // Ignore storage errors
          }
        }
        return cleanHint;
      }
    }
  } catch (error) {
    console.warn('Pembacaan passwordHints dari Firestore fallback ke lokal:', error);
  }

  if (typeof window !== 'undefined') {
    try {
      const localHint = window.localStorage.getItem(`${PASSWORD_HINT_LOCAL_PREFIX}${emailHash}`);
      if (localHint && localHint.trim()) {
        return localHint.trim().slice(0, 120);
      }
    } catch {
      // Ignore storage errors
    }
  }

  return null;
}

export async function fetchUserProfile(uid: string): Promise<UserProfile | null> {
  const path = `users/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'users', uid));
    if (!snap.exists()) return null;
    const data = snap.data() as UserProfile;
    return {
      ...data,
      passwordHint: data.passwordHint ?? null,
      photoURL: data.photoURL ?? null,
      fcmToken: data.fcmToken ?? null,
      pushRegistered: Boolean(data.pushRegistered),
      pushTopic: data.pushTopic ?? null,
      blockedUsers: Array.isArray(data.blockedUsers) ? data.blockedUsers : [],
      friends: Array.isArray(data.friends) ? data.friends : [],
      pet: data.pet ? normalizePet(data.pet) : null,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function ensureUserProfile(
  firebaseUser: User,
  preferredDisplayName?: string,
  preferredPasswordHint?: string
): Promise<UserProfile> {
  const userRef = doc(db, 'users', firebaseUser.uid);
  let existingProfile: UserProfile | null = null;

  try {
    const snap = await getDoc(userRef);
    if (snap.exists()) {
      existingProfile = snap.data() as UserProfile;
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `users/${firebaseUser.uid}`);
  }

  if (existingProfile) {
    const pinRef = doc(db, 'pinDirectory', existingProfile.pin);
    const batch = writeBatch(db);
    batch.update(userRef, {
      isOnline: true,
      lastSeen: serverTimestamp(),
    });
    try {
      const pinSnap = await getDoc(pinRef);
      if (pinSnap.exists()) {
        batch.update(pinRef, {
          isOnline: true,
          lastSeen: serverTimestamp(),
        });
      } else {
        batch.set(pinRef, {
          uid: existingProfile.uid,
          pin: existingProfile.pin,
          displayName: existingProfile.displayName,
          avatarColor: existingProfile.avatarColor,
          about: existingProfile.about,
          photoURL: existingProfile.photoURL ?? null,
          isOnline: true,
          lastSeen: serverTimestamp(),
        });
      }
      await batch.commit();
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `users/${firebaseUser.uid}`);
    }

    if (existingProfile.passwordHint && existingProfile.email) {
      void savePasswordHint(
        existingProfile.uid,
        existingProfile.email,
        existingProfile.passwordHint,
        false
      );
    }

    return {
      ...existingProfile,
      passwordHint: existingProfile.passwordHint ?? null,
      photoURL: existingProfile.photoURL ?? null,
      fcmToken: existingProfile.fcmToken ?? null,
      pushRegistered: Boolean(existingProfile.pushRegistered),
      pushTopic: existingProfile.pushTopic ?? null,
      blockedUsers: Array.isArray(existingProfile.blockedUsers)
        ? existingProfile.blockedUsers
        : [],
      friends: Array.isArray(existingProfile.friends) ? existingProfile.friends : [],
      pet: existingProfile.pet ? normalizePet(existingProfile.pet) : null,
      isOnline: true,
    };
  }

  const uniquePin = await generateUniquePin();
  const safeName = (
    preferredDisplayName ||
    firebaseUser.displayName ||
    firebaseUser.email?.split('@')[0] ||
    'Pengguna SSM'
  )
    .trim()
    .slice(0, 60) || 'Pengguna SSM';
  const safeEmail = (firebaseUser.email || `${firebaseUser.uid}@ssm.local`).slice(0, 254);
  const safeHint = (preferredPasswordHint || '').trim().slice(0, 120) || null;
  const avatarColor = pickAvatarColor(firebaseUser.uid);
  const about = 'Ada di SSM!';

  const newProfileData = {
    uid: firebaseUser.uid,
    email: safeEmail,
    pin: uniquePin,
    displayName: safeName,
    avatarColor,
    about,
    passwordHint: safeHint,
    photoURL: null,
    blockedUsers: [],
    friends: [],
    isOnline: true,
    lastSeen: serverTimestamp(),
  };

  const newDirectoryData = {
    uid: firebaseUser.uid,
    pin: uniquePin,
    displayName: safeName,
    avatarColor,
    about,
    photoURL: null,
    isOnline: true,
    lastSeen: serverTimestamp(),
  };

  const batch = writeBatch(db);
  batch.set(userRef, newProfileData);
  batch.set(doc(db, 'pinDirectory', uniquePin), newDirectoryData);

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `users/${firebaseUser.uid}`);
  }

  if (safeHint) {
    await savePasswordHint(firebaseUser.uid, safeEmail, safeHint, false);
  }

  return {
    uid: firebaseUser.uid,
    email: safeEmail,
    pin: uniquePin,
    displayName: safeName,
    avatarColor,
    about,
    passwordHint: safeHint,
    photoURL: null,
    blockedUsers: [],
    isOnline: true,
    lastSeen: null,
  };
}

export async function updatePresence(
  uid: string,
  pin: string,
  isOnline: boolean
): Promise<void> {
  if (!uid || !pin) return;
  const batch = writeBatch(db);
  batch.update(doc(db, 'users', uid), {
    isOnline,
    lastSeen: serverTimestamp(),
  });
  batch.update(doc(db, 'pinDirectory', pin), {
    isOnline,
    lastSeen: serverTimestamp(),
  });
  try {
    await batch.commit();
  } catch (error) {
    console.warn('Pembaruan status kehadiran tertunda:', error);
  }
}

export async function saveUserFcmToken(uid: string, fcmToken: string): Promise<void> {
  const cleanToken = fcmToken.trim();
  if (!uid || !cleanToken) return;

  await updateDoc(doc(db, 'users', uid), {
    fcmToken: cleanToken,
    lastSeen: serverTimestamp(),
  });
}

export async function saveAppMintPushRegistration(
  uid: string,
  fcmToken?: string | null
): Promise<void> {
  if (!uid) return;
  const payload: Record<string, unknown> = {
    pushRegistered: true,
    pushTopic: `user_${uid}`,
    lastSeen: serverTimestamp(),
  };
  if (fcmToken && fcmToken.trim().length > 0) {
    payload.fcmToken = fcmToken.trim();
  }
  await updateDoc(doc(db, 'users', uid), payload);
}

function stripUndefinedDeep<T>(value: T): T {
  if (Array.isArray(value)) {
    return value.map((item) => stripUndefinedDeep(item)) as unknown as T;
  }
  if (value && typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (v !== undefined) {
        out[k] = stripUndefinedDeep(v);
      }
    }
    return out as T;
  }
  return value;
}

export async function saveUserPet(uid: string, pet: UserPet): Promise<void> {
  if (!uid) return;
  try {
    await updateDoc(doc(db, 'users', uid), {
      pet: stripUndefinedDeep(normalizePet(pet)),
    });
  } catch (error) {
    console.warn('Pembaruan My Pet tertunda:', error);
  }
}

export async function fetchFriendPetProfiles(
  friendUids: string[]
): Promise<Record<string, UserPet | null>> {
  const uniqueUids = Array.from(new Set(friendUids.filter(Boolean)));
  const result: Record<string, UserPet | null> = {};
  if (uniqueUids.length === 0) return result;

  await Promise.all(
    uniqueUids.map(async (uid) => {
      try {
        const snap = await getDoc(doc(db, 'users', uid));
        if (!snap.exists()) {
          result[uid] = null;
          return;
        }
        const data = snap.data() as Partial<UserProfile>;
        const rawPet = data?.pet;
        if (
          rawPet &&
          typeof rawPet === 'object' &&
          (rawPet.species ||
            rawPet.type ||
            rawPet.name ||
            (typeof rawPet.level === 'number' && rawPet.level >= 1))
        ) {
          result[uid] = normalizePet(rawPet);
        } else {
          result[uid] = null;
        }
      } catch {
        result[uid] = null;
      }
    })
  );

  return result;
}

export async function sendPetVisitChatNotification(params: {
  currentUser: UserProfile;
  friend: FriendEntry;
  playerPetName: string;
  friendPetName: string;
}): Promise<void> {
  const { currentUser, friend, playerPetName, friendPetName } = params;
  const chatId = await createOrOpenChat(currentUser, {
    uid: friend.uid,
    pin: friend.pin,
    displayName: friend.displayName,
    avatarColor: friend.avatarColor,
    about: friend.about || '',
    photoURL: friend.photoURL ?? null,
    isOnline: false,
    lastSeen: null,
  });

  await sendChatMessage({
    chatId,
    sender: currentUser,
    recipientUid: friend.uid,
    recipientDetails: {
      displayName: friend.displayName,
      pin: friend.pin,
      avatarColor: friend.avatarColor,
      about: friend.about || '',
      photoURL: friend.photoURL ?? null,
    },
    type: 'text',
    text: `🐾 ${currentUser.displayName} & ${playerPetName} baru saja mampir mengunjungi dan mengelus ${friendPetName}!`,
  });
}

async function dispatchPushNotification(params: {
  recipientUid: string;
  senderName: string;
  messageText: string;
  chatId: string;
}): Promise<void> {
  if (typeof window === 'undefined' || typeof fetch !== 'function') return;

  const currentUid = auth.currentUser?.uid || '';
  const recipientUid = params.recipientUid;

  if (!recipientUid || recipientUid === currentUid) {
    return;
  }

  console.log('Sending push to:', recipientUid, 'from:', currentUid);

  try {
    const idToken = await auth.currentUser?.getIdToken().catch(() => '');
    await fetch('/api/send-push', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(idToken ? { Authorization: `Bearer ${idToken}` } : {}),
      },
      body: JSON.stringify({
        recipientUid,
        senderName: params.senderName,
        messageText: params.messageText,
        chatId: params.chatId,
      }),
      keepalive: true,
    });
  } catch {
    // Fire-and-forget: never block or fail chat delivery if push API is unreachable
  }
}

export async function updateProfileDetails(
  uid: string,
  pin: string,
  displayName: string,
  about: string,
  passwordHint?: string,
  email?: string
): Promise<{ displayName: string; about: string; passwordHint?: string | null }> {
  const cleanName = displayName.trim().slice(0, 60);
  const cleanAbout = about.trim().slice(0, 160);
  const hasHintParam = typeof passwordHint === 'string';
  const cleanHint = hasHintParam ? passwordHint.trim().slice(0, 120) : undefined;
  if (!cleanName) {
    throw new Error('Nama tampilan tidak boleh kosong.');
  }

  const batch = writeBatch(db);
  batch.update(doc(db, 'users', uid), {
    displayName: cleanName,
    about: cleanAbout,
    ...(hasHintParam ? { passwordHint: cleanHint || null } : {}),
    lastSeen: serverTimestamp(),
  });
  batch.update(doc(db, 'pinDirectory', pin), {
    displayName: cleanName,
    about: cleanAbout,
    lastSeen: serverTimestamp(),
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `users/${uid}`);
  }

  if (hasHintParam && email) {
    await savePasswordHint(uid, email, cleanHint || '', false);
  }

  return {
    displayName: cleanName,
    about: cleanAbout,
    ...(hasHintParam ? { passwordHint: cleanHint || null } : {}),
  };
}

export async function updateProfilePhoto(
  uid: string,
  pin: string,
  photoURL: string
): Promise<string> {
  const batch = writeBatch(db);
  batch.update(doc(db, 'users', uid), {
    photoURL,
    lastSeen: serverTimestamp(),
  });
  batch.update(doc(db, 'pinDirectory', pin), {
    photoURL,
    lastSeen: serverTimestamp(),
  });

  try {
    const [chatsSnap, storiesSnap] = await Promise.all([
      getDocs(query(collection(db, 'chats'), where('participants', 'array-contains', uid))),
      getDocs(query(collection(db, 'stories'), where('uid', '==', uid))),
    ]);

    chatsSnap.docs.forEach((chatDoc) => {
      batch.update(chatDoc.ref, {
        [`participantDetails.${uid}.photoURL`]: photoURL,
      });
    });

    storiesSnap.docs.forEach((storyDoc) => {
      batch.update(storyDoc.ref, {
        photoURL,
      });
    });

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `users/${uid}`);
  }

  return photoURL;
}

export async function blockUser(uid: string, targetUid: string): Promise<void> {
  if (!uid || !targetUid || uid === targetUid) return;
  try {
    await updateDoc(doc(db, 'users', uid), {
      blockedUsers: arrayUnion(targetUid),
      lastSeen: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `users/${uid}`);
  }
}

export async function unblockUser(uid: string, targetUid: string): Promise<void> {
  if (!uid || !targetUid) return;
  try {
    await updateDoc(doc(db, 'users', uid), {
      blockedUsers: arrayRemove(targetUid),
      lastSeen: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `users/${uid}`);
  }
}

export async function createTextStory(
  user: UserProfile,
  text: string,
  bgColor: string
): Promise<string> {
  const trimmed = text.trim().slice(0, 280);
  if (!trimmed) {
    throw new Error('Tulis teks status terlebih dahulu.');
  }

  const storyRef = doc(collection(db, 'stories'));
  const expiresAt = Timestamp.fromMillis(Date.now() + 24 * 60 * 60 * 1000);
  const batch = writeBatch(db);
  batch.set(storyRef, {
    uid: user.uid,
    displayName: user.displayName,
    photoURL: user.photoURL ?? null,
    avatarColor: user.avatarColor,
    text: trimmed,
    bgColor,
    createdAt: serverTimestamp(),
    expiresAt,
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `stories/${storyRef.id}`);
  }

  return storyRef.id;
}

export async function deleteOwnStory(storyId: string): Promise<void> {
  if (!storyId) return;
  try {
    await deleteDoc(doc(db, 'stories', storyId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `stories/${storyId}`);
  }
}

export async function permanentlyDeleteAccount(
  user: UserProfile,
  currentPassword: string
): Promise<void> {
  const firebaseUser = auth.currentUser;
  if (!firebaseUser || !firebaseUser.email) {
    throw new Error('Sesi autentikasi tidak ditemukan.');
  }

  const credential = EmailAuthProvider.credential(firebaseUser.email, currentPassword);
  await reauthenticateWithCredential(firebaseUser, credential);

  const batch = writeBatch(db);
  batch.delete(doc(db, 'users', user.uid));
  if (user.pin) {
    batch.delete(doc(db, 'pinDirectory', user.pin));
  }

  const emailHash = await hashEmailForHint(firebaseUser.email);
  if (emailHash && typeof window !== 'undefined') {
    try {
      window.localStorage.removeItem(`${PASSWORD_HINT_LOCAL_PREFIX}${emailHash}`);
    } catch {
      // Ignore storage errors
    }
  }

  try {
    const ownStoriesSnap = await getDocs(
      query(collection(db, 'stories'), where('uid', '==', user.uid))
    );
    ownStoriesSnap.docs.forEach((storyDoc) => {
      batch.delete(storyDoc.ref);
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `users/${user.uid}`);
  }

  if (emailHash) {
    try {
      await deleteDoc(doc(db, 'passwordHints', emailHash));
    } catch {
      // Ignore cleanup failure for optional passwordHints doc
    }
  }

  await deleteUser(firebaseUser);
}

export async function searchUserByPin(rawPin: string): Promise<PinDirectoryEntry | null> {
  const normalized = normalizePinInput(rawPin);
  if (!isValidPinFormat(normalized)) {
    throw new Error('PIN harus terdiri dari 10 karakter huruf kapital & angka (tanpa O, 0, I, 1).');
  }

  const path = `pinDirectory/${normalized}`;
  try {
    const snap = await getDoc(doc(db, 'pinDirectory', normalized));
    if (!snap.exists()) return null;
    const data = snap.data() as PinDirectoryEntry;
    return {
      ...data,
      photoURL: data.photoURL ?? null,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function createOrOpenChat(
  currentUser: UserProfile,
  contact: PinDirectoryEntry
): Promise<string> {
  if (contact.uid === currentUser.uid) {
    throw new Error('Anda tidak dapat memulai obrolan dengan PIN Anda sendiri.');
  }

  const chatId = getSortedChatId(currentUser.uid, contact.uid);
  const chatRef = doc(db, 'chats', chatId);
  const sortedParticipants = [currentUser.uid, contact.uid].sort() as [string, string];

  try {
    const existing = await getDoc(chatRef);
    const participantDetails = {
      [currentUser.uid]: {
        displayName: currentUser.displayName,
        pin: currentUser.pin,
        avatarColor: currentUser.avatarColor,
        about: currentUser.about,
        photoURL: currentUser.photoURL ?? null,
      },
      [contact.uid]: {
        displayName: contact.displayName,
        pin: contact.pin,
        avatarColor: contact.avatarColor,
        about: contact.about,
        photoURL: contact.photoURL ?? null,
      },
    };

    if (!existing.exists()) {
      const batch = writeBatch(db);
      batch.set(chatRef, {
        participants: sortedParticipants,
        participantDetails,
        lastMessage: '',
        lastMessageTimestamp: serverTimestamp(),
        unreadCount: {
          [currentUser.uid]: 0,
          [contact.uid]: 0,
        },
      });
      await batch.commit();
    } else {
      const batch = writeBatch(db);
      batch.update(chatRef, {
        participantDetails,
      });
      await batch.commit();
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `chats/${chatId}`);
  }

  return chatId;
}

export interface SendMessageParams {
  chatId: string;
  sender: UserProfile;
  recipientUid: string;
  recipientDetails: {
    displayName: string;
    pin: string;
    avatarColor: string;
    about: string;
    photoURL?: string | null;
  };
  type: MessageType;
  text: string;
  imageData?: string | null;
  location?: MessageLocation | null;
  replyTo?: MessageReplyTo | null;
}

export async function sendChatMessage(params: SendMessageParams): Promise<void> {
  const {
    chatId,
    sender,
    recipientUid,
    recipientDetails,
    type,
    text,
    imageData,
    location,
    replyTo,
  } = params;

  const trimmedText = text.trim().slice(0, 4000);
  if (type === 'text' && !trimmedText) return;

  const msgRef = doc(collection(db, 'chats', chatId, 'messages'));
  const chatRef = doc(db, 'chats', chatId);

  const payload: Record<string, unknown> = {
    senderId: sender.uid,
    type,
    text: trimmedText,
    isDeleted: false,
    timestamp: serverTimestamp(),
    status: 'sent',
  };

  if (imageData) {
    payload.imageData = imageData;
  }
  if (location) {
    payload.location = location;
  }
  if (replyTo) {
    payload.replyTo = {
      id: replyTo.id,
      senderName: replyTo.senderName.slice(0, 60),
      text: replyTo.text.slice(0, 500),
    };
  }

  let previewText = trimmedText;
  if (type === 'image') {
    previewText = trimmedText ? `📷 ${trimmedText}` : '📷 Foto';
  } else if (type === 'location') {
    previewText = '📍 Lokasi terkini';
  } else if (/\[\[PET_STICKER:/i.test(trimmedText)) {
    previewText = '🐾 Stiker';
  }

  const batch = writeBatch(db);
  batch.set(msgRef, payload);
  batch.update(chatRef, {
    lastMessage: previewText.slice(0, 500),
    lastMessageTimestamp: serverTimestamp(),
    [`unreadCount.${recipientUid}`]: increment(1),
    hiddenFor: arrayRemove(recipientUid),
    participantDetails: {
      [sender.uid]: {
        displayName: sender.displayName,
        pin: sender.pin,
        avatarColor: sender.avatarColor,
        about: sender.about,
        photoURL: sender.photoURL ?? null,
      },
      [recipientUid]: {
        ...recipientDetails,
        photoURL: recipientDetails.photoURL ?? null,
      },
    },
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `chats/${chatId}/messages`);
  }

  void dispatchPushNotification({
    recipientUid,
    senderName: sender.displayName,
    messageText: previewText.slice(0, 300),
    chatId,
  });
}

export async function markMessagesAsRead(
  chatId: string,
  senderUid: string,
  currentUid: string,
  unreadMessages: ChatMessage[],
  currentUnreadCount: number
): Promise<void> {
  const targetMessages = unreadMessages.filter(
    (msg) => msg.senderId === senderUid && msg.status === 'sent'
  );
  if (targetMessages.length === 0 && currentUnreadCount === 0) return;

  const batch = writeBatch(db);
  let hasWrites = false;

  targetMessages.slice(0, 400).forEach((msg) => {
    const msgRef = doc(db, 'chats', chatId, 'messages', msg.id);
    batch.update(msgRef, { status: 'read' });
    hasWrites = true;
  });

  if (currentUnreadCount > 0) {
    batch.update(doc(db, 'chats', chatId), {
      [`unreadCount.${currentUid}`]: 0,
    });
    hasWrites = true;
  }

  if (!hasWrites) return;

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `chats/${chatId}`);
  }
}

export async function deleteOwnMessage(
  chatId: string,
  messageId: string,
  isLastMessage: boolean
): Promise<void> {
  const deletedLabel = '🚫 Pesan ini telah dihapus';
  const batch = writeBatch(db);

  batch.update(doc(db, 'chats', chatId, 'messages', messageId), {
    isDeleted: true,
    text: deletedLabel,
    imageData: null,
    location: null,
  });

  if (isLastMessage) {
    batch.update(doc(db, 'chats', chatId), {
      lastMessage: deletedLabel,
      lastMessageTimestamp: serverTimestamp(),
    });
  }

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `chats/${chatId}/messages/${messageId}`);
  }
}

export async function editOwnMessage(
  chatId: string,
  messageId: string,
  newText: string,
  isLastMessage: boolean
): Promise<void> {
  const trimmed = newText.trim().slice(0, 4000);
  if (!trimmed) return;

  const batch = writeBatch(db);
  batch.update(doc(db, 'chats', chatId, 'messages', messageId), {
    text: trimmed,
  });

  if (isLastMessage) {
    batch.update(doc(db, 'chats', chatId), {
      lastMessage: trimmed.slice(0, 500),
      lastMessageTimestamp: serverTimestamp(),
    });
  }

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `chats/${chatId}/messages/${messageId}`);
  }
}

export async function sendFriendRequest(
  currentUser: UserProfile,
  targetUser: {
    uid: string;
    pin: string;
    displayName: string;
    avatarColor: string;
    photoURL?: string | null;
    about?: string;
  }
): Promise<void> {
  if (!currentUser.uid || !targetUser.uid || currentUser.uid === targetUser.uid) return;
  const requestId = `${currentUser.uid}_${targetUser.uid}`;
  const reqRef = doc(db, 'friendRequests', requestId);

  try {
    const existingSnap = await getDoc(reqRef);
    if (existingSnap.exists()) {
      const existingData = existingSnap.data() as FriendRequest;
      if (existingData.status === 'pending') return;
      await deleteDoc(reqRef);
    }

    await setDoc(reqRef, {
      id: requestId,
      fromUid: currentUser.uid,
      fromPin: currentUser.pin,
      fromName: currentUser.displayName,
      fromAvatarColor: currentUser.avatarColor,
      fromPhotoURL: currentUser.photoURL || null,
      fromAbout: currentUser.about || '',
      toUid: targetUser.uid,
      toPin: targetUser.pin,
      toName: targetUser.displayName,
      toAvatarColor: targetUser.avatarColor,
      toPhotoURL: targetUser.photoURL || null,
      toAbout: targetUser.about || '',
      status: 'pending',
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `friendRequests/${requestId}`);
  }
}

export async function acceptFriendRequest(
  currentUser: UserProfile,
  request: FriendRequest
): Promise<void> {
  if (!currentUser.uid || !request?.id || request.toUid !== currentUser.uid) return;

  const addedAt = Date.now();
  const senderEntry: FriendEntry = {
    uid: request.fromUid,
    pin: request.fromPin,
    displayName: request.fromName,
    avatarColor: request.fromAvatarColor,
    photoURL: request.fromPhotoURL || null,
    about: request.fromAbout || '',
    addedAt,
  };

  const receiverEntry: FriendEntry = {
    uid: currentUser.uid,
    pin: currentUser.pin,
    displayName: currentUser.displayName,
    avatarColor: currentUser.avatarColor,
    photoURL: currentUser.photoURL || null,
    about: currentUser.about || '',
    addedAt,
  };

  const myRef = doc(db, 'users', currentUser.uid);
  const senderRef = doc(db, 'users', request.fromUid);
  const reqRef = doc(db, 'friendRequests', request.id);

  try {
    const mySnap = await getDoc(myRef);
    const myFriends =
      mySnap.exists() && Array.isArray((mySnap.data() as UserProfile).friends)
        ? ((mySnap.data() as UserProfile).friends || []).filter((f) => f.uid !== request.fromUid)
        : [];

    const batch = writeBatch(db);
    batch.update(myRef, {
      friends: [...myFriends, senderEntry],
    });
    batch.update(senderRef, {
      friends: arrayUnion(receiverEntry),
    });
    batch.update(reqRef, {
      status: 'accepted',
      acceptedAt: addedAt,
      senderEntry,
      receiverEntry,
    });
    await batch.commit();

    const reverseRef = doc(db, 'friendRequests', `${currentUser.uid}_${request.fromUid}`);
    const reverseSnap = await getDoc(reverseRef).catch(() => null);
    if (reverseSnap && reverseSnap.exists()) {
      await deleteDoc(reverseRef).catch(() => {});
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `friendRequests/${request.id}`);
  }
}

export async function declineFriendRequest(requestId: string): Promise<void> {
  if (!requestId) return;
  try {
    await deleteDoc(doc(db, 'friendRequests', requestId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `friendRequests/${requestId}`);
  }
}

export async function addFriend(
  currentUserUid: string,
  friend: Omit<FriendEntry, 'addedAt'>
): Promise<void> {
  const userRef = doc(db, 'users', currentUserUid);
  try {
    const snap = await getDoc(userRef);
    if (!snap.exists()) return;
    const data = snap.data() as UserProfile;
    const friends = Array.isArray(data.friends) ? data.friends : [];
    if (friends.some((f) => f.uid === friend.uid)) return;

    const newFriend: FriendEntry = {
      ...friend,
      photoURL: friend.photoURL ?? null,
      addedAt: Date.now(),
    };

    await updateDoc(userRef, {
      friends: [...friends, newFriend],
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `users/${currentUserUid}`);
  }
}

export async function removeFriend(currentUserUid: string, friendUid: string): Promise<void> {
  const userRef = doc(db, 'users', currentUserUid);
  const friendUserRef = doc(db, 'users', friendUid);
  const reqRefAB = doc(db, 'friendRequests', `${currentUserUid}_${friendUid}`);
  const reqRefBA = doc(db, 'friendRequests', `${friendUid}_${currentUserUid}`);

  try {
    const [mySnap, snapAB, snapBA] = await Promise.all([
      getDoc(userRef),
      getDoc(reqRefAB).catch(() => null),
      getDoc(reqRefBA).catch(() => null),
    ]);

    const batch = writeBatch(db);
    let hasWrites = false;

    if (mySnap.exists()) {
      const data = mySnap.data() as UserProfile;
      const friends = Array.isArray(data.friends) ? data.friends : [];
      const filtered = friends.filter((f) => f.uid !== friendUid);
      batch.update(userRef, { friends: filtered });
      hasWrites = true;
    }

    if (snapAB && snapAB.exists()) {
      const reqData = snapAB.data() as FriendRequest;
      if (reqData.senderEntry) {
        batch.update(friendUserRef, { friends: arrayRemove(reqData.senderEntry) });
      }
      batch.delete(reqRefAB);
      hasWrites = true;
    }

    if (snapBA && snapBA.exists()) {
      const reqData = snapBA.data() as FriendRequest;
      if (reqData.receiverEntry) {
        batch.update(friendUserRef, { friends: arrayRemove(reqData.receiverEntry) });
      }
      batch.delete(reqRefBA);
      hasWrites = true;
    }

    if (hasWrites) {
      await batch.commit();
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `users/${currentUserUid}`);
  }
}

export async function clearAndHideChat(chatId: string, currentUid: string): Promise<void> {
  const chatRef = doc(db, 'chats', chatId);
  try {
    await updateDoc(chatRef, {
      [`clearedAt.${currentUid}`]: serverTimestamp(),
      hiddenFor: arrayUnion(currentUid),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `chats/${chatId}`);
  }
}

export async function createGameInvite(
  currentUser: UserProfile,
  targetUser: {
    uid: string;
    displayName: string;
    photoURL?: string | null;
  }
): Promise<string> {
  if (!currentUser.uid || !targetUser.uid || currentUser.uid === targetUser.uid) {
    throw new Error('Tidak dapat mengundang diri sendiri.');
  }

  const inviteId = `${currentUser.uid}_${targetUser.uid}_${Date.now()}`;
  const inviteRef = doc(db, 'gameInvites', inviteId);

  try {
    await setDoc(inviteRef, {
      fromUid: currentUser.uid,
      fromName: currentUser.displayName,
      fromPhotoURL: currentUser.photoURL ?? null,
      toUid: targetUser.uid,
      toName: targetUser.displayName,
      toPhotoURL: targetUser.photoURL ?? null,
      gameType: 'tictactoe',
      status: 'pending',
      board: ['', '', '', '', '', '', '', '', ''],
      playerX: currentUser.uid,
      playerO: targetUser.uid,
      turn: currentUser.uid,
      winner: null,
      createdAt: serverTimestamp(),
    });
    return inviteId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `gameInvites/${inviteId}`);
  }
}

export async function acceptGameInvite(inviteId: string): Promise<void> {
  if (!inviteId) return;
  try {
    await updateDoc(doc(db, 'gameInvites', inviteId), {
      status: 'playing',
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `gameInvites/${inviteId}`);
  }
}

export async function declineGameInvite(inviteId: string): Promise<void> {
  if (!inviteId) return;
  try {
    await updateDoc(doc(db, 'gameInvites', inviteId), {
      status: 'declined',
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `gameInvites/${inviteId}`);
  }
}

export async function cancelGameInvite(inviteId: string): Promise<void> {
  if (!inviteId) return;
  try {
    await deleteDoc(doc(db, 'gameInvites', inviteId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `gameInvites/${inviteId}`);
  }
}

export async function makeTicTacToeMove(
  inviteId: string,
  board: TicTacToeCell[],
  nextTurnUid: string,
  winner: TicTacToeWinner
): Promise<void> {
  if (!inviteId) return;
  try {
    await updateDoc(doc(db, 'gameInvites', inviteId), {
      board,
      turn: nextTurnUid,
      winner,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `gameInvites/${inviteId}`);
  }
}

export async function rematchTicTacToeGame(
  invite: GameInvite,
  startingTurnUid: string
): Promise<void> {
  if (!invite.id) return;
  try {
    await updateDoc(doc(db, 'gameInvites', invite.id), {
      status: 'playing',
      board: ['', '', '', '', '', '', '', '', ''],
      winner: null,
      turn: startingTurnUid,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `gameInvites/${invite.id}`);
  }
}

export async function finishGameInvite(inviteId: string): Promise<void> {
  if (!inviteId) return;
  try {
    await updateDoc(doc(db, 'gameInvites', inviteId), {
      status: 'finished',
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `gameInvites/${inviteId}`);
  }
}

export async function createPetBattleInvite(
  currentUser: UserProfile,
  targetUser: {
    uid: string;
    displayName: string;
    photoURL?: string | null;
  },
  player1Pet: import('../types/chat').BattlePetSnapshot
): Promise<string> {
  if (!currentUser.uid || !targetUser.uid || currentUser.uid === targetUser.uid) {
    throw new Error('Tidak dapat mengundang diri sendiri.');
  }

  const inviteId = `${currentUser.uid}_${targetUser.uid}_${Date.now()}`;
  const inviteRef = doc(db, 'gameInvites', inviteId);

  try {
    await setDoc(inviteRef, {
      fromUid: currentUser.uid,
      fromName: currentUser.displayName,
      fromPhotoURL: currentUser.photoURL ?? null,
      toUid: targetUser.uid,
      toName: targetUser.displayName,
      toPhotoURL: targetUser.photoURL ?? null,
      gameType: 'petbattle',
      status: 'pending',
      turn: currentUser.uid,
      winner: null,
      player1Pet,
      player2Pet: null,
      hp1: player1Pet.maxHp,
      hp2: 0,
      cooldown1: 0,
      cooldown2: 0,
      defending1: false,
      defending2: false,
      lastAction: null,
      lastLog: `${player1Pet.name} siap bertarung!`,
      createdAt: serverTimestamp(),
    });
    return inviteId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `gameInvites/${inviteId}`);
  }
}

export async function acceptPetBattleInvite(
  inviteId: string,
  player2Pet: import('../types/chat').BattlePetSnapshot
): Promise<void> {
  if (!inviteId) return;
  try {
    await updateDoc(doc(db, 'gameInvites', inviteId), {
      status: 'playing',
      player2Pet,
      hp2: player2Pet.maxHp,
      cooldown2: 0,
      defending2: false,
      lastAction: null,
      lastLog: `Duel dimulai! ${player2Pet.name} memasuki arena.`,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `gameInvites/${inviteId}`);
  }
}

export async function submitPetBattleMove(
  inviteId: string,
  payload: {
    hp1: number;
    hp2: number;
    cooldown1: number;
    cooldown2: number;
    defending1: boolean;
    defending2: boolean;
    turn: string;
    winner: string | null;
    lastAction: import('../types/chat').PetBattleLastAction;
    lastLog: string;
  }
): Promise<void> {
  if (!inviteId) return;
  try {
    await updateDoc(doc(db, 'gameInvites', inviteId), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `gameInvites/${inviteId}`);
  }
}

export async function rematchPetBattleGame(
  invite: GameInvite,
  player1Pet: import('../types/chat').BattlePetSnapshot,
  player2Pet: import('../types/chat').BattlePetSnapshot,
  startingTurnUid: string
): Promise<void> {
  if (!invite.id) return;
  try {
    await updateDoc(doc(db, 'gameInvites', invite.id), {
      status: 'playing',
      player1Pet,
      player2Pet,
      hp1: player1Pet.maxHp,
      hp2: player2Pet.maxHp,
      cooldown1: 0,
      cooldown2: 0,
      defending1: false,
      defending2: false,
      winner: null,
      turn: startingTurnUid,
      lastAction: null,
      lastLog: 'Pertarungan ulang dimulai!',
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `gameInvites/${invite.id}`);
  }
}

export async function createSnakesAndLaddersInvite(
  currentUser: UserProfile,
  targetUser: {
    uid: string;
    displayName: string;
    photoURL?: string | null;
  }
): Promise<string> {
  if (!currentUser.uid || !targetUser.uid || currentUser.uid === targetUser.uid) {
    throw new Error('Tidak dapat mengundang diri sendiri.');
  }

  const inviteId = `${currentUser.uid}_${targetUser.uid}_${Date.now()}`;
  const inviteRef = doc(db, 'gameInvites', inviteId);

  try {
    await setDoc(inviteRef, {
      fromUid: currentUser.uid,
      fromName: currentUser.displayName,
      fromPhotoURL: currentUser.photoURL ?? null,
      toUid: targetUser.uid,
      toName: targetUser.displayName,
      toPhotoURL: targetUser.photoURL ?? null,
      gameType: 'snakesladders',
      status: 'pending',
      turn: currentUser.uid,
      winner: null,
      slPos1: 1,
      slPos2: 1,
      slLastDice: null,
      slLastRollerUid: null,
      slMoveSeq: 0,
      slLog: `${currentUser.displayName} memulai permainan Ular Tangga!`,
      createdAt: serverTimestamp(),
    });
    return inviteId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `gameInvites/${inviteId}`);
  }
}

export async function submitSnakesAndLaddersMove(
  inviteId: string,
  payload: {
    slPos1: number;
    slPos2: number;
    slLastDice: number;
    slLastRollerUid: string;
    slMoveSeq: number;
    slLog: string;
    turn: string;
    winner: string | null;
  }
): Promise<void> {
  if (!inviteId) return;
  try {
    await updateDoc(doc(db, 'gameInvites', inviteId), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `gameInvites/${inviteId}`);
  }
}

export async function rematchSnakesAndLaddersGame(
  inviteId: string,
  startingTurnUid: string
): Promise<void> {
  if (!inviteId) return;
  try {
    await updateDoc(doc(db, 'gameInvites', inviteId), {
      status: 'playing',
      slPos1: 1,
      slPos2: 1,
      slLastDice: null,
      slLastRollerUid: null,
      slMoveSeq: 0,
      slLog: 'Pertandingan ulang Ular Tangga dimulai!',
      winner: null,
      turn: startingTurnUid,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `gameInvites/${inviteId}`);
  }
}

const MINI_CHESS_PLAYER_AVATARS: readonly { avatarHero: HeroId; accentHex: string }[] = [
  { avatarHero: 'salamander', accentHex: '#008069' },
  { avatarHero: 'phoenix', accentHex: '#C2410C' },
  { avatarHero: 'wolf', accentHex: '#0284C7' },
  { avatarHero: 'falcon', accentHex: '#7C3AED' },
];

export async function createMiniChessRoom(
  hostUser: UserProfile,
  expiresAtMs: number
): Promise<string> {
  if (!hostUser.uid) {
    throw new Error('User tidak terautentikasi.');
  }
  const roomId = `mc_${hostUser.uid}_${Date.now()}`;
  const roomRef = doc(db, 'miniChessRooms', roomId);
  const hostName = (hostUser.displayName || 'Player').slice(0, 60);
  const hostAvatar = MINI_CHESS_PLAYER_AVATARS[0];

  const hostPlayer: MiniChessRoomPlayer = {
    uid: hostUser.uid,
    name: hostName,
    photoURL: hostUser.photoURL ?? null,
    avatarHero: hostAvatar.avatarHero,
    accentHex: hostAvatar.accentHex,
  };

  const initialParticipantState: MiniChessRoomParticipantState = {
    hp: 60,
    wins: 0,
    losses: 0,
    eliminated: false,
    eliminatedRound: null,
    round: 1,
    army: [],
  };

  try {
    await setDoc(roomRef, {
      hostUid: hostUser.uid,
      hostName,
      status: 'waiting',
      playerUids: [hostUser.uid],
      players: [hostPlayer],
      bots: [],
      participantStates: {
        [hostUser.uid]: initialParticipantState,
      },
      botStates: {},
      expiresAt: Math.round(expiresAtMs),
      startingAt: null,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return roomId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `miniChessRooms/${roomId}`);
  }
}

export async function sendMiniChessInvite(
  currentUser: UserProfile,
  targetUser: {
    uid: string;
    displayName: string;
    photoURL?: string | null;
  },
  roomId: string,
  refreshExpiresAtMs?: number
): Promise<string> {
  if (!currentUser.uid || !targetUser.uid || currentUser.uid === targetUser.uid) {
    throw new Error('Tidak dapat mengundang diri sendiri.');
  }

  const inviteId = `${currentUser.uid}_${targetUser.uid}_${Date.now()}`;
  const inviteRef = doc(db, 'gameInvites', inviteId);

  try {
    if (typeof refreshExpiresAtMs === 'number' && refreshExpiresAtMs > 0) {
      await updateDoc(doc(db, 'miniChessRooms', roomId), {
        expiresAt: Math.round(refreshExpiresAtMs),
        updatedAt: serverTimestamp(),
      });
    }

    await setDoc(inviteRef, {
      fromUid: currentUser.uid,
      fromName: currentUser.displayName,
      fromPhotoURL: currentUser.photoURL ?? null,
      toUid: targetUser.uid,
      toName: targetUser.displayName,
      toPhotoURL: targetUser.photoURL ?? null,
      gameType: 'minichess',
      roomId,
      status: 'pending',
      turn: currentUser.uid,
      winner: null,
      createdAt: serverTimestamp(),
    });
    return inviteId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `gameInvites/${inviteId}`);
  }
}

export async function acceptMiniChessInvite(
  invite: GameInvite,
  joiningUser: UserProfile
): Promise<string> {
  const roomId = invite.roomId;
  if (!roomId || !joiningUser.uid) {
    throw new Error('Room Mini Chess tidak valid.');
  }

  const roomRef = doc(db, 'miniChessRooms', roomId);
  const inviteRef = doc(db, 'gameInvites', invite.id);

  try {
    await runTransaction(db, async (tx) => {
      const snap = await tx.get(roomRef);
      if (!snap.exists()) {
        throw new Error('Room Mini Chess sudah ditutup atau dibatalkan.');
      }
      const data = snap.data() as Omit<MiniChessRoom, 'id'>;
      if (data.status === 'cancelled' || data.status === 'finished') {
        throw new Error('Room Mini Chess sudah tidak aktif.');
      }

      const alreadyJoined = data.playerUids.includes(joiningUser.uid);
      if (!alreadyJoined) {
        if (data.status !== 'waiting' || data.playerUids.length >= 4) {
          throw new Error('Waiting room sudah penuh atau pertandingan sudah dimulai.');
        }

        const slotIdx = data.playerUids.length;
        const avatarMeta =
          MINI_CHESS_PLAYER_AVATARS[slotIdx] ?? MINI_CHESS_PLAYER_AVATARS[3];
        const nextPlayerUids = [...data.playerUids, joiningUser.uid];
        const nextPlayers: MiniChessRoomPlayer[] = [
          ...data.players,
          {
            uid: joiningUser.uid,
            name: (joiningUser.displayName || 'Player').slice(0, 60),
            photoURL: joiningUser.photoURL ?? null,
            avatarHero: avatarMeta.avatarHero,
            accentHex: avatarMeta.accentHex,
          },
        ];
        const nextParticipantStates: Record<string, MiniChessRoomParticipantState> = {
          ...data.participantStates,
          [joiningUser.uid]: {
            hp: 60,
            wins: 0,
            losses: 0,
            eliminated: false,
            eliminatedRound: null,
            round: 1,
            army: [],
          },
        };
        const isFullNow = nextPlayerUids.length >= 4;

        tx.update(roomRef, {
          playerUids: nextPlayerUids,
          players: nextPlayers,
          participantStates: nextParticipantStates,
          status: isFullNow ? 'starting' : 'waiting',
          startingAt: isFullNow ? Date.now() : data.startingAt ?? null,
          updatedAt: serverTimestamp(),
        });
      }

      tx.update(inviteRef, {
        status: 'playing',
      });
    });

    return roomId;
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `miniChessRooms/${roomId}`);
  }
}

export async function startMiniChessRoomWithBots(
  roomId: string,
  candidateBots: MiniChessRoomBot[]
): Promise<boolean> {
  if (!roomId) return false;
  const roomRef = doc(db, 'miniChessRooms', roomId);

  try {
    return await runTransaction(db, async (tx) => {
      const snap = await tx.get(roomRef);
      if (!snap.exists()) return false;
      const data = snap.data() as Omit<MiniChessRoom, 'id'>;
      if (data.status === 'cancelled' || data.status === 'finished') return false;
      if (data.status === 'playing') return true;

      const humanCount = data.players.length;
      if (humanCount <= 1) return false;

      const neededBots = Math.max(0, 4 - humanCount);
      const botsToAdd = candidateBots.slice(0, neededBots);
      const nextBotStates: Record<string, MiniChessRoomBotState> = {};
      for (const b of botsToAdd) {
        nextBotStates[b.id] = {
          hp: 60,
          wins: 0,
          losses: 0,
          eliminated: false,
          eliminatedRound: null,
        };
      }

      tx.update(roomRef, {
        status: 'playing',
        bots: botsToAdd,
        botStates: nextBotStates,
        startingAt: data.startingAt ?? Date.now(),
        updatedAt: serverTimestamp(),
      });
      return true;
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `miniChessRooms/${roomId}`);
  }
}

export async function markMiniChessRoomPlaying(roomId: string): Promise<void> {
  if (!roomId) return;
  try {
    await updateDoc(doc(db, 'miniChessRooms', roomId), {
      status: 'playing',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `miniChessRooms/${roomId}`);
  }
}

export async function cancelMiniChessRoom(
  roomId: string,
  inviteIdsToClose: string[]
): Promise<void> {
  if (!roomId) return;
  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'miniChessRooms', roomId), {
      status: 'cancelled',
      updatedAt: serverTimestamp(),
    });
    for (const invId of inviteIdsToClose) {
      if (invId) {
        batch.update(doc(db, 'gameInvites', invId), {
          status: 'finished',
        });
      }
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `miniChessRooms/${roomId}`);
  }
}

export async function syncMiniChessParticipantState(
  roomId: string,
  uid: string,
  participantState: MiniChessRoomParticipantState,
  botStates?: Record<string, MiniChessRoomBotState>,
  matchFinished?: boolean
): Promise<void> {
  if (!roomId || !uid) return;
  try {
    const payload: Record<string, unknown> = {
      [`participantStates.${uid}`]: participantState,
      updatedAt: serverTimestamp(),
    };
    if (botStates) {
      payload.botStates = botStates;
    }
    if (matchFinished) {
      payload.status = 'finished';
    }
    await updateDoc(doc(db, 'miniChessRooms', roomId), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `miniChessRooms/${roomId}`);
  }
}

function calculateHaversineKm(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

export async function updateMyNearbyLocation(
  pin: string,
  coords: { lat: number; lng: number } | null
): Promise<void> {
  if (!pin) return;
  const pinRef = doc(db, 'pinDirectory', pin);
  try {
    await updateDoc(pinRef, {
      lat: coords ? coords.lat : null,
      lng: coords ? coords.lng : null,
      locationUpdatedAt: coords ? Date.now() : null,
      lastSeen: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `pinDirectory/${pin}`);
  }
}

export async function fetchNearbyUsersWithinRadius(params: {
  currentUid: string;
  myLat: number;
  myLng: number;
  radiusKm?: number;
  maxAgeMs?: number;
}): Promise<import('../types/chat').NearbyUserEntry[]> {
  const {
    currentUid,
    myLat,
    myLng,
    radiusKm = 25,
    maxAgeMs = 24 * 60 * 60 * 1000,
  } = params;

  const now = Date.now();
  try {
    const snap = await getDocs(collection(db, 'pinDirectory'));
    const nearby: import('../types/chat').NearbyUserEntry[] = [];

    snap.docs.forEach((d) => {
      const entry = d.data() as PinDirectoryEntry;
      if (!entry || entry.uid === currentUid) return;
      if (typeof entry.lat !== 'number' || typeof entry.lng !== 'number') return;

      const updatedAt = typeof entry.locationUpdatedAt === 'number' ? entry.locationUpdatedAt : 0;
      if (updatedAt > 0 && now - updatedAt > maxAgeMs) return;

      const distanceKm = calculateHaversineKm(myLat, myLng, entry.lat, entry.lng);
      if (distanceKm <= radiusKm) {
        nearby.push({
          ...entry,
          photoURL: entry.photoURL ?? null,
          distanceKm,
        });
      }
    });

    nearby.sort((a, b) => (a.distanceKm ?? 0) - (b.distanceKm ?? 0));
    return nearby;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'pinDirectory');
  }
}

export async function sendChatRequest(
  currentUser: UserProfile,
  targetUser: {
    uid: string;
    pin: string;
    displayName: string;
    avatarColor: string;
    photoURL?: string | null;
    about?: string;
  },
  message?: string
): Promise<void> {
  if (!currentUser.uid || !targetUser.uid || currentUser.uid === targetUser.uid) return;
  const requestId = `${currentUser.uid}_${targetUser.uid}`;
  const reqRef = doc(db, 'chatRequests', requestId);

  try {
    const existingSnap = await getDoc(reqRef);
    if (existingSnap.exists()) {
      const existingData = existingSnap.data() as import('../types/chat').ChatRequest;
      if (existingData.status === 'pending') return;
      await deleteDoc(reqRef);
    }

    await setDoc(reqRef, {
      id: requestId,
      fromUid: currentUser.uid,
      fromPin: currentUser.pin,
      fromName: currentUser.displayName,
      fromAvatarColor: currentUser.avatarColor,
      fromPhotoURL: currentUser.photoURL || null,
      fromAbout: currentUser.about || '',
      toUid: targetUser.uid,
      toPin: targetUser.pin,
      toName: targetUser.displayName,
      toAvatarColor: targetUser.avatarColor,
      toPhotoURL: targetUser.photoURL || null,
      toAbout: targetUser.about || '',
      message: (message || '').trim().slice(0, 180),
      status: 'pending',
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `chatRequests/${requestId}`);
  }
}

export async function acceptChatRequest(
  currentUser: UserProfile,
  request: import('../types/chat').ChatRequest
): Promise<string> {
  if (!currentUser.uid || !request?.id || request.toUid !== currentUser.uid) {
    throw new Error('Permintaan chat tidak valid.');
  }

  const chatId = await createOrOpenChat(currentUser, {
    uid: request.fromUid,
    pin: request.fromPin,
    displayName: request.fromName,
    avatarColor: request.fromAvatarColor,
    photoURL: request.fromPhotoURL ?? null,
    about: request.fromAbout || '',
    isOnline: false,
    lastSeen: null,
  });

  try {
    await updateDoc(doc(db, 'chatRequests', request.id), {
      status: 'accepted',
      acceptedAt: Date.now(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `chatRequests/${request.id}`);
  }

  return chatId;
}

export async function declineChatRequest(requestId: string): Promise<void> {
  if (!requestId) return;
  try {
    await deleteDoc(doc(db, 'chatRequests', requestId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `chatRequests/${requestId}`);
  }
}

export async function fetchDailyBossRaid(
  dateStr: string
): Promise<import('../types/chat').DailyBossRaid | null> {
  if (!dateStr) return null;
  const path = `bossRaids/${dateStr}`;
  try {
    const snap = await getDoc(doc(db, 'bossRaids', dateStr));
    if (!snap.exists()) return null;
    return snap.data() as import('../types/chat').DailyBossRaid;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function initializeDailyBossRaidIfNeeded(dateStr: string): Promise<void> {
  if (!dateStr || !auth.currentUser?.uid) return;
  const timeStatus = getBossRaidTimeStatus(Date.now());
  if (!timeStatus.isOpen || timeStatus.dateStr !== dateStr) return;

  const raidRef = doc(db, 'bossRaids', dateStr);
  try {
    await runTransaction(db, async (tx) => {
      const snap = await tx.get(raidRef);
      if (snap.exists()) return;
      const roster = pickRandomDailyBossRoster();
      tx.set(raidRef, {
        dateStr,
        bossLevel: 1,
        bossHp: BOSS_RAID_HP_BY_LEVEL[1],
        bossMaxHp: BOSS_RAID_HP_BY_LEVEL[1],
        bossSpecies: roster[0],
        bossRoster: roster,
        status: 'active',
        participantUids: [],
        participants: {},
        claimedUids: [],
        bossCharge: 0,
        lastHitBy: null,
        lastHitPetName: null,
        lastHitDamage: null,
        lastHitCrit: false,
        lastHitSpecial: false,
        lastHitAt: null,
        lastBossMove: null,
        lastBossTier: null,
        lastBossDamage: null,
        lastBossTargetName: null,
        lastBossBlocked: false,
        lastBossAt: null,
        clearedAt: null,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `bossRaids/${dateStr}`);
  }
}

export interface BossRaidAttackResult {
  actualDamage: number;
  isCritical: boolean;
  defeatedLevel: import('../types/chat').BossRaidLevel | null;
  clearedAll: boolean;
  newBossLevel: import('../types/chat').BossRaidLevel;
  bossCounterTier: import('../types/chat').BossAttackTier | null;
  bossCounterMove: string | null;
  bossCounterDamage: number;
  bossWasBlocked: boolean;
  petKo: boolean;
  petHpAfter: number;
  petMaxHp: number;
}

export async function attackDailyBossRaid(params: {
  dateStr: string;
  currentUser: UserProfile;
  pet: UserPet;
  actionType: 'attack' | 'special' | 'defend' | 'boss_tick';
}): Promise<BossRaidAttackResult> {
  const { dateStr, currentUser, pet, actionType } = params;
  const timeStatus = getBossRaidTimeStatus(Date.now());
  if (!timeStatus.isOpen || timeStatus.dateStr !== dateStr) {
    if (actionType === 'boss_tick') {
      const petMaxHp = getPetRaidMaxHp(pet.level);
      return {
        actualDamage: 0,
        isCritical: false,
        defeatedLevel: null,
        clearedAll: false,
        newBossLevel: 1,
        bossCounterTier: null,
        bossCounterMove: null,
        bossCounterDamage: 0,
        bossWasBlocked: false,
        petKo: false,
        petHpAfter: petMaxHp,
        petMaxHp,
      };
    }
    throw new Error('RAID_CLOSED');
  }

  const raidRef = doc(db, 'bossRaids', dateStr);
  const now = Date.now();
  const normalizedPet = applyPetDecay(normalizePet(pet, now), now).pet;
  const battleSnap = buildBattlePetSnapshot(normalizedPet, now);
  const petMaxHp = getPetRaidMaxHp(normalizedPet.level);
  const hit =
    actionType === 'attack' || actionType === 'special'
      ? calculateBossRaidHit(battleSnap, actionType)
      : { damage: 0, isCritical: false };

  let result: BossRaidAttackResult = {
    actualDamage: 0,
    isCritical: hit.isCritical,
    defeatedLevel: null,
    clearedAll: false,
    newBossLevel: 1,
    bossCounterTier: null,
    bossCounterMove: null,
    bossCounterDamage: 0,
    bossWasBlocked: false,
    petKo: false,
    petHpAfter: petMaxHp,
    petMaxHp,
  };

  try {
    await runTransaction(db, async (tx) => {
      const snap = await tx.get(raidRef);

      if (!snap.exists()) {
        if (actionType === 'boss_tick') {
          return;
        }

        const roster = pickRandomDailyBossRoster();
        const lv1Max = BOSS_RAID_HP_BY_LEVEL[1];

        if (actionType === 'defend') {
          const participantEntry: import('../types/chat').BossRaidParticipant = {
            uid: currentUser.uid,
            ownerName: currentUser.displayName.slice(0, 60),
            petName: normalizedPet.name.slice(0, 30),
            petSpecies: normalizedPet.species,
            petLevel: normalizedPet.level,
            petAccessory: normalizedPet.equippedAccessory ?? null,
            damage: 0,
            attacks: 0,
            lastAttackAt: now,
            hp: petMaxHp,
            maxHp: petMaxHp,
            defending: true,
            isDead: false,
            koUntil: 0,
          };

          tx.set(raidRef, {
            dateStr,
            bossLevel: 1,
            bossHp: lv1Max,
            bossMaxHp: lv1Max,
            bossSpecies: roster[0],
            bossRoster: roster,
            status: 'active',
            participantUids: [currentUser.uid],
            participants: { [currentUser.uid]: participantEntry },
            claimedUids: [],
            bossCharge: 0,
            lastHitBy: null,
            lastHitPetName: null,
            lastHitDamage: null,
            lastHitCrit: false,
            lastHitSpecial: false,
            lastHitAt: null,
            lastBossMove: null,
            lastBossTier: null,
            lastBossDamage: null,
            lastBossTargetName: null,
            lastBossBlocked: false,
            lastBossAt: null,
            clearedAt: null,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });

          result = {
            actualDamage: 0,
            isCritical: false,
            defeatedLevel: null,
            clearedAll: false,
            newBossLevel: 1,
            bossCounterTier: null,
            bossCounterMove: null,
            bossCounterDamage: 0,
            bossWasBlocked: false,
            petKo: false,
            petHpAfter: petMaxHp,
            petMaxHp,
          };
          return;
        }

        const actualDamage = Math.min(hit.damage, lv1Max);
        const remaining = lv1Max - actualDamage;
        const defeatedLv1 = remaining <= 0;
        const nextLevel: import('../types/chat').BossRaidLevel = defeatedLv1 ? 2 : 1;
        const nextMaxHp = BOSS_RAID_HP_BY_LEVEL[nextLevel];
        const nextHp = defeatedLv1 ? nextMaxHp : remaining;
        const nextSpecies = roster[nextLevel - 1];

        const counter = defeatedLv1
          ? null
          : calculateBossCounterAttack({
              bossSpecies: nextSpecies,
              bossLevel: nextLevel,
              bossCharge: 0,
              targetDefending: false,
            });
        const petHpAfter = counter
          ? Math.max(0, petMaxHp - counter.finalDamage)
          : petMaxHp;
        const petKo = petHpAfter <= 0;

        const participantEntry: import('../types/chat').BossRaidParticipant = {
          uid: currentUser.uid,
          ownerName: currentUser.displayName.slice(0, 60),
          petName: normalizedPet.name.slice(0, 30),
          petSpecies: normalizedPet.species,
          petLevel: normalizedPet.level,
          petAccessory: normalizedPet.equippedAccessory ?? null,
          damage: actualDamage,
          attacks: 1,
          lastAttackAt: now,
          hp: petHpAfter,
          maxHp: petMaxHp,
          defending: false,
          isDead: petKo,
          koUntil: 0,
        };

        tx.set(raidRef, {
          dateStr,
          bossLevel: nextLevel,
          bossHp: nextHp,
          bossMaxHp: nextMaxHp,
          bossSpecies: nextSpecies,
          bossRoster: roster,
          status: 'active',
          participantUids: [currentUser.uid],
          participants: { [currentUser.uid]: participantEntry },
          claimedUids: [],
          bossCharge: counter ? counter.nextBossCharge : 0,
          lastHitBy: currentUser.uid,
          lastHitPetName: normalizedPet.name.slice(0, 30),
          lastHitDamage: actualDamage,
          lastHitCrit: hit.isCritical,
          lastHitSpecial: actionType === 'special',
          lastHitAt: now,
          lastBossMove: counter ? counter.moveNameId : null,
          lastBossTier: counter ? counter.tier : null,
          lastBossDamage: counter ? counter.finalDamage : null,
          lastBossTargetName: counter ? normalizedPet.name.slice(0, 30) : null,
          lastBossBlocked: counter ? counter.wasBlocked : false,
          lastBossAt: counter ? now : null,
          clearedAt: null,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });

        result = {
          actualDamage,
          isCritical: hit.isCritical,
          defeatedLevel: defeatedLv1 ? 1 : null,
          clearedAll: false,
          newBossLevel: nextLevel,
          bossCounterTier: counter ? counter.tier : null,
          bossCounterMove: counter ? counter.moveNameId : null,
          bossCounterDamage: counter ? counter.finalDamage : 0,
          bossWasBlocked: counter ? counter.wasBlocked : false,
          petKo,
          petHpAfter,
          petMaxHp,
        };
        return;
      }

      const raid = snap.data() as import('../types/chat').DailyBossRaid;
      if (raid.status === 'cleared' || raid.bossHp <= 0) {
        if (actionType === 'boss_tick') {
          result = {
            ...result,
            clearedAll: true,
            newBossLevel: raid.bossLevel,
          };
          return;
        }
        throw new Error('RAID_ALREADY_CLEARED');
      }

      const existingUids = Array.isArray(raid.participantUids) ? raid.participantUids : [];
      const alreadyJoined = existingUids.includes(currentUser.uid);
      if (!alreadyJoined && existingUids.length >= BOSS_RAID_MAX_PARTICIPANTS) {
        if (actionType === 'boss_tick') return;
        throw new Error('RAID_FULL');
      }

      if (actionType === 'boss_tick' && !alreadyJoined) {
        return;
      }

      const nextParticipantUids = alreadyJoined
        ? existingUids
        : [...existingUids, currentUser.uid];

      const prevEntry = raid.participants?.[currentUser.uid];
      if (isParticipantDefeated(prevEntry)) {
        if (actionType === 'boss_tick') {
          result = {
            ...result,
            newBossLevel: raid.bossLevel,
            petKo: true,
            petHpAfter: 0,
          };
          return;
        }
        throw new Error('PET_KO');
      }

      const curPetHp =
        typeof prevEntry?.hp === 'number' && prevEntry.hp > 0
          ? Math.min(petMaxHp, prevEntry.hp)
          : petMaxHp;

      if (actionType === 'boss_tick') {
        const minTickGap = Math.max(1800, getBossStrikeIntervalMs(raid.bossLevel) - 400);
        if (raid.lastBossAt && now - raid.lastBossAt < minTickGap) {
          result = {
            ...result,
            newBossLevel: raid.bossLevel,
            petHpAfter: curPetHp,
          };
          return;
        }

        const counter = calculateBossCounterAttack({
          bossSpecies: raid.bossSpecies,
          bossLevel: raid.bossLevel,
          bossCharge: raid.bossCharge ?? 0,
          targetDefending: Boolean(prevEntry?.defending),
        });
        const nextPetHp = Math.max(0, curPetHp - counter.finalDamage);
        const petKo = nextPetHp <= 0;

        const updatedEntry: import('../types/chat').BossRaidParticipant = {
          uid: currentUser.uid,
          ownerName: currentUser.displayName.slice(0, 60),
          petName: normalizedPet.name.slice(0, 30),
          petSpecies: normalizedPet.species,
          petLevel: normalizedPet.level,
          petAccessory: normalizedPet.equippedAccessory ?? null,
          damage: prevEntry?.damage ?? 0,
          attacks: prevEntry?.attacks ?? 0,
          lastAttackAt: prevEntry?.lastAttackAt ?? now,
          hp: nextPetHp,
          maxHp: petMaxHp,
          defending: false,
          isDead: petKo,
          koUntil: 0,
        };

        tx.update(raidRef, {
          participants: {
            ...(raid.participants || {}),
            [currentUser.uid]: updatedEntry,
          },
          bossCharge: counter.nextBossCharge,
          lastBossMove: counter.moveNameId,
          lastBossTier: counter.tier,
          lastBossDamage: counter.finalDamage,
          lastBossTargetName: normalizedPet.name.slice(0, 30),
          lastBossBlocked: counter.wasBlocked,
          lastBossAt: now,
          updatedAt: serverTimestamp(),
        });

        result = {
          actualDamage: 0,
          isCritical: false,
          defeatedLevel: null,
          clearedAll: false,
          newBossLevel: raid.bossLevel,
          bossCounterTier: counter.tier,
          bossCounterMove: counter.moveNameId,
          bossCounterDamage: counter.finalDamage,
          bossWasBlocked: counter.wasBlocked,
          petKo,
          petHpAfter: nextPetHp,
          petMaxHp,
        };
        return;
      }

      if (actionType === 'defend') {
        const healAmount = Math.max(10, Math.round(petMaxHp * 0.35));
        const nextPetHp = Math.min(petMaxHp, curPetHp + healAmount);

        const updatedEntry: import('../types/chat').BossRaidParticipant = {
          uid: currentUser.uid,
          ownerName: currentUser.displayName.slice(0, 60),
          petName: normalizedPet.name.slice(0, 30),
          petSpecies: normalizedPet.species,
          petLevel: normalizedPet.level,
          petAccessory: normalizedPet.equippedAccessory ?? null,
          damage: prevEntry?.damage ?? 0,
          attacks: prevEntry?.attacks ?? 0,
          lastAttackAt: prevEntry?.lastAttackAt ?? now,
          hp: nextPetHp,
          maxHp: petMaxHp,
          defending: true,
          isDead: false,
          koUntil: 0,
        };

        tx.update(raidRef, {
          participantUids: nextParticipantUids,
          participants: {
            ...(raid.participants || {}),
            [currentUser.uid]: updatedEntry,
          },
          updatedAt: serverTimestamp(),
        });

        result = {
          actualDamage: 0,
          isCritical: false,
          defeatedLevel: null,
          clearedAll: false,
          newBossLevel: raid.bossLevel,
          bossCounterTier: null,
          bossCounterMove: null,
          bossCounterDamage: 0,
          bossWasBlocked: false,
          petKo: false,
          petHpAfter: nextPetHp,
          petMaxHp,
        };
        return;
      }

      const actualDamage = Math.min(hit.damage, Math.max(1, raid.bossHp));
      const remainingHp = Math.max(0, raid.bossHp - actualDamage);

      let nextLevel: import('../types/chat').BossRaidLevel = raid.bossLevel;
      let nextHp = remainingHp;
      let nextMaxHp = raid.bossMaxHp;
      let nextSpecies = raid.bossSpecies;
      let nextStatus: import('../types/chat').BossRaidStatus = raid.status;
      let clearedAt = raid.clearedAt ?? null;
      let defeatedLevel: import('../types/chat').BossRaidLevel | null = null;
      let clearedAll = false;

      if (remainingHp <= 0) {
        defeatedLevel = raid.bossLevel;
        if (raid.bossLevel < BOSS_RAID_MAX_LEVEL) {
          nextLevel = (raid.bossLevel + 1) as import('../types/chat').BossRaidLevel;
          nextMaxHp = BOSS_RAID_HP_BY_LEVEL[nextLevel];
          nextHp = nextMaxHp;
          const roster = Array.isArray(raid.bossRoster) ? raid.bossRoster : [];
          const fallbackPool = BOSS_MONSTER_ARCHETYPES.map((b) => b.species);
          nextSpecies =
            roster[nextLevel - 1] ||
            fallbackPool[(nextLevel - 1) % fallbackPool.length] ||
            raid.bossSpecies;
        } else {
          nextHp = 0;
          nextStatus = 'cleared';
          clearedAt = now;
          clearedAll = true;
        }
      }

      const counter =
        remainingHp > 0 && nextStatus === 'active'
          ? calculateBossCounterAttack({
              bossSpecies: nextSpecies,
              bossLevel: nextLevel,
              bossCharge: raid.bossCharge ?? 0,
              targetDefending: Boolean(prevEntry?.defending),
            })
          : null;

      const nextPetHp = counter
        ? Math.max(0, curPetHp - counter.finalDamage)
        : curPetHp;
      const petKo = Boolean(counter && nextPetHp <= 0);

      const updatedEntry: import('../types/chat').BossRaidParticipant = {
        uid: currentUser.uid,
        ownerName: currentUser.displayName.slice(0, 60),
        petName: normalizedPet.name.slice(0, 30),
        petSpecies: normalizedPet.species,
        petLevel: normalizedPet.level,
        petAccessory: normalizedPet.equippedAccessory ?? null,
        damage: (prevEntry?.damage ?? 0) + actualDamage,
        attacks: (prevEntry?.attacks ?? 0) + 1,
        lastAttackAt: now,
        hp: nextPetHp,
        maxHp: petMaxHp,
        defending: counter ? false : Boolean(prevEntry?.defending),
        isDead: petKo,
        koUntil: 0,
      };

      const nextParticipants = {
        ...(raid.participants || {}),
        [currentUser.uid]: updatedEntry,
      };

      tx.update(raidRef, {
        bossLevel: nextLevel,
        bossHp: nextHp,
        bossMaxHp: nextMaxHp,
        bossSpecies: nextSpecies,
        status: nextStatus,
        participantUids: nextParticipantUids,
        participants: nextParticipants,
        bossCharge: counter ? counter.nextBossCharge : 0,
        lastHitBy: currentUser.uid,
        lastHitPetName: normalizedPet.name.slice(0, 30),
        lastHitDamage: actualDamage,
        lastHitCrit: hit.isCritical,
        lastHitSpecial: actionType === 'special',
        lastHitAt: now,
        lastBossMove: counter ? counter.moveNameId : null,
        lastBossTier: counter ? counter.tier : null,
        lastBossDamage: counter ? counter.finalDamage : null,
        lastBossTargetName: counter ? normalizedPet.name.slice(0, 30) : null,
        lastBossBlocked: counter ? counter.wasBlocked : false,
        lastBossAt: counter ? now : raid.lastBossAt ?? null,
        clearedAt,
        updatedAt: serverTimestamp(),
      });

      result = {
        actualDamage,
        isCritical: hit.isCritical,
        defeatedLevel,
        clearedAll,
        newBossLevel: nextLevel,
        bossCounterTier: counter ? counter.tier : null,
        bossCounterMove: counter ? counter.moveNameId : null,
        bossCounterDamage: counter ? counter.finalDamage : 0,
        bossWasBlocked: counter ? counter.wasBlocked : false,
        petKo,
        petHpAfter: nextPetHp,
        petMaxHp,
      };
    });
    return result;
  } catch (error) {
    if (
      error instanceof Error &&
      (error.message === 'RAID_FULL' ||
        error.message === 'RAID_ALREADY_CLEARED' ||
        error.message === 'RAID_CLOSED' ||
        error.message === 'PET_KO')
    ) {
      throw error;
    }
    handleFirestoreError(error, OperationType.WRITE, `bossRaids/${dateStr}`);
  }
}

export interface ClaimBossRaidRewardResult {
  rank: number;
  coins: number;
  xp: number;
  leveledUp: boolean;
  updatedPet: UserPet;
}

export async function claimDailyBossRaidReward(params: {
  dateStr: string;
  uid: string;
  fallbackPet: UserPet;
}): Promise<ClaimBossRaidRewardResult> {
  const { dateStr, uid, fallbackPet } = params;
  if (!dateStr || !uid) {
    throw new Error('INVALID_CLAIM');
  }

  const raidRef = doc(db, 'bossRaids', dateStr);
  const userRef = doc(db, 'users', uid);
  const now = Date.now();

  try {
    let outcome: ClaimBossRaidRewardResult | null = null;
    await runTransaction(db, async (tx) => {
      const [raidSnap, userSnap] = await Promise.all([tx.get(raidRef), tx.get(userRef)]);
      if (!raidSnap.exists()) {
        throw new Error('RAID_NOT_FOUND');
      }

      const raid = raidSnap.data() as import('../types/chat').DailyBossRaid;
      if (!canClaimBossRaidReward(raid, uid, now)) {
        throw new Error('REWARD_NOT_READY_OR_CLAIMED');
      }

      const leaderboard = getSortedBossRaidLeaderboard(raid);
      const myEntry = leaderboard.find((item) => item.uid === uid);
      if (!myEntry) {
        throw new Error('NOT_PARTICIPANT');
      }

      const userData = userSnap.exists() ? (userSnap.data() as UserProfile) : null;
      const basePet = normalizePet(userData?.pet ?? fallbackPet, now);
      const decayedPet = applyPetDecay(basePet, now).pet;
      const rewardRes = applyPetXpAndCoins(decayedPet, myEntry.rewardXp, myEntry.rewardCoins, now);
      const finalPet = normalizePet(
        {
          ...rewardRes.pet,
          bossRaidDate: rewardRes.pet.bossRaidDate === dateStr ? undefined : rewardRes.pet.bossRaidDate,
        },
        now
      );
      if (!finalPet.bossRaidDate) {
        delete finalPet.bossRaidDate;
      }

      const existingClaimed = Array.isArray(raid.claimedUids) ? raid.claimedUids : [];
      tx.update(raidRef, {
        claimedUids: Array.from(new Set([...existingClaimed, uid])),
        updatedAt: serverTimestamp(),
      });
      tx.update(userRef, {
        pet: finalPet,
      });

      outcome = {
        rank: myEntry.rank,
        coins: myEntry.rewardCoins,
        xp: myEntry.rewardXp,
        leveledUp: rewardRes.leveledUp,
        updatedPet: finalPet,
      };
    });

    if (!outcome) {
      throw new Error('CLAIM_FAILED');
    }
    return outcome;
  } catch (error) {
    if (
      error instanceof Error &&
      (error.message === 'RAID_NOT_FOUND' ||
        error.message === 'REWARD_NOT_READY_OR_CLAIMED' ||
        error.message === 'NOT_PARTICIPANT' ||
        error.message === 'INVALID_CLAIM')
    ) {
      throw error;
    }
    handleFirestoreError(error, OperationType.WRITE, `bossRaids/${dateStr}`);
  }
}