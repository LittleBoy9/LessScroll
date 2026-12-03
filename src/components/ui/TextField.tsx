import { StyleSheet, TextInput, View, type TextInputProps } from 'react-native';

import { colors, fonts, radii, spacing } from '@/theme';

import { Text } from './Text';

export type TextFieldProps = TextInputProps & {
  label: string;
  /** `paper` for forms on reading surfaces. */
  tone?: 'dusk' | 'paper';
};

export function TextField({ label, tone = 'dusk', style, ...rest }: TextFieldProps) {
  const paper = tone === 'paper';
  return (
    <View style={styles.wrap}>
      <Text variant="label" color={paper ? 'ink' : 'textSecondary'}>
        {label}
      </Text>
      <TextInput
        accessibilityLabel={label}
        placeholderTextColor={paper ? colors.inkMuted : colors.textMuted}
        selectionColor={colors.ember}
        style={[styles.input, paper ? styles.paper : styles.dusk, style]}
        {...rest}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    gap: 6,
  },
  input: {
    minHeight: 52,
    borderRadius: 16,
    borderWidth: 1.5,
    paddingHorizontal: spacing.md,
    fontFamily: fonts.body,
    fontSize: 16,
  },
  dusk: {
    backgroundColor: colors.dusk,
    borderColor: colors.lineStrong,
    color: colors.text,
  },
  paper: {
    backgroundColor: colors.paperDeep,
    borderColor: '#D9CBB4',
    color: colors.ink,
    borderRadius: radii.md,
  },
});
