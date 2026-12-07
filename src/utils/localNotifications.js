import { Platform } from 'react-native';
import { getReminderOccurrences } from './habitTiming';

export const supportsLocalNotifications = Platform.OS === 'ios' || Platform.OS === 'android';

const CHANNEL = 'habit-alerts';
const REMINDER_SOURCE = 'habitrpg-habit-reminder';
let initialized = false;
let reminderQueue = Promise.resolve(/** @type {'ready' | 'permission' | 'web'} */ ('ready'));

async function getNotifications() {
  const api = await import('expo-notifications');
  if (!initialized) {
    api.setNotificationHandler({
      handleNotification: async () => ({
        shouldShowBanner: true,
        shouldShowList: true,
        shouldPlaySound: true,
        shouldSetBadge: false,
      }),
    });
    initialized = true;
  }
  return api;
}

/** @param {typeof import('expo-notifications')} api */
async function ensureChannel(api) {
  if (Platform.OS === 'android') {
    await api.setNotificationChannelAsync(CHANNEL, {
      name: 'Habits and milestones',
      importance: api.AndroidImportance.HIGH,
    });
  }
}

/**
 * @param {typeof import('expo-notifications')} api
 * @param {import('expo-notifications').NotificationPermissionsStatus} permissions
 */
function canNotify(api, permissions) {
  return permissions.granted ||
    permissions.ios?.status === api.IosAuthorizationStatus.PROVISIONAL ||
    permissions.ios?.status === api.IosAuthorizationStatus.EPHEMERAL;
}

export async function requestNotificationAccess() {
  if (!supportsLocalNotifications) return false;
  const api = await getNotifications();
  await ensureChannel(api);
  const current = await api.getPermissionsAsync();
  if (canNotify(api, current)) return true;
  return current.canAskAgain && canNotify(api, await api.requestPermissionsAsync());
}

/** @param {import('../types').Habit[]} habits */
async function syncReminders(habits) {
  if (!supportsLocalNotifications) return /** @type {const} */ ('web');
  const api = await getNotifications();
  const allowed = canNotify(api, await api.getPermissionsAsync());
  const desired = getReminderOccurrences(habits);
  const pending = new Map((allowed ? desired : []).map(reminder => [reminder.key, reminder]));

  for (const scheduled of await api.getAllScheduledNotificationsAsync()) {
    const { source, key } = scheduled.content.data ?? {};
    if (source !== REMINDER_SOURCE) continue;
    if (typeof key === 'string' && pending.delete(key)) continue;
    await api.cancelScheduledNotificationAsync(scheduled.identifier);
  }

  if (pending.size) await ensureChannel(api);
  for (const reminder of pending.values()) {
    if (reminder.date <= Date.now()) continue;
    await api.scheduleNotificationAsync({
      content: { title: reminder.title, body: reminder.body, data: { source: REMINDER_SOURCE, key: reminder.key } },
      trigger: { type: api.SchedulableTriggerInputTypes.DATE, date: reminder.date, channelId: CHANNEL },
    });
  }

  return !allowed && desired.length > 0 ? /** @type {const} */ ('permission') : /** @type {const} */ ('ready');
}

/** @param {import('../types').Habit[]} habits */
export function reconcileReminders(habits) {
  const next = reminderQueue.catch(() => 'ready').then(() => syncReminders(habits));
  reminderQueue = next;
  return next;
}

/** @param {string} title @param {string} body */
export async function notifyMilestone(title, body) {
  if (!supportsLocalNotifications) return;
  const api = await getNotifications();
  if (!canNotify(api, await api.getPermissionsAsync())) return;
  await ensureChannel(api);
  await api.scheduleNotificationAsync({
    content: { title, body },
    trigger: { channelId: CHANNEL },
  });
}
