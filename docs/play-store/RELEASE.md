# Releasing LessScroll on Google Play (internal testing)

Internal testing installs LessScroll through the Play Store, so apps like Google Pay treat it as a trusted install. It's available immediately after setup; no production launch is needed.

## One-time setup (you)

1. **Create a Google Play Developer account** at <https://play.google.com/console/signup> with your personal Google account. Choose a *personal* account; it costs a one-time US$25 and Google verifies your identity (can take a day or two).
2. **Create the app** in Play Console: name `LessScroll: Reels Limiter`, App, Free.
3. **Fill in App content** (Policy → App content) using [policy-answers.md](policy-answers.md): privacy policy, ads, app access, content rating, target audience, data safety.
4. **Store listing** (Grow → Store presence → Main store listing) from [listing.md](listing.md), with the images in `graphics/`.

## First upload (manual, one time)

Google only lets tools upload to an app after its first build has been uploaded by hand.

1. Build the Play bundle (already started for you; to rebuild):

   ```bash
   npx eas-cli@latest build -p android --profile production
   ```

2. Download the `.aab` from the EAS build page.
3. Play Console → Test and release → Testing → **Internal testing** → Create new release → upload the `.aab`.
   - When asked about app signing, accept **Play App Signing** (Google holds the app signing key; EAS's key becomes the upload key).
4. Add yourself as a tester: Internal testing → Testers → create an email list with your Gmail.
5. Roll out the release, then open the **opt-in link** on your phone, accept, and install LessScroll from the Play Store.
6. Uninstall any LessScroll APK installed earlier first; Play can't update an app signed with a different key.
7. Complete the **Accessibility API declaration** (Policy → App content) with the video described in [policy-answers.md](policy-answers.md). Play shows this once a build using an AccessibilityService is uploaded.

## Every update after that (automatic)

1. In Play Console → Setup → API access, create a **service account** with "Release to testing tracks" permission and download its JSON key.
2. Save it as `secrets/play-service-account.json` in this repo (the folder is git-ignored; never commit it).
3. Then:

   ```bash
   npx eas-cli@latest build -p android --profile production --auto-submit
   ```

   EAS builds, bumps the version code, and uploads to the internal track as a draft (`eas.json` → `submit.production`). Remove `"releaseStatus": "draft"` once the app has had its first release rolled out, so later uploads go live to testers automatically.

## "Update available" banner

The app uses Google Play's In-App Updates API (`modules/app-updates`). When Play has a newer version code than the one installed, a banner appears on top of the tab bar: **Update** downloads in the background, then **Restart** installs it. If an update has been out for 14+ days, Google's full-screen update screen is used instead.

- It only works for copies installed **from Google Play** (internal testing counts). Sideloaded APKs and dev builds never show it.
- To test: install from the internal-testing link, then upload a build with a higher version code (`--profile production` bumps it). Open the Play Store app once so it notices the update, then reopen LessScroll.
- Play can take a few hours to offer a new version to everyone. Nothing to configure: publishing a new release is enough.

## Before production

New personal developer accounts must run a **closed test with at least 12 testers for 14 days** before Google allows a production release. Internal testing has no such wait.
