import type { BottomTabBarProps } from 'expo-router/tabs';
import { Pressable, StyleSheet, View } from 'react-native';

import { UpdateBanner } from '@/features/updates/UpdateBanner';
import { colors, fonts, spacing } from '@/theme';

import { Icon, type IconName } from './ui/Icon';
import { Text } from './ui/Text';

const tabIcons: Record<string, IconName> = {
  index: 'today',
  instead: 'instead',
  insights: 'insights',
  rules: 'rules',
};

/** Bottom navigation from the design: four tabs, plus the update banner when Play has a new version. */
export function TabBar({ state, descriptors, emitter, navigateToTab, insets }: BottomTabBarProps) {
  return (
    <View style={styles.container}>
      <UpdateBanner />
      <View
        accessibilityRole="tablist"
        style={[styles.bar, { paddingBottom: Math.max(insets.bottom, spacing.sm) }]}>
        {state.routes.map((route, index) => {
          const focused = state.index === index;
          const { options } = descriptors[route.key];
          const label = options.title ?? route.name;
          const color = focused ? 'text' : 'textMuted';

          const onPress = () => {
            const event = emitter.emit({
              type: 'tabPress',
              target: route.key,
              canPreventDefault: true,
            });
            if (!focused && !event.defaultPrevented) {
              navigateToTab(route.key);
            }
          };

          return (
            <Pressable
              key={route.key}
              accessibilityRole="tab"
              accessibilityState={{ selected: focused }}
              accessibilityLabel={label}
              onPress={onPress}
              style={styles.item}>
              <Icon name={tabIcons[route.name] ?? 'today'} color={color} />
              <Text
                variant="caption"
                color={color}
                style={[styles.label, focused && styles.labelActive]}>
                {label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: colors.navBar,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.line,
  },
  bar: {
    flexDirection: 'row',
    paddingTop: spacing.xs,
    paddingHorizontal: spacing.xs,
  },
  item: {
    flex: 1,
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  label: {
    fontSize: 11,
    lineHeight: 14,
  },
  labelActive: {
    fontFamily: fonts.bodyBold,
  },
});
