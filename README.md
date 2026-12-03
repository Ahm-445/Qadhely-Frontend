# Qadhely — the app

A shared shopping list for a group: everyone adds items, anyone can mark one found,
and the Group Creator and admins manage the group. Built with Expo SDK 58,
React Native, and expo-router; the backend is the repo next to this one
(`Qadhely_Backend`).

## Requirements

- Node.js and npm
- The backend running, and a development build of the app on the phone
  (Expo Go cannot receive a deep link or a push notification, so it is not enough)

## Run it

**1. Start the backend** — from `Qadhely_Backend`:

```bash
scripts/cold_and_dark.sh            # macOS
scripts\cold_and_dark.cmd           # Windows
```

It starts the backend, a tunnel, and the Telegram bot, and prints the address it
gives the app. `--no-bot` leaves the bot alone and `--backend-only` starts the
backend alone (`-NoBot` / `-BackendOnly` on Windows). `scripts/shutdown.sh` stops
what it started.

**2. Start the app** — from this repo:

```bash
npx expo start --dev-client
```

Do not use `--tunnel`: the app then falls back to `10.0.2.2` or `localhost`, which a
phone cannot reach.

## The address the app calls

`config/api.ts` picks it in this order:

1. `EXPO_PUBLIC_API_URL` in `.env`, if set — one address for every device
2. the computer the app was loaded from, which Expo reports (only the port changes)
3. `10.0.2.2` on the Android emulator, `localhost` elsewhere

```bash
cp .env.example .env
```

`EXPO_PUBLIC_` values are inlined when the app is bundled, so a change needs a
full reload (shake, then Reload), not a re-render. They are also plain text in the
app: never put a secret there.

## Sharing a group with a link (US 06)

A Group Creator or an admin generates the link from the app: long-press the group on
Home and pick "Share invite", or use "By invite link" on the group's members screen.
The link carries the server's address, so the person it is sent to can open it without
the app installed:

```
https://<the backend's address>/api/groups/join/<48 hex>
```

What each side does:

| the person | sees |
|---|---|
| opens the link in a browser | a page that says only that a shopping list invited them, with "Open in Qadhely" |
| taps that button | the app opens at `/join/<token>` and joins the group |
| is not signed in yet | "Sign in to join", then back to the join screen after signing in |
| is in the group already | "You are already a member", with "Open the list" |

The page is public, because the person it is sent to has no session here, and it
never joins anyone by itself. It says nothing about the group — not its name, not its
size — because whoever holds the link can read it and a chat app previews it. The app
shows the group's name after the join.

`INVITE_LINK_DEV` and `INVITE_LINK_PROD` in the backend's `src/.env` hold the
address the link starts with, picked by `NODE_ENV`. The backend's scripts write the
tunnel's address into both `.env` files, so the link and the app agree.

## Other settings

- `EXPO_PUBLIC_TELEGRAM_BOT_USERNAME` in `.env` shows "Add from Telegram" on the
  Add items tab. Leave it empty to hide that shortcut.
- Push notifications need a one-time setup, in [PUSH_SETUP.md](PUSH_SETUP.md).

## Checks

```bash
npx tsc --noEmit
npx expo lint
```

`tsc` is clean. `expo lint` currently reports 10 errors in three files that
predate this work (`AddMembersModal.tsx`, `LoginToReg.tsx`, `OTPScreen.tsx`), so it
is not clean yet.

```bash
node scripts/check-public-screens.mjs
node scripts/check-notification-href.mjs
```

The first one checks that every screen which sends a signed-out person to Login by
itself is listed in `PUBLIC_SCREENS` in `components/SessionGuard.tsx`. Without it,
`SessionGuard` replaces that screen with its own Login: two Logins stack, and an invite
is lost. That bug shipped once and no test caught it.

## Expo documentation

Expo ships breaking changes every SDK release, so read the matching versioned docs
rather than answering from memory: [docs.expo.dev](https://docs.expo.dev/versions/latest/)
and the [file-based routing](https://docs.expo.dev/router/introduction) guide.
