# LessScroll

An Android-first Expo app that limits Instagram Reels, YouTube Shorts and other short-video feeds without blocking messaging, and turns the time saved into reading and other small habits. iOS will follow from the same codebase.

## Run it

```bash
npm install
npx expo start        # press "a" to open on an Android device or emulator
```

The current screens run in Expo Go. Reels detection will need a native Android module, so once that lands the app needs a development build (`npx expo run:android` or `eas build --profile development`).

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
- `assets/`: app icon and splash images (still the Expo defaults).

## Branches

- `main`: always runs.
- Each feature is built on its own branch (for example `feature/onboarding`) and merged when it works.
