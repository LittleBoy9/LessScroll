import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Button, ProgressBar, Text } from '@/components/ui';
import { AccessibilityDisclosure } from '@/features/onboarding/components/AccessibilityDisclosure';
import { OnboardingStep } from '@/features/onboarding/components/OnboardingStep';
import { PermissionRow } from '@/features/onboarding/components/PermissionRow';
import type { PermissionId } from '@/features/permissions/catalog';
import { usePermissions } from '@/features/permissions/usePermissions';
import { useSettings } from '@/features/settings/store';
import { spacing } from '@/theme';

export default function PermissionsScreen() {
  const { rows, request, requiredLeft, doneCount, total } = usePermissions();
  const disclosureAccepted = useSettings((s) => s.accessibilityDisclosureAccepted);
  const acceptDisclosure = useSettings((s) => s.acceptAccessibilityDisclosure);
  const completeOnboarding = useSettings((s) => s.completeOnboarding);
  const [showDisclosure, setShowDisclosure] = useState(false);

  const allow = (id: PermissionId) => {
    if (id === 'accessibility' && !disclosureAccepted) {
      setShowDisclosure(true);
      return;
    }
    request(id);
  };

  const agreeToDisclosure = () => {
    acceptDisclosure();
    setShowDisclosure(false);
    request('accessibility');
  };

  const ready = requiredLeft === 0;

  return (
    <OnboardingStep
      step={3}
      title="Allow a few permissions"
      subtitle="Each one does a single job. Tapping Allow opens the right Android setting, then brings you back here."
      footer={
        <>
          <Button
            label={
              ready
                ? 'Start LessScroll'
                : `Allow the ${requiredLeft} required ${requiredLeft === 1 ? 'permission' : 'permissions'}`
            }
            disabled={!ready}
            onPress={completeOnboarding}
          />
          {!ready ? (
            <Button label="Set up later" variant="ghost" size="md" onPress={completeOnboarding} />
          ) : null}
        </>
      }>
      <View style={styles.progress}>
        <View style={styles.bar}>
          <ProgressBar progress={total ? doneCount / total : 0} color="mint" />
        </View>
        <Text variant="label" color="textSecondary" style={styles.count}>
          {doneCount} of {total} allowed
        </Text>
      </View>

      <View style={styles.list}>
        {rows.map((p) => (
          <PermissionRow key={p.id} permission={p} onAllow={() => allow(p.id)} />
        ))}
      </View>

      <AccessibilityDisclosure
        visible={showDisclosure}
        onAgree={agreeToDisclosure}
        onDismiss={() => setShowDisclosure(false)}
      />
    </OnboardingStep>
  );
}

const styles = StyleSheet.create({
  progress: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  bar: {
    flex: 1,
  },
  count: {
    fontVariant: ['tabular-nums'],
    fontSize: 12,
  },
  list: {
    gap: spacing.xs,
  },
});
