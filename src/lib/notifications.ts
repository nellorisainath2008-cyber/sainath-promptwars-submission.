export type BrowserNotificationState =
  | 'unsupported'
  | 'default'
  | 'granted'
  | 'denied';

export interface LocalNotificationPrefs {
  enabled: boolean;
  reminderTime: string;
  lastNotifiedDate: string;
}

const STORAGE_KEY = 'meridian_notification_prefs_v1';

export function getLocalDateString(date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getBrowserNotificationStatus(): BrowserNotificationState {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'unsupported';
  }
  return Notification.permission as BrowserNotificationState;
}

export async function requestBrowserNotificationPermission(): Promise<BrowserNotificationState> {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'unsupported';
  }
  try {
    const permission = await Notification.requestPermission();
    return permission as BrowserNotificationState;
  } catch {
    return getBrowserNotificationStatus();
  }
}

export function sendBrowserNotification(
  title: string,
  body: string,
  options?: { tag?: string; onClick?: () => void }
): boolean {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return false;
  }
  if (Notification.permission !== 'granted') {
    return false;
  }
  try {
    const notification = new Notification(title, {
      body,
      icon: '/favicon.svg',
      badge: '/favicon.svg',
      tag: options?.tag || 'meridian-career-os',
    });
    if (options?.onClick) {
      notification.onclick = () => {
        window.focus();
        options.onClick?.();
        notification.close();
      };
    }
    return true;
  } catch {
    return false;
  }
}

export function getLocalNotificationPrefs(): LocalNotificationPrefs {
  if (typeof window === 'undefined') {
    return { enabled: false, reminderTime: '09:00', lastNotifiedDate: '' };
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return { enabled: false, reminderTime: '09:00', lastNotifiedDate: '' };
    }
    const parsed = JSON.parse(raw) as Partial<LocalNotificationPrefs>;
    return {
      enabled: Boolean(parsed.enabled),
      reminderTime:
        typeof parsed.reminderTime === 'string' && /^\d{2}:\d{2}$/.test(parsed.reminderTime)
          ? parsed.reminderTime
          : '09:00',
      lastNotifiedDate:
        typeof parsed.lastNotifiedDate === 'string' ? parsed.lastNotifiedDate : '',
    };
  } catch {
    return { enabled: false, reminderTime: '09:00', lastNotifiedDate: '' };
  }
}

export function saveLocalNotificationPrefs(
  patch: Partial<LocalNotificationPrefs>
): LocalNotificationPrefs {
  const current = getLocalNotificationPrefs();
  const next: LocalNotificationPrefs = { ...current, ...patch };
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore storage quota errors
    }
  }
  return next;
}
