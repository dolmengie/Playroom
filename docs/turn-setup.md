# Camera relay setup (Cloudflare Realtime TURN)

Direct WebRTC remains preferred. If ICE cannot connect directly, the browser can use
Cloudflare TURN when the Worker is configured; the existing JPEG fallback remains
available. No TURN key or account API token belongs in client code, Git, or logs.

1. In the Cloudflare dashboard, open Realtime > TURN and create a TURN key for the
   Playroom deployment. See https://developers.cloudflare.com/realtime/turn/generate-credentials/.
2. From an authorized deployment environment, use the correct production Worker
   configuration and set its secrets interactively:
   `npx wrangler secret put TURN_KEY_ID` and
   `npx wrangler secret put TURN_KEY_API_TOKEN`.
   Do not copy the secret into chat or a checked-in configuration file.
3. Confirm the authenticated room endpoint returns short-lived ICE servers with
   relay URLs, then verify a real device pair on the affected Wi-Fi, including
   relay candidate selection, video frame progression, and fallback on outage.
   Check both recreation and game modes; compare mobile data with Wi-Fi.

Without both secrets, the app uses STUN and the existing fallback. Provisioning is
separate from deploying this code. Credentials last four hours; the Worker caches
them by room/team slot, and a restart can clear that memory cache. Leaving a room
prevents new issuance but previously issued credentials can still work until
expiry. This is not a global usage or cost cap. Monitor the Cloudflare dashboard;
the published Realtime free allowance and overage pricing can change
(https://developers.cloudflare.com/realtime/pricing/). Do not enable production
relay without checking the account's usage/billing and operational readiness.
