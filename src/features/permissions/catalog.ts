import * as Device from 'expo-device';

import type { IconName } from '@/components/ui';
import type { ColorToken } from '@/theme';

export type PermissionId =
  | 'accessibility'
  | 'overlay'
  | 'usage'
  | 'notifications'
  | 'battery'
  | 'autostart';

export type PermissionInfo = {
  id: PermissionId;
  name: string;
  why: string;
  required: boolean;
  icon: IconName;
  tint: ColorToken;
  tintSoft: ColorToken;
  /** Shown as the row's tag when it is not required. */
  tag?: string;
};

/** Phone brands that kill background apps unless "Autostart" is allowed. */
const AUTOSTART_BRANDS = ['xiaomi', 'redmi', 'poco', 'oppo', 'vivo', 'realme', 'oneplus', 'iqoo'];

export function needsAutostart(): boolean {
  const maker = `${Device.manufacturer ?? ''} ${Device.brand ?? ''}`.toLowerCase();
  return AUTOSTART_BRANDS.some((b) => maker.includes(b));
}

function brandLabel(): string {
  const raw = Device.brand ?? Device.manufacturer ?? '';
  return raw ? `${raw.charAt(0).toUpperCase()}${raw.slice(1)} only` : 'Your phone only';
}

/** Every Android permission LessScroll asks for, in the order they appear on screen. */
export function getPermissionCatalog(): PermissionInfo[] {
  const list: PermissionInfo[] = [
    {
      id: 'accessibility',
      name: 'Accessibility',
      why: 'Spots the Reels and Shorts screens and counts swipes',
      required: true,
      icon: 'accessibility',
      tint: 'ember',
      tintSoft: 'emberSoft',
    },
    {
      id: 'overlay',
      name: 'Display over other apps',
      why: 'Shows the reel counter and pause card on top of Instagram',
      required: true,
      icon: 'layers',
      tint: 'lilac',
      tintSoft: 'lilacSoft',
    },
    {
      id: 'usage',
      name: 'Usage access',
      why: 'Measures time in each app for your Insights',
      required: true,
      icon: 'insights',
      tint: 'mintText',
      tintSoft: 'mintSoft',
    },
    {
      id: 'notifications',
      name: 'Notifications',
      why: 'Heads-ups, evening check-in, and a warning if protection stops',
      required: false,
      icon: 'bell',
      tint: 'butter',
      tintSoft: 'butterSoft',
      tag: 'Recommended',
    },
    {
      id: 'battery',
      name: 'No battery restrictions',
      why: 'Stops battery saver from switching LessScroll off',
      required: false,
      icon: 'battery',
      tint: 'sky',
      tintSoft: 'skySoft',
      tag: 'Recommended',
    },
  ];

  if (needsAutostart()) {
    list.push({
      id: 'autostart',
      name: 'Autostart',
      why: 'Restarts protection after your phone reboots',
      required: false,
      icon: 'power',
      tint: 'rose',
      tintSoft: 'roseSoft',
      tag: brandLabel(),
    });
  }

  return list;
}
