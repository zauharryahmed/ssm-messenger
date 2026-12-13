export const DEFAULT_FIREBASE_VAPID_KEY =
  'BEnkEVxyZBZGbLVpIbBqh0OM-5Dt4BhsyqXarygUxFgtBWBzXmwD_9FrIbxCkAjDQQqIQGmO8LXJoxb4YhwZMJA';

export type PushStatusState = 'idle' | 'registering' | 'active' | 'error';

export interface PushNotificationStatus {
  state: PushStatusState;
  source?: 'appmint' | 'native' | 'web';
  errorDetail?: string;
}

export interface NativePushBridge {
  enableNotifications?: () => unknown;
  requestNotificationPermission?: () => unknown;
  requestIgnoreBatteryOptimizations?: () => unknown;
  startBackgroundService?: () => unknown;
  setPushUser?: (uid: string) => unknown;
  setPushTag?: (tag: string, value?: string) => unknown;
  getPushUser?: () => unknown;
  getPushTags?: () => unknown;
  showNotification?: (title: string, body: string) => unknown;
  notify?: (title: string, body: string) => unknown;
  scheduleNotification?: (id: number, title: string, body: string, delaySec: number) => unknown;
  vibrate?: (pattern: number | number[]) => unknown;
  getFcmToken?: () => string | Promise<string>;
  getPushToken?: () => string | Promise<string>;
  getDeviceToken?: () => string | Promise<string>;
  getToken?: () => string | Promise<string>;
  registerPush?: () => string | Promise<string>;
  getFCMToken?: () => string | Promise<string>;
  fcmToken?: string;
  pushToken?: string;
  token?: string;
}

declare global {
  interface Window {
    WebToApk?: NativePushBridge;
    AppMint?: NativePushBridge;
    Android?: NativePushBridge;
  }
}

const BRIDGE_METHOD_NAMES = [
  'getFcmToken',
  'getPushToken',
  'getDeviceToken',
  'getToken',
  'registerPush',
  'getFCMToken',
] as const;

const BRIDGE_PROPERTY_NAMES = ['fcmToken', 'pushToken', 'token'] as const;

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
      // Try next bridge method if this method fails
    }
  }

  for (const propName of BRIDGE_PROPERTY_NAMES) {
    try {
      const val = bridge[propName];
      if (typeof val === 'string' && val.trim().length > 0) {
        return val.trim();
      }
    } catch {
      // Try next bridge property if read throws
    }
  }

  return null;
}

/**
 * Registers AppMint native push notifications, permissions, battery optimization exemption,
 * background service, and user binding via window.WebToApk.
 */
export function registerAppMintNativeBridge(uid: string): boolean {
  if (typeof window === 'undefined' || !window.WebToApk) return false;
  const bridge = window.WebToApk;

  try {
    bridge.enableNotifications?.();
  } catch {
    // Ignore bridge error
  }
  try {
    bridge.requestNotificationPermission?.();
  } catch {
    // Ignore bridge error
  }
  try {
    bridge.requestIgnoreBatteryOptimizations?.();
  } catch {
    // Ignore bridge error
  }
  try {
    bridge.startBackgroundService?.();
  } catch {
    // Ignore bridge error
  }
  try {
    bridge.setPushUser?.(uid);
  } catch {
    // Ignore bridge error
  }
  try {
    bridge.setPushTag?.('user_id', uid);
  } catch {
    try {
      bridge.setPushTag?.(`user_${uid}`);
    } catch {
      // Ignore bridge error
    }
  }

  return true;
}

/**
 * Tries all possible official signature formats for window.WebToApk native notifications safely.
 */
export function triggerNativeNotification(title: string, body: string): { success: boolean; error?: string } {
  if (typeof window === 'undefined' || !window.WebToApk) {
    return { success: false, error: 'window.WebToApk bridge not found' };
  }
  const bridge = window.WebToApk;
  const notifId = Date.now() % 100_000;
  let executed = false;
  const errors: string[] = [];

  try {
    if (typeof bridge.showNotification === 'function') {
      try {
        (bridge.showNotification as unknown as (id: number, t: string, b: string) => void)(
          notifId,
          title,
          body
        );
        executed = true;
      } catch (e1) {
        errors.push(String(e1));
        try {
          (
            bridge.showNotification as unknown as (arg: Record<string, unknown>) => void
          )({ id: notifId, title, body, text: body });
          executed = true;
        } catch (e2) {
          errors.push(String(e2));
        }
      }
    }
  } catch (e) {
    errors.push(String(e));
  }

  try {
    if (typeof bridge.notify === 'function') {
      try {
        bridge.notify(title, body);
        executed = true;
      } catch (e1) {
        errors.push(String(e1));
        try {
          (bridge.notify as unknown as (arg: Record<string, unknown>) => void)({ title, body });
          executed = true;
        } catch (e2) {
          errors.push(String(e2));
        }
      }
    }
  } catch (e) {
    errors.push(String(e));
  }

  try {
    if (typeof bridge.scheduleNotification === 'function') {
      bridge.scheduleNotification(notifId, title, body, 1);
      executed = true;
    }
  } catch (e) {
    errors.push(String(e));
  }

  try {
    bridge.vibrate?.(300);
  } catch {
    // Ignore vibrate error
  }

  if (executed) {
    return { success: true };
  }
  return { success: false, error: errors.join('; ') || 'All native notification calls failed' };
}

/**
 * Fires an instant native Android notification via window.WebToApk.showNotification / notify.
 */
export function showAppMintNativeNotification(title: string, body: string): boolean {
  const res = triggerNativeNotification(title, body);
  return res.success;
}

/**
 * Checks native Android WebView bridges (window.WebToApk, window.AppMint, window.Android),
 * triggers startBackgroundService?.() if present, and extracts a valid push token.
 */
export async function resolveNativeBridgeToken(): Promise<string | null> {
  if (typeof window === 'undefined') return null;

  if (window.WebToApk) {
    const webToApkToken = await readBridgeToken(window.WebToApk);
    if (webToApkToken) return webToApkToken;
  }

  if (window.AppMint) {
    try {
      window.AppMint.startBackgroundService?.();
    } catch {
      // Ignore native service start errors
    }
    const appMintToken = await readBridgeToken(window.AppMint);
    if (appMintToken) return appMintToken;
  }

  if (window.Android) {
    try {
      window.Android.startBackgroundService?.();
    } catch {
      // Ignore native service start errors
    }
    const androidToken = await readBridgeToken(window.Android);
    if (androidToken) return androidToken;
  }

  return null;
}
