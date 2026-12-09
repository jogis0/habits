# Habits

A minimalist, dark-mode habit tracker for Android, built with Expo (SDK 58) and expo-router.

## Features

- **Two habit types**
  - *Specific days*: due on chosen weekdays (e.g. Mon/Wed/Fri).
  - *X times per week/month*: flexible, with a target count.
- **Today list**
  - Shows habits due today plus flexible habits still open this week/month.
  - Tap the circle to complete a habit (with an animation, a chime and haptics).
  - Swipe left or long-press to skip.
- **Urgency**
  - After a skip or miss, the habit's next occurrence shows a flickering 🔥 and a pulsing red border.
  - Flexible habits are also flagged as at risk when they need every remaining day of the period.
- **Streak rules**
  - A day that ends without a check-off counts as skipped.
  - One skip keeps the streak but doesn't add to it.
  - Two skips in a row reset it to 0.
  - For weekly/monthly habits, the same rule applies per period.
  - The first partial week/month is prorated.
- **Habit overview**
  - Current and best streak, 30-day and all-time completion rate, and total completions.
  - A month calendar where you can tap a past day to fix a forgotten check-off.
  - A 12-week chart.
- Per-habit emoji and color, and an optional daily reminder notification.
- Edit, archive, or delete habits; sound and haptics toggles in Settings.

Data is stored on the device (AsyncStorage). Missed days are derived from the dates, not stored, so the app needs no background job.

## Run it

```bash
npm install
npx expo start        # scan the QR code with Expo Go on your phone
npx expo start --web  # quick preview in a browser (no haptics/notifications)
```

## Build an installable APK

```bash
npx eas-cli@latest login
npx eas-cli@latest build -p android --profile preview
```

When the build finishes, open the link it prints on your phone and install the APK.

## Develop

```bash
npm test              # unit tests for the habit/streak logic
npm run typecheck
npm run lint
node scripts/gen-chime.js   # regenerate assets/sounds/complete.wav
```

Code layout:

- `src/lib/habit-logic.ts`: all the rules (occurrences, streaks, urgency, today list). Pure functions, covered by `src/lib/__tests__`.
- `src/lib/store.ts`: zustand store, persisted to AsyncStorage.
- `src/lib/reminders.ts`, `src/lib/feedback.ts`: notifications, sound and haptics.
- `src/app/`: screens. `(tabs)` holds Today, Habits and Settings; `habit/[id]` is the overview; `habit/edit` is the create/edit form.
