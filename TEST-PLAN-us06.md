# US 06 — Sharing a group with a link: the tests

Four acceptance criteria. Two are by **link** (the ones below) and two are by
**contact**, which already work. The code comments call the two link ones AC-02
(signed in) and AC-04 (signed out).

| # | given | when | then | covered by |
| --- | --- | --- | --- | --- |
| AC-01 | an admin of a group | shares with a **contact**, signed in | added and the group opens | manual, already works |
| AC-02 | an admin of a group | makes a link, shares it with a **signed-in** person, they tap it | added and the app opens the group's list | A, B, C-3 |
| AC-03 | an admin of a group | shares with a **contact**, signed out | sent to Login | manual, already works |
| AC-04 | an admin of a group | makes a link, shares it with a **signed-out** person, they tap it | sent to Login, then back to the join | A, B, C-4 |

## A. The page a link opens — `cd Qadhely_Backend\src; npm test -- us06`

8 tests, all automated:

| # | test |
| --- | --- |
| A-1 | no token is needed: the person it is sent to is usually not signed in |
| A-2 | it offers to open the app with the same token |
| A-3 | an old or mistyped token gets a page that says so, not a JSON error |
| A-4 | it never names the group, in the page or in the title a chat preview reads |
| A-5 | a name that holds HTML never reaches the page, escaped or not |
| A-6 | it does not say how many members the group has |
| A-7 | it is kept out of search engines, because the link is for one person |
| A-8 | opening the page joins nobody: the join still needs the app and a session |

## B. Making the link and joining — `npm test -- us05`

9 tests, all automated (the rest of that suite is about creating groups):

| # | test |
| --- | --- |
| B-1 | an admin generates a link, with no address configured it keeps the path only |
| B-2 | in development the link starts with the dev address |
| B-3 | in production the link starts with the deployed address |
| B-4 | an address that is not http(s) keeps the path only |
| B-5 | a trailing slash on the address does not double up |
| B-6 | a registered person joins: `code` is null, member count 2, role member |
| B-7 | joining a second time answers `ALREADY_MEMBER`, and changes nothing |
| B-8 | the Group Creator opening their own link is already a member |
| B-9 | an invalid link gets 404 |

## C. On a phone — the two acceptance criteria

Run these on the development build, not Expo Go: Expo Go cannot receive a custom
scheme, so the link does nothing there.

**C-1. Setup.** `scripts\cold_and_dark.cmd -NoBot` (or `--no-bot`), then
`npx expo start --dev-client`. Check the app's `API_BASE_URL:` line is the same
address as `INVITE_LINK_DEV`.

**C-2 (AC-02). Signed in, by link.** Signed in as an admin of a group, long-press
the group on Home, **Share invite**, and send it to a second account. Sign in as that
account, open the link, tap **Open in Qadhely**.

- the option is there for the Group Creator and admins, and not for a regular member

- the app opens on the group's **shopping list**, with no extra tap
- the group appears on that account's Home
- the group's `members` array holds the new member, with role `member`
- opening the same link again also opens the list (it is a 200 `ALREADY_MEMBER`)

*Testing this alone:* the "opens the group's list" half needs only one account — open
your own link, get `ALREADY_MEMBER`, and the app opens the group. The "adds a new
member" half is B-6 on the backend. Proving both together needs a **second account**,
not a second phone: sign out on the same phone, sign in as the second account, open the
link, and check the `members` array.

**C-3 (AC-04). Signed out, by link.** Sign out, open the same link.

- the app goes to **Login** with no extra tap, and **not** a second Login on top of the
  one already there (the link opens over Login, so this was a bug once: it stacked)
- after signing in with a code, it returns to the join by itself
- then the join finishes and the app opens the group's shopping list

**C-4. The page leaks nothing.** Paste the link into a chat with someone not in the
group and read the preview.

- the preview says "Shopping list invite" and **no group name**
- the page body and its tab title name neither the group nor how many members it has

**C-5. A broken link.** Change one character of the token in the URL.

- the page says "This invite link is not valid", and the app offers a way out

## D. What these tests do not cover

- **C-2 and C-3 are on a phone only.** The backend tests prove the join adds the
  member (B-6), but "the app opens the group's list" is navigation in the app, and
  the app has no test runner yet.
- **The deep link itself is untested by A and B.** A-2 proves the page offers
  `qadhelyfrontend://join/<token>`; that the phone opens the app with it is C-2.
- **A stale database is untested.** `removeDuplicateListItems()` has only run against
  a mocked `11000` and a real duplicate set, never a real database that held them.
