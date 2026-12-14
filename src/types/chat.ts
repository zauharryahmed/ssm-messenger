import type { Timestamp } from 'firebase/firestore';

export interface FriendEntry {
  uid: string;
  pin: string;
  displayName: string;
  avatarColor: string;
  photoURL?: string | null;
  about: string;
  addedAt: number | Timestamp | null;
}

export type FriendRequestStatus = 'pending' | 'accepted';

export interface FriendRequest {
  id: string;
  fromUid: string;
  fromPin: string;
  fromName: string;
  fromAvatarColor: string;
  fromPhotoURL?: string | null;
  fromAbout: string;
  toUid: string;
  toPin: string;
  toName: string;
  toAvatarColor: string;
  toPhotoURL?: string | null;
  toAbout: string;
  status: FriendRequestStatus;
  createdAt: Timestamp | null;
  acceptedAt?: number;
  senderEntry?: FriendEntry;
  receiverEntry?: FriendEntry;
}

export type PetSpecies = 'cat' | 'dog' | 'chick' | 'dragon';

export interface UserPet {
  name: string;
  species: PetSpecies;
  level: number;
  xp: number;
  hunger: number;
  happiness: number;
  coins: number;
  lastUpdated: number;
}

export interface UserProfile {
  uid: string;
  email: string;
  pin: string;
  displayName: string;
  avatarColor: string;
  about: string;
  photoURL?: string | null;
  blockedUsers?: string[];
  friends?: FriendEntry[];
  pet?: UserPet | null;
  fcmToken?: string | null;
  pushRegistered?: boolean;
  pushTopic?: string | null;
  isOnline: boolean;
  lastSeen: Timestamp | null;
}

export interface PinDirectoryEntry {
  uid: string;
  pin: string;
  displayName: string;
  avatarColor: string;
  about: string;
  photoURL?: string | null;
  isOnline: boolean;
  lastSeen: Timestamp | null;
}

export interface ChatParticipantDetail {
  displayName: string;
  pin: string;
  avatarColor: string;
  about: string;
  photoURL?: string | null;
}

export interface ChatThread {
  id: string;
  participants: [string, string];
  participantDetails: Record<string, ChatParticipantDetail>;
  lastMessage: string;
  lastMessageTimestamp: Timestamp | null;
  unreadCount: Record<string, number>;
  clearedAt?: Record<string, Timestamp>;
  hiddenFor?: string[];
}

export interface MessageLocation {
  lat: number;
  lng: number;
}

export interface MessageReplyTo {
  id: string;
  senderName: string;
  text: string;
}

export type MessageType = 'text' | 'image' | 'location';
export type MessageStatus = 'sent' | 'read';

export interface ChatMessage {
  id: string;
  senderId: string;
  type: MessageType;
  text: string;
  imageData?: string | null;
  location?: MessageLocation | null;
  replyTo?: MessageReplyTo | null;
  isDeleted: boolean;
  timestamp: Timestamp | null;
  status: MessageStatus;
}

export interface TextStory {
  id: string;
  uid: string;
  displayName: string;
  photoURL?: string | null;
  avatarColor?: string;
  text: string;
  bgColor: string;
  createdAt: Timestamp | null;
  expiresAt: Timestamp;
}

export interface StoryGroup {
  uid: string;
  displayName: string;
  photoURL?: string | null;
  avatarColor?: string;
  stories: TextStory[];
}

export type GameInviteStatus = 'pending' | 'playing' | 'finished' | 'declined';
export type TicTacToeCell = '' | 'X' | 'O';
export type TicTacToeWinner = null | 'X' | 'O' | 'draw';

export interface GameInvite {
  id: string;
  fromUid: string;
  fromName: string;
  fromPhotoURL?: string | null;
  toUid: string;
  toName: string;
  toPhotoURL?: string | null;
  gameType: 'tictactoe';
  status: GameInviteStatus;
  board: TicTacToeCell[];
  playerX: string;
  playerO: string;
  turn: string;
  winner: TicTacToeWinner;
  createdAt: Timestamp | null;
}

