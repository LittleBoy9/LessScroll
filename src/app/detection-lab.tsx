import { ReelGuard, type ReelGuardEvents } from '@modules/reel-guard';
import { router } from 'expo-router';
import * as IntentLauncher from 'expo-intent-launcher';
import { useEffect, useState } from 'react';
import { AppState, Share, StyleSheet, View } from 'react-native';

import { Button, Card, IconButton, Screen, Switch, Text } from '@/components/ui';
import { useTodayStats } from '@/features/detection/useToday';
import { spacing } from '@/theme';

type DebugIds = Parameters<ReelGuardEvents['onDebugIds']>[0];

type Status = {
  enabled: boolean;
  running: boolean;
  usage: boolean;
  battery: boolean;
};

function readStatus(): Status | null {
  if (!ReelGuard) return null;
  return {
    enabled: ReelGuard.isAccessibilityServiceEnabled(),
    running: ReelGuard.isServiceRunning(),
    usage: ReelGuard.hasUsageAccess(),
    battery: ReelGuard.isIgnoringBatteryOptimizations(),
  };
}

const time = () => new Date().toLocaleTimeString('en-IN', { hour12: false });

/**
 * Development tool for tuning detection on a real phone. Turn on capture, open
 * Reels or Shorts, then come back here to see which view IDs that screen has.
 * Put the right IDs in `src/features/detection/rules.ts`.
 */
export default function DetectionLabScreen() {
  const stats = useTodayStats();
  const [status, setStatus] = useState<Status | null>(readStatus);
  const [capture, setCapture] = useState(false);
  const [log, setLog] = useState<string[]>([]);
  const [lastIds, setLastIds] = useState<DebugIds | null>(null);

  useEffect(() => {
    const guard = ReelGuard;
    if (!guard) return;
    const add = (line: string) => setLog((prev) => [`${time()}  ${line}`, ...prev].slice(0, 40));
    const subs = [
      guard.addListener('onShortVideoChange', (e) =>
        add(`${e.active ? 'Entered' : 'Left'} short video · ${e.package}`),
      ),
      guard.addListener('onReel', (e) => add(`Reel #${e.reels} · ${e.package}`)),
      guard.addListener('onBudgetReached', (e) => add(`Budget reached · ${e.used}/${e.budget} ${e.unit}`)),
      guard.addListener('onDebugIds', setLastIds),
      AppState.addEventListener('change', (s) => {
        if (s === 'active') setStatus(readStatus());
      }),
    ];
    return () => {
      subs.forEach((s) => s.remove());
      guard.setDebugCapture(false);
    };
  }, []);

  const toggleCapture = (next: boolean) => {
    ReelGuard?.setDebugCapture(next);
    setCapture(next);
  };

  const shareIds = () => {
    if (!lastIds) return;
    Share.share({
      message: [
        `Package: ${lastIds.package}`,
        `Counted as short video: ${lastIds.active ? 'yes' : 'no'}`,
        `Last scroll source: ${lastIds.scrollSource ?? 'none'}`,
        '',
        ...lastIds.ids,
      ].join('\n'),
    });
  };

  return (
    <Screen scroll edges={['top', 'bottom']}>
      <View style={styles.header}>
        <IconButton icon="chevronLeft" accessibilityLabel="Back" onPress={() => router.back()} />
        <Text variant="title">Detection lab</Text>
      </View>

      {!ReelGuard || !status ? (
        <Card tone="ember">
          <Text variant="label">Native module not found</Text>
          <Text variant="caption" color="textSecondary">
            This needs the development build, not Expo Go.
          </Text>
        </Card>
      ) : (
        <>
          <Card style={styles.gap}>
            <StatusRow label="Accessibility service on" ok={status.enabled} />
            <StatusRow label="Service running" ok={status.running} />
            <StatusRow label="Usage access" ok={status.usage} />
            <StatusRow label="No battery restrictions" ok={status.battery} />
            <Button
              label="Open Accessibility settings"
              variant="secondary"
              size="md"
              icon="externalLink"
              onPress={() =>
                IntentLauncher.startActivityAsync(IntentLauncher.ActivityAction.ACCESSIBILITY_SETTINGS)
              }
            />
          </Card>

          <Card style={styles.gap}>
            <Text variant="overline" color="textMuted">
              Today
            </Text>
            <Text>
              {stats?.reels ?? 0} reels · {Math.round((stats?.shortVideoMs ?? 0) / 60000)} min
            </Text>
            {Object.entries(stats?.reelsByPackage ?? {}).map(([pkg, n]) => (
              <Text key={pkg} variant="caption" color="textSecondary">
                {pkg}: {n}
              </Text>
            ))}
            <Button label="Reset today's count" variant="ghost" size="md" onPress={() => ReelGuard?.resetToday()} />
          </Card>

          <Card style={styles.row}>
            <View style={styles.flex}>
              <Text variant="bodyStrong">Capture view IDs</Text>
              <Text variant="caption" color="textMuted">
                Turn on, open Reels or Shorts, then come back.
              </Text>
            </View>
            <Switch value={capture} onValueChange={toggleCapture} accessibilityLabel="Capture view IDs" />
          </Card>

          {lastIds ? (
            <Card style={styles.gap}>
              <Text variant="overline" color="textMuted">
                Last screen seen
              </Text>
              <Text variant="label">{lastIds.package}</Text>
              <Text variant="caption" color={lastIds.active ? 'mintText' : 'textMuted'}>
                {lastIds.active ? 'Counted as short video' : 'Not counted as short video'}
              </Text>
              <Text variant="caption" color="textSecondary">
                Scroll source: {lastIds.scrollSource ?? 'none yet'}
              </Text>
              <Text variant="caption" color="textSecondary" selectable>
                {lastIds.ids.join('\n')}
              </Text>
              <Button label="Share these IDs" variant="secondary" size="md" onPress={shareIds} />
            </Card>
          ) : null}

          <Card style={styles.gap}>
            <Text variant="overline" color="textMuted">
              Live events
            </Text>
            {log.length === 0 ? (
              <Text variant="caption" color="textMuted">
                Nothing yet. Open Instagram Reels or YouTube Shorts.
              </Text>
            ) : (
              log.map((line, i) => (
                <Text key={`${i}-${line}`} variant="caption" color="textSecondary">
                  {line}
                </Text>
              ))
            )}
          </Card>
        </>
      )}
    </Screen>
  );
}

function StatusRow({ label, ok }: { label: string; ok: boolean }) {
  return (
    <View style={styles.row}>
      <Text style={styles.flex}>{label}</Text>
      <Text variant="label" color={ok ? 'mintText' : 'ember'}>
        {ok ? 'Yes' : 'No'}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginTop: spacing.xs,
  },
  gap: {
    gap: spacing.xs,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  flex: {
    flex: 1,
  },
});
