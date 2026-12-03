import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Text } from '@/components/ui';
import { colors, spacing } from '@/theme';

export type ChartDay = { date: string; label: string; value: number };

type WeekChartProps = {
  days: ChartDay[];
  budget: number;
  unit: string;
  height?: number;
};

const DASHES = 28;

function fullDate(date: string): string {
  const [y, m, d] = date.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' });
}

/**
 * One bar per day with a dashed budget line. Tap a bar to read its value;
 * today is selected to start with. Single series, so no legend.
 */
export function WeekChart({ days, budget, unit, height = 140 }: WeekChartProps) {
  const [selected, setSelected] = useState(days.length - 1);
  const max = Math.max(budget, ...days.map((d) => d.value), 1) * 1.15;
  const budgetY = (budget / max) * height;
  const current = days[selected];

  return (
    <View style={styles.wrap}>
      <View style={styles.readout}>
        <Text variant="label">
          {current.value} {unit}
        </Text>
        <Text variant="caption" color="textMuted">
          {fullDate(current.date)}
        </Text>
      </View>

      <View style={{ height }}>
        <View style={[styles.budgetLine, { bottom: budgetY }]} pointerEvents="none">
          {Array.from({ length: DASHES }, (_, i) => (
            <View key={i} style={styles.dash} />
          ))}
        </View>
        <Text variant="caption" color="mintText" style={[styles.budgetLabel, { bottom: budgetY + 2 }]}>
          budget {budget}
        </Text>
        <View style={styles.bars}>
          {days.map((d, i) => {
            const barHeight = Math.max(3, (d.value / max) * height);
            const isSelected = i === selected;
            return (
              <Pressable
                key={d.date}
                accessibilityRole="button"
                accessibilityLabel={`${fullDate(d.date)}: ${d.value} ${unit}`}
                accessibilityState={{ selected: isSelected }}
                onPress={() => setSelected(i)}
                style={styles.barHit}>
                <View
                  style={[
                    styles.bar,
                    { height: barHeight, opacity: isSelected ? 1 : 0.55 },
                    d.value > budget && styles.barOver,
                  ]}
                />
              </Pressable>
            );
          })}
        </View>
      </View>

      <View style={styles.labels}>
        {days.map((d, i) => (
          <Text
            key={d.date}
            variant="caption"
            color={i === selected ? 'text' : 'textMuted'}
            align="center"
            style={styles.label}>
            {d.label}
          </Text>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    gap: spacing.xs,
  },
  readout: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: spacing.xs,
  },
  budgetLine: {
    position: 'absolute',
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'space-between',
    zIndex: 1,
  },
  dash: {
    width: 6,
    height: 1.5,
    backgroundColor: colors.mint,
  },
  budgetLabel: {
    position: 'absolute',
    right: 0,
    fontSize: 11,
    paddingLeft: 4,
    backgroundColor: colors.dusk,
    zIndex: 2,
  },
  bars: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 10,
  },
  barHit: {
    flex: 1,
    height: '100%',
    justifyContent: 'flex-end',
  },
  bar: {
    borderTopLeftRadius: 6,
    borderTopRightRadius: 6,
    borderBottomLeftRadius: 2,
    borderBottomRightRadius: 2,
    backgroundColor: colors.ember,
  },
  barOver: {
    backgroundColor: colors.peach,
  },
  labels: {
    flexDirection: 'row',
    gap: 10,
  },
  label: {
    flex: 1,
  },
});
