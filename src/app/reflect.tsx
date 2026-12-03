import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { MoodFace } from '@/components/MoodFace';
import { Button, IconButton, Screen, Text, TextField } from '@/components/ui';
import { useHistory } from '@/features/detection/useHistory';
import { localDate } from '@/features/pause/store';
import { pagesReadToday, useReading } from '@/features/reading/store';
import { moodLabels, useReflect, type Mood } from '@/features/reflect/store';
import { colors, radii, spacing } from '@/theme';

const moods: Mood[] = [0, 1, 2, 3, 4];

/** Evening check-in: today against yesterday, and one tap for how it felt. */
export default function ReflectScreen() {
  const days = useHistory(2);
  const [yesterday, today] = days;
  const pages = useReading((s) => pagesReadToday(s.sessions));
  const existing = useReflect((s) => s.checkIns.find((c) => c.date === localDate()));
  const saveCheckIn = useReflect((s) => s.saveCheckIn);
  const [mood, setMood] = useState<Mood | null>(existing?.mood ?? null);
  const [note, setNote] = useState(existing?.note ?? '');

  const weekday = new Date().toLocaleDateString('en-IN', { weekday: 'long' });
  const stopped = Math.max(0, today.pauses - today.unlocks);
  const better = today.reels < yesterday.reels;

  const save = () => {
    if (mood === null) return;
    saveCheckIn(mood, note);
    if (router.canGoBack()) router.back();
    else router.replace('/insights');
  };

  return (
    <Screen scroll edges={['top', 'bottom']}>
      <View style={styles.header}>
        <IconButton icon="close" accessibilityLabel="Close" onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} />
      </View>

      <Text variant="label" color="textMuted">
        {weekday} wrap-up
      </Text>
      <Text variant="title" accessibilityRole="header">
        You watched {today.reels} {today.reels === 1 ? 'reel' : 'reels'}.{'\n'}
        <Text variant="title" color={better ? 'mintText' : 'textSecondary'}>
          Yesterday it was {yesterday.reels}.
        </Text>
      </Text>

      <View style={styles.chips}>
        <View style={[styles.chip, styles.paperChip]}>
          <Text variant="label" color="ink" style={styles.chipText}>
            {pages} {pages === 1 ? 'page' : 'pages'} read
          </Text>
        </View>
        {today.pauses > 0 ? (
          <View style={styles.chip}>
            <Text variant="label" color="textSecondary" style={styles.chipText}>
              Stopped at the pause {stopped} of {today.pauses}
            </Text>
          </View>
        ) : null}
      </View>

      <Text variant="bodyStrong" style={styles.question}>
        How do you feel tonight?
      </Text>
      <View accessibilityRole="radiogroup" accessibilityLabel="Mood" style={styles.moods}>
        {moods.map((m) => {
          const on = mood === m;
          return (
            <Pressable
              key={m}
              accessibilityRole="radio"
              accessibilityState={{ checked: on }}
              accessibilityLabel={moodLabels[m]}
              onPress={() => setMood(m)}
              style={[styles.mood, on ? styles.moodOn : styles.moodOff]}>
              <MoodFace mood={m} color={on ? colors.onEmber : colors.textSecondary} />
              <Text variant="caption" color={on ? 'onEmber' : 'textSecondary'} style={styles.moodLabel}>
                {moodLabels[m]}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <TextField
        label="One line about today (optional)"
        placeholder="e.g. Read on the metro instead of scrolling"
        value={note}
        onChangeText={setNote}
      />

      <View style={styles.actions}>
        <Button label={mood === null ? 'Pick a mood to save' : 'Save check-in'} disabled={mood === null} onPress={save} />
        <Button label="Skip tonight" variant="ghost" size="md" onPress={() => router.back()} />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: {
    marginTop: spacing.xs,
    marginBottom: spacing.sm,
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
  },
  chip: {
    height: 30,
    paddingHorizontal: 12,
    borderRadius: radii.pill,
    backgroundColor: colors.duskRaised,
    justifyContent: 'center',
  },
  paperChip: {
    backgroundColor: colors.paper,
  },
  chipText: {
    fontSize: 12,
  },
  question: {
    marginTop: spacing.lg,
  },
  moods: {
    flexDirection: 'row',
    gap: spacing.xs,
  },
  mood: {
    flex: 1,
    minHeight: 76,
    borderRadius: radii.md,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  moodOn: {
    backgroundColor: colors.ember,
    borderColor: colors.ember,
  },
  moodOff: {
    backgroundColor: colors.dusk,
    borderColor: colors.line,
  },
  moodLabel: {
    fontSize: 11,
  },
  actions: {
    gap: spacing.xs,
    marginTop: spacing.lg,
  },
});
