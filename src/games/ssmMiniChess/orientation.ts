import { useEffect } from 'react';

interface OrientationCapableWindow extends Window {
  Capacitor?: {
    Plugins?: {
      ScreenOrientation?: {
        lock?: (options: { orientation: string }) => Promise<void>;
        unlock?: () => Promise<void>;
      };
    };
  };
  AndroidBridge?: {
    setOrientation?: (orientation: string) => void;
    lockLandscape?: () => void;
    unlockOrientation?: () => void;
  };
}

function dispatchOrientationBridgeEvent(mode: 'landscape' | 'unlock'): void {
  if (typeof window === 'undefined') return;
  try {
    window.dispatchEvent(
      new CustomEvent('ssm:minichess-orientation', { detail: { mode } })
    );
  } catch {
    // Ignore event dispatch errors
  }
}

export async function lockMiniChessLandscape(): Promise<void> {
  if (typeof window === 'undefined') return;

  try {
    const orientationApi = window.screen?.orientation as
      | (ScreenOrientation & { lock?: (orientation: string) => Promise<void> })
      | undefined;
    if (orientationApi?.lock) {
      await orientationApi.lock('landscape').catch(() => {});
    }
  } catch {
    // Ignore unsupported screen.orientation.lock errors
  }

  try {
    const win = window as OrientationCapableWindow;
    await win.Capacitor?.Plugins?.ScreenOrientation?.lock?.({
      orientation: 'landscape',
    }).catch(() => {});
    win.AndroidBridge?.lockLandscape?.();
    win.AndroidBridge?.setOrientation?.('landscape');
  } catch {
    // Ignore native bridge errors
  }

  dispatchOrientationBridgeEvent('landscape');
}

export async function unlockMiniChessOrientation(): Promise<void> {
  if (typeof window === 'undefined') return;

  try {
    const orientationApi = window.screen?.orientation as
      | (ScreenOrientation & { unlock?: () => void })
      | undefined;
    orientationApi?.unlock?.();
  } catch {
    // Ignore unsupported screen.orientation.unlock errors
  }

  try {
    const win = window as OrientationCapableWindow;
    await win.Capacitor?.Plugins?.ScreenOrientation?.unlock?.().catch(() => {});
    win.AndroidBridge?.unlockOrientation?.();
    win.AndroidBridge?.setOrientation?.('unspecified');
  } catch {
    // Ignore native bridge errors
  }

  dispatchOrientationBridgeEvent('unlock');
}

export function useMiniChessLandscapeLock(active = true): void {
  useEffect(() => {
    if (!active) return;
    void lockMiniChessLandscape();
    return () => {
      void unlockMiniChessOrientation();
    };
  }, [active]);
}
