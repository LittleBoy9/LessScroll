import { router } from 'expo-router';

import { ComingSoon } from '@/components/ComingSoon';
import { Button } from '@/components/ui';

export default function TodayScreen() {
  return (
    <ComingSoon
      title="Today"
      description="Reels left today, minutes taken back, your current book and protection status."
      branch="feature/onboarding">
      {__DEV__ ? (
        <Button
          label="Open UI gallery"
          variant="secondary"
          icon="arrowRight"
          onPress={() => router.push('/ui-gallery')}
        />
      ) : null}
    </ComingSoon>
  );
}
