# Android push notifications: setup

Remote push does not work in Expo Go on Android, so the app runs in a development build.
The backend sends through Expo's push service, which delivers through Firebase (FCM V1).
The app does not use the Firebase SDK.

## One-time setup (needs accounts)

1. Create a shared Expo account or organization, then log in: `npx eas-cli@latest login`
2. Create the EAS project: `npx eas-cli@latest init`. It writes `extra.eas.projectId` to
   `app.json`; commit it. Without it the app never gets a push token.
3. In the Firebase console, add an Android app with the package `com.cacheandcarry.qadhely`.
   Put the downloaded `google-services.json` next to `app.json` and commit it (it is not a secret).
4. Firebase console > Project settings > Service accounts > Generate new private key.
   **This file is a secret: never commit or share it.** Keep it outside the repo.
5. Upload it to EAS: `npx eas-cli@latest credentials` > Android > Google Service Account >
   Push Notifications (FCM V1) > upload a new key. Or use the project's credentials page on expo.dev.

## Build and run

1. `npx eas-cli@latest build --platform android --profile development`
2. Install the APK on each Android phone.
3. `npx expo start`, then open the project from the installed app. The phone and the computer
   have to be on the same network, as before.

Rebuild only when native code or `app.json` native settings change. The build fails until
`google-services.json` exists. To use Expo Go meanwhile (no push), press `s` after `npx expo start`.

## Check that it works

1. Log in on the phone and allow notifications.
2. The user's `pushTokens` in MongoDB contains an `ExponentPushToken[...]`.
3. Send a test to that token with https://expo.dev/notifications
4. From a second account: add an item (US 18), mark an item not found (US 17), and mark the last
   item found (US 21).

No token? The Metro console explains why on a line starting with `Push notifications:`.
A token but no notification? About 15 minutes after sending, the backend logs
`Expo push receipt error`: `InvalidCredentials` or `MismatchSenderId` mean the FCM key or
`google-services.json` is wrong.
