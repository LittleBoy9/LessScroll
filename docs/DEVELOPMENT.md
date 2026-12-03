# LessScroll developer guide

How the code is organised and how to work on it. For what LessScroll is, see the [README](../README.md).

## Run it

```bash
npm install
npx expo start        # press "a" to open on an Android device or emulator
```

Screens run in Expo Go, but reel counting needs the native module in `modules/reel-guard`, which only runs in a development build. The web build (`npx expo start --web`) shows the screens with demo data from `modules/reel-guard/index.web.ts`; it's for UI previews only.

## Development build (EAS)

```bash
npx eas-cli@latest login                                   # once
npx eas-cli@latest build -p android --profile development  # builds in the cloud, gives an APK link
```

Install the APK on your phone, then run `npx expo start` and open the project from the LessScroll app (not Expo Go). Rebuild only when native code or `app.json` changes; JavaScript changes reload live.

On Android 13 and newer, apps installed outside the Play Store need **Settings → Apps → LessScroll → ⋮ → Allow restricted settings** before Accessibility can be turned on.

## Checks

```bash
npm run typecheck
npm run lint
npx expo-doctor
```

## Project layout

- `src/app/`: screens and navigation (Expo Router). Every file here is a route.
- `src/theme/`: colours, fonts, type styles, spacing and radii from the design style guide.
- `src/components/ui/`: shared building blocks (`Text`, `Button`, `Card`, `Chip`, `Switch`, `ProgressRing`, `Icon`, `Screen`). Use these instead of raw React Native components so screens match the design. `/ui-gallery` shows them all.
- `src/features/`: feature logic, grouped by area (`settings`, `permissions`, `onboarding`, `apps`, `detection`, `pause`, `reading`, `reflect`, `swaps`, `notifications`).
- `src/lib/`: small platform helpers such as on-device storage.
- `modules/reel-guard/`: the native Android module (Kotlin).

## Onboarding and settings

New installs go through `src/app/onboarding/` (Welcome, Goals, Budget, Permissions). Settings are saved on the device with `expo-sqlite`'s key-value store through a small Zustand store (`src/features/settings/store.ts`). In development builds, Today has a "Restart onboarding" button.

In the development build, Accessibility, Usage access, battery and notifications are checked for real. Autostart has no Android API, so it counts as done once the person has opened its settings screen.

## Reel detection

- `modules/reel-guard/`: a local Expo module (Kotlin). An Accessibility service recognises short-video screens by Android view IDs, counts one reel per swipe, tracks time, and shows a small "Reel 12 of 15" counter on top of the app. Counts are kept on the device per day, with 60 days of history.
- `src/features/detection/rules.ts`: which view IDs mean "short-video screen" for each app. Apps change these, so confirm them on a real phone: Today, then Detection lab (development builds only), turn on "Capture view IDs", open Reels or Shorts, come back, and read or share the IDs.
- The counter uses an accessibility overlay window, so the app does not ask for "Display over other apps".

## Pause card, unlocks and reading

- When today's allowance is used up, or during quiet hours, the native service opens `lessscroll://pause?package=…` (`src/app/pause.tsx`). Pressing Back or reopening the feed brings the pause card back.
- "Back to Instagram" reopens the app and steps out of its Reels screen with one Back press. That's the only action LessScroll ever takes in another app, and only after the person taps the button.
- Extra unlocks (`src/app/unlock.tsx`, rules in `src/features/pause/policy.ts`) add 5 reels or minutes. Each one waits longer (20s, 40s, 60s), and from the second one the person gives a reason. Default is 3 a day.
- Reading (`src/app/read.tsx`): the person adds the book they're reading, then logs pages turned in a timed session.

## Insights, swaps, rules

- Insights: this week against last week, a tappable bar chart with the budget line, pages read, how often the pause card worked, evening mood, and the busiest hour.
- Instead: two-minute swaps (`src/features/swaps/catalog.ts`) with guided steps and a timer.
- Rules: budget (lowering is instant, raising waits 24 hours), apps, quiet hours (bedtime 11 pm–7 am, mornings 5–9 am, enforced natively), heads-up near the limit, unlocks per day, strict mode (7 days), evening check-in, and Protection.
- Evening check-in (`src/app/reflect.tsx`): a daily local notification at 9:30 pm opens it.

## Branches

- `main`: always runs.
- Each feature is built on its own branch (for example `feature/onboarding`) and merged when it works.
