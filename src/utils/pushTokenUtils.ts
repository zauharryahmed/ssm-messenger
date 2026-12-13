import { getApp, getApps } from 'firebase/app';
import { getMessaging, getToken, isSupported } from 'firebase/messaging';

interface NativePushBridge {
  getFcmToken?: () => string | Promise<string>;
  getPushToken?: () => string | Promise<string>;
  getFCMToken?: () => string | Promise<string>;
  getToken?: () => string | Promise<string>;
  getDeviceToken?: () => string | Promise<string>;
}

declare global {
  interface Window {
    AppMint?: NativePushBridge;
    Android?: NativePushBridge;
  }
}

const BRIDGE_METHOD_NAMES: (keyof NativePushBridge)[] = [
  'getFcmToken',
  'getPushToken',
  'getFCMToken',
  'getToken',
  'getDeviceToken',
];

async function readBridgeToken(bridge: NativePushBridge | undefined): Promise<string | null> {
  if (!bridge) return null;

  for (const methodName of BRIDGE_METHOD_NAMES) {
    const fn = bridge[methodName];
    if (typeof fn !== 'function') continue;

    try {
      const result = await Promise.resolve(fn.call(bridge));
      if (typeof result === 'string' && result.trim().length > 0) {
        return result.trim();
      }
    } catch {
      // Try next bridge getter if this method fails
    }
  }

  return null;
}

/**
 * Resolves the device FCM token either from the native Android WebView bridge
 * (window.AppMint / window.Android) or via Firebase Web Messaging getToken fallback.
 */
export async function resolveDeviceFcmToken(): Promise<string | null> {
  if (typeof window === 'undefined') return null;

  // 1. Check native WebView bridges first (AppMint / Android)
  const appMintToken = await readBridgeToken(window.AppMint);
  if (appMintToken) return appMintToken;

  const androidToken = await readBridgeToken(window.Android);
  if (androidToken) return androidToken;

  // 2. Fallback to Firebase Web Messaging when supported and notification permission is granted
  try {
    if (typeof Notification === 'undefined' || Notification.permission !== 'granted') {
      return null;
    }

    const supported = await isSupported().catch(() => false);
    if (!supported || getApps().length === 0) {
      return null;
    }

    const messaging = getMessaging(getApp());
    const vapidKey = import.meta.env.VITE_FIREBASE_VAPID_KEY?.trim();
    const webToken = await getToken(messaging, vapidKey ? { vapidKey } : undefined);

    return typeof webToken === 'string' && webToken.trim().length > 0
      ? webToken.trim()
      : null;
  } catch {
    return null;
  }
}
