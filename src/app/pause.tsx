import { ReelGuard } from '@modules/reel-guard';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Button, Card, Icon, Screen, Text, type IconName } from '@/components/ui';
import { appByPackage } from '@/features/apps/catalog';
import { useTodayStats } from '@/features/detection/useToday';
import { unlockWaitSeconds } from '@/features/pause/policy';
import { useReading } from '@/features/reading/store';
import { goalCatalog } from '@/features/settings/goals';
import { effectiveUnlocks, useSettings, type Settings } from '@/features/settings/store';
import { colors, radii, spacing } from '@/theme';

/** When the quiet hours in force now end, e.g. "7 am". */
function quietEnds(quietHours: Settings['quietHours'], now = new Date()): string | null {
  const minute = now.getHours() * 60 + now.getMinutes();
  const windows = [
    ...(quietHours.bedtime ? [{ start: 23 * 60, end: 7 * 60 }] : []),
    ...(quietHours.mornings ? [{ start: 5 * 60, end: 9 * 60 }] : []),
  ];
  const inside = (w: { start: number; end: number }) =>
    w.start <= w.end ? minute >= w.start && minute < w.end : minute >= w.start || minute < w.end;
  const active = windows.filter(inside);
  if (active.length === 0) return null;
  // Overlapping windows (bedtime then slow mornings) end at the later time.
  const end = Math.max(...active.map((w) => (w.end < minute ? w.end + 24 * 60 : w.end))) % (24 * 60);
  const h = Math.floor(end / 60);
  // Non-breaking space keeps "9 am" together when the headline wraps.
  return `${h % 12 || 12}\u00a0${h < 12 ? 'am' : 'pm'}`;
}

/**
 * Opened by the native counter (deep link `pause?package=…`) when today's
 * allowance is used up. The way out is the biggest button; more reels is the
 * smallest, and costs a wait.
 */
export default function PauseScreen() {
  const { package: packageName, reason } = useLocalSearchParams<{ package?: string; reason?: string }>();
  const quiet = reason === 'quiet';
  // The whole app (not just its short videos) has used its minutes for today.
  const wholeApp = reason === 'app';
  const app = appByPackage(packageName);
  const stats = useTodayStats();
  const settings = useSettings();
  const book = useReading((s) => s.book);

  const countsMinutes = settings.budgetUnit === 'minutes';
  const used = stats ? (countsMinutes ? Math.floor(stats.shortVideoMs / 60000) : stats.reels) : 0;
  const minutes = Math.round((stats?.shortVideoMs ?? 0) / 60000);
  const unlocksUsed = stats?.unlocks ?? 0;
  // Unlocks add to the budget; they can't lift quiet hours.
  const unlocksLeft = quiet ? 0 : Math.max(0, effectiveUnlocks(settings) - unlocksUsed);
  const topGoal = goalCatalog.find((g) => settings.goals.includes(g.id));
  const feed = app ? `${app.shortName} ${app.feedName}` : 'Short videos';
  const appName = app?.shortName ?? 'This app';
  const appMinutes = packageName ? Math.floor((stats?.appMsByPackage?.[packageName] ?? 0) / 60000) : 0;
  const quietUntil = quiet ? quietEnds(settings.quietHours) : null;

  // Android can reopen this screen long after the fact (from Recents, or when the task
  // is restored after an update). Only stay while the pause still applies.
  const stillPaused = (() => {
    if (!stats) return true;
    if (quiet) return quietUntil !== null;
    if (wholeApp) {
      if (!app || !packageName) return true;
      if (settings.appModes[app.id] !== 'app') return false;
      const allowed = settings.appMinutes[app.id] + (stats.appExtraByPackage?.[packageName] ?? 0);
      return appMinutes >= allowed;
    }
    const budget = (countsMinutes ? settings.minuteBudget : settings.reelBudget) + (stats.extra ?? 0);
    return used >= budget;
  })();
  useEffect(() => {
    if (!stillPaused) router.replace('/');
  }, [stillPaused]);

  const leave = () => {
    router.replace('/');
    if (wholeApp) ReelGuard?.goHome();
    else if (packageName) ReelGuard?.returnToApp(packageName, true);
  };

  let kicker = `${feed} paused for today`;
  if (quiet) kicker = `Quiet hours · ${wholeApp ? appName : feed} paused`;
  else if (wholeApp) kicker = `${appName} time is up for today`;

  let headline = `That's ${used}${countsMinutes ? ' min' : ''}.`;
  if (quiet) headline = quietUntil ? `Quiet until ${quietUntil}.` : 'Quiet hours.';
  else if (wholeApp) headline = `That's ${appMinutes} min of ${appName}.`;

  let leaveLabel = app ? `Back to ${app.shortName}` : 'Back to Today';
  if (wholeApp) leaveLabel = `Close ${appName}`;

  return (
    <Screen scroll edges={['top', 'bottom']}>
      <View style={styles.kicker}>
        <View style={styles.dot} />
        <Text variant="label" color="textMuted">
          {kicker}
        </Text>
      </View>

      <Text variant="display" style={styles.headline} accessibilityRole="header">
        {headline}
        {'\n'}
        <Text variant="display" color="mintText" style={styles.headline}>
          {quiet ? 'Rest well.' : 'Nice stop.'}
        </Text>
      </Text>

      <View style={styles.stats}>
        <Card style={styles.stat}>
          <Text variant="stat">{stats?.reels ?? 0}</Text>
          <Text variant="caption" color="textSecondary">
            reels today
          </Text>
        </Card>
        <Card style={styles.stat}>
          <Text variant="stat">
            {minutes} min
          </Text>
          <Text variant="caption" color="textSecondary">
            in short videos
          </Text>
        </Card>
      </View>

      <Text variant="overline" color="textMuted" style={styles.section}>
        Instead{topGoal ? `, for ${topGoal.title.toLowerCase()}` : ''}
      </Text>

      <Pressable
        accessibilityRole="button"
        accessibilityLabel={book ? `Read 3 pages of ${book.title}` : 'Read 3 pages'}
        onPress={() => router.push('/read')}
        style={({ pressed }) => [styles.readCard, pressed && styles.pressed]}>
        <View style={styles.cover} />
        <View style={styles.flex}>
          <Text variant="readingTitle" color="ink">
            Read 3 pages
          </Text>
          <Text variant="caption" color="inkMuted">
            {book ? `${book.title} · pick up at page ${book.currentPage}` : 'Add the book you are reading'}
          </Text>
        </View>
        <Icon name="chevronRight" color="ink" />
      </Pressable>

      <View style={styles.swaps}>
        <SwapTile swapId="stretch" icon="fitness" title="2-min stretch" subtitle="Neck and shoulders" />
        <SwapTile swapId="text" icon="message" title="Text someone" subtitle="Who'd like to hear from you?" />
      </View>

      <View style={styles.actions}>
        <Button label={leaveLabel} icon={wholeApp ? undefined : 'message'} iconPosition="start" onPress={leave} />
        {app && !wholeApp ? (
          <Text variant="caption" color="textMuted" align="center">
            {`Opens ${app.shortName} outside ${app.feedName}. Chats and posts still work.`}
          </Text>
        ) : null}
        {unlocksLeft > 0 ? (
          <Button
            label={`${wholeApp || countsMinutes ? 'More minutes' : 'More reels'} · from ${unlockWaitSeconds(unlocksUsed)} second wait`}
            variant="ghost"
            size="md"
            icon="lock"
            iconPosition="start"
            onPress={() =>
              router.push({ pathname: '/unlock', params: { package: packageName ?? '', mode: wholeApp ? 'app' : 'reels' } })
            }
          />
        ) : (
          <Text variant="caption" color="textMuted" align="center" style={styles.noUnlocks}>
            {quiet
              ? `${wholeApp ? appName : 'Short videos'} come${wholeApp ? 's' : ''} back when quiet hours end${quietUntil ? ` at ${quietUntil}` : ''}. Change them in Rules.`
              : 'No extra unlocks left today. Back tomorrow at midnight.'}
          </Text>
        )}
      </View>
    </Screen>
  );
}

function SwapTile({
  swapId,
  icon,
  title,
  subtitle,
}: {
  swapId: string;
  icon: IconName;
  title: string;
  subtitle: string;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${title}. ${subtitle}`}
      onPress={() => router.push({ pathname: '/swap/[id]', params: { id: swapId } })}
      style={({ pressed }) => [styles.swap, pressed && styles.pressed]}>
      <Icon name={icon} color="textSecondary" />
      <View>
        <Text variant="label">{title}</Text>
        <Text variant="caption" color="textMuted">
          {subtitle}
        </Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  kicker: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    marginTop: spacing.lg,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.textMuted,
  },
  headline: {
    marginTop: spacing.sm,
  },
  stats: {
    flexDirection: 'row',
    gap: spacing.xs,
    marginTop: spacing.sm,
  },
  stat: {
    flex: 1,
    gap: 2,
  },
  section: {
    marginTop: spacing.md,
  },
  readCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    padding: spacing.md,
    borderRadius: 20,
    backgroundColor: colors.paper,
  },
  cover: {
    width: 44,
    height: 62,
    borderTopLeftRadius: 4,
    borderBottomLeftRadius: 4,
    borderTopRightRadius: 8,
    borderBottomRightRadius: 8,
    backgroundColor: '#5B3A52',
  },
  flex: {
    flex: 1,
    gap: 2,
  },
  swaps: {
    flexDirection: 'row',
    gap: spacing.xs,
  },
  swap: {
    flex: 1,
    minHeight: 96,
    gap: 10,
    padding: 14,
    borderRadius: radii.md,
    backgroundColor: colors.dusk,
  },
  pressed: {
    opacity: 0.85,
  },
  actions: {
    gap: spacing.xs,
    marginTop: spacing.lg,
  },
  noUnlocks: {
    marginTop: spacing.xs,
  },
});
