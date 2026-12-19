import { ReelGuard } from '@modules/reel-guard';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Button, Card, Chip, Icon, ProgressRing, Screen, Text, TextField } from '@/components/ui';
import { appByPackage } from '@/features/apps/catalog';
import { useTodayStats } from '@/features/detection/useToday';
import {
  UNLOCK_AMOUNT,
  UNLOCK_AMOUNTS,
  unlockNeedsReason,
  unlockReasons,
  unlockWaitSeconds,
  type UnlockAmount,
} from '@/features/pause/policy';
import { localDate, usePauseLog } from '@/features/pause/store';
import { effectiveUnlocks, useSettings } from '@/features/settings/store';
import { colors, spacing } from '@/theme';

/**
 * The escalated unlock: pick how much more, then a wait that grows each time (and
 * with the amount), and from the second one a reason.
 */
export default function UnlockScreen() {
  const { package: packageName, mode } = useLocalSearchParams<{ package?: string; mode?: string }>();
  // The whole app's minutes ran out, rather than the short-video budget.
  const wholeApp = mode === 'app';
  const app = appByPackage(packageName);
  const stats = useTodayStats();
  const maxUnlocks = useSettings(effectiveUnlocks);
  const countsMinutes = useSettings((s) => s.budgetUnit === 'minutes');
  const logUnlock = usePauseLog((s) => s.logUnlock);
  const earlierReason = usePauseLog(
    (s) => s.unlocks.filter((u) => u.date === localDate() && u.reason).at(-1)?.reason ?? null,
  );

  const index = stats?.unlocks ?? 0;
  const needsReason = unlockNeedsReason(index);
  const [amount, setAmount] = useState<UnlockAmount>(UNLOCK_AMOUNT);
  const wait = unlockWaitSeconds(index, amount);
  const [startedAt] = useState(() => Date.now());
  const [now, setNow] = useState(startedAt);
  const [reason, setReason] = useState('');

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(timer);
  }, []);

  // Picking a bigger amount extends the same countdown rather than restarting it.
  const secondsLeft = Math.max(0, Math.ceil(wait - (now - startedAt) / 1000));
  const trimmed = reason.trim();
  const ready = secondsLeft === 0 && (!needsReason || trimmed.length > 0);
  const unit = wholeApp || countsMinutes ? 'minutes' : 'reels';

  let unlockLabel = `Unlock ${amount} ${unit}`;
  if (secondsLeft > 0) unlockLabel = `Unlock in ${secondsLeft}s`;
  else if (!ready) unlockLabel = 'Add a reason to unlock';

  const done = () => {
    router.replace('/');
    if (packageName) ReelGuard?.returnToApp(packageName, true);
  };

  const unlock = () => {
    if (wholeApp && packageName) ReelGuard?.grantAppExtra(packageName, amount);
    else ReelGuard?.grantExtra(amount);
    logUnlock({ packageName: packageName ?? '', reason: trimmed || null });
    router.replace('/');
    if (packageName) ReelGuard?.returnToApp(packageName, false);
  };

  return (
    <Screen scroll edges={['top', 'bottom']}>
      <View style={styles.top}>
        <Text variant="label" color="textMuted" style={styles.flex}>
          Extra {unit} · unlock {index + 1} of {maxUnlocks}
        </Text>
        <View style={styles.dots} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          {Array.from({ length: maxUnlocks }, (_, i) => (
            <View key={i} style={[styles.dot, i <= index && styles.dotOn]} />
          ))}
        </View>
      </View>

      <View style={styles.center}>
        <ProgressRing
          progress={wait ? secondsLeft / wait : 0}
          size={148}
          strokeWidth={8}
          accessibilityLabel={`${secondsLeft} seconds left`}>
          <Text variant="display" style={styles.seconds}>
            {secondsLeft}
          </Text>
          <Text variant="caption" color="textMuted">
            seconds
          </Text>
        </ProgressRing>
        <Text variant="caption" color="textSecondary" align="center">
          {index + 1 < maxUnlocks
            ? `The wait grows with each unlock and with how much you ask for. Next one starts at ${unlockWaitSeconds(index + 1)}s.`
            : 'This is the last unlock today.'}
        </Text>
      </View>

      <Text variant="overline" color="textMuted">
        How much more
      </Text>
      <View style={styles.chips}>
        {UNLOCK_AMOUNTS.map((n) => (
          <Chip
            key={n}
            label={`+${n} ${unit} · ${unlockWaitSeconds(index, n)}s`}
            selected={amount === n}
            onPress={() => setAmount(n)}
          />
        ))}
      </View>

      <Text variant="heading" style={styles.question}>
        What do you want from the next {amount} {unit}?
      </Text>
      <View style={styles.chips}>
        {unlockReasons.map((r) => (
          <Chip key={r} label={r} selected={trimmed === r} onPress={() => setReason(r)} />
        ))}
      </View>
      <TextField
        label={needsReason ? 'Your reason' : 'Your reason (optional)'}
        placeholder="Or type it in your own words"
        value={reason}
        onChangeText={setReason}
        returnKeyType="done"
      />

      {earlierReason ? (
        <Card style={styles.insight}>
          <Icon name="moon" size={18} color="textSecondary" />
          <Text variant="caption" color="textSecondary" style={styles.flex}>
            {`Earlier today you unlocked for "${earlierReason.toLowerCase()}".`}
          </Text>
        </Card>
      ) : null}

      <View style={styles.actions}>
        <Button label={"Never mind, I'm done"} onPress={done} />
        <Button
          label={unlockLabel}
          variant="secondary"
          size="md"
          disabled={!ready}
          onPress={unlock}
          accessibilityLabel={ready ? `Unlock ${amount} more ${unit} in ${app?.shortName ?? 'the app'}` : unlockLabel}
        />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  top: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginTop: spacing.lg,
  },
  flex: {
    flex: 1,
  },
  dots: {
    flexDirection: 'row',
    gap: 6,
  },
  dot: {
    width: 22,
    height: 6,
    borderRadius: 3,
    backgroundColor: colors.line,
  },
  dotOn: {
    backgroundColor: colors.text,
  },
  center: {
    alignItems: 'center',
    gap: spacing.sm,
    marginVertical: spacing.lg,
  },
  seconds: {
    fontVariant: ['tabular-nums'],
  },
  question: {
    marginTop: spacing.xs,
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
  },
  insight: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
  },
  actions: {
    gap: spacing.xs,
    marginTop: spacing.lg,
  },
});
