# Banda Playlist — Simple Edition

A small Firebase-backed shared setlist app. No Google sign-in screen: the app silently uses Firebase Anonymous Authentication, while bandmates only enter a nickname.

## Included
- Music-note branding; Create Playlist button at the top right
- Owner creates a session and can add/remove permanent songs
- Bandmates can add temporary songs marked with `*`; each expires two hours after being added
- Bandmates join from a share link with a nickname
- View-only setlist for bandmates
- Live song list and group chat
- Owner ends a session; cleanup job deletes playlist, songs, chat, and member records after the 2-hour expiry
- No Firebase Storage needed

## Important
This is a starter project and needs your own Firebase project configuration before it can run online. It has not been connected to your Firebase account or deployed.

The 2-hour cleanup is performed by a scheduled Cloud Function that checks every 5 minutes. So deletion occurs shortly after the 2-hour mark, not at an exact second. Scheduled Cloud Functions require the Blaze (pay-as-you-go) billing plan and a billing account. Firestore and Authentication usage may have no-cost allowances, but charges can apply. Set a budget alert in Google Cloud before deploying.

## Firebase setup
1. Create a Firebase project at https://console.firebase.google.com/
2. Add a Web App and copy its Firebase config.
3. In Authentication → Sign-in method, enable **Anonymous**.
   - No Google provider, no email/password screen. Anonymous auth is used in the background so Firestore rules can distinguish the owner from viewers.
4. Create a Cloud Firestore database.
5. Replace the placeholder `firebaseConfig` values in `index.html` with your Web App config.
6. Deploy Firestore rules and the scheduled cleanup function:
   - Install Node.js and Firebase CLI on a computer.
   - Run `firebase login`
   - Run `firebase use --add` and select your project
   - Run `firebase deploy --only firestore:rules,firestore:indexes,functions`
7. Host the files on GitHub Pages or another HTTPS static host.

## How it works
- The creator's anonymous Firebase UID becomes the owner.
- Owner-added songs are permanent. Member-added songs are marked temporary and are deleted after two hours using a server timestamp.
- Every bandmate gets an anonymous UID automatically and enters a nickname when opening the session link.
- Only the owner can add/remove/reorder songs or end the session.
- Members can read the setlist and post chat messages.
- END SESSION sets a deletion timestamp 2 hours ahead. The scheduled function removes the session and its subcollections after that time.

## Current limitations
- Reordering uses the browser's drag-and-drop support; desktop is best supported. Touch drag behavior may need device-specific testing.
- The owner identity is tied to the browser's anonymous session. Clearing app/browser data may lose the owner identity.
- This starter has no playlist history, image uploads, file attachments, or moderation tools.
- The public session URL is a bearer link: anyone who has it can join as a viewer/chat member. Do not use it for private or sensitive content.
