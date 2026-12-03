import * as Notifications from 'expo-notifications';
import { AndroidImportance } from 'expo-notifications';
import { router, type Href } from 'expo-router';
import { useEffect } from 'react';
import { Platform } from 'react-native';

import { useSettings } from '@/features/settings/store';

const CHANNEL_ID = 'check-in';
const IDENTIFIER = 'evening-check-in';
const HOUR = 21;
const MINUTE = 30;

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: false,
    shouldSetBadge: false,
  }),
});

async function schedule() {
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync(CHANNEL_ID, {
      name: 'Evening check-in',
      importance: AndroidImportance.DEFAULT,
    });
  }
  await Notifications.cancelScheduledNotificationAsync(IDENTIFIER);
  await Notifications.scheduleNotificationAsync({
    identifier: IDENTIFIER,
    content: {
      title: 'How did today go?',
      body: 'A ten-second check-in: your reels, your pages, your mood.',
      data: { url: '/reflect' },
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DAILY,
      hour: HOUR,
      minute: MINUTE,
      channelId: CHANNEL_ID,
    },
  });
}

function openFromNotification(response: Notifications.NotificationResponse | null) {
  const url = response?.notification.request.content.data?.url;
  if (typeof url !== 'string') return;
  // Clear it so a later cold start doesn't reopen the same check-in.
  Notifications.clearLastNotificationResponse();
  // Wait a frame so the navigator has mounted on a cold start.
  requestAnimationFrame(() => router.push(url as Href));
}

/**
 * Schedules (or cancels) the daily 9:30 pm check-in reminder, and opens the
 * check-in when the person taps it. Needs notification permission; without it
 * scheduling is skipped quietly.
 */
export function useEveningCheckIn() {
  const enabled = useSettings((s) => s.eveningCheckIn && s.onboardingComplete);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const { granted } = await Notifications.getPermissionsAsync();
        if (cancelled) return;
        if (enabled && granted) await schedule();
        else await Notifications.cancelScheduledNotificationAsync(IDENTIFIER);
      } catch {
        // Notifications are a nice-to-have; never block the app on them.
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [enabled]);

  useEffect(() => {
    openFromNotification(Notifications.getLastNotificationResponse());
    const sub = Notifications.addNotificationResponseReceivedListener(openFromNotification);
    return () => sub.remove();
  }, []);
}
