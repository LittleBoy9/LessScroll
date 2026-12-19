import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { SectionLabel, SettingRow } from '@/components/SettingRow';
import { Button, Card, Icon, Screen, SegmentedControl, Switch, Text } from '@/components/ui';
import { trackedAppCatalog } from '@/features/apps/catalog';
import { useProtectionEnabled } from '@/features/detection/useToday';
import { AppToggleRow } from '@/features/onboarding/components/AppToggleRow';
import {
  APP_MINUTES_MAX,
  APP_MINUTES_MIN,
  APP_MINUTES_STEP,
  BUDGET_MAX,
  BUDGET_MIN,
  BUDGET_STEP,
  currentBudget,
  isStrict,
  STRICT_MODE_DAYS,
  UNLOCK_OPTIONS,
  useSettings,
  type AppMode,
  type BudgetUnit,
} from '@/features/settings/store';
import { colors, radii, spacing } from '@/theme';

const unitOptions = [
  { value: 'reels', label: 'Reels' },
  { value: 'minutes', label: 'Minutes' },
] as const satisfies readonly { value: BudgetUnit; label: string }[];

const modeOptions = [
  { value: 'reels', label: 'Reels only' },
  { value: 'app', label: 'Whole app' },
] as const satisfies readonly { value: AppMode; label: string }[];

const unlockOptions = UNLOCK_OPTIONS.map((n) => ({ value: String(n), label: String(n) }));

function when(ms: number): string {
  return new Date(ms).toLocaleString('en-IN', { weekday: 'short', hour: 'numeric', minute: '2-digit' });
}

export default function RulesScreen() {
  const s = useSettings();
  const strict = isStrict(s);
  const budget = currentBudget(s);
  const unitWord = s.budgetUnit === 'reels' ? 'reels' : 'minutes';
  const protectedNow = useProtectionEnabled();
  const [confirmStrict, setConfirmStrict] = useState(false);

  return (
    <Screen scroll>
      <Text variant="title" style={styles.title}>
        Rules
      </Text>

      <SectionLabel>Daily budget</SectionLabel>
      <Card radius="lg" padding="sm" style={styles.budgetCard}>
        <SegmentedControl accessibilityLabel="Count by" options={unitOptions} value={s.budgetUnit} onChange={s.setBudgetUnit} />
        <View style={styles.stepper}>
          <StepButton
            icon="minus"
            label="Lower budget"
            disabled={budget <= BUDGET_MIN}
            onPress={() => s.requestBudget(budget - BUDGET_STEP)}
          />
          <View style={styles.value} accessible accessibilityLabel={`${budget} ${unitWord} a day`}>
            <Text variant="display">
              {budget}
            </Text>
            <Text variant="caption" color="textSecondary">
              {unitWord} a day
            </Text>
          </View>
          <StepButton
            icon="plus"
            label="Raise budget"
            disabled={strict || budget >= BUDGET_MAX || (s.pendingBudget?.value ?? 0) >= BUDGET_MAX}
            onPress={() => s.requestBudget(Math.max(budget, s.pendingBudget?.value ?? 0) + BUDGET_STEP)}
          />
        </View>
        {s.pendingBudget ? (
          <View style={styles.pending}>
            <Icon name="clock" size={16} color="textSecondary" />
            <Text variant="caption" color="textSecondary" style={styles.flex}>
              Rises to {s.pendingBudget.value} on {when(s.pendingBudget.effectiveAt)}
            </Text>
            <Button label="Cancel" variant="ghost" size="sm" onPress={s.cancelPendingBudget} />
          </View>
        ) : (
          <View style={styles.pending}>
            <Icon name="lock" size={14} color="textMuted" />
            <Text variant="caption" color="textMuted">
              {strict ? 'Strict mode: the budget can only go down.' : 'Lowering is instant. Raising waits 24 hours.'}
            </Text>
          </View>
        )}
      </Card>

      <SectionLabel>Apps counted</SectionLabel>
      <Card radius="lg" padding={0}>
        {trackedAppCatalog.map((app, i) => {
          const on = s.trackedApps[app.id];
          const wholeApp = s.appModes[app.id] === 'app';
          // Moj is all short videos already, so it has no separate whole-app mode.
          const canLimitWholeApp = on && app.id !== 'moj';
          const minutes = s.appMinutes[app.id];
          const last = i === trackedAppCatalog.length - 1;
          return (
            <View key={app.id} style={!last && styles.appDivider}>
              <AppToggleRow
                name={wholeApp && on ? app.shortName : app.name}
                note={wholeApp && on ? `Whole app · ${minutes} min a day` : app.note}
                initials={app.initials}
                value={on}
                onToggle={() => s.toggleApp(app.id)}
                showDivider={false}
              />
              {canLimitWholeApp ? (
                <View style={styles.appMode}>
                  <SegmentedControl
                    accessibilityLabel={`How to limit ${app.shortName}`}
                    options={modeOptions}
                    value={s.appModes[app.id]}
                    onChange={(mode) => s.setAppMode(app.id, mode)}
                  />
                  {wholeApp ? (
                    <View style={styles.appMinutes}>
                      <StepButton
                        icon="minus"
                        label={`Less ${app.shortName} time`}
                        small
                        disabled={minutes <= APP_MINUTES_MIN}
                        onPress={() => s.setAppMinutes(app.id, minutes - APP_MINUTES_STEP)}
                      />
                      <View style={styles.flex} accessible accessibilityLabel={`${minutes} minutes of ${app.shortName} a day`}>
                        <Text variant="bodyStrong" align="center">
                          {minutes} min a day
                        </Text>
                        <Text variant="caption" color="textMuted" align="center">
                          {`All of ${app.shortName}, chats included`}
                        </Text>
                      </View>
                      <StepButton
                        icon="plus"
                        label={`More ${app.shortName} time`}
                        small
                        disabled={strict || minutes >= APP_MINUTES_MAX}
                        onPress={() => s.setAppMinutes(app.id, minutes + APP_MINUTES_STEP)}
                      />
                    </View>
                  ) : null}
                </View>
              ) : null}
            </View>
          );
        })}
      </Card>

      <SectionLabel>Quiet hours</SectionLabel>
      <Card radius="lg" padding={0}>
        <SettingRow title="Bedtime" note="No reels 11 pm – 7 am">
          <Switch
            value={s.quietHours.bedtime}
            onValueChange={(on) => s.setQuietHour('bedtime', on)}
            accessibilityLabel="Bedtime quiet hours"
          />
        </SettingRow>
        <SettingRow title="Slow mornings" note="No reels 5 – 9 am" divider>
          <Switch
            value={s.quietHours.mornings}
            onValueChange={(on) => s.setQuietHour('mornings', on)}
            accessibilityLabel="Slow mornings quiet hours"
          />
        </SettingRow>
      </Card>

      <SectionLabel>At the limit</SectionLabel>
      <Card radius="lg" padding={0}>
        <SettingRow title="Heads-up near the end" note='Shows "3 left" on the counter'>
          <Switch value={s.headsUp} onValueChange={s.setHeadsUp} accessibilityLabel="Heads-up near the end" />
        </SettingRow>
        <SettingRow
          title="Extra unlocks a day"
          note={strict ? 'Off in strict mode' : 'Each one waits longer'}
          divider>
          <View style={[styles.unlocks, strict && styles.disabled]} pointerEvents={strict ? 'none' : 'auto'}>
            <SegmentedControl
              accessibilityLabel="Extra unlocks a day"
              options={unlockOptions}
              value={String(strict ? 0 : s.extraUnlocksPerDay)}
              onChange={(v) => s.setExtraUnlocksPerDay(Number(v))}
            />
          </View>
        </SettingRow>
      </Card>

      <Card radius="lg" style={[styles.strict, strict && styles.strictOn]}>
        <View style={styles.flex}>
          <Text variant="bodyStrong">Strict mode</Text>
          <Text variant="caption" color="textSecondary">
            {strict && s.strictUntil
              ? `On until ${new Date(s.strictUntil).toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'short' })}. No extra unlocks, and the budget can't go up.`
              : `No extra unlocks and no budget increases for ${STRICT_MODE_DAYS} days. Can't be turned off early.`}
          </Text>
        </View>
        {strict ? (
          <Icon name="lock" color="text" />
        ) : confirmStrict ? (
          <View style={styles.confirm}>
            <Button
              label={`Lock for ${STRICT_MODE_DAYS} days`}
              size="sm"
              onPress={() => {
                s.startStrictMode();
                setConfirmStrict(false);
              }}
            />
            <Button label="Not now" variant="ghost" size="sm" onPress={() => setConfirmStrict(false)} />
          </View>
        ) : (
          <Button label="Turn on" variant="secondary" size="sm" onPress={() => setConfirmStrict(true)} />
        )}
      </Card>

      <SectionLabel>Reminders</SectionLabel>
      <Card radius="lg" padding={0}>
        <SettingRow title="Evening check-in" note="A short check-in at 9:30 pm">
          <Switch value={s.eveningCheckIn} onValueChange={s.setEveningCheckIn} accessibilityLabel="Evening check-in" />
        </SettingRow>
      </Card>

      <SectionLabel>Protection</SectionLabel>
      <Pressable
        accessibilityRole="button"
        onPress={() => router.push('/protection')}
        style={({ pressed }) => [styles.protection, pressed && styles.pressed]}>
        <Icon name={protectedNow === false ? 'shield' : 'shieldCheck'} color={protectedNow === false ? 'ember' : 'mintText'} />
        <View style={styles.flex}>
          <Text variant="bodyStrong" style={styles.protectionTitle}>
            {protectedNow === false ? 'Protection is off' : 'Permissions and battery'}
          </Text>
          <Text variant="caption" color="textMuted">
            Check that LessScroll can keep counting
          </Text>
        </View>
        <Icon name="chevronRight" color="textMuted" />
      </Pressable>
    </Screen>
  );
}

function StepButton({
  icon,
  label,
  disabled,
  small = false,
  onPress,
}: {
  icon: 'plus' | 'minus';
  label: string;
  disabled: boolean;
  small?: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.stepButton,
        small && styles.stepButtonSmall,
        disabled && styles.disabled,
        pressed && styles.stepPressed,
      ]}>
      <Icon name={icon} color={disabled ? 'textMuted' : 'text'} strokeWidth={2.2} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  title: {
    marginTop: spacing.md,
  },
  budgetCard: {
    gap: spacing.sm,
  },
  stepper: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.xs,
  },
  value: {
    flex: 1,
    alignItems: 'center',
  },
  stepButton: {
    width: 52,
    height: 52,
    borderRadius: 26,
    borderWidth: 1.5,
    borderColor: colors.lineStrong,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepButtonSmall: {
    width: 40,
    height: 40,
    borderRadius: 20,
  },
  appDivider: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.line,
  },
  appMode: {
    gap: spacing.xs,
    paddingHorizontal: 14,
    paddingBottom: spacing.sm,
  },
  appMinutes: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  stepPressed: {
    backgroundColor: colors.duskRaised,
  },
  disabled: {
    opacity: 0.4,
  },
  pending: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingHorizontal: spacing.xs,
    minHeight: 36,
  },
  flex: {
    flex: 1,
    minWidth: 0,
  },
  unlocks: {
    width: 168,
  },
  strict: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginTop: spacing.sm,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: colors.lineStrong,
  },
  strictOn: {
    borderStyle: 'solid',
    borderColor: colors.text,
    backgroundColor: colors.duskRaised,
  },
  confirm: {
    alignItems: 'flex-end',
    gap: 2,
  },
  protection: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: radii.lg,
    backgroundColor: colors.dusk,
  },
  protectionTitle: {
    fontSize: 15,
    lineHeight: 20,
  },
  pressed: {
    opacity: 0.85,
  },
});
