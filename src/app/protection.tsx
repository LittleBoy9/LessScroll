import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Button, Card, Icon, IconButton, ProgressRing, Screen, Text } from '@/components/ui';
import { AccessibilityDisclosure } from '@/features/onboarding/components/AccessibilityDisclosure';
import { PermissionRow } from '@/features/onboarding/components/PermissionRow';
import type { PermissionId } from '@/features/permissions/catalog';
import { usePermissions } from '@/features/permissions/usePermissions';
import { useSettings } from '@/features/settings/store';
import { spacing } from '@/theme';

/** Ongoing health check, opened from Today's badge or Rules. Re-checks whenever the app returns. */
export default function ProtectionScreen() {
  const { rows, request, requiredLeft, doneCount, total } = usePermissions();
  const disclosureAccepted = useSettings((s) => s.accessibilityDisclosureAccepted);
  const acceptDisclosure = useSettings((s) => s.acceptAccessibilityDisclosure);
  const [showDisclosure, setShowDisclosure] = useState(false);

  const allow = (id: PermissionId) => {
    if (id === 'accessibility' && !disclosureAccepted) {
      setShowDisclosure(true);
      return;
    }
    request(id);
  };

  const allGood = requiredLeft === 0;

  return (
    <Screen scroll edges={['top', 'bottom']}>
      <View style={styles.header}>
        <IconButton icon="chevronLeft" accessibilityLabel="Back" onPress={() => router.back()} />
      </View>
      <Text variant="title" accessibilityRole="header">
        Protection
      </Text>
      <Text color="textSecondary">
        Some phones quietly stop apps like this to save battery. This checks yours every time you open it.
      </Text>

      <Card style={styles.summary}>
        <ProgressRing
          progress={total ? doneCount / total : 0}
          size={52}
          strokeWidth={6}
          color={allGood ? 'mint' : 'ember'}
          accessibilityLabel={`${doneCount} of ${total} ready`}>
          <Text variant="label">
            {doneCount}/{total}
          </Text>
        </ProgressRing>
        <View style={styles.flex}>
          <Text variant="bodyStrong">
            {allGood ? 'Protection is on' : `${requiredLeft} required ${requiredLeft === 1 ? 'setting needs' : 'settings need'} a tap`}
          </Text>
          <Text variant="caption" color="textMuted">
            {allGood ? 'Recommended settings make it more reliable.' : 'Counting stops until these are on.'}
          </Text>
        </View>
      </Card>

      <View style={styles.list}>
        {rows.map((p) => (
          <PermissionRow key={p.id} permission={p} onAllow={() => allow(p.id)} />
        ))}
      </View>

      <View style={styles.note}>
        <Icon name="bell" size={18} color="textSecondary" />
        <Text variant="caption" color="textSecondary" style={styles.flex}>
          With notifications on, LessScroll tells you if protection stops instead of failing silently.
        </Text>
      </View>

      <Button
        label="Detection lab"
        variant="ghost"
        size="md"
        icon="eye"
        iconPosition="start"
        onPress={() => router.push('/detection-lab')}
      />
      <Text variant="caption" color="textMuted" align="center">
        For bug reports: see which screens LessScroll recognises.
      </Text>

      <AccessibilityDisclosure
        visible={showDisclosure}
        onAgree={() => {
          acceptDisclosure();
          setShowDisclosure(false);
          request('accessibility');
        }}
        onDismiss={() => setShowDisclosure(false)}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: {
    marginTop: spacing.xs,
  },
  summary: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  flex: {
    flex: 1,
  },
  list: {
    gap: spacing.xs,
  },
  note: {
    flexDirection: 'row',
    gap: 10,
    alignItems: 'flex-start',
  },
});
