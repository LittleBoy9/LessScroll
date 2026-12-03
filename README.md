<p align="center">
  <img src="docs/images/banner.png" alt="LessScroll: an open-source Android app that blocks Instagram Reels and YouTube Shorts but keeps your chats working" width="100%">
</p>

<h1 align="center">LessScroll</h1>

<p align="center">
  <strong>Block Instagram Reels and YouTube Shorts on Android, without losing your DMs.</strong><br>
  A reel budget, a calm pause card, and a nudge towards the book you meant to read.
</p>

<p align="center">
  <img alt="Platform: Android" src="https://img.shields.io/badge/platform-Android-3DDC84?logo=android&logoColor=white">
  <img alt="Expo SDK 58" src="https://img.shields.io/badge/Expo-SDK%2058-000020?logo=expo&logoColor=white">
  <img alt="React Native" src="https://img.shields.io/badge/React%20Native-0.88-61DAFB?logo=react&logoColor=black">
  <img alt="TypeScript" src="https://img.shields.io/badge/TypeScript-strict-3178C6?logo=typescript&logoColor=white">
  <img alt="Kotlin" src="https://img.shields.io/badge/native-Kotlin-7F52FF?logo=kotlin&logoColor=white">
  <a href="LICENSE"><img alt="License: MIT" src="https://img.shields.io/badge/license-MIT-blue"></a>
  <img alt="Status: early development" src="https://img.shields.io/badge/status-early%20development-orange">
</p>

---

**LessScroll** is a free, open-source Android app that helps you **stop doomscrolling short videos**. It counts the reels you watch in **Instagram Reels, YouTube Shorts, Facebook Reels, Snapchat Spotlight and Moj**, and when you reach your daily limit it pauses the feed and nothing else. Messages, Stories, posting and search keep working. Then, instead of leaving a gap, it offers something better to do: read three pages of your book, stretch for two minutes, or text someone you miss.

Most app blockers lock the whole app, so people switch them off the first time they need to reply to a message. LessScroll only blocks the endless feed.

## Contents

- [Screenshots](#screenshots)
- [Features](#features)
- [How it works](#how-it-works)
- [Why it's built this way](#why-its-built-this-way)
- [How it compares](#how-it-compares)
- [Privacy](#privacy)
- [FAQ](#faq)
- [Get started](#get-started)
- [Tech stack](#tech-stack)
- [Roadmap](#roadmap)
- [Contributing](#contributing)

## Screenshots

<table>
  <tr>
    <td align="center"><img src="docs/images/welcome.png" width="220" alt="LessScroll welcome screen: Keep the chats, lose the endless reels"><br><sub>Welcome</sub></td>
    <td align="center"><img src="docs/images/today.png" width="220" alt="Today screen showing reels left in the daily budget and the book being read"><br><sub>Today: reels left</sub></td>
    <td align="center"><img src="docs/images/pause.png" width="220" alt="Pause card shown when the reel limit is reached, with Back to Instagram and read 3 pages options"><br><sub>Pause card at the limit</sub></td>
    <td align="center"><img src="docs/images/read.png" width="220" alt="Reading session that replaces scrolling, with a page counter and timer"><br><sub>Read instead</sub></td>
  </tr>
  <tr>
    <td align="center"><img src="docs/images/insights.png" width="220" alt="Weekly insights: reels per day against the budget, pages read and mood"><br><sub>Weekly insights</sub></td>
    <td align="center"><img src="docs/images/instead.png" width="220" alt="Two-minute swaps such as stretching, box breathing and texting a friend"><br><sub>Two-minute swaps</sub></td>
    <td align="center"><img src="docs/images/rules.png" width="220" alt="Rules screen with daily reel budget, apps counted and quiet hours"><br><sub>Rules and quiet hours</sub></td>
    <td></td>
  </tr>
</table>

## Features

**Blocks the feed, not the app**
- Detects the **Reels** screen in Instagram and the **Shorts** player in YouTube (plus Facebook Reels, Snapchat Spotlight and Moj).
- DMs, Stories, posting, profiles and search are never blocked.

**A daily reel budget**
- Set a budget in **reels or minutes** (for example 15 reels a day).
- A small **"Reel 12 of 15"** counter sits on top of the feed, so the scroll finally has an end.
- A heads-up near the limit ("3 left"), so the stop is never a surprise.
- Lowering the budget is instant; **raising it waits 24 hours**, so you can't do it on impulse mid-scroll.

**A pause card that respects you**
- At the limit, a calm full-screen card: "That's 15. Nice stop."
- The biggest button is the way out: **Back to Instagram**, outside Reels.
- Need a few more? Extra unlocks wait longer each time (20s, 40s, 60s) and, from the second one, ask why. Default 3 a day.
- **Quiet hours** (bedtime 11 pm–7 am, slow mornings 5–9 am) and a 7-day **strict mode**.

**Something better instead**
- **Read instead:** add the book you're reading; the pause card offers "read 3 pages" and tracks your progress.
- **Two-minute swaps:** stretching, box breathing, a journal line, texting someone, a short walk.
- **Insights:** reels per day against your budget, this week against last week, pages read, how often the pause worked, your busiest hour.
- **Evening check-in:** a 10-second mood check at 9:30 pm, so you can see whether less scrolling makes you feel better.

**Reliable on real phones**
- A protection check for Xiaomi, Redmi, POCO, Oppo, Vivo, Realme and OnePlus phones, which often kill background apps.
- Tells you if protection stops instead of failing silently.

## How it works

```mermaid
flowchart LR
    A[You open Instagram] --> B{Reels or Shorts<br>screen open?}
    B -- No: DMs, Stories, feed --> C[Nothing happens]
    B -- Yes --> D[Counter: Reel 12 of 15]
    D --> E{Budget reached?}
    E -- No --> D
    E -- Yes --> F[Pause card]
    F --> G[Back to Instagram<br>outside Reels]
    F --> H[Read 3 pages<br>or a 2-minute swap]
    F --> I[5 more reels<br>after a growing wait]
```

1. An Android **Accessibility service** notices when a short-video screen is open, using the screen's view IDs only. It never reads text, messages or video content.
2. Each swipe to a new reel is counted against your daily budget. Counts stay on your phone.
3. At the limit (or during quiet hours) LessScroll opens its pause card. If you go back to the feed, the pause card comes back.
4. "Back to Instagram" reopens Instagram and presses Back once to leave Reels. That single Back press, after you tap the button, is the only action LessScroll ever takes inside another app.

## Why it's built this way

The design follows research on habit change and digital self-control tools:

- **A pause before a habit works, and the exit button matters most.** In a peer-reviewed study of the *one sec* app (PNAS, 2023), a short delay made people give up on about a third of attempts to open a target app, and the explicit option to close the app was the most effective part.
- **The same pause stops working over time.** A study of 1,039 real users (CHI 2024) found people push through a fixed friction more often as weeks pass. LessScroll escalates and varies the friction instead.
- **Rules people choose themselves last longer.** Heavy-handed blocking leads people to disable the tool. The budget, unlocks and strict mode are all the user's own choices.
- **What replaces the habit counts.** In a 2025 randomised trial (PNAS Nexus), cutting mobile internet for two weeks improved attention and wellbeing, partly because of how people used the time they got back. Hence reading and swaps on the pause card.

## How it compares

| | Blocks the feed but keeps DMs | Reel budget and counter | Escalating unlocks | Offers something instead | Open source |
|---|:-:|:-:|:-:|:-:|:-:|
| Android Digital Wellbeing | No (whole-app timers) | No | No | No | No |
| YouTube's Shorts time limit | YouTube only | Minutes only | No | No | No |
| Whole-app blockers | No | No | No | No | Mostly no |
| Pause-before-open apps | No | No | Some | No | Mostly no |
| **LessScroll** | **Yes** | **Yes** | **Yes** | **Yes** | **Yes (MIT)** |

## Privacy

- **No account, no server, no ads, no analytics.** Everything is stored on your phone.
- The Accessibility service reads **view IDs only** to recognise short-video screens. It never reads your messages, passwords or what's in a video, and never records or uploads your screen.
- It asks for the minimum: Accessibility (to recognise the feed), Usage access (for Insights), and optionally notifications and battery settings.
- The code is open, so you can check all of the above.

## FAQ

<details>
<summary><strong>How do I block Instagram Reels but still use Instagram DMs on Android?</strong></summary>

Install LessScroll, set a daily reel budget (or zero), and turn on its Accessibility service. It recognises only the Reels screen inside Instagram and pauses it when your budget is used up. Direct messages, Stories, your feed, posting and search keep working.
</details>

<details>
<summary><strong>How do I limit YouTube Shorts without blocking YouTube?</strong></summary>

Turn on YouTube Shorts in LessScroll's app list. It counts each Short you swipe to and pauses the Shorts player at your limit. Regular YouTube videos, search and subscriptions are not affected.
</details>

<details>
<summary><strong>How is this different from Digital Wellbeing or YouTube's Shorts timer?</strong></summary>

Digital Wellbeing limits whole apps, so you lose messages too. YouTube's timer only covers YouTube and is dismissed with one tap. LessScroll counts across Instagram, YouTube, Facebook, Snapchat and Moj with one budget, blocks only the short-video feed, makes extra time cost a growing wait, and offers reading or a quick break instead.
</details>

<details>
<summary><strong>Does LessScroll read my messages or record my screen?</strong></summary>

No. It uses Android's Accessibility service only to check which screen is open, by its view IDs. It does not read text, messages, passwords or video content, does not record the screen, and sends nothing off your phone.
</details>

<details>
<summary><strong>Why does it need the Accessibility permission?</strong></summary>

It's the only way an Android app can tell that the Reels or Shorts screen is open inside another app. LessScroll shows a clear explanation before asking, as Google Play requires.
</details>

<details>
<summary><strong>What happens when I reach my daily reel limit?</strong></summary>

A pause card appears. You can go back to the app outside Reels, read a few pages, do a two-minute swap, or unlock 5 more reels after a short wait. Each extra unlock waits longer, and you can allow 0, 1, 3 or 5 a day.
</details>

<details>
<summary><strong>Does it work on Xiaomi, Redmi, Oppo, Vivo, Realme and OnePlus phones?</strong></summary>

Yes. These phones often stop background apps to save battery, so LessScroll includes a protection check that walks you through battery and autostart settings and tells you if protection stops.
</details>

<details>
<summary><strong>Is LessScroll free? Is there an iPhone version?</strong></summary>

It's free and open source under the MIT licence. It's Android-only for now; an iOS version is planned. Apple doesn't let apps see inside other apps, so it will work differently there.
</details>

<details>
<summary><strong>Which apps does it support?</strong></summary>

Instagram Reels, YouTube Shorts, Facebook Reels, Snapchat Spotlight and Moj. You choose which ones count towards your budget.
</details>

## Get started

LessScroll is in **early development** and not on the Play Store yet. To try it you need a development build:

```bash
git clone https://github.com/LittleBoy9/LessScroll.git
cd LessScroll
npm install
npx eas-cli@latest build -p android --profile development   # cloud build, gives an APK link
npx expo start                                               # then open LessScroll on your phone
```

On Android 13 and newer, after installing the APK go to **Settings → Apps → LessScroll → ⋮ → Allow restricted settings** before turning on Accessibility. Full details are in the [developer guide](docs/DEVELOPMENT.md).

## Tech stack

- **[Expo](https://expo.dev) SDK 58** with **React Native 0.88**, **Expo Router** and **TypeScript**
- A local **Expo module in Kotlin** (`modules/reel-guard`) for the Accessibility service, counter overlay and on-device stats
- **Zustand** with **expo-sqlite** key-value storage for settings
- **expo-notifications** for the evening check-in, **react-native-svg** and **Reanimated** for the UI

```
src/app/            screens (Expo Router)
src/components/ui/  shared UI components
src/features/       settings, detection, pause, reading, swaps, insights logic
src/theme/          colours, fonts and spacing
modules/reel-guard/ native Android module (Kotlin)
```

## Roadmap

- [x] Onboarding, reel budget and permissions
- [x] Native Reels and Shorts detection with an on-screen counter
- [x] Pause card, escalating unlocks, quiet hours and strict mode
- [x] Reading sessions, two-minute swaps, insights and evening check-in
- [ ] Confirm detection on more Instagram and YouTube versions
- [ ] Detection rules updated without an app release
- [ ] Google Play release
- [ ] Hindi and Bengali
- [ ] iOS version

## Contributing

Ideas, bug reports and pull requests are welcome. See [CONTRIBUTING.md](CONTRIBUTING.md). If an app update breaks detection on your phone, the in-app Detection lab (development builds) can capture the screen's view IDs to include in an issue.

If LessScroll helps you scroll less, a ⭐ helps other people find it.

## License

[MIT](LICENSE)
