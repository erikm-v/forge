import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import { liveStreak, todayKey, useProgressStore } from '../store/progressStore';

/** Local reminders only (no server, no push tokens). Native apps only; web has no scheduled local notifications. */
export const remindersSupported = Platform.OS !== 'web';

const CHANNEL = 'daily-reminder';
const DAYS_AHEAD = 7;

if (remindersSupported) {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: false, shouldSetBadge: false }),
  });
}

export async function requestReminderPermission(): Promise<boolean> {
  if (!remindersSupported) return false;
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync(CHANNEL, { name: 'Daily reminder', importance: 3 });
  }
  const cur = await Notifications.getPermissionsAsync();
  if (cur.granted) return true;
  if (!cur.canAskAgain) return false;
  return (await Notifications.requestPermissionsAsync()).granted;
}

function message(streak: number, i: number) {
  if (i === 0 && streak > 0) return { title: `Keep your ${streak}-day streak alive`, body: 'One quick challenge is all it takes.' };
  const pool = [
    { title: 'Time to sharpen a skill', body: 'A 2-minute challenge is waiting in Forge.' },
    { title: 'Your tools miss you', body: 'Knots, cars, grills, DIY: pick one and play.' },
    { title: 'Rank up today', body: 'A little XP goes a long way.' },
  ];
  return pool[i % pool.length];
}

/** Re-plan the next week of reminders. Today's is skipped once you've already played. */
export async function refreshReminders(): Promise<void> {
  if (!remindersSupported) return;
  try {
    await Notifications.cancelAllScheduledNotificationsAsync();
    const { reminderOn, reminderHour, lastActiveDate, streakCount } = useProgressStore.getState();
    if (!reminderOn) return;
    if (!(await Notifications.getPermissionsAsync()).granted) return;

    const now = new Date();
    const playedToday = lastActiveDate === todayKey();
    const streak = liveStreak(streakCount, lastActiveDate);
    for (let i = 0; i < DAYS_AHEAD; i++) {
      const at = new Date(now);
      at.setDate(now.getDate() + i);
      at.setHours(reminderHour, 0, 0, 0);
      if (at.getTime() <= now.getTime() + 60_000) continue;
      if (i === 0 && playedToday) continue;
      const { title, body } = message(streak, i);
      await Notifications.scheduleNotificationAsync({
        content: { title, body },
        trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: at, channelId: CHANNEL },
      });
    }
  } catch {
    // Reminders are best-effort; never break the app over them.
  }
}

let wired = false;
/** Keep the schedule fresh when settings or daily activity change. */
export function initReminders() {
  if (!remindersSupported || wired) return;
  wired = true;
  void refreshReminders();
  useProgressStore.subscribe((s, p) => {
    if (s.reminderOn !== p.reminderOn || s.reminderHour !== p.reminderHour || s.lastActiveDate !== p.lastActiveDate) void refreshReminders();
  });
}
