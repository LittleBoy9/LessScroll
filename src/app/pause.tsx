import { ReelGuard } from '@modules/reel-guard';
import { router, useLocalSearchParams } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import { Button, Card, Icon, Screen, Text, type IconName } from '@/components/ui';
import { appByPackage } from '@/features/apps/catalog';
import { useTodayStats } from '@/features/detection/useToday';
import { UNLOCK_AMOUNT, unlockWaitSeconds } from '@/features/pause/policy';
import { useReading } from '@/features/reading/store';
import { goalCatalog } from '@/features/settings/goals';
import { effectiveUnlocks, useSettings } from '@/features/settings/store';
import { colors, radii, spacing, type ColorToken } from '@/theme';

/**
 * Opened by the native counter (deep link `pause?package=…`) when today's
 * allowance is used up. The way out is the biggest button; more reels is the
 * smallest, and costs a wait.
 */
export default function PauseScreen() {
  const { package: packageName, reason } = useLocalSearchParams<{ package?: string; reason?: string }>();
  const quiet = reason === 'quiet';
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

  const leave = () => {
    router.replace('/');
    if (packageName) ReelGuard?.returnToApp(packageName, true);
  };

  return (
    <Screen scroll edges={['top', 'bottom']}>
      <View style={styles.kicker}>
        <View style={styles.dot} />
        <Text variant="label" color="textMuted">
          {quiet ? `Quiet hours · ${feed} paused` : `${feed} paused for today`}
        </Text>
      </View>

      <Text variant="display" style={styles.headline} accessibilityRole="header">
        {quiet ? 'Quiet hours.' : `That's ${used}${countsMinutes ? ' min' : ''}.`}
        {'\n'}
        <Text variant="display" color="ember" style={styles.headline}>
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
          <Text variant="stat" color="mintText">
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
        <SwapTile swapId="stretch" icon="fitness" tint="butter" title="2-min stretch" subtitle="Neck and shoulders" />
        <SwapTile swapId="text" icon="message" tint="rose" title="Text someone" subtitle="Who'd like to hear from you?" />
      </View>

      <View style={styles.actions}>
        <Button
          label={app ? `Back to ${app.shortName}` : 'Back to Today'}
          icon="message"
          iconPosition="start"
          onPress={leave}
        />
        {app ? (
          <Text variant="caption" color="textMuted" align="center">
            {`Opens ${app.shortName} outside ${app.feedName}. Chats and posts still work.`}
          </Text>
        ) : null}
        {unlocksLeft > 0 ? (
          <Button
            label={`${UNLOCK_AMOUNT} more ${countsMinutes ? 'minutes' : 'reels'} · ${unlockWaitSeconds(unlocksUsed)} second wait`}
            variant="ghost"
            size="md"
            icon="lock"
            iconPosition="start"
            onPress={() => router.push({ pathname: '/unlock', params: { package: packageName ?? '' } })}
          />
        ) : (
          <Text variant="caption" color="textMuted" align="center" style={styles.noUnlocks}>
            {quiet
              ? 'Short videos come back when your quiet hours end. Change them in Rules.'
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
  tint,
  title,
  subtitle,
}: {
  swapId: string;
  icon: IconName;
  tint: ColorToken;
  title: string;
  subtitle: string;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${title}. ${subtitle}`}
      onPress={() => router.push({ pathname: '/swap/[id]', params: { id: swapId } })}
      style={({ pressed }) => [styles.swap, pressed && styles.pressed]}>
      <Icon name={icon} color={tint} />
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
    backgroundColor: colors.ember,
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
