export async function requestNotificationPermission(): Promise<void> {
  if (typeof window === 'undefined' || !('Notification' in window)) return;
  if (Notification.permission === 'default') {
    try {
      await Notification.requestPermission();
    } catch {
      // Ignore permission prompt errors in restricted webviews
    }
  }
}

export function playNotificationSound(): void {
  if (typeof window === 'undefined') return;
  try {
    const audio = new Audio('/pickupCoin.wav');
    const playPromise = audio.play();
    if (playPromise && typeof playPromise.catch === 'function') {
      playPromise.catch(() => {
        // Browser autoplay policy may block audio until first user interaction
      });
    }
  } catch {
    // Ignore audio playback errors on unsupported environments
  }
}

export function showBrowserNotification(
  senderName: string,
  messageBody: string,
  onClick?: () => void
): void {
  if (typeof window === 'undefined' || !('Notification' in window)) return;
  if (Notification.permission !== 'granted') return;

  try {
    const notification = new Notification(senderName, {
      body: messageBody,
    });
    notification.onclick = () => {
      window.focus();
      onClick?.();
      notification.close();
    };
  } catch {
    // Ignore environments where window.Notification constructor is unavailable (e.g. certain WebViews)
  }
}
