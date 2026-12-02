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
