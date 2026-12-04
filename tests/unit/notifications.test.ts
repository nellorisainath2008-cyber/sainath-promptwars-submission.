import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  getBrowserNotificationStatus,
  getLocalDateString,
  getLocalNotificationPrefs,
  requestBrowserNotificationPermission,
  saveLocalNotificationPrefs,
  sendBrowserNotification,
} from '../../src/lib/notifications.ts';

describe('notifications helpers', () => {
  const originalNotification = window.Notification;

  beforeEach(() => {
    window.localStorage.clear();
  });

  afterEach(() => {
    Object.defineProperty(window, 'Notification', {
      configurable: true,
      writable: true,
      value: originalNotification,
    });
  });

  it('formats local date strings with zero-padded month and day', () => {
    expect(getLocalDateString(new Date(2026, 0, 5))).toBe('2026-01-05');
    expect(getLocalDateString(new Date(2026, 11, 24))).toBe('2026-12-24');
  });

  it('reads browser notification permission safely when supported or unsupported', async () => {
    // @ts-expect-error testing missing Notification API
    delete window.Notification;
    expect(getBrowserNotificationStatus()).toBe('unsupported');
    expect(await requestBrowserNotificationPermission()).toBe('unsupported');
    expect(sendBrowserNotification('Hello', 'World')).toBe(false);

    const requestPermission = vi.fn().mockResolvedValue('granted');
    Object.defineProperty(window, 'Notification', {
      configurable: true,
      writable: true,
      value: Object.assign(vi.fn(), {
        permission: 'default',
        requestPermission,
      }),
    });

    expect(getBrowserNotificationStatus()).toBe('default');
    expect(await requestBrowserNotificationPermission()).toBe('granted');
    expect(requestPermission).toHaveBeenCalledTimes(1);
  });

  it('handles Notification.requestPermission rejection gracefully', async () => {
    Object.defineProperty(window, 'Notification', {
      configurable: true,
      writable: true,
      value: Object.assign(vi.fn(), {
        permission: 'denied',
        requestPermission: vi.fn().mockRejectedValue(new Error('Blocked')),
      }),
    });
    expect(await requestBrowserNotificationPermission()).toBe('denied');
  });

  it('dispatches browser Notification when granted and triggers onClick handler', () => {
    const closeSpy = vi.fn();
    const focusSpy = vi.spyOn(window, 'focus').mockImplementation(() => {});
    const onClick = vi.fn();
    const instances: Array<{ title: string; options: unknown; onclick?: () => void; close: () => void }> = [];

    function MockNotification(this: Record<string, unknown>, title: string, options: unknown) {
      const inst = { title, options, close: closeSpy, onclick: undefined as (() => void) | undefined };
      instances.push(inst);
      return inst;
    }
    (MockNotification as unknown as { permission: string }).permission = 'granted';

    Object.defineProperty(window, 'Notification', {
      configurable: true,
      writable: true,
      value: MockNotification,
    });

    expect(
      sendBrowserNotification('Daily Challenge', 'Complete drill', {
        tag: 'daily-test',
        onClick,
      })
    ).toBe(true);
    expect(instances).toHaveLength(1);
    expect(instances[0].title).toBe('Daily Challenge');

    instances[0].onclick?.();
    expect(focusSpy).toHaveBeenCalled();
    expect(onClick).toHaveBeenCalled();
    expect(closeSpy).toHaveBeenCalled();
  });

  it('persists and sanitizes local notification preferences in localStorage', () => {
    expect(getLocalNotificationPrefs()).toEqual({
      enabled: false,
      reminderTime: '09:00',
      lastNotifiedDate: '',
    });

    window.localStorage.setItem('meridian_notification_prefs_v1', '{invalid-json');
    expect(getLocalNotificationPrefs().reminderTime).toBe('09:00');

    window.localStorage.setItem(
      'meridian_notification_prefs_v1',
      JSON.stringify({ enabled: true, reminderTime: '99am', lastNotifiedDate: '2026-12-04' })
    );
    expect(getLocalNotificationPrefs()).toEqual({
      enabled: true,
      reminderTime: '09:00',
      lastNotifiedDate: '2026-12-04',
    });

    const updated = saveLocalNotificationPrefs({ enabled: true, reminderTime: '18:00' });
    expect(updated).toEqual({
      enabled: true,
      reminderTime: '18:00',
      lastNotifiedDate: '2026-12-04',
    });
    expect(getLocalNotificationPrefs().reminderTime).toBe('18:00');
  });
});
