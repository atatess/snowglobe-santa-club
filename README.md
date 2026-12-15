# Snowglobe

[Open Snowglobe](https://snowglobe-santa-club.vercel.app/) · [Run locally](#development)

Host a Secret Santa for 3–32 friends. Shake the 3D snow globe, invite friends by link or QR code, and unwrap your match in private. The app supports English and Turkish on phones and computers.

## Your group home

Snowglobe reopens the last group you used on this device. If there is only one saved group, it opens directly. If several are available and none is recent, choose one in **My groups**. An invite or pairing link takes priority. The local preference uses a fingerprint of the membership key. Opening a dashboard does not request the recipient’s name.

Tap the gift to invite friends, review the draw as host once three or more people have joined, or unwrap your private match after the draw. The date adds a calendar reminder. **Who’s in** shows everyone and includes the backup link and host controls. **Secret notes** has a thread with your Santa and a separate one with your recipient. A red dot marks a new note on this device.

To switch groups, create another exchange or return to the original globe, open **My groups**. On supported phones the same menu includes **Add to Home Screen**.

## Run an exchange

1. Create a group with your name, the date and an optional budget. The host participates in the draw.
2. Share the group invite link, QR code, or invitation image. Everyone joins on their own device. Each group takes 3–32 people.
3. Each player can sign in or stay a guest. Save **personal** links in a private place as a backup, especially after joining in a messaging app’s browser. Anyone with that link can act as its owner. The group invite cannot recover an existing membership. There is no password reset.
4. Check the member list. Remove duplicates before drawing. Pair exclusions block both directions. The draw locks the membership and cannot be repeated. With exactly three people, any exclusion makes a draw impossible. Knowing your own match also lets you deduce the other two matches.
5. Open the gift privately. You can update your wishlist, send a note to your Santa, or ask your recipient a question anonymously. Check the group for replies. Each thread supports 24 notes of up to 240 characters.
6. Tap the date for an all-day calendar file. The group closes automatically after the 30th day following the exchange, or earlier if the host closes it.

**Try it first.** Pick How it works, then Try the reveal. Swipe once to rotate the globe. Tap it, press Enter, or drag back and forth quickly for an aurora and flying presents. Two quick taps add another spin. The sound control enables a synthesized chime. Reduced motion follows the device preference.

## On your phone

Choose **Get the app** or **Add to Home Screen** at the bottom of Snowglobe, or find the same option under **How it works**. Follow the steps for your browser. Installation uses the browser and has no store download. Open the Santa icon to launch. An internet connection is needed for exchanges. If a new window opens with no groups, sign in with the same Google account or enter your personal link in **Join a group**. Save that link before switching as a guest.

On phones that request motion permission, tap **Enable phone shake** and allow access. On phones that already allow motion, shake detection is automatic. The motion switch in **How it works** turns it off. Motion stays on the device and is inactive in dialogs and background tabs. Some embedded browsers block motion or installation. Try Safari on iOS or Chrome on Android.

The web app manifest launches the root URL. The service worker provides a connection notice if a navigation fails and stores no responses. Launcher icons are generated from public/mark.svg during each build. Changes to public/sw.js take effect after the browser updates its worker.

## Use more than one device

- On the browser with your group, choose **Sign in** (the person icon) and use Google. Tap **Link** beside each guest group you want to move to that account. Sign in with the same Google account on your other device and open **My groups**. Newly created or joined groups sync automatically while signed in. Groups opened from personal links or pairing are kept as guests until linked.
- For a guest transfer, open **Receive a group** on the new browser. Scan the QR with the existing phone camera or choose **Send a group** on the original browser and type the code. Match both screens, select the group, approve and accept. Pairing copies one membership, including host access if applicable. It never signs the receiving browser into Google. Use trusted devices only.
- **Sign out** removes account access from this browser. Guest copies and private links still work. **Remove saved data** clears the synced group list and signs out every session. Existing exchanges are unaffected. To discard a guest copy, clear site data in that browser after saving your backup links.

## Source

The client is vanilla JS, Three.js and CSS. Next.js serves the HTML and the exchange API. A durable Vercel workflow serializes changes to each group. Each update writes a server-side snapshot. The API returns a filtered view for the member identified by a browser-generated secret. Personal links carry that secret in a URL fragment. Treat them like passwords.

The system is designed for trusted friends. The group invite is a bearer invitation and anyone with it can join before the draw. Names are self-selected. The host sees only their own draw in the app. Hosting administrators with server access may inspect workflow data. The exchange isn't end-to-end encrypted. Keep sensitive personal information out of messages and wishlists. Closing an exchange ends access through the app. Platform logs and workflow history follow the host's retention settings.

## Account implementation

The production Google web client is registered for the live origin. The client ID is public. There is no client secret. The access route verifies Google JWT signatures, audience, issuer, freshness and the browser challenge. The Google subject identifies the account even if a user changes their email. Signed-in browser sessions use secure HttpOnly cookies that expire after 30 days. A durable workflow stores session hashes and encrypted membership records, with up to 12 sessions and 48 groups per account. Its decryption key is derived from the verified subject and a server-generated account seed. Google tokens are discarded. The account expires after 410 days without a fresh sign-in.

Pairing uses ephemeral P-256 ECDH and AES-GCM. A 10-character fingerprint of the receiving public key identifies a three-minute, single-send exchange. The private key stays in the receiving page. The relay never receives a plaintext membership in the encrypted packet. The recipient checks membership with the exchange API before offering to save it. Both devices can keep using the group. Access to a private link or an already paired guest copy cannot be revoked via Google sign-out.

## Development

Use Node.js 22.13 or newer and npm.

```sh
git clone https://github.com/atatess/snowglobe-santa-club.git
cd snowglobe-santa-club
npm install
npm test
npm run dev
```

Open [localhost:3000](http://localhost:3000). Re-run `node build.mjs` when changing the HTML or client scripts. Run `npm run build` for a production build. The tests cover matching, access, message isolation, dashboard behavior, motion, gestures and installation guidance.

### Deploy your own instance

Deploy this directory as a Next.js project with Vercel Workflow support. A separate project has its own data. Local development does not connect to the live exchanges.

- Register your own Google Identity Services web client for your origin. Update `origin` and `clientId` in `lib/access.js`. The OAuth client ID is public. No client secret is needed.
- Set `SNOWGLOBE_SUPPORT_EMAIL` in your deployment environment before building to display your contact address on the privacy page. For local development use `.env.local`, which Git ignores. Review the privacy text in `app/privacy/route.js` for your deployment.

The repository contains no participant records, client secrets or private links.
