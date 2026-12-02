import { View, type ViewProps } from 'react-native';

import { colors, radii, spacing } from '@/theme';

type Tone = 'dusk' | 'raised' | 'paper' | 'ember' | 'mint';

const toneColors: Record<Tone, string> = {
  dusk: colors.dusk,
  raised: colors.duskRaised,
  paper: colors.paper,
  ember: colors.emberSoft,
  mint: colors.mintSoft,
};

export type CardProps = ViewProps & {
  tone?: Tone;
  radius?: keyof typeof radii;
  padding?: keyof typeof spacing | 0;
};

/** A surface. Use `paper` only for reading-related content. */
export function Card({ tone = 'dusk', radius = 'lg', padding = 'md', style, ...rest }: CardProps) {
  return (
    <View
      style={[
        {
          backgroundColor: toneColors[tone],
          borderRadius: radii[radius],
          padding: padding === 0 ? 0 : spacing[padding],
        },
        style,
      ]}
      {...rest}
    />
  );
}
