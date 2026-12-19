# Play Console policy answers

Answers for Play Console → Policy → App content. They match what the code does; if the app changes, update both.

## Privacy policy

`https://github.com/LittleBoy9/LessScroll/blob/main/PRIVACY.md`

## Ads

No, the app does not contain ads.

## Advertising ID

**No**, the app does not use the advertising ID. No dependency declares `com.google.android.gms.permission.AD_ID` (no ads, analytics or Firebase measurement). If one is ever added, this answer must change.

## App access

All functionality is available without special access (no login). Add this note for reviewers:

> No account is needed. To see the core feature: complete onboarding, tap Allow next to Accessibility, read the disclosure and tap "I agree, open settings", then turn on LessScroll under Accessibility → Installed apps. Open Instagram Reels or YouTube Shorts: a "Reel N of 15" counter appears and, at the limit, LessScroll's pause card opens.

## Content rating

Questionnaire category: **Utility, productivity, communication or other**. Answer **No** to every content question (no violence, sexual content, gambling, user-generated content sharing, location sharing, purchases). Expected rating: Everyone / 3+.

## Target audience and content

Age groups: **13–15, 16–17 and 18 and over** (target age 13+). Nothing for under-13s, so the Families policy does not apply. The app is not designed for children.

## News app

No.

## Health apps

Tick only **Stress management, relaxation, mental acuity** (box breathing and the evening mood check-in). Nothing medical.

## Financial features

None.

## Trader status (EU Digital Services Act)

**Not a trader**: a free personal app with no ads, purchases or business behind it. Revisit if the app ever earns money.

## Data safety

LessScroll keeps all data on the device and transmits nothing, so in Google's terms it **collects no data and shares no data**.

| Question | Answer |
|---|---|
| Does your app collect or share any of the required user data types? | **No** |
| Is all of the user data collected by your app encrypted in transit? | Not applicable (no data leaves the device) |
| Do you provide a way for users to request that their data is deleted? | Data stays on the device; uninstalling or clearing app storage deletes it |

Google's definition: data processed only on the device and never sent off it is not "collected".

## Accessibility API declaration

Play Console → App content → **Accessibility API** (appears after you upload a build that uses an AccessibilityService).

- **Is your app an accessibility tool?** No.
- **Core functionality description:**

  > LessScroll limits short-video feeds (Instagram Reels, YouTube Shorts, Facebook Reels, Snapchat Spotlight, Moj) without blocking the rest of those apps, and optionally lets the user put a daily time limit on a whole app they choose. The AccessibilityService is restricted to those apps' packages. It reads view IDs, plus a few fixed labels the apps themselves set for screen readers ("Reel", "Sponsored", "Ad"), to recognise when a short-video screen is open and to skip ads; it counts each swipe to a new video against the user's daily budget, shows a small on-screen counter, and opens LessScroll's pause screen when the budget or the app's time limit is used up. The only action taken in another app is a single Back press to leave the short-video screen, performed only after the user taps "Back to <app>" on the pause screen. The service does not read captions, comments, messages or passwords, does not record the screen, and sends no data off the device. Users see a prominent in-app disclosure and must agree before being sent to Accessibility settings.

- **Submitted:** App functionality (not an accessibility tool); sensitive data collected: No; video uploaded as an unlisted YouTube link (2026-12-18).
- **Video** (required; upload to YouTube as Unlisted and paste the link). Record the phone screen, 1–2 minutes:
  1. Open LessScroll on a fresh install and go through onboarding to the Permissions step.
  2. Tap **Allow** next to Accessibility. Show the full disclosure sheet; scroll slowly so all text is readable.
  3. Tap **Not now**: show that nothing is enabled (decline flow).
  4. Tap **Allow** again, then **I agree, open settings**: Android's Accessibility settings open.
  5. Turn on LessScroll (Installed apps → LessScroll → On) and return to the app.
  6. Open Instagram Reels and swipe a few times: show the "Reel N of M" counter.
  7. Continue to the limit (set a small budget like 5 first) and show the pause card, then tap **Back to Instagram**: Instagram returns outside Reels.

## Usage access

`PACKAGE_USAGE_STATS` is not a restricted permission and needs no declaration. If asked, it measures time in the chosen apps for the user's Insights and detects leaving a short-video app; the data stays on the device.
