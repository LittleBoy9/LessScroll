import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';

import { AppUpdates } from '@modules/app-updates';

export type UpdatePhase = 'idle' | 'available' | 'downloading' | 'downloaded';

export type AppUpdateState = {
  phase: UpdatePhase;
  /** 0–1 while downloading, when Play reports a size. */
  progress: number | null;
  /** Opens Google Play's update flow (download in the background, or full screen). */
  startUpdate: () => void;
  /** Installs a downloaded update. The app restarts. */
  restartToUpdate: () => void;
  /** Hides the banner for this session. */
  dismiss: () => void;
};

/** Don't ask Play again more often than this when the app comes back to the front. */
const RECHECK_MS = 15 * 60 * 1000;
/** After this many days, use Google's full-screen update instead of the background one. */
const STALE_DAYS_FOR_IMMEDIATE = 14;

/**
 * Watches Google Play for a newer LessScroll and drives the update banner.
 * Checks on launch and when the app returns to the front. Only installs from
 * Google Play can update this way; anywhere else (sideloaded APK, dev build,
 * web, iOS) this stays `idle` and shows nothing.
 */
export function useAppUpdate(): AppUpdateState {
  const [phase, setPhase] = useState<UpdatePhase>('idle');
  const [progress, setProgress] = useState<number | null>(null);
  const [dismissed, setDismissed] = useState(false);
  const preferImmediate = useRef(false);
  const lastCheck = useRef(0);

  /** Asks Play what's going on. Returns the phase to show, or null to leave it as is. */
  const fetchPhase = useCallback(async (force: boolean): Promise<UpdatePhase | null> => {
    if (!AppUpdates) return null;
    const now = Date.now();
    if (!force && now - lastCheck.current < RECHECK_MS) return null;
    lastCheck.current = now;
    try {
      const info = await AppUpdates.checkForUpdate();
      if (info.installStatus === 'downloaded') return 'downloaded';
      if (info.installStatus === 'downloading' || info.installStatus === 'pending') {
        return 'downloading';
      }
      if (info.inProgress) {
        // A full-screen update was interrupted; Google asks apps to resume it.
        void AppUpdates.startUpdate(true).catch(() => {});
        return null;
      }
      if (info.available && (info.flexibleAllowed || info.immediateAllowed)) {
        preferImmediate.current =
          info.immediateAllowed &&
          (!info.flexibleAllowed || (info.stalenessDays ?? 0) >= STALE_DAYS_FOR_IMMEDIATE);
        return 'available';
      }
      return 'idle';
    } catch {
      // Not installed from Play, offline, or Play services missing: no banner.
      return 'idle';
    }
  }, []);

  useEffect(() => {
    if (!AppUpdates) return;

    const apply = (next: UpdatePhase | null) => {
      if (next) setPhase(next);
    };

    const statusSub = AppUpdates.addListener('onInstallStatus', (e) => {
      switch (e.status) {
        case 'pending':
        case 'downloading':
          setPhase('downloading');
          setProgress(e.totalBytes > 0 ? e.bytesDownloaded / e.totalBytes : null);
          break;
        case 'downloaded':
          setPhase('downloaded');
          setProgress(1);
          break;
        case 'failed':
        case 'canceled':
          setPhase('available');
          setProgress(null);
          break;
        case 'installed':
          setPhase('idle');
          break;
      }
    });

    const appStateSub = AppState.addEventListener('change', (next) => {
      if (next === 'active') void fetchPhase(false).then(apply);
    });

    void fetchPhase(true).then(apply);

    return () => {
      statusSub.remove();
      appStateSub.remove();
    };
  }, [fetchPhase]);

  const startUpdate = useCallback(() => {
    if (!AppUpdates) return;
    AppUpdates.startUpdate(preferImmediate.current)
      .then((started) => {
        // Closed by the person, or Play no longer offers it: re-check later.
        if (!started) lastCheck.current = 0;
      })
      .catch(() => {
        lastCheck.current = 0;
      });
  }, []);

  const restartToUpdate = useCallback(() => {
    void AppUpdates?.completeUpdate().catch(() => {});
  }, []);

  const dismiss = useCallback(() => setDismissed(true), []);

  // A finished download always shows, even after "not now", so it isn't lost.
  const visiblePhase = dismissed && phase !== 'downloaded' ? 'idle' : phase;

  return {
    phase: visiblePhase,
    progress,
    startUpdate,
    restartToUpdate,
    dismiss,
  };
}
