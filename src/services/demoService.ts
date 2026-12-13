import type { Timestamp } from 'firebase/firestore';
import type {
  ChatMessage,
  ChatThread,
  MessageLocation,
  MessageReplyTo,
  MessageType,
  PinDirectoryEntry,
  UserProfile,
} from '../types/chat';
import {
  generateRandomPin,
  getSortedChatId,
  isValidPinFormat,
  normalizePinInput,
} from '../utils/pinUtils';

const KEYS = {
  ACTIVE: 'ssm_demo_active',
  USER: 'ssm_demo_user',
  DIRECTORY: 'ssm_demo_directory',
  CHATS: 'ssm_demo_chats',
  MESSAGES: 'ssm_demo_messages',
};

const DEMO_EVENT = 'ssm-demo-storage-updated';

interface StoredTimestamp {
  seconds: number;
  nanoseconds: number;
}

function makeTimestamp(msOffset = 0): Timestamp {
  const millis = Date.now() + msOffset;
  const date = new Date(millis);
  return {
    seconds: Math.floor(millis / 1000),
    nanoseconds: (millis % 1000) * 1e6,
    toDate: () => date,
    toMillis: () => millis,
    isEqual: () => false,
    toJSON: () => ({ seconds: Math.floor(millis / 1000), nanoseconds: 0, type: 'timestamp' }),
    valueOf: () => String(millis),
  } as unknown as Timestamp;
}

function hydrateTimestamp(raw: unknown): Timestamp | null {
  if (!raw || typeof raw !== 'object') return null;
  const maybe = raw as Partial<StoredTimestamp>;
  if (typeof maybe.seconds !== 'number') return null;
  const millis = maybe.seconds * 1000 + Math.floor((maybe.nanoseconds || 0) / 1e6);
  const date = new Date(millis);
  return {
    seconds: maybe.seconds,
    nanoseconds: maybe.nanoseconds || 0,
    toDate: () => date,
    toMillis: () => millis,
    isEqual: () => false,
    toJSON: () => ({ seconds: maybe.seconds, nanoseconds: maybe.nanoseconds || 0, type: 'timestamp' }),
    valueOf: () => String(millis),
  } as unknown as Timestamp;
}

function serializeTimestamp(ts: Timestamp | null | undefined): StoredTimestamp | null {
  if (!ts) return null;
  if (typeof ts.toMillis === 'function') {
    const ms = ts.toMillis();
    return { seconds: Math.floor(ms / 1000), nanoseconds: (ms % 1000) * 1e6 };
  }
  const raw = ts as unknown as Partial<StoredTimestamp>;
  if (typeof raw.seconds === 'number') {
    return { seconds: raw.seconds, nanoseconds: raw.nanoseconds || 0 };
  }
  return null;
}

function notifyDemoChange() {
  window.dispatchEvent(new CustomEvent(DEMO_EVENT));
}

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeJson(key: string, value: unknown) {
  localStorage.setItem(key, JSON.stringify(value));
  notifyDemoChange();
}

export const DEMO_SAMPLE_CONTACTS: Array<{
  uid: string;
  pin: string;
  displayName: string;
  avatarColor: string;
  about: string;
  isOnline: boolean;
}> = [
  {
    uid: 'demo-nadia-001',
    pin: '7A9K2M4X1P'.replace('1', '3'), // 7A9K2M4X3P (valid charset)
    displayName: 'Nadia Kusuma',
    avatarColor: '#027EB5',
    about: 'Siap sapa aman lewat SSM!',
    isOnline: true,
  },
  {
    uid: 'demo-bima-002',
    pin: '8K4M2P9X7R',
    displayName: 'Bima Pratama',
    avatarColor: '#6D4C9D',
    about: 'Lagi ngopi sambil kerja.',
    isOnline: false,
  },
];

function seedDemoDataIfNeeded(): UserProfile {
  const existingUserRaw = readJson<Record<string, unknown> | null>(KEYS.USER, null);
  if (existingUserRaw && typeof existingUserRaw.uid === 'string') {
    return {
      ...(existingUserRaw as unknown as UserProfile),
      isOnline: true,
      lastSeen: hydrateTimestamp(existingUserRaw.lastSeen) || makeTimestamp(),
    };
  }

  let myPin = generateRandomPin();
  while (DEMO_SAMPLE_CONTACTS.some((c) => c.pin === myPin)) {
    myPin = generateRandomPin();
  }

  const nowTs = serializeTimestamp(makeTimestamp());
  const earlierTs = serializeTimestamp(makeTimestamp(-18 * 60 * 1000));
  const oldTs = serializeTimestamp(makeTimestamp(-2 * 60 * 60 * 1000));

  const demoUserSerialized = {
    uid: 'demo-user-local',
    email: 'demo@ssm.local',
    pin: myPin,
    displayName: 'Pengguna Demo',
    avatarColor: '#008069',
    about: 'Ada di SSM! (Mode Demo)',
    isOnline: true,
    lastSeen: nowTs,
  };

  const directory: Record<string, Record<string, unknown>> = {
    [myPin]: {
      uid: demoUserSerialized.uid,
      pin: myPin,
      displayName: demoUserSerialized.displayName,
      avatarColor: demoUserSerialized.avatarColor,
      about: demoUserSerialized.about,
      isOnline: true,
      lastSeen: nowTs,
    },
  };

  DEMO_SAMPLE_CONTACTS.forEach((c, idx) => {
    directory[c.pin] = {
      ...c,
      lastSeen: idx === 0 ? nowTs : oldTs,
    };
  });

  const nadia = DEMO_SAMPLE_CONTACTS[0];
  const initialChatId = getSortedChatId(demoUserSerialized.uid, nadia.uid);

  const initialChats = [
    {
      id: initialChatId,
      participants: [demoUserSerialized.uid, nadia.uid].sort(),
      participantDetails: {
        [demoUserSerialized.uid]: {
          displayName: demoUserSerialized.displayName,
          pin: myPin,
          avatarColor: demoUserSerialized.avatarColor,
          about: demoUserSerialized.about,
        },
        [nadia.uid]: {
          displayName: nadia.displayName,
          pin: nadia.pin,
          avatarColor: nadia.avatarColor,
          about: nadia.about,
        },
      },
      lastMessage: 'Halo! Coba balas pesan ini, kirim foto, atau bagikan lokasi ya.',
      lastMessageTimestamp: earlierTs,
      unreadCount: {
        [demoUserSerialized.uid]: 1,
        [nadia.uid]: 0,
      },
    },
  ];

  const initialMessages: Record<string, Array<Record<string, unknown>>> = {
    [initialChatId]: [
      {
        id: 'demo-msg-1',
        senderId: nadia.uid,
        type: 'text',
        text: `Selamat datang di SSM Mode Demo! PIN saya ${nadia.pin}.`,
        isDeleted: false,
        timestamp: oldTs,
        status: 'read',
      },
      {
        id: 'demo-msg-2',
        senderId: nadia.uid,
        type: 'text',
        text: 'Halo! Coba balas pesan ini, kirim foto, atau bagikan lokasi ya.',
        isDeleted: false,
        timestamp: earlierTs,
        status: 'sent',
      },
    ],
  };

  localStorage.setItem(KEYS.USER, JSON.stringify(demoUserSerialized));
  localStorage.setItem(KEYS.DIRECTORY, JSON.stringify(directory));
  localStorage.setItem(KEYS.CHATS, JSON.stringify(initialChats));
  localStorage.setItem(KEYS.MESSAGES, JSON.stringify(initialMessages));
  localStorage.setItem(KEYS.ACTIVE, 'true');
  notifyDemoChange();

  return {
    ...demoUserSerialized,
    lastSeen: makeTimestamp(),
  };
}

export function isDemoModeActive(): boolean {
  return localStorage.getItem(KEYS.ACTIVE) === 'true';
}

export function enterDemoMode(): UserProfile {
  localStorage.setItem(KEYS.ACTIVE, 'true');
  return seedDemoDataIfNeeded();
}

export function exitDemoMode(): void {
  localStorage.removeItem(KEYS.ACTIVE);
  notifyDemoChange();
}

export function getDemoUser(): UserProfile | null {
  if (!isDemoModeActive()) return null;
  return seedDemoDataIfNeeded();
}

export function getDemoChats(): ChatThread[] {
  const raw = readJson<Array<Record<string, unknown>>>(KEYS.CHATS, []);
  return raw.map((c) => ({
    ...(c as unknown as ChatThread),
    lastMessageTimestamp: hydrateTimestamp(c.lastMessageTimestamp),
  }));
}

export function getDemoMessages(chatId: string): ChatMessage[] {
  const all = readJson<Record<string, Array<Record<string, unknown>>>>(KEYS.MESSAGES, {});
  const list = all[chatId] || [];
  return list.map((m) => ({
    ...(m as unknown as ChatMessage),
    timestamp: hydrateTimestamp(m.timestamp),
  }));
}

export function getDemoContactByPin(pin: string): PinDirectoryEntry | null {
  const normalized = normalizePinInput(pin);
  if (!isValidPinFormat(normalized)) return null;
  const directory = readJson<Record<string, Record<string, unknown>>>(KEYS.DIRECTORY, {});
  const entry = directory[normalized];
  if (!entry) return null;
  return {
    ...(entry as unknown as PinDirectoryEntry),
    lastSeen: hydrateTimestamp(entry.lastSeen),
  };
}

export function subscribeDemoChanges(callback: () => void): () => void {
  const handler = () => callback();
  window.addEventListener(DEMO_EVENT, handler);
  window.addEventListener('storage', handler);
  return () => {
    window.removeEventListener(DEMO_EVENT, handler);
    window.removeEventListener('storage', handler);
  };
}

export function demoUpdateProfileDetails(
  displayName: string,
  about: string
): { displayName: string; about: string } {
  const cleanName = displayName.trim().slice(0, 60);
  const cleanAbout = about.trim().slice(0, 160);
  if (!cleanName) {
    throw new Error('Nama tampilan tidak boleh kosong.');
  }

  const user = readJson<Record<string, unknown> | null>(KEYS.USER, null);
  if (!user) throw new Error('Sesi demo tidak ditemukan.');

  const nowTs = serializeTimestamp(makeTimestamp());
  user.displayName = cleanName;
  user.about = cleanAbout;
  user.lastSeen = nowTs;
  localStorage.setItem(KEYS.USER, JSON.stringify(user));

  const pin = String(user.pin || '');
  const directory = readJson<Record<string, Record<string, unknown>>>(KEYS.DIRECTORY, {});
  if (pin && directory[pin]) {
    directory[pin] = {
      ...directory[pin],
      displayName: cleanName,
      about: cleanAbout,
      lastSeen: nowTs,
    };
    localStorage.setItem(KEYS.DIRECTORY, JSON.stringify(directory));
  }

  notifyDemoChange();
  return { displayName: cleanName, about: cleanAbout };
}

export function demoSearchUserByPin(rawPin: string): PinDirectoryEntry | null {
  const normalized = normalizePinInput(rawPin);
  if (!isValidPinFormat(normalized)) {
    throw new Error('PIN harus terdiri dari 10 karakter huruf kapital & angka (tanpa O, 0, I, 1).');
  }
  return getDemoContactByPin(normalized);
}

export function demoCreateOrOpenChat(
  currentUser: UserProfile,
  contact: PinDirectoryEntry
): string {
  if (contact.uid === currentUser.uid) {
    throw new Error('Anda tidak dapat memulai obrolan dengan PIN Anda sendiri.');
  }

  const chatId = getSortedChatId(currentUser.uid, contact.uid);
  const chats = readJson<Array<Record<string, unknown>>>(KEYS.CHATS, []);
  const existingIdx = chats.findIndex((c) => c.id === chatId);

  const participantDetails = {
    [currentUser.uid]: {
      displayName: currentUser.displayName,
      pin: currentUser.pin,
      avatarColor: currentUser.avatarColor,
      about: currentUser.about,
    },
    [contact.uid]: {
      displayName: contact.displayName,
      pin: contact.pin,
      avatarColor: contact.avatarColor,
      about: contact.about,
    },
  };

  if (existingIdx === -1) {
    chats.push({
      id: chatId,
      participants: [currentUser.uid, contact.uid].sort(),
      participantDetails,
      lastMessage: '',
      lastMessageTimestamp: serializeTimestamp(makeTimestamp()),
      unreadCount: {
        [currentUser.uid]: 0,
        [contact.uid]: 0,
      },
    });
  } else {
    chats[existingIdx] = {
      ...chats[existingIdx],
      participantDetails,
    };
  }

  writeJson(KEYS.CHATS, chats);
  return chatId;
}

export function demoSendChatMessage(params: {
  chatId: string;
  sender: UserProfile;
  recipientUid: string;
  recipientDetails: {
    displayName: string;
    pin: string;
    avatarColor: string;
    about: string;
  };
  type: MessageType;
  text: string;
  imageData?: string | null;
  location?: MessageLocation | null;
  replyTo?: MessageReplyTo | null;
}): void {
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

  const nowTs = serializeTimestamp(makeTimestamp());
  const msgId = `demo-msg-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

  const newMessage: Record<string, unknown> = {
    id: msgId,
    senderId: sender.uid,
    type,
    text: trimmedText,
    imageData: imageData || null,
    location: location || null,
    replyTo: replyTo || null,
    isDeleted: false,
    timestamp: nowTs,
    status: 'sent',
  };

  const allMessages = readJson<Record<string, Array<Record<string, unknown>>>>(KEYS.MESSAGES, {});
  const threadMsgs = allMessages[chatId] || [];
  threadMsgs.push(newMessage);
  allMessages[chatId] = threadMsgs;
  localStorage.setItem(KEYS.MESSAGES, JSON.stringify(allMessages));

  let previewText = trimmedText;
  if (type === 'image') {
    previewText = trimmedText ? `📷 ${trimmedText}` : '📷 Foto';
  } else if (type === 'location') {
    previewText = '📍 Lokasi terkini';
  }

  const chats = readJson<Array<Record<string, unknown>>>(KEYS.CHATS, []);
  const chatIdx = chats.findIndex((c) => c.id === chatId);
  if (chatIdx !== -1) {
    const existingUnread = (chats[chatIdx].unreadCount as Record<string, number>) || {};
    chats[chatIdx] = {
      ...chats[chatIdx],
      lastMessage: previewText.slice(0, 500),
      lastMessageTimestamp: nowTs,
      unreadCount: {
        ...existingUnread,
        [recipientUid]: (existingUnread[recipientUid] || 0) + 1,
      },
      participantDetails: {
        [sender.uid]: {
          displayName: sender.displayName,
          pin: sender.pin,
          avatarColor: sender.avatarColor,
          about: sender.about,
        },
        [recipientUid]: recipientDetails,
      },
    };
    localStorage.setItem(KEYS.CHATS, JSON.stringify(chats));
  }

  notifyDemoChange();
}

export function demoMarkChatAsRead(chatId: string, currentUid: string): void {
  const allMessages = readJson<Record<string, Array<Record<string, unknown>>>>(KEYS.MESSAGES, {});
  const threadMsgs = allMessages[chatId] || [];
  let changed = false;

  const updatedMsgs = threadMsgs.map((m) => {
    if (m.senderId !== currentUid && m.status === 'sent') {
      changed = true;
      return { ...m, status: 'read' };
    }
    return m;
  });

  if (changed) {
    allMessages[chatId] = updatedMsgs;
    localStorage.setItem(KEYS.MESSAGES, JSON.stringify(allMessages));
  }

  const chats = readJson<Array<Record<string, unknown>>>(KEYS.CHATS, []);
  const chatIdx = chats.findIndex((c) => c.id === chatId);
  if (chatIdx !== -1) {
    const unreadMap = (chats[chatIdx].unreadCount as Record<string, number>) || {};
    if ((unreadMap[currentUid] || 0) > 0) {
      chats[chatIdx] = {
        ...chats[chatIdx],
        unreadCount: { ...unreadMap, [currentUid]: 0 },
      };
      localStorage.setItem(KEYS.CHATS, JSON.stringify(chats));
      changed = true;
    }
  }

  if (changed) {
    notifyDemoChange();
  }
}

export function demoDeleteOwnMessage(
  chatId: string,
  messageId: string,
  isLastMessage: boolean
): void {
  const deletedLabel = '🚫 Pesan ini telah dihapus';
  const allMessages = readJson<Record<string, Array<Record<string, unknown>>>>(KEYS.MESSAGES, {});
  const threadMsgs = allMessages[chatId] || [];

  allMessages[chatId] = threadMsgs.map((m) =>
    m.id === messageId
      ? {
          ...m,
          isDeleted: true,
          text: deletedLabel,
          imageData: null,
          location: null,
        }
      : m
  );
  localStorage.setItem(KEYS.MESSAGES, JSON.stringify(allMessages));

  if (isLastMessage) {
    const chats = readJson<Array<Record<string, unknown>>>(KEYS.CHATS, []);
    const chatIdx = chats.findIndex((c) => c.id === chatId);
    if (chatIdx !== -1) {
      chats[chatIdx] = {
        ...chats[chatIdx],
        lastMessage: deletedLabel,
        lastMessageTimestamp: serializeTimestamp(makeTimestamp()),
      };
      localStorage.setItem(KEYS.CHATS, JSON.stringify(chats));
    }
  }

  notifyDemoChange();
}
