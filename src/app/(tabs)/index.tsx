import { ReelGuard } from '@modules/reel-guard';
import { router } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import { Button, Card, Icon, ProgressBar, ProgressRing, Screen, Text } from '@/components/ui';
import { trackedAppCatalog } from '@/features/apps/catalog';
import { useProtectionEnabled, useTodayStats } from '@/features/detection/useToday';
import { pagesReadToday, useReading } from '@/features/reading/store';
import { useSettings } from '@/features/settings/store';
import { colors, fonts, radii, spacing } from '@/theme';

function greeting(): string {
  const h = new Date().getHours();
  if (h < 12) return 'Good morning';
  if (h < 17) return 'Good afternoon';
  return 'Good evening';
}

function todayLabel(): string {
  return new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' });
}

export default function TodayScreen() {
  const settings = useSettings();
  const stats = useTodayStats();
  const protectedNow = useProtectionEnabled();

  const countsMinutes = settings.budgetUnit === 'minutes';
  // Unlocked extras count as part of today's allowance.
  const budget = (countsMinutes ? settings.minuteBudget : settings.reelBudget) + (stats?.extra ?? 0);
  const used = stats ? (countsMinutes ? Math.floor(stats.shortVideoMs / 60000) : stats.reels) : 0;
  const left = Math.max(0, budget - used);
  const unit = countsMinutes ? 'min' : 'reels';
  const apps = trackedAppCatalog.filter((a) => settings.trackedApps[a.id]);

  return (
    <Screen scroll>
      <View style={styles.header}>
        <View style={styles.flex}>
          <Text variant="caption" color="textMuted">
            {todayLabel()}
          </Text>
          <Text variant="title">{greeting()}</Text>
        </View>
        <ProtectionChip enabled={protectedNow} />
      </View>

      {ReelGuard ? null : (
        <Card tone="ember">
          <Text variant="label">Counting needs the LessScroll app build</Text>
          <Text variant="caption" color="textSecondary">
            {"Expo Go can't run the reel counter. Install the development build to see real numbers."}
          </Text>
        </Card>
      )}

      <Card radius="xl" padding="lg" style={styles.hero}>
        <View style={styles.heroRow}>
          <ProgressRing
            progress={budget ? used / budget : 0}
            size={160}
            accessibilityLabel={`${used} of ${budget} ${unit} used today`}>
            <Text variant="display" style={styles.ringNumber}>
              {left}
            </Text>
            <Text variant="caption" color="textSecondary">
              {countsMinutes ? 'minutes left' : 'reels left'}
            </Text>
          </ProgressRing>
          <View style={styles.heroStats}>
            <Text variant="overline" color="textMuted">
              Used
            </Text>
            <Text variant="heading">
              {used}{' '}
              <Text variant="label" color="textMuted">
                of {budget}
              </Text>
            </Text>
            <Text variant="caption" color="textMuted">
              Resets at midnight
            </Text>
          </View>
        </View>

        <View style={styles.apps}>
          {apps.map((app) => {
            if (settings.appModes[app.id] === 'app') {
              const pkg = app.androidPackage;
              const minutes = Math.floor((stats?.appMsByPackage?.[pkg] ?? 0) / 60000);
              const limit = settings.appMinutes[app.id] + (stats?.appExtraByPackage?.[pkg] ?? 0);
              return (
                <View key={app.id} style={styles.appRow}>
                  <View style={styles.appTop}>
                    <Text variant="caption" color="textSecondary">
                      {`${app.shortName} · whole app`}
                    </Text>
                    <Text variant="label">{`${minutes} of ${limit} min`}</Text>
                  </View>
                  <ProgressBar progress={limit ? minutes / limit : 0} />
                </View>
              );
            }
            const count = countsMinutes
              ? Math.floor((stats?.msByPackage[app.androidPackage] ?? 0) / 60000)
              : (stats?.reelsByPackage[app.androidPackage] ?? 0);
            return (
              <View key={app.id} style={styles.appRow}>
                <View style={styles.appTop}>
                  <Text variant="caption" color="textSecondary">
                    {app.name}
                  </Text>
                  <Text variant="label">{count}</Text>
                </View>
                <ProgressBar progress={budget ? count / budget : 0} />
              </View>
            );
          })}
        </View>
      </Card>

      <BookCard />

      {/* Dev tools need the native module, so they're hidden in the web preview. */}
      {__DEV__ && process.env.EXPO_OS !== 'web' ? (
        <View style={styles.dev}>
          <Text variant="overline" color="textMuted">
            Development
          </Text>
          <Button
            label="Detection lab"
            variant="secondary"
            icon="eye"
            iconPosition="start"
            onPress={() => router.push('/detection-lab')}
          />
          <Button label="UI gallery" variant="ghost" size="md" onPress={() => router.push('/ui-gallery')} />
          <Button label="Restart onboarding" variant="ghost" size="md" onPress={settings.resetAll} />
        </View>
      ) : null}
    </Screen>
  );
}

function BookCard() {
  const book = useReading((s) => s.book);
  const sessions = useReading((s) => s.sessions);
  const readToday = pagesReadToday(sessions);

  if (!book) {
    return (
      <Pressable
        accessibilityRole="button"
        onPress={() => router.push('/read')}
        style={({ pressed }) => [styles.book, pressed && styles.pressed]}>
        <View style={[styles.cover, styles.coverEmpty]}>
          <Icon name="plus" color="inkMuted" />
        </View>
        <View style={styles.flex}>
          <Text variant="overline" color="inkMuted">
            Your book
          </Text>
          <Text variant="readingTitle" color="ink">
            Add what you are reading
          </Text>
          <Text variant="caption" color="inkMuted">
            The pause card will offer it instead of reels.
          </Text>
        </View>
      </Pressable>
    );
  }

  return (
    <View style={styles.book}>
      <View style={styles.cover}>
        <Text color="paper" style={styles.coverText} accessibilityElementsHidden>
          {book.title.trim().charAt(0).toUpperCase()}
        </Text>
      </View>
      <View style={[styles.flex, styles.bookBody]}>
        <View>
          <Text variant="overline" color="inkMuted">
            Your book{readToday > 0 ? ` · ${readToday} ${readToday === 1 ? 'page' : 'pages'} today` : ''}
          </Text>
          <Text variant="readingTitle" color="ink" numberOfLines={1}>
            {book.title}
          </Text>
          <Text variant="caption" color="inkMuted">
            {book.author ? `${book.author} · ` : ''}page {book.currentPage} of {book.totalPages}
          </Text>
        </View>
        <ProgressBar progress={book.currentPage / book.totalPages} height={5} color="ink" trackColor="paperDeep" />
        <Button
          label="Read 3 pages"
          variant="ink"
          size="sm"
          icon="arrowRight"
          onPress={() => router.push('/read')}
          style={styles.start}
        />
      </View>
    </View>
  );
}

function ProtectionChip({ enabled }: { enabled: boolean | null }) {
  if (enabled === null) return null;
  const on = enabled;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={on ? 'Protection is on. Open protection check' : 'Protection is off. Open protection check'}
      onPress={() => router.push('/protection')}
      style={[styles.chip, { backgroundColor: on ? colors.mintSoft : colors.emberSoft }]}>
      <Icon name={on ? 'shieldCheck' : 'shield'} size={16} color={on ? 'mintText' : 'ember'} />
      <Text variant="label" color={on ? 'mintText' : 'ember'} style={styles.chipText}>
        {on ? 'Protected' : 'Off'}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginTop: spacing.md,
    marginBottom: spacing.xs,
  },
  flex: {
    flex: 1,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    height: 40,
    paddingHorizontal: 14,
    borderRadius: radii.pill,
  },
  chipText: {
    fontSize: 13,
  },
  hero: {
    gap: spacing.lg,
  },
  heroRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.lg,
  },
  ringNumber: {
    fontSize: 52,
    lineHeight: 56,
  },
  heroStats: {
    flex: 1,
    gap: 4,
  },
  apps: {
    gap: spacing.sm,
  },
  appRow: {
    gap: 6,
  },
  appTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  dev: {
    gap: spacing.xs,
    marginTop: spacing.md,
  },
  book: {
    flexDirection: 'row',
    gap: 14,
    padding: spacing.md,
    borderRadius: 22,
    backgroundColor: colors.paper,
  },
  bookBody: {
    gap: spacing.xs,
  },
  cover: {
    width: 64,
    height: 92,
    padding: spacing.xs,
    justifyContent: 'flex-end',
    borderTopLeftRadius: 6,
    borderBottomLeftRadius: 6,
    borderTopRightRadius: 10,
    borderBottomRightRadius: 10,
    backgroundColor: '#5B3A52',
  },
  coverEmpty: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.paperDeep,
  },
  coverText: {
    fontFamily: fonts.readingMedium,
    fontSize: 30,
    lineHeight: 34,
  },
  start: {
    alignSelf: 'flex-start',
  },
  pressed: {
    opacity: 0.85,
  },
});
