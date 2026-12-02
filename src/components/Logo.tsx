import { StyleSheet, View } from 'react-native';
import Svg, { Path, Rect } from 'react-native-svg';

import { Text } from '@/components/ui';
import { colors } from '@/theme';

/** The mark: a phone with a line drawn through the feed. */
export function LogoMark({ size = 32 }: { size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 32 32">
      <Rect width={32} height={32} rx={9} fill={colors.ember} />
      <Rect x={10} y={6} width={12} height={20} rx={3} fill="none" stroke={colors.onEmber} strokeWidth={2.2} />
      <Path d="M7 17h18" stroke={colors.onEmber} strokeWidth={2.2} strokeLinecap="round" />
    </Svg>
  );
}

export function Logo() {
  return (
    <View accessible accessibilityRole="image" accessibilityLabel="LessScroll" style={styles.row}>
      <LogoMark />
      <Text variant="heading" style={styles.word}>
        LessScroll
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  word: {
    fontSize: 20,
  },
});
