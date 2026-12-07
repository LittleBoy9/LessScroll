import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import {
  Button,
  Card,
  Chip,
  Icon,
  IconButton,
  iconNames,
  ProgressBar,
  ProgressRing,
  Screen,
  Switch,
  Text,
} from '@/components/ui';
import { UpdateBannerView } from '@/features/updates/UpdateBanner';
import { spacing } from '@/theme';

/** Dev-only reference of every shared component, linked from Today in development builds. */
export default function UiGalleryScreen() {
  const [bedtime, setBedtime] = useState(true);
  const [strict, setStrict] = useState(false);
  const [chip, setChip] = useState('Just bored');
  const [used, setUsed] = useState(9);

  return (
    <Screen scroll edges={['top', 'bottom']}>
      <View style={styles.header}>
        <IconButton icon="chevronLeft" accessibilityLabel="Back" onPress={() => router.back()} />
        <Text variant="title">UI gallery</Text>
      </View>

      <Section title="Type">
        <Text variant="display">{"That's 15."}</Text>
        <Text variant="title">Screen title</Text>
        <Text variant="heading">Section heading</Text>
        <Text variant="stat">4 h 10 m</Text>
        <Text>Body text. Messages, Stories and posting always stay open.</Text>
        <Text variant="label">Label text</Text>
        <Text variant="caption" color="textMuted">
          Caption text
        </Text>
        <Text variant="overline" color="textMuted">
          Overline
        </Text>
      </Section>

      <Section title="Buttons">
        <Button label="Back to messages" icon="message" iconPosition="start" />
        <Button label="Keep watching" variant="secondary" />
        <Button label="5 more reels · 20 second wait" variant="ghost" size="md" icon="lock" iconPosition="start" />
        <Button label="Allow the 3 required to continue" disabled />
        <View style={styles.row}>
          <Button label="Allow" size="sm" />
          <Button label="Fix" size="sm" />
        </View>
      </Section>

      <Section title="Chips and switches">
        <View style={styles.wrap}>
          {['Just bored', 'Waiting for something', 'Winding down'].map((label) => (
            <Chip key={label} label={label} selected={chip === label} onPress={() => setChip(label)} />
          ))}
        </View>
        <Card style={styles.switchRow}>
          <View style={styles.flex}>
            <Text variant="bodyStrong">Bedtime</Text>
            <Text variant="caption" color="textMuted">
              No reels 11 pm – 7 am
            </Text>
          </View>
          <Switch value={bedtime} onValueChange={setBedtime} accessibilityLabel="Bedtime" />
        </Card>
        <Card style={styles.switchRow}>
          <Text variant="bodyStrong" style={styles.flex}>
            Strict mode
          </Text>
          <Switch value={strict} onValueChange={setStrict} accessibilityLabel="Strict mode" />
        </Card>
      </Section>

      <Section title="Progress">
        <View style={styles.center}>
          <ProgressRing progress={used / 15} accessibilityLabel={`${used} of 15 reels used today`}>
            <Text variant="display">{15 - used}</Text>
            <Text variant="caption" color="textSecondary">
              reels left
            </Text>
          </ProgressRing>
        </View>
        <ProgressBar progress={used / 15} />
        <View style={styles.row}>
          <Button label="Use one" size="sm" variant="secondary" onPress={() => setUsed((n) => Math.min(15, n + 1))} />
          <Button label="Reset" size="sm" variant="ghost" onPress={() => setUsed(9)} />
        </View>
      </Section>

      <Section title="Cards">
        <Card tone="ember" style={styles.switchRow}>
          <Icon name="clock" color="ember" />
          <Text variant="bodyStrong">22 min taken back today</Text>
        </Card>
        <Card tone="mint" style={styles.switchRow}>
          <Icon name="shieldCheck" color="mintText" />
          <Text variant="bodyStrong" color="mintText">
            Protected
          </Text>
        </Card>
        <Card tone="paper" style={styles.paper}>
          <Text variant="overline" color="inkMuted">
            Your book
          </Text>
          <Text variant="readingTitle" color="ink">
            Meditations
          </Text>
          <Text variant="reading" color="ink">
            Begin the morning by saying to thyself…
          </Text>
          <Button label="Read 3 pages" variant="ink" size="sm" icon="arrowRight" style={styles.start} />
        </Card>
      </Section>

      <Section title="Update banner">
        <View style={styles.banners}>
          <UpdateBannerView phase="available" progress={null} />
          <UpdateBannerView phase="downloading" progress={0.42} />
          <UpdateBannerView phase="downloaded" progress={1} />
        </View>
      </Section>

      <Section title="Icons">
        <View style={styles.wrap}>
          {iconNames.map((name) => (
            <View key={name} style={styles.iconCell}>
              <Icon name={name} />
              <Text variant="caption" color="textMuted">
                {name}
              </Text>
            </View>
          ))}
        </View>
      </Section>
    </Screen>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <View style={styles.section}>
      <Text variant="overline" color="textMuted">
        {title}
      </Text>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginTop: spacing.xs,
  },
  section: {
    gap: spacing.sm,
    marginTop: spacing.lg,
  },
  row: {
    flexDirection: 'row',
    gap: spacing.xs,
  },
  wrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  flex: {
    flex: 1,
  },
  center: {
    alignItems: 'center',
  },
  paper: {
    gap: spacing.xs,
  },
  start: {
    alignSelf: 'flex-start',
  },
  banners: {
    marginHorizontal: -spacing.sm,
    gap: spacing.xxs,
  },
  iconCell: {
    width: 76,
    alignItems: 'center',
    gap: 4,
    paddingVertical: spacing.xs,
  },
});
