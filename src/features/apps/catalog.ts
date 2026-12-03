/** Short-video apps LessScroll can count. Package names are used by detection later. */
export const trackedAppCatalog = [
  {
    id: 'instagram',
    shortName: 'Instagram',
    feedName: 'Reels',
    name: 'Instagram Reels',
    initials: 'IG',
    tint: '#C2577F',
    note: 'Reels tab and reels in the feed',
    androidPackage: 'com.instagram.android',
    defaultOn: true,
  },
  {
    id: 'youtube',
    shortName: 'YouTube',
    feedName: 'Shorts',
    name: 'YouTube Shorts',
    initials: 'YT',
    tint: '#C9483F',
    note: 'Shorts shelf and player',
    androidPackage: 'com.google.android.youtube',
    defaultOn: true,
  },
  {
    id: 'facebook',
    shortName: 'Facebook',
    feedName: 'Reels',
    name: 'Facebook Reels',
    initials: 'FB',
    tint: '#4A68C9',
    note: 'Reels and Watch feed',
    androidPackage: 'com.facebook.katana',
    defaultOn: true,
  },
  {
    id: 'snapchat',
    shortName: 'Snapchat',
    feedName: 'Spotlight',
    name: 'Snapchat Spotlight',
    initials: 'SC',
    tint: '#8C7D1F',
    note: 'Spotlight tab',
    androidPackage: 'com.snapchat.android',
    defaultOn: false,
  },
  {
    id: 'moj',
    shortName: 'Moj',
    feedName: 'feed',
    name: 'Moj',
    initials: 'MJ',
    tint: '#7A54C9',
    note: 'Whole feed',
    androidPackage: 'in.mohalla.video',
    defaultOn: false,
  },
] as const;

export type TrackedAppId = (typeof trackedAppCatalog)[number]['id'];
export type TrackedApp = (typeof trackedAppCatalog)[number];

export function appByPackage(packageName: string | undefined): TrackedApp | undefined {
  return trackedAppCatalog.find((a) => a.androidPackage === packageName);
}
