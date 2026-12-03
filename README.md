# LessScroll

An Android-first Expo app that limits Instagram Reels, YouTube Shorts and other short-video feeds without blocking messaging, and turns the time saved into reading and other small habits. iOS will follow from the same codebase.

## Run it

```bash
npm install
npx expo start        # press "a" to open on an Android device or emulator
```

Screens run in Expo Go, but reel counting needs the native module in `modules/reel-guard`, which only runs in a development build.

## Development build (EAS)

```bash
npx eas-cli@latest login                                   # once
npx eas-cli@latest build -p android --profile development  # builds in the cloud, gives an APK link
```

Install the APK on your phone, then run `npx expo start` and open the project from the LessScroll app (not Expo Go). Rebuild only when native code or `app.json` changes; JavaScript changes reload live.

## Reel detection

- `modules/reel-guard/`: a local Expo module (Kotlin). An Accessibility service recognises short-video screens by Android view IDs, counts one reel per swipe, tracks time, and shows a small "Reel 12 of 15" counter on top of the app. Counts are kept on the device per day.
- `src/features/detection/rules.ts`: which view IDs mean "short-video screen" for each app. Apps change these, so confirm them on a real phone: Today, then Detection lab (development builds only), turn on "Capture view IDs", open Reels or Shorts, come back, and read or share the IDs.
- The counter uses an accessibility overlay window, so the app does not ask for "Display over other apps".

## Pause card, unlocks and reading

- When today's allowance is used up, the native service opens `lessscroll://pause?package=…` (`src/app/pause.tsx`). Pressing Back or reopening the feed brings the pause card back.
- "Back to Instagram" reopens the app and steps out of its Reels screen with one Back press. That's the only action LessScroll ever takes in another app, and only after the person taps the button.
- Extra unlocks (`src/app/unlock.tsx`, rules in `src/features/pause/policy.ts`) add 5 reels or minutes. Each one waits longer (20s, 40s, 60s), and from the second one the person gives a reason. Default is 3 a day (`extraUnlocksPerDay` in settings).
- Reading (`src/app/read.tsx`): the person adds the book they're reading, then logs pages turned in a timed session. Today and the pause card show the book.

## Insights, swaps, rules

- The native counter keeps 60 days of history (reels, minutes, pauses, unlocks, reels per hour). `useHistory()` in `src/features/detection/useHistory.ts` reads it.
- Insights: this week against last week, a tappable bar chart with the budget line, pages read, how often the pause card worked, evening mood, and the busiest hour.
- Instead: two-minute swaps (`src/features/swaps/catalog.ts`) with guided steps and a timer. Finished swaps are counted.
- Rules: budget (lowering is instant, raising waits 24 hours), apps, quiet hours (bedtime 11 pm–7 am, mornings 5–9 am, enforced natively), heads-up near the limit, unlocks per day, strict mode (7 days, no unlocks or increases), evening check-in, and a link to Protection.
- Evening check-in (`src/app/reflect.tsx`): a daily local notification at 9:30 pm opens it. Needs notification permission.

## Checks

```bash
npm run typecheck
npm run lint
npx expo-doctor
```

## Project layout

- `src/app/`: screens and navigation (Expo Router). Every file here is a route.
- `src/theme/`: colours, fonts, type styles, spacing and radii from the design style guide.
- `src/components/ui/`: shared building blocks (`Text`, `Button`, `Card`, `Chip`, `Switch`, `ProgressRing`, `Icon`, `Screen`). Use these instead of raw React Native components so screens match the design. In development, Today has an "Open UI gallery" button that shows them all.
- `src/features/`: feature logic, grouped by area (`settings`, `permissions`, `onboarding`, `apps`).
- `src/lib/`: small platform helpers such as on-device storage.
- `assets/`: app icon and splash images (still the Expo defaults).

## Onboarding and settings

New installs go through `src/app/onboarding/` (Welcome, Goals, Budget, Permissions). Settings are saved on the device with `expo-sqlite`'s key-value store through a small Zustand store (`src/features/settings/store.ts`). In development, Today has a "Restart onboarding" button.

In the development build, Accessibility, Usage access, battery and notifications are checked for real. Autostart has no Android API, so it counts as done once the person has opened its settings screen. In Expo Go, where the native module is missing, the same "opened counts as done" fallback applies to all of them.

## Branches

- `main`: always runs.
- Each feature is built on its own branch (for example `feature/onboarding`) and merged when it works.
