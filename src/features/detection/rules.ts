import type { TrackedAppId } from '@/features/apps/catalog';

/**
 * How each app's short-video screen is recognised: Android view ID names
 * (without the `package:id/` prefix) that exist only on that screen or its
 * swipeable pager. `*` means the whole app is a feed. `label:X` matches a view
 * whose accessibility label is exactly X, for apps that hide their view IDs.
 *
 * These change when apps update. The IDs below are starting points and
 * must be confirmed on a real phone with the Detection lab (Today → Detection
 * lab in development builds). Apps with an empty list are watched but nothing
 * is counted until their IDs are filled in.
 *
 * Later these should be fetched remotely so fixes don't need an app release.
 */
export const detectionRules: Record<TrackedAppId, string[]> = {
  instagram: ['clips_viewer_view_pager', 'clips_viewer_container'],
  youtube: ['reel_recycler', 'reel_player_page_container', 'reel_watch_player'],
  // Facebook hides its view IDs, so its full-screen reel player is matched by its label.
  facebook: ['label:Reel'],
  snapchat: [],
  moj: ['*'],
};
