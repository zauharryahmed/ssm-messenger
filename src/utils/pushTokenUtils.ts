export const DEFAULT_FIREBASE_VAPID_KEY =
  'BEnkEVxyZBZGbLVpIbBqh0OM-5Dt4BhsyqXarygUxFgtBWBzXmwD_9FrIbxCkAjDQQqIQGmO8LXJoxb4YhwZMJA';

export type PushStatusState = 'idle' | 'registering' | 'active' | 'error';

export interface PushNotificationStatus {
  state: PushStatusState;
  source?: 'native' | 'web';
  errorDetail?: string;
}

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
 * Checks native Android WebView bridges (window.AppMint / window.Android) for a push token.
 */
export async function resolveNativeBridgeToken(): Promise<string | null> {
  if (typeof window === 'undefined') return null;

  const appMintToken = await readBridgeToken(window.AppMint);
  if (appMintToken) return appMintToken;

  const androidToken = await readBridgeToken(window.Android);
  if (androidToken) return androidToken;

  return null;
}
