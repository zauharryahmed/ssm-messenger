import { doc, getDoc } from 'firebase/firestore';
import { db } from '../firebase.js';
import { OperationType, handleFirestoreError } from './firestoreErrors';

// Excludes O, 0, I, 1 for unambiguous BBM-style PIN readability
const PIN_CHARSET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export const PIN_REGEX = /^[A-HJ-NP-Z2-9]{10}$/;

export const AVATAR_PALETTE = [
  '#008069',
  '#027EB5',
  '#6D4C9D',
  '#B84A62',
  '#C46D1B',
  '#1F7A8C',
  '#3A5A40',
  '#8C3B4A',
];

export function pickAvatarColor(seed: string): string {
  let hash = 0;
  for (let i = 0; i < seed.length; i += 1) {
    hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
  }
  return AVATAR_PALETTE[hash % AVATAR_PALETTE.length];
}

export function normalizePinInput(raw: string): string {
  return raw
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .slice(0, 10);
}

export function isValidPinFormat(pin: string): boolean {
  return PIN_REGEX.test(pin);
}

export function generateRandomPin(): string {
  const randomBytes = new Uint8Array(10);
  crypto.getRandomValues(randomBytes);
  let pin = '';
  for (let i = 0; i < 10; i += 1) {
    pin += PIN_CHARSET[randomBytes[i] % PIN_CHARSET.length];
  }
  return pin;
}

export async function generateUniquePin(): Promise<string> {
  const maxAttempts = 12;
  for (let attempt = 0; attempt < maxAttempts; attempt += 1) {
    const candidate = generateRandomPin();
    const path = `pinDirectory/${candidate}`;
    try {
      const snap = await getDoc(doc(db, 'pinDirectory', candidate));
      if (!snap.exists()) {
        return candidate;
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, path);
    }
  }
  throw new Error('Gagal membuat PIN unik setelah beberapa percobaan. Silakan coba lagi.');
}

export function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'SS';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[1][0]).toUpperCase();
}

export function getSortedChatId(uid1: string, uid2: string): string {
  return [uid1, uid2].sort().join('_');
}
