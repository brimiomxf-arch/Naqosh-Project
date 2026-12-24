# نقوش Native

React Native / Expo app for Android and iOS. The native screens are in `src/app`; the website in the parent folder remains a separate project.

## Run locally

1. Install Node.js and Android Studio (Android SDK + an emulator or USB debugging device).
2. Copy `.env.example` to `.env.local` and set the Supabase project URL and **publishable** key.
3. From this folder run `npm install`, then `npx expo run:android` (or `npx expo run:ios` on macOS).

This project uses native audio recording and secure storage, so use a development build instead of Expo Go.

## Android APK with EAS

Sign in to an Expo account once with `npx eas-cli@latest login`, then run:

```sh
npx eas-cli@latest build --platform android --profile preview
```

The `preview` profile produces an installable APK. The `production` profile builds an Android App Bundle for store distribution.

## AI provider key

Open Settings → AI provider key, paste the key you obtained directly from your AI provider, and save it. It is stored in Android Keystore/iOS Keychain and is excluded from the app backup and Supabase sync. Treat it like a password. The field only stores the key; an AI provider integration must be configured before AI requests use it.

## App updates

Release builds check the matching EAS Update channel on launch; users can also check manually in Settings. Publish JavaScript and asset-only changes with:

```sh
npx eas-cli@latest update --channel preview --message "Describe the update"
```

The production channel can be updated with `--channel production`. Updates can only change JavaScript and compatible assets; changes to native permissions, libraries, or native code require a new APK/AAB build and installation. This OTA setup is included in new builds, so devices using an older APK need to install the updated APK once before receiving later OTA updates.

## Supabase setup

In Supabase Dashboard → SQL Editor, run the SQL in `../supabase/schema.sql`. It creates the user-private JSON backup table, private audio bucket, and per-user storage policies used for voice note sync. Set the project's email confirmation option as desired in Supabase Authentication settings.

The app works offline using device storage. Signing into an account enables cloud sync. Never put a Supabase secret/service-role key in this app.
