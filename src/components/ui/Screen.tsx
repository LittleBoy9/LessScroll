import type { ReactNode } from 'react';
import { KeyboardAvoidingView, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView, type Edge } from 'react-native-safe-area-context';

import { colors, spacing } from '@/theme';

export type ScreenProps = {
  children: ReactNode;
  /** Scroll when content can be taller than the screen. */
  scroll?: boolean;
  /** `paper` is only for the reading session. */
  tone?: 'night' | 'paper';
  /** Tab screens leave the bottom edge to the tab bar. */
  edges?: Edge[];
};

/** Base layout for every screen: background, safe area and side gutter. */
export function Screen({ children, scroll = false, tone = 'night', edges = ['top'] }: ScreenProps) {
  const backgroundColor = colors[tone];
  return (
    <SafeAreaView edges={edges} style={[styles.root, { backgroundColor }]}>
      {scroll ? (
        // The window doesn't resize for the keyboard (edge-to-edge), so shrink the scroll
        // area ourselves; otherwise fields near the bottom end up under the keyboard.
        <KeyboardAvoidingView behavior="padding" style={styles.fill}>
          <ScrollView
            contentContainerStyle={styles.content}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}>
            {children}
          </ScrollView>
        </KeyboardAvoidingView>
      ) : (
        <View style={[styles.content, styles.fill]}>{children}</View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  content: {
    paddingHorizontal: spacing.md,
    paddingTop: spacing.xs,
    paddingBottom: spacing.xl,
    gap: spacing.sm,
  },
  fill: {
    flex: 1,
  },
});
