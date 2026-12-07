import { Pressable, StyleSheet, View } from 'react-native';

import { Button } from '@/components/ui/Button';
import { Icon } from '@/components/ui/Icon';
import { ProgressBar } from '@/components/ui/Progress';
import { Text } from '@/components/ui/Text';
import { colors, minTouch, radii, spacing } from '@/theme';

import { useAppUpdate, type UpdatePhase } from './useAppUpdate';

/**
 * "A new version is ready" strip that sits on top of the tab bar.
 * Hidden unless Google Play has an update for this install.
 */
export function UpdateBanner() {
  const { phase, progress, startUpdate, restartToUpdate, dismiss } = useAppUpdate();
  return (
    <UpdateBannerView
      phase={phase}
      progress={progress}
      onUpdate={startUpdate}
      onRestart={restartToUpdate}
      onDismiss={dismiss}
    />
  );
}

export type UpdateBannerViewProps = {
  phase: UpdatePhase;
  progress: number | null;
  onUpdate?: () => void;
  onRestart?: () => void;
  onDismiss?: () => void;
};

/** The banner itself, without the Play logic (also used by the UI gallery). */
export function UpdateBannerView({
  phase,
  progress,
  onUpdate,
  onRestart,
  onDismiss,
}: UpdateBannerViewProps) {
  if (phase === 'idle') return null;

  const pct = progress != null ? Math.round(progress * 100) : null;

  const title =
    phase === 'available'
      ? 'Update available'
      : phase === 'downloading'
        ? pct != null
          ? `Downloading update… ${pct}%`
          : 'Downloading update…'
        : 'Update downloaded';

  const caption =
    phase === 'available'
      ? 'A new version is ready.'
      : phase === 'downloading'
        ? 'You can keep using the app.'
        : 'Restart LessScroll to finish.';

  return (
    <View accessibilityRole="alert" accessibilityLiveRegion="polite" style={styles.wrap}>
      <View style={styles.card}>
        <View style={styles.row}>
          <View style={styles.iconWell}>
            <Icon name="refresh" size={18} color="text" />
          </View>
          <View style={styles.copy}>
            <Text variant="label" numberOfLines={1}>
              {title}
            </Text>
            <Text variant="caption" color="textMuted" numberOfLines={1}>
              {caption}
            </Text>
          </View>
          {phase === 'available' ? (
            <Button label="Update" size="sm" onPress={onUpdate} />
          ) : phase === 'downloaded' ? (
            <Button label="Restart" size="sm" onPress={onRestart} />
          ) : null}
          {phase === 'available' ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Not now"
              hitSlop={8}
              onPress={onDismiss}
              style={({ pressed }) => [styles.close, pressed && styles.pressed]}>
              <Icon name="close" size={16} color="textMuted" />
            </Pressable>
          ) : null}
        </View>
        {phase === 'downloading' ? (
          <View style={styles.progress}>
            <ProgressBar progress={progress ?? 0} height={4} />
          </View>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    paddingHorizontal: spacing.sm,
    paddingTop: spacing.xs,
  },
  card: {
    backgroundColor: colors.duskRaised,
    borderRadius: radii.sm,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.lineStrong,
    paddingVertical: spacing.xs,
    paddingLeft: spacing.xs,
    paddingRight: spacing.xs,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  iconWell: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: colors.dusk,
    alignItems: 'center',
    justifyContent: 'center',
  },
  copy: {
    flex: 1,
  },
  close: {
    width: minTouch - 12,
    height: minTouch - 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: {
    opacity: 0.7,
  },
  progress: {
    marginTop: spacing.xs,
    marginHorizontal: spacing.xxs,
  },
});
