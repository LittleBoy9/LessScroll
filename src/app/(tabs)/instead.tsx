import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Chip, Icon, Screen, Text } from '@/components/ui';
import { localDate } from '@/features/pause/store';
import { useReading } from '@/features/reading/store';
import { categoryTint, swapCatalog, type SwapCategory } from '@/features/swaps/catalog';
import { useSwaps } from '@/features/swaps/store';
import { colors, radii, spacing } from '@/theme';

const filters = ['All', 'Body', 'Mind', 'People', 'Learn'] as const;
type Filter = (typeof filters)[number];

export default function InsteadScreen() {
  const [filter, setFilter] = useState<Filter>('All');
  const book = useReading((s) => s.book);
  const doneToday = useSwaps((s) => s.done.filter((d) => d.date === localDate()).length);
  const list = swapCatalog.filter((s) => filter === 'All' || s.category === (filter as SwapCategory));

  return (
    <Screen scroll>
      <View style={styles.header}>
        <Text variant="title">Instead</Text>
        <Text color="textSecondary">Two-minute swaps for when your thumb wants reels.</Text>
        {doneToday > 0 ? (
          <Text variant="label" color="mintText">
            {doneToday} done today
          </Text>
        ) : null}
      </View>

      <View style={styles.filters}>
        {filters.map((f) => (
          <Chip key={f} label={f} selected={filter === f} onPress={() => setFilter(f)} />
        ))}
      </View>

      {filter === 'All' || filter === 'Learn' ? (
        <Pressable
          accessibilityRole="button"
          onPress={() => router.push('/read')}
          style={({ pressed }) => [styles.book, pressed && styles.pressed]}>
          <View style={styles.cover} />
          <View style={styles.flex}>
            <Text variant="overline" color="inkMuted">
              Top pick
            </Text>
            <Text variant="readingTitle" color="ink">
              {book ? `Read 3 pages of ${book.title}` : 'Read 3 pages'}
            </Text>
            <Text variant="caption" color="inkMuted">
              {book ? `About 3 min · page ${book.currentPage}` : 'Add the book you are reading'}
            </Text>
          </View>
        </Pressable>
      ) : null}

      <View style={styles.list}>
        {list.map((s, i) => {
          const t = categoryTint[s.category];
          return (
            <Pressable
              key={s.id}
              accessibilityRole="button"
              accessibilityLabel={`${s.title}, ${s.minutes} minute${s.minutes === 1 ? '' : 's'}`}
              onPress={() => router.push({ pathname: '/swap/[id]', params: { id: s.id } })}
              style={({ pressed }) => [styles.row, i > 0 && styles.divider, pressed && styles.rowPressed]}>
              <View style={[styles.tile, { backgroundColor: colors[t.soft] }]}>
                <Icon name={s.icon} size={20} color={t.tint} strokeWidth={1.9} />
              </View>
              <View style={styles.flex}>
                <Text variant="bodyStrong" style={styles.rowTitle}>
                  {s.title}
                </Text>
                <Text variant="caption" color="textMuted">
                  {s.minutes} min · {s.category}
                </Text>
              </View>
              <View style={styles.play}>
                <Icon name="play" size={14} color="text" />
              </View>
            </Pressable>
          );
        })}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: {
    gap: 4,
    marginTop: spacing.md,
  },
  filters: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
  },
  book: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    padding: spacing.md,
    borderRadius: 20,
    backgroundColor: colors.paper,
  },
  cover: {
    width: 40,
    height: 56,
    borderTopLeftRadius: 4,
    borderBottomLeftRadius: 4,
    borderTopRightRadius: 8,
    borderBottomRightRadius: 8,
    backgroundColor: '#5B3A52',
  },
  list: {
    borderRadius: 20,
    backgroundColor: colors.dusk,
    overflow: 'hidden',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: 14,
    paddingVertical: spacing.sm,
  },
  divider: {
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.line,
  },
  rowPressed: {
    backgroundColor: colors.duskRaised,
  },
  rowTitle: {
    fontSize: 15,
    lineHeight: 20,
  },
  tile: {
    width: 40,
    height: 40,
    borderRadius: radii.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  play: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 1.5,
    borderColor: colors.lineStrong,
    alignItems: 'center',
    justifyContent: 'center',
  },
  flex: {
    flex: 1,
    minWidth: 0,
  },
  pressed: {
    opacity: 0.85,
  },
});
