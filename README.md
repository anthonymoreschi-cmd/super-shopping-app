# Super Shopping App

A shared grocery list with Plan and Shop modes, templates, recipes, a weekly meal planner,
per-store prices and aisles, family sharing, and optional AI item entry (Gemini).

## Run it

```bash
npm install
cp .env.example .env   # optional: fill in Firebase and/or Gemini keys
npm run dev
```

With no `.env`, the app runs in **local mode**: no sign-in, and data is saved in this browser.

**As a claude.ai artifact:** publish the contents of `dist/` and declare the `db` and `sample` capabilities.
The list is then stored in the artifact's database (shared with everyone the artifact is shared with), and Claude
powers the AI features in place of Gemini. Store address search is replaced by typing the address.

## Optional services

| Setting | What it turns on |
| --- | --- |
| `VITE_FIREBASE_*` | Google sign-in, cloud sync across devices, offline cache, family groups and showing who else is online |
| `VITE_GEMINI_API_KEY` | Natural-language adds ("ingredients for lasagna"), adding items from a photo, and recipe → ingredient parsing |

Without Gemini, typed and pasted items are still added and filed into a department by keyword.

### Firebase setup
1. Create a Firebase project and a Web app; copy its config into `.env`.
2. Authentication → Sign-in method → enable **Google**. Add your domain under Authorized domains.
3. Create a **Firestore** database. Data lives in `users/{uid}` (personal) or `familyGroups/{id}` (shared).
4. Suggested rules:

```
rules_version = '2';
service cloud.firestore {
  match /databases/{db}/documents {
    match /users/{uid} {
      allow read, write: if request.auth.uid == uid;
    }
    match /familyGroups/{id} {
      allow create: if request.auth != null;
      allow read, update: if request.auth != null && (
        resource == null ||
        request.auth.token.email.lower() in resource.data.memberEmails ||
        request.auth.uid == resource.data.ownerId);
      allow delete: if request.auth.uid == resource.data.ownerId;
    }
  }
}
```

5. Optional: deploy a callable Cloud Function named `sendInviteEmail` (`{ toEmail, inviteLink, inviterName }`).
   Without it, "Invite" opens the user's mail app with a prefilled message.

> Note: a Gemini key in a `VITE_` variable ships to the browser. For a public deployment, put the
> Gemini calls behind a Cloud Function instead.

## Install on a phone
The app is a Progressive Web App: once it is hosted over HTTPS, open it on your phone and
- **iPhone (Safari):** Share → Add to Home Screen
- **Android (Chrome):** menu → Install app

It then opens full-screen from its own icon and works offline (changes sync when you reconnect, with Firebase).

## Deploy (GitHub Pages)
Every push to `main` runs `.github/workflows/pages.yml`, which builds the app and publishes it to
https://anthonymoreschi-cmd.github.io/super-shopping-app/ (repository Settings → Pages → Source: GitHub Actions).
Without Firebase settings the hosted app runs in local mode: each phone keeps its own list.

## Deploy (Firebase Hosting)
Every push to `main` runs `.github/workflows/firebase.yml`, which builds the app and deploys the site and
`firestore.rules`. It needs:
- `.env.production` with the Firebase web config (`VITE_FIREBASE_*`). This config is public by design.
- A repository secret `FIREBASE_SERVICE_ACCOUNT`: the JSON key from Firebase console → Project settings →
  Service accounts → Generate new private key.
- Optional secret `VITE_GEMINI_API_KEY` for the AI features.

Until both are present the workflow skips the deploy.
