import type { Timestamp } from 'firebase/firestore';
import type { Translations } from '../i18n/translations';
import type { PinDirectoryEntry } from '../types/chat';

export const ONLINE_FRESHNESS_MS = 45_000;

export function isContactEffectivelyOnline(
  isOnline?: boolean,
  lastSeen?: Timestamp | null,
  nowMs: number = Date.now()
): boolean {
  if (isOnline !== true || !lastSeen) return false;
  try {
    const lastSeenMs = lastSeen.toMillis();
    return nowMs - lastSeenMs <= ONLINE_FRESHNESS_MS;
  } catch {
    return false;
  }
}

export function formatContactPresence(
  entry: Pick<PinDirectoryEntry, 'isOnline' | 'lastSeen'> | null | undefined,
  t: Translations,
  locale: string,
  nowMs: number = Date.now()
): string {
  if (!entry) return t.connecting;
  if (isContactEffectivelyOnline(entry.isOnline, entry.lastSeen, nowMs)) {
    return t.online;
  }
  if (!entry.lastSeen) return t.offline;

  try {
    const date = entry.lastSeen.toDate();
    const time = date.toLocaleTimeString(locale, {
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    });
    const now = new Date(nowMs);
    const isToday =
      date.getDate() === now.getDate() &&
      date.getMonth() === now.getMonth() &&
      date.getFullYear() === now.getFullYear();

    if (isToday) {
      return t.lastSeenTodayAt.replace('{time}', time);
    }
    const dayStr = date.toLocaleDateString(locale, {
      day: 'numeric',
      month: 'short',
    });
    return t.lastSeenDateAt.replace('{date}', dayStr).replace('{time}', time);
  } catch {
    return t.offline;
  }
}
