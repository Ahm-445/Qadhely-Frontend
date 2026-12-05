# Restyling Qadhely

Notes for restyling the app for the presentation and the video. If you hand this to an AI, give it
the whole file: the rules below keep a new look from breaking what already works.

## The goal

Change how the app **looks**, not how it **behaves**. Every screen, button and dialog should do exactly
what it does today; only colours, spacing, shapes, fonts and icons change.

## Where the look lives

Start here. Most of the restyle should happen in these files alone.

| File | What it holds |
| --- | --- |
| `hooks/useTheme.tsx` | All colours and gradients, for light and dark mode (`lightColors`, `darkColors`) |
| `assets/styles/groups.styles.ts` | Group screens, lists, members, item cards, the bottom sheets and **every dialog** (`dialog…` styles) |
| `assets/styles/home.styles.ts` | Home screen and its group cards |
| `assets/styles/auth.styles.ts` | Login and Register |
| `assets/styles/settings.styles.ts` | Options / settings |
| `assets/styles/title.styles.ts` | Shared titles |
| `assets/images/` | App icon, splash screen and favicon (a change here needs a new build to show) |

Change a colour in `useTheme.tsx` and it changes everywhere it is used. Change a style in a
`*.styles.ts` file and every screen using it follows, including the dialogs.

## Do not change

These are logic, not looks. The backend, the tests and the role rules depend on them.

- `hooks/useGroups.tsx`, `hooks/useSavedLists.tsx`, `hooks/useAuth.tsx`: the requests to the server
- `hooks/useGroup.tsx`, `hooks/useLiveGroupRole.ts`, `utils/memberRoles.ts`: who may do what, and keeping
  the role up to date while a group is open
- `services/`, `config/`, `utils/`: server address, sessions, catalog, push notifications, quantities
- `src/app/_layout.tsx` and `src/app/group/(tabs)/_layout.tsx`: navigation, which tabs a role sees
- `app.json`, `app.config.js`, `eas.json`: the package name, the build profiles and the server address
  of the preview APK
- Any `onPress`, `onLongPress`, `disabled`, `if (...)` or `return <Redirect ...>` in a screen: those decide
  what happens, not how it looks

Text on screen can be reworded, but keep its meaning.

## Keep these fixes

They were added on purpose; a restyle should not undo them.

- **Login, Register and Group actions scroll** (`ScrollView` and `KeyboardAvoidingView`), so nothing is cut
  off on a short phone, with large text or with the keyboard open.
- **The phone field has `minWidth: 0`** (`auth.styles.ts`, `input`), so it shrinks on narrow screens and the
  button beside it stays on screen.
- **The app uses its own dialog, not the system one.** Use `showDialog(...)` from `components/AppDialog.tsx`,
  never `Alert.alert`, which looks different on every phone and does nothing in the browser.
- **Role changes are a long press** on the Members screen (`components/MemberRoleDialog.tsx`); there are no
  buttons on the rows, so the member's name has room.
- **Screens stay clear of the status bar, the notch and the navigation bar** (`SafeAreaView`,
  `useSafeAreaInsets`). Keep them when changing a screen's layout.

## Check before merging

Run these in `Qadhely_Frontend`; all must pass.

```powershell
npx tsc --noEmit
```

```powershell
npx expo lint
```

```powershell
node scripts/check-demote-admin.mjs
```

`expo lint` already reports errors in `OTPScreen.tsx`, `AddMembersModal.tsx` and `LoginToReg.tsx` from
before; the restyle should add none.

Then look at it on a phone (or in the browser at a small size, e.g. 360 × 640):

- Login and Register with the keyboard open: Register still reachable
- A group as the creator, an admin and a member: the right tabs and buttons for each
- A dialog (remove an item), the long press on a member, and Group actions scrolled to the bottom
- Light and dark mode

## Working on it

- **Use a branch** (e.g. `restyle`), so `main` stays the working version until the restyle is checked.
- **Commit in small steps** (theme, then Home, then the group screens…), so one bad change is easy to undo.
- When it is merged to `main`, **build the APK for the doctor again**, before 13 December:

```powershell
npx eas-cli@latest build --profile preview --platform android
```

  The build takes about 20 minutes. It uses the staging backend
  (`https://qadhely-backend-staging.onrender.com`), set in `eas.json`.
