# Daily goal reminders

The signed-in dashboard offers opt-in Web Push per device. The initial suggested time is 19:00 in the browser's time zone. Saving captures that time zone and language. Save again after changing zones or language. The user may opt into showing the goal and next action on the lock screen. Blocker notes and result text stay out of the payload.

Use one of the following deployments. Hosting by itself does not run a scheduler.

## Standalone Node server

Run an always-on Node 22.14+ process from the repository root with Firebase Admin application default credentials for the same Firebase project as the frontend. Use a managed service identity with Firestore access. Keep credentials outside the repository and browser.

    npm --prefix functions ci
    npm --prefix functions run build
    npm --prefix functions run start:reminders

Put the server behind HTTPS, forwarding OPTIONS and POST /goalPushSettings and GET /health. Set VITE_GOAL_PUSH_ORIGIN to that HTTPS origin before building the frontend. The process polls at quarter-hour boundaries. Sleeping hosts can miss reminders.

## Firebase alternative

Requires billing with Cloud Scheduler and Cloud Functions enabled. Leave VITE_GOAL_PUSH_ORIGIN unset and deploy only the two reminder functions.

    npm --prefix functions ci
    firebase deploy --config firebase.push.json --only functions:goalPushSettings,functions:goalPushDaily --project level-up-os-sl26

## Frontend and data

After the chosen backend is ready, build and deploy the PWA using the normal hosting workflow. The production service worker imports /goal-push.js. On iOS, open the installed Home Screen app. Use the daily reminder control in the progress card. Tapping a push opens the dashboard.

The server creates a VAPID keypair once in pushInternal/vapid and stores subscriptions in goalPushDevices. Keep both collections inaccessible to Firestore clients. Preserve the signing key across deploys. Users can disable reminders and sign-out removes the local binding. A 404 or 410 response prunes expired subscriptions. The scheduler reserves a local date in a transaction and retries explicit 429 or 5xx responses within the delivery window. Network timeouts can skip a reminder. Each invocation processes up to 500 due devices. Monitor queue age at higher volumes.

## Verification

    firebase emulators:exec --config firebase.push.json --only firestore --project demo-levelup-uat "npm --prefix functions run test:reminders"
    npm run build
    node scripts/check-goal-push.cjs

Set GYM_BROWSER_PATH to a local Chrome executable if Playwright Chromium is unavailable. The Chrome test uses a simulated push after closing the app tab. For production acceptance, opt in on a test device, save a next step, then test the next day's delivery with the app closed. Confirm the notification opens the progress card and disabling it stops delivery.
