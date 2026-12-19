import { Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button, Icon, Text } from '@/components/ui';
import { colors, radii, spacing } from '@/theme';

type AccessibilityDisclosureProps = {
  visible: boolean;
  onAgree: () => void;
  onDismiss: () => void;
};

const notices = [
  'Only inside Instagram, YouTube, Facebook, Snapchat and Moj',
  'Whether a Reels or Shorts screen is open, and when you swipe to the next one',
  'Whether that reel is marked as an ad, so ads are not counted',
  'How long an app is open, only if you choose to limit the whole app',
];
const nevers = [
  'Look at banking, payment or any other app',
  "Read your messages, passwords or what's in a video",
  'Record, store or upload your screen',
  'Tap or type for you. Its one action: a single Back press when you choose to go back from the pause screen',
];

/**
 * Google Play requires this prominent disclosure immediately before sending
 * people to turn on an Accessibility service. Keep the wording accurate to what
 * the service actually does.
 */
export function AccessibilityDisclosure({
  visible,
  onAgree,
  onDismiss,
}: AccessibilityDisclosureProps) {
  const insets = useSafeAreaInsets();
  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onDismiss}
      statusBarTranslucent>
      <View style={styles.scrim}>
        <Pressable
          style={StyleSheet.absoluteFill}
          accessibilityRole="button"
          accessibilityLabel="Close"
          onPress={onDismiss}
        />
        <View
          accessibilityViewIsModal
          style={[
            styles.sheet,
            // Never taller than the screen below the status bar; the text scrolls instead.
            {
              marginTop: insets.top + spacing.sm,
              paddingBottom: Math.max(insets.bottom, spacing.md) + spacing.xs,
            },
          ]}>
          <View style={styles.handle} />
          <ScrollView style={styles.scroll} contentContainerStyle={styles.content} bounces={false}>
            <Text variant="overline" color="textMuted">
              Before you turn it on
            </Text>
            <Text variant="heading" accessibilityRole="header">
              How LessScroll uses Accessibility
            </Text>
            <Text color="textSecondary" style={styles.lead}>
              {
                "It's the only way an Android app can tell that a Reels or Shorts screen is open inside another app."
              }
            </Text>

            <View style={styles.box}>
              <Text variant="overline" color="mintText" style={styles.small}>
                It notices
              </Text>
              {notices.map((t) => (
                <View key={t} style={styles.line}>
                  <Icon name="check" size={16} color="mintText" strokeWidth={2.4} />
                  <Text variant="caption" style={styles.lineText}>
                    {t}
                  </Text>
                </View>
              ))}
              <View style={styles.rule} />
              <Text variant="overline" color="danger" style={styles.small}>
                It never
              </Text>
              {nevers.map((t) => (
                <View key={t} style={styles.line}>
                  <Icon name="close" size={16} color="danger" strokeWidth={2.4} />
                  <Text variant="caption" style={styles.lineText}>
                    {t}
                  </Text>
                </View>
              ))}
            </View>

            <Text variant="caption" color="textMuted">
              In Settings: Accessibility, then Installed apps, then LessScroll, then turn it on.
            </Text>
          </ScrollView>

          <View style={styles.actions}>
            <Button label="I agree, open settings" icon="externalLink" onPress={onAgree} />
            <Button label="Not now" variant="ghost" size="md" onPress={onDismiss} />
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  scrim: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(8, 6, 12, 0.72)',
  },
  sheet: {
    // Shrink to fit below the status bar so the text scrolls instead of running off the top.
    flexShrink: 1,
    backgroundColor: colors.dusk,
    borderTopLeftRadius: radii.xl,
    borderTopRightRadius: radii.xl,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
    gap: spacing.sm,
  },
  scroll: {
    flexGrow: 0,
    flexShrink: 1,
  },
  content: {
    gap: spacing.sm,
  },
  handle: {
    alignSelf: 'center',
    width: 40,
    height: 5,
    borderRadius: 3,
    backgroundColor: colors.lineStrong,
    marginBottom: spacing.xs,
  },
  lead: {
    fontSize: 14,
    lineHeight: 21,
  },
  box: {
    backgroundColor: colors.night,
    borderRadius: 16,
    padding: 14,
    gap: 10,
  },
  small: {
    fontSize: 11,
  },
  line: {
    flexDirection: 'row',
    gap: 10,
    alignItems: 'flex-start',
  },
  lineText: {
    flex: 1,
    fontSize: 13,
    lineHeight: 18,
  },
  rule: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: colors.line,
  },
  actions: {
    gap: 4,
    marginTop: spacing.xs,
  },
});
