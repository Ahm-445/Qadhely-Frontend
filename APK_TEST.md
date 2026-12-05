# Testing the preview APK

Run this on every new preview APK before it goes to the doctor, after the restyle especially.

- Test the **APK itself**, not the dev build: it is what the doctor gets.
- Use a phone that isn't yours: the APK replaces the dev build on that phone.
- For the notifications and roles, use **two phones and two accounts**.
- The APK talks to the staging backend (`https://qadhely-backend-staging.onrender.com`), whose database is
  separate and starts empty. The dev test accounts (0500000000, 0500000001) don't work there, so use
  real numbers.
- Time: about 20 to 30 minutes.

If something fails, it is almost certainly the restyle: the server on Render did not change. Check what
the restyle changed before suspecting the server.

## 1. Start up

- [ ] It installs, and is named **Qadhely** (not Qadhely_dev)
- [ ] The icon and the splash screen look right
- [ ] The first request may take about 20 seconds while Render wakes up; after that it is quick

## 2. Login and Register (most likely to break in a restyle)

- [ ] Register a new account; the code arrives by SMS and works
- [ ] With the keyboard open, the fields and the Register button can still be reached
- [ ] Log out and log in again with the code
- [ ] Close the app and open it again: still logged in, straight to Home

## 3. A group, one pass per role

**Creator**

- [ ] Create a group, and invite the second account with the invite link
- [ ] Add items from the Add items tab
- [ ] Edit an item's quantity and unit, and remove an item (the app's own dialog asks first)
- [ ] Mark items found and not found; replace a not-found item
- [ ] Complete the list
- [ ] Group actions: save the list, then reorder a saved list back onto it
- [ ] Group actions scrolls down to "Delete group"

**Admin** (make the second account an admin first)

- [ ] Sees the Add items and AI suggestions tabs and the Members screen
- [ ] Has no "Delete group", on Home's long press or in Group actions

**Member**

- [ ] Sees the Group list tab only
- [ ] Can mark items, but has no edit or remove buttons
- [ ] Has no Members screen; "Leave group" is in Group actions

## 4. Roles while the group is open

- [ ] On the Members screen, long press the second account → **Make admin**; the dialog asks first
- [ ] On the second phone, within about 10 seconds: a green "Your role changed" dialog, and the Add items and
      AI suggestions tabs appear
- [ ] Long press again → **Remove admin**; on the second phone, within about 10 seconds: the dialog, the
      tabs disappear, and an open Add items or AI suggestions tab moves to the Group list
- [ ] Long pressing the creator's row, or your own, does nothing

## 5. Notifications (two phones, two accounts)

- [ ] Items added → the other phone is notified
- [ ] An item removed, and an item modified → the other phone is notified
- [ ] The list completed, or every item marked → the other phone is notified, with a not-found count if any
- [ ] The person who made the change is **not** notified
- [ ] Tapping a notification opens the right group

## 6. Telegram

Works only if the bot's webhook is pointed at Render (the teammate who set up Render does that).

- [ ] The Telegram button in Group actions opens @QadhelyApp_bot
- [ ] `/start` and sharing the phone number connects the account
- [ ] `/items`, `/add`, `/modify`, `/remove` and `/help` work, and the app shows the changes

## 7. Looks

- [ ] Light mode and dark mode
- [ ] A small phone, or large text (Settings → Display → Font size): nothing is cut off
- [ ] Every dialog is readable, and its buttons fit

## Can wait

- [ ] AI suggestions: shows "You must complete at least 5 lists" until a group has 5 completed lists. Test it
      only if there is time, or prepare a demo group for the video.
