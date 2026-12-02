import * as Application from 'expo-application';
import * as IntentLauncher from 'expo-intent-launcher';
import { PermissionsAndroid, Platform } from 'react-native';

import type { PermissionId } from './catalog';

/**
 * `unknown` means the app cannot read this setting yet. Accessibility, overlay,
 * usage access, battery and autostart need the native Android module that
 * arrives in `feature/reels-detection`; until then `checkPermission` returns
 * `unknown` for them.
 */
export type PermissionStatus = 'granted' | 'denied' | 'unknown';

const { ActivityAction } = IntentLauncher;

function packageUri(): string | undefined {
  return Application.applicationId ? `package:${Application.applicationId}` : undefined;
}

async function openAppDetails() {
  const data = packageUri();
  await IntentLauncher.startActivityAsync(ActivityAction.APPLICATION_DETAILS_SETTINGS, data ? { data } : undefined);
}

/** Opens a settings screen and resolves when the person comes back to LessScroll. */
async function openSettings(action: IntentLauncher.ActivityAction, withPackage = false) {
  const data = withPackage ? packageUri() : undefined;
  try {
    await IntentLauncher.startActivityAsync(action, data ? { data } : undefined);
  } catch {
    // Some phone makers remove or rename settings screens. App info always exists.
    await openAppDetails();
  }
}

async function requestNotifications(): Promise<void> {
  if (Platform.OS !== 'android' || Number(Platform.Version) < 33) return;
  const result = await PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS);
  // After "Don't allow" twice, Android stops showing the prompt. Send them to app settings instead.
  if (result === PermissionsAndroid.RESULTS.NEVER_ASK_AGAIN) await openAppDetails();
}

/** Asks for the permission, or opens the Android settings screen where it is turned on. */
export async function requestPermission(id: PermissionId): Promise<void> {
  if (Platform.OS !== 'android') return;
  switch (id) {
    case 'accessibility':
      return openSettings(ActivityAction.ACCESSIBILITY_SETTINGS);
    case 'overlay':
      return openSettings(ActivityAction.MANAGE_OVERLAY_PERMISSION, true);
    case 'usage':
      return openSettings(ActivityAction.USAGE_ACCESS_SETTINGS);
    case 'battery':
      // The list screen needs no special permission; the direct request dialog is restricted on Google Play.
      return openSettings(ActivityAction.IGNORE_BATTERY_OPTIMIZATION_SETTINGS);
    case 'autostart':
      // There is no standard Android screen for autostart; it lives under App info on these brands.
      return openAppDetails();
    case 'notifications':
      return requestNotifications();
  }
}

export async function checkPermission(id: PermissionId): Promise<PermissionStatus> {
  if (Platform.OS !== 'android') return 'unknown';
  if (id === 'notifications') {
    if (Number(Platform.Version) < 33) return 'granted';
    const granted = await PermissionsAndroid.check(PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS);
    return granted ? 'granted' : 'denied';
  }
  // TODO(feature/reels-detection): read these from the native module.
  return 'unknown';
}
