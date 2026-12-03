import { router } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import { WeekChart } from '@/components/WeekChart';
import { Card, Icon, Screen, Text } from '@/components/ui';
import { useHistory } from '@/features/detection/useHistory';
import { useReading } from '@/features/reading/store';
import { moodLabels, useReflect } from '@/features/reflect/store';
import { currentBudget, useSettings } from '@/features/settings/store';
import { useSwaps } from '@/features/swaps/store';
import { colors, radii, spacing } from '@/theme';

function hourLabel(h: number): string {
  const fmt = (x: number) => {
    const hour = x % 24;
    const suffix = hour < 12 ? 'am' : 'pm';
    return `${hour % 12 === 0 ? 12 : hour % 12} ${suffix}`;
  };
  return `${fmt(h)}–${fmt(h + 1)}`;
}

function rangeLabel(first: string, last: string): string {
  const parse = (s: string) => {
    const [y, m, d] = s.split('-').map(Number);
    return new Date(y, m - 1, d);
  };
  const opts = { day: 'numeric', month: 'short' } as const;
  return `${parse(first).toLocaleDateString('en-IN', opts)} – ${parse(last).toLocaleDateString('en-IN', opts)}`;
}

export default function InsightsScreen() {
  const days = useHistory(14);
  const settings = useSettings();
  const sessions = useReading((s) => s.sessions);
  const checkIns = useReflect((s) => s.checkIns);
  const swapsDone = useSwaps((s) => s.done);

  const thisWeek = days.slice(7);
  const lastWeek = days.slice(0, 7);
  const dates = new Set(thisWeek.map((d) => d.date));
  const countsMinutes = settings.budgetUnit === 'minutes';
  const budget = currentBudget(settings);

  const sum = (rows: typeof days, key: 'reels' | 'minutes' | 'pauses' | 'unlocks') =>
    rows.reduce((n, d) => n + d[key], 0);
  const reels = sum(thisWeek, 'reels');
  const reelsLastWeek = sum(lastWeek, 'reels');
  const minutes = sum(thisWeek, 'minutes');
  const pauses = sum(thisWeek, 'pauses');
  const unlocks = sum(thisWeek, 'unlocks');
  const stopped = Math.max(0, pauses - unlocks);
  const pages = sessions.filter((s) => dates.has(s.date)).reduce((n, s) => n + s.pages, 0);
  const weekCheckIns = checkIns.filter((c) => dates.has(c.date));
  const avgMood = weekCheckIns.length
    ? Math.round(weekCheckIns.reduce((n, c) => n + c.mood, 0) / weekCheckIns.length)
    : null;
  const swapsThisWeek = swapsDone.filter((s) => dates.has(s.date)).length;

  const change =
    reelsLastWeek > 0 ? Math.round(((reelsLastWeek - reels) / reelsLastWeek) * 100) : null;

  const byHour = Array.from({ length: 24 }, (_, h) => thisWeek.reduce((n, d) => n + d.reelsByHour[h], 0));
  const peakCount = Math.max(...byHour);
  const peakHour = peakCount > 0 ? byHour.indexOf(peakCount) : null;
  const lateNight = peakHour !== null && (peakHour >= 21 || peakHour < 5);

  return (
    <Screen scroll>
      <Text variant="title" style={styles.title}>
        Insights
      </Text>

      <Card radius="lg" padding="lg" style={styles.hero}>
        <View style={styles.heroText}>
          <Text variant="caption" color="textMuted">
            {rangeLabel(thisWeek[0].date, thisWeek[6].date)} · in short videos
          </Text>
          <Text variant="display" style={styles.heroNumber}>
            {minutes >= 60 ? `${Math.floor(minutes / 60)} h ${minutes % 60} m` : `${minutes} min`}
          </Text>
          {change === null ? (
            <Text variant="caption" color="textMuted">
              {"Next week you'll see how this compares."}
            </Text>
          ) : change >= 0 ? (
            <Text variant="label" color="mintText">
              {change}% fewer reels than last week
            </Text>
          ) : (
            <Text variant="label" color="textSecondary">
              {Math.abs(change)}% more reels than last week
            </Text>
          )}
        </View>
        <WeekChart
          days={thisWeek.map((d) => ({ date: d.date, label: d.label, value: countsMinutes ? d.minutes : d.reels }))}
          budget={budget}
          unit={countsMinutes ? 'min' : 'reels'}
        />
      </Card>

      <View style={styles.grid}>
        <Stat value={String(reels)} label="Reels watched" detail={`${reelsLastWeek} last week`} />
        <Stat value={String(pages)} label="Pages read" detail={`${swapsThisWeek} swaps done`} tone="paper" />
        <Stat
          value={pauses ? `${stopped} of ${pauses}` : '–'}
          label="Stopped at the pause"
          detail={pauses ? 'times you hit the limit' : 'No pauses yet'}
        />
        <Stat
          value={avgMood === null ? '–' : moodLabels[avgMood]}
          label="Evening mood"
          detail={`${weekCheckIns.length} of 7 check-ins`}
          valueColor={avgMood !== null && avgMood >= 3 ? 'mintText' : 'text'}
        />
      </View>

      {peakHour !== null ? (
        <Pressable
          accessibilityRole="button"
          onPress={() => router.push('/rules')}
          style={({ pressed }) => [styles.tip, pressed && styles.pressed]}>
          <Icon name="moon" color="textSecondary" />
          <View style={styles.flex}>
            <Text variant="label">Most reels happen {hourLabel(peakHour)}</Text>
            <Text variant="caption" color="textMuted">
              {lateNight && !settings.quietHours.bedtime ? 'Turn on bedtime quiet hours?' : 'See your rules'}
            </Text>
          </View>
          <Icon name="chevronRight" color="textMuted" />
        </Pressable>
      ) : null}

      <Pressable
        accessibilityRole="button"
        onPress={() => router.push('/reflect')}
        style={({ pressed }) => [styles.checkIn, pressed && styles.pressed]}>
        <Icon name="pencil" color="textSecondary" />
        <Text variant="label" color="textSecondary" style={styles.flex}>
          Evening check-in
        </Text>
        <Icon name="chevronRight" color="textMuted" />
      </Pressable>
    </Screen>
  );
}

function Stat({
  value,
  label,
  detail,
  tone = 'dusk',
  valueColor = 'text',
}: {
  value: string;
  label: string;
  detail: string;
  tone?: 'dusk' | 'paper';
  valueColor?: 'text' | 'mintText';
}) {
  const paper = tone === 'paper';
  return (
    <Card tone={paper ? 'paper' : 'dusk'} radius="md" style={styles.stat}>
      <Text variant="caption" color={paper ? 'inkMuted' : 'textMuted'}>
        {label}
      </Text>
      <Text variant="stat" color={paper ? 'ink' : valueColor} numberOfLines={1} adjustsFontSizeToFit>
        {value}
      </Text>
      <Text variant="caption" color={paper ? 'inkMuted' : 'textSecondary'}>
        {detail}
      </Text>
    </Card>
  );
}

const styles = StyleSheet.create({
  title: {
    marginTop: spacing.md,
    marginBottom: spacing.xs,
  },
  hero: {
    gap: spacing.md,
  },
  heroText: {
    gap: 2,
  },
  heroNumber: {
    fontSize: 36,
    lineHeight: 40,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
  },
  stat: {
    flexBasis: '48%',
    flexGrow: 1,
    gap: 2,
  },
  tip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: radii.md,
    backgroundColor: colors.dusk,
  },
  checkIn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.line,
  },
  flex: {
    flex: 1,
  },
  pressed: {
    opacity: 0.85,
  },
});
