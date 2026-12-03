import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Button, Card, Icon, IconButton, ProgressRing, Screen, Text } from '@/components/ui';
import { categoryTint, swapById } from '@/features/swaps/catalog';
import { useSwaps } from '@/features/swaps/store';
import { colors, spacing } from '@/theme';

function format(total: number): string {
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`;
}

/** A guided swap: short steps and a gentle timer. Finishing early is fine. */
export default function SwapScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const swap = swapById(id);
  const logSwap = useSwaps((s) => s.logSwap);
  const total = (swap?.minutes ?? 1) * 60;
  const [left, setLeft] = useState(total);
  const [running, setRunning] = useState(false);

  useEffect(() => {
    if (!running) return;
    const timer = setInterval(() => setLeft((s) => Math.max(0, s - 1)), 1000);
    return () => clearInterval(timer);
  }, [running]);

  if (!swap) {
    return (
      <Screen edges={['top', 'bottom']}>
        <Text>That swap no longer exists.</Text>
        <Button label="Back" variant="secondary" onPress={() => router.back()} />
      </Screen>
    );
  }

  const t = categoryTint[swap.category];
  const finished = left === 0;

  const done = () => {
    logSwap(swap.id);
    router.back();
  };

  return (
    <Screen scroll edges={['top', 'bottom']}>
      <View style={styles.header}>
        <IconButton icon="chevronLeft" accessibilityLabel="Back" onPress={() => router.back()} />
        <Text variant="label" color="textMuted">
          {swap.category} · {swap.minutes} min
        </Text>
      </View>

      <View style={styles.titleRow}>
        <View style={[styles.tile, { backgroundColor: colors[t.soft] }]}>
          <Icon name={swap.icon} size={24} color={t.tint} />
        </View>
        <Text variant="title" style={styles.flex}>
          {swap.title}
        </Text>
      </View>

      <View style={styles.center}>
        <ProgressRing
          progress={1 - left / total}
          size={170}
          strokeWidth={10}
          color="mint"
          accessibilityLabel={`${format(left)} left`}>
          <Text variant="display" style={styles.time}>
            {format(left)}
          </Text>
          <Text variant="caption" color="textMuted">
            {finished ? 'done' : running ? 'left' : 'ready'}
          </Text>
        </ProgressRing>
      </View>

      <Card style={styles.steps}>
        {swap.steps.map((step, i) => (
          <View key={step} style={styles.step}>
            <Text variant="label" color="mintText" style={styles.stepNumber}>
              {i + 1}
            </Text>
            <Text style={styles.flex}>{step}</Text>
          </View>
        ))}
      </Card>

      <View style={styles.actions}>
        {finished ? (
          <Button label="Done" icon="check" onPress={done} />
        ) : (
          <Button
            label={running ? 'Pause' : left < total ? 'Resume' : 'Start'}
            onPress={() => setRunning((r) => !r)}
          />
        )}
        {!finished ? <Button label="I did it" variant="ghost" size="md" onPress={done} /> : null}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginTop: spacing.xs,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginTop: spacing.md,
  },
  tile: {
    width: 48,
    height: 48,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  flex: {
    flex: 1,
  },
  center: {
    alignItems: 'center',
    marginVertical: spacing.lg,
  },
  time: {
    fontSize: 40,
    lineHeight: 44,
    fontVariant: ['tabular-nums'],
  },
  steps: {
    gap: spacing.sm,
  },
  step: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  stepNumber: {
    width: 16,
  },
  actions: {
    gap: spacing.xs,
    marginTop: spacing.lg,
  },
});
