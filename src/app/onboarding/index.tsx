import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Logo } from '@/components/Logo';
import { Button, Icon, Text } from '@/components/ui';
import { colors, radii, spacing } from '@/theme';

export default function WelcomeScreen() {
  return (
    <SafeAreaView edges={['top', 'bottom']} style={styles.root}>
      <View style={styles.content}>
        <Logo />

        <View style={styles.art} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          <View style={[styles.reel, styles.reelBack]} />
          <View style={[styles.reel, styles.reelMid]}>
            <View style={[styles.reelLine, { width: '70%' }]} />
            <View style={[styles.reelLine, { width: '45%' }]} />
          </View>
          <View style={styles.page}>
            <Text variant="overline" color="inkMuted" style={styles.pageKicker}>
              Book II
            </Text>
            <Text variant="reading" color="ink" style={styles.pageText}>
              Begin the morning by saying to thyself, I shall meet with the busy-body, the ungrateful…
            </Text>
          </View>
          <View style={styles.pill}>
            <Icon name="check" size={14} color="mintText" strokeWidth={2.6} />
            <Text variant="label" style={styles.pillText}>
              15 of 15 reels · done
            </Text>
          </View>
        </View>

        <Text variant="title" style={styles.headline} accessibilityRole="header">
          Keep the chats.{'\n'}
          <Text variant="title" color="textSecondary" style={styles.headline}>
            Lose the endless reels.
          </Text>
        </Text>
        <Text color="textSecondary">
          LessScroll stops Reels and Shorts at the limit you choose, and turns the time you get back into
          pages, walks and people.
        </Text>
      </View>

      <View style={styles.footer}>
        <Button label="Get started" icon="arrowRight" onPress={() => router.push('/onboarding/goals')} />
        <View style={styles.privacy}>
          <Icon name="lock" size={14} color="textMuted" />
          <Text variant="caption" color="textMuted">
            No account. Nothing leaves your phone.
          </Text>
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.night,
  },
  content: {
    flex: 1,
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.lg,
    gap: spacing.md,
  },
  art: {
    height: 300,
    marginTop: spacing.xs,
  },
  reel: {
    position: 'absolute',
    width: 120,
    height: 200,
    borderRadius: 20,
    borderWidth: 1,
  },
  reelBack: {
    left: 16,
    top: 30,
    backgroundColor: colors.dusk,
    borderColor: colors.line,
    transform: [{ rotate: '-12deg' }],
  },
  reelMid: {
    left: 56,
    top: 12,
    backgroundColor: colors.duskRaised,
    borderColor: colors.lineStrong,
    transform: [{ rotate: '-5deg' }],
    justifyContent: 'flex-end',
    padding: 14,
    gap: 6,
  },
  reelLine: {
    height: 6,
    borderRadius: 3,
    backgroundColor: colors.lineStrong,
  },
  page: {
    position: 'absolute',
    right: 0,
    top: 54,
    width: 184,
    height: 228,
    borderRadius: radii.md,
    backgroundColor: colors.paper,
    padding: 18,
    gap: spacing.xs,
    transform: [{ rotate: '4deg' }],
    shadowColor: '#000',
    shadowOpacity: 0.45,
    shadowRadius: 30,
    shadowOffset: { width: 0, height: 20 },
    elevation: 12,
  },
  pageKicker: {
    fontSize: 10,
    letterSpacing: 1.4,
  },
  pageText: {
    fontSize: 15,
    lineHeight: 23,
  },
  pill: {
    position: 'absolute',
    left: 4,
    top: 220,
    height: 36,
    paddingHorizontal: 14,
    borderRadius: radii.pill,
    backgroundColor: colors.night,
    borderWidth: 1,
    borderColor: colors.lineStrong,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    elevation: 14,
  },
  pillText: {
    fontSize: 13,
  },
  headline: {
    fontSize: 36,
    lineHeight: 38,
    letterSpacing: -1,
  },
  footer: {
    paddingHorizontal: spacing.xl,
    paddingBottom: spacing.md,
    gap: spacing.sm,
  },
  privacy: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: spacing.xs,
  },
});
