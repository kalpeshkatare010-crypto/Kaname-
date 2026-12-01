# Kaname 要

**Learn Japanese kana by hand.** Kaname (要, "the essential foundation") is a Duolingo-style app for hiragana, katakana and first words, with a soft modern Japanese design: cream paper, rounded pastel cards and a little blob mascot.

- **Get the Android app:** [download Kaname.apk](https://github.com/kalpeshkatare010-crypto/Kaname-/releases/latest/download/Kaname.apk)
- **Use it on the web:** https://kalpeshkatare010-crypto.github.io/Kaname-/

## Features

- 13 lessons: all hiragana, all katakana, first words, lab words and katakana loanwords
- Three question types: read the kana, pick the kana, type the sound
- Teaches every new letter first: how to say it, a memory hint and audio, then quizzes you on it
- XP, a daily goal (a red sun that fills up), day streaks, and Kana-chan: an animated blob mascot that follows your finger, jumps when you are right, droops when you are wrong and dances when you finish
- Smooth animations throughout, plus sakura petals when you finish a lesson
- Light and dark themes (or follow your phone)
- Spaced review: mistakes come back sooner, known kana come back later
- Kana chart: tap any character to hear it
- Female Japanese pronunciation for every kana and word (phone's native voice on Android)
- Koto, taiko and wood-block sound effects made with Web Audio, plus vibration on Android
- Works offline; fonts are bundled

## How it's built

| Part | Tech |
|---|---|
| App | Vanilla JavaScript + Vite |
| Android | Capacitor 8 (text-to-speech, haptics, back button) |
| Builds | GitHub Actions: `android.yml` makes the APK and a Release, `website.yml` deploys GitHub Pages |

```
index.html        app markup
src/main.js       lessons, reviews, streaks, chart, settings
src/data.js       kana tables and word lists (add lessons here)
src/speech.js     female Japanese voice (native TTS on Android, speechSynthesis on web)
src/sound.js      synthesised sound effects
src/style.css     the design (light + dark themes)
src/fonts/        subset Japanese fonts (regenerate with `npm run fonts`)
assets/           app icon + splash (Android icons are generated in CI)
signing/          fixed debug signing key, so each new APK installs over the old one
```

## Run it locally

```bash
npm install
npm run dev
```

After adding Japanese text in `src/data.js`, run `npm run fonts` so the new characters are included in the bundled fonts.

## Notes

- The keystore in `signing/` is a **debug** key so updates install smoothly on your own phone. Before publishing on the Play Store, create a private release key and keep it out of the repo.
- If pronunciation sounds male or silent on Android, open **Settings → Voice → Open** in the app, install Google's Japanese voice data and pick a female voice.
