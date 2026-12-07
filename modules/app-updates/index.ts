import { NativeModule, requireOptionalNativeModule } from 'expo';

export type InstallStatus =
  | 'pending'
  | 'downloading'
  | 'downloaded'
  | 'installing'
  | 'installed'
  | 'failed'
  | 'canceled'
  | 'unknown';

export type UpdateInfo = {
  /** A newer version is on Google Play. */
  available: boolean;
  /** An update this app started earlier is still in progress. */
  inProgress: boolean;
  availableVersionCode: number;
  flexibleAllowed: boolean;
  immediateAllowed: boolean;
  /** Days since Play learned about the update, or null if unknown. */
  stalenessDays: number | null;
  /** 0–5, set when publishing through the Play Developer API. */
  priority: number;
  installStatus: InstallStatus;
};

export type AppUpdatesEvents = {
  onInstallStatus(event: {
    status: InstallStatus;
    bytesDownloaded: number;
    totalBytes: number;
  }): void;
};

declare class AppUpdatesNativeModule extends NativeModule<AppUpdatesEvents> {
  checkForUpdate(): Promise<UpdateInfo>;
  /** Resolves `true` when Google's update flow was shown. */
  startUpdate(immediate: boolean): Promise<boolean>;
  completeUpdate(): Promise<void>;
}

/** Google Play In-App Updates. `null` on web, iOS and in Expo Go. */
export const AppUpdates = requireOptionalNativeModule<AppUpdatesNativeModule>('AppUpdates');
