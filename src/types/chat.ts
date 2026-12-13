import type { Timestamp } from 'firebase/firestore';

export interface UserProfile {
  uid: string;
  email: string;
  pin: string;
  displayName: string;
  avatarColor: string;
  about: string;
  isOnline: boolean;
  lastSeen: Timestamp | null;
}

export interface PinDirectoryEntry {
  uid: string;
  pin: string;
  displayName: string;
  avatarColor: string;
  about: string;
  isOnline: boolean;
  lastSeen: Timestamp | null;
}

export interface ChatParticipantDetail {
  displayName: string;
  pin: string;
  avatarColor: string;
  about: string;
}

export interface ChatThread {
  id: string;
  participants: [string, string];
  participantDetails: Record<string, ChatParticipantDetail>;
  lastMessage: string;
  lastMessageTimestamp: Timestamp | null;
  unreadCount: Record<string, number>;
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
