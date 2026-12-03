# Contributing to LessScroll

Thanks for helping people scroll less. Bug reports, ideas and pull requests are all welcome.

## Reporting a detection problem

Instagram and YouTube change their screens often, which can break Reels or Shorts detection. When that happens:

1. Note your phone model, Android version and the app version (for example Instagram 3xx.x).
2. In a development build, open **Today → Detection lab**, turn on **Capture view IDs**, open the Reels or Shorts screen, come back and tap **Share these IDs**.
3. Open an issue with that information. The IDs are screen element names only, never your content.

## Making a change

1. Fork the repo and create a branch from `main`, for example `feature/your-idea` or `fix/shorts-detection`.
2. Set up the project with the [developer guide](docs/DEVELOPMENT.md).
3. Keep changes focused, and match the existing style and design tokens in `src/theme`.
4. Before opening a pull request, run:

   ```bash
   npm run typecheck
   npm run lint
   npx expo-doctor
   ```

5. Describe what changed and how you tested it, ideally on a real Android phone.

## Principles

- Block the feed, never the person's messages.
- Keep the way out the biggest button, and never shame people.
- Nothing leaves the phone.
