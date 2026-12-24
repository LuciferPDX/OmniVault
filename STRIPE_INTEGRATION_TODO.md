# Stripe Integration TODO

Single source of truth for completing and launching the OmniVault Pro Stripe Embedded Form Checkout integration.

## Values to Replace

The following values are placeholders and must be updated before going live.

**Files containing placeholders:**
- [server.js](server.js)
- [.env](.env)
- [.env.example](.env.example)

| Field | Current Value | What to Set |
|-------|--------------|-------------|
| `mode` | `payment` | Keep `"payment"` for the one-time $9.99 OmniVault Pro license, or change to `"subscription"` for recurring billing (note: `payment_method_collection` is only sent when `mode === "subscription"`). |
| `return_url` | `${domain}/return?session_id={CHECKOUT_SESSION_ID}` | Verify `DOMAIN` points to your live origin so the final return URL matches your production return page. Keep the `{CHECKOUT_SESSION_ID}` template. |
| `line_items[].price` | `price_...` | Your actual Stripe Price ID for OmniVault Pro ($9.99 one-time) from the Dashboard (https://dashboard.stripe.com/prices) or API. |
| `STRIPE_PUBLISHABLE_KEY` | `pk_test_...` | Your Stripe publishable key from https://dashboard.stripe.com/test/apikeys (use `pk_live_...` in production). |
| `STRIPE_SECRET_KEY` | `sk_test_...` | Your Stripe secret key from https://dashboard.stripe.com/test/apikeys (use `sk_live_...` in production). Never commit this key. |
| `STRIPE_WEBHOOK_SECRET` | `whsec_...` | Your webhook signing secret from the Stripe CLI (`stripe listen`) in local dev or https://dashboard.stripe.com/workbench/webhooks in production. |
| `DOMAIN` | `http://localhost:4242` | Your app's public base URL (e.g., `https://omnivault.example.com`) in production. |

## Configured Parameters

These parameters were configured in Checkout Studio and are already set correctly.

**Files containing these parameters:**
- [server.js](server.js)
- [index.html](index.html)

### Server-side Checkout Session parameters (`server.js`)

| Parameter | Value |
|-----------|-------|
| `ui_mode` | `"form"` |
| `billing_address_collection` | `"auto"` |
| `phone_number_collection` | `{ enabled: false }` |
| `automatic_tax` | `{ enabled: false }` |
| `payment_method_collection` | `"always"` (included only when `mode === "subscription"`) |
| `submit_type` | `"auto"` |
| `integration_identifier` | `"custom_embedded_web_0002"` |
| Stripe API version | `"2026-03-25.dahlia"` (no preview header required) |

### Client-side appearance & layout (`index.html`)

| Option | Value |
|--------|-------|
| Stripe.js script | `https://js.stripe.com/dahlia/stripe.js` (loaded directly from Stripe) |
| Form layout | `'expanded'` |
| `appearance.theme` | `"stripe"` |
| `appearance.labels` | `"auto"` |
| `appearance.inputs` | `"spaced"` |
| `appearance.variables.borderRadius` | `"4px"` |
| `appearance.variables.colorBackground` | `"#ffffff"` |
| `appearance.variables.colorDanger` | `"#df1b41"` |
| `appearance.variables.colorPrimary` | `"#0570de"` |
| `appearance.variables.colorSuccess` | `"#00c853"` |
| `appearance.variables.colorText` | `"#30313d"` |
| `appearance.variables.fontFamily` | `"default"` |
| `appearance.variables.fontSizeBase` | `"16px"` |
| `appearance.variables.spacingUnit` | `"4px"` |

## Setup and Next Steps

### Setup Instructions

1. Install dependencies (already installed if you ran `npm install`):
   ```bash
   npm install
   ```
2. Copy `.env.example` to `.env` if needed and replace all placeholder values (`STRIPE_PUBLISHABLE_KEY`, `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `DOMAIN`).
3. Create a $9.99 one-time Product and Price in the Stripe Dashboard (https://dashboard.stripe.com/prices) and replace `price_...` in [server.js](server.js).
4. Start the server:
   ```bash
   npm start
   ```
5. Open `http://localhost:4242` and click **Get OmniVault Pro — $9.99 One-Time** to test the embedded Checkout Form modal.

### Project Structure (Created / Modified Files)

- [package.json](package.json) — Root ESM manifest (`dotenv`, `express`, `stripe@^23.4.0`) and `start` script.
- [.gitignore](.gitignore) — Ignores `node_modules/`, `.env`, `demo/node_modules/`, and `demo/dist/`.
- [.env.example](.env.example) — Safe template documenting required environment variables.
- [.env](.env) — Local environment variables file (git-ignored; contains placeholders only).
- [server.js](server.js) — Express server exposing:
  - `GET /api/config` — returns `{ publishableKey }` from `.env`
  - `POST /api/create-checkout-session` — creates a Dahlia Checkout Session (`ui_mode: "form"`) and returns `{ client_secret }`
  - `GET /api/session-status?session_id=...` — retrieves session payment status for the return page
  - `POST /api/webhook` — raw-body webhook handler verifying `stripe-signature` and handling `checkout.session.completed`
  - Explicit static routes for `/`, `/return`, root images, and `/demo` (never exposing `.env` or `server.js`)
- [return.html](return.html) — Return page that verifies `session_id` via `/api/session-status` and displays confirmation.
- [index.html](index.html) — Loads `https://js.stripe.com/dahlia/stripe.js`, adds `#checkout-form` inside `#checkout-modal`, and initializes `stripe.initCheckoutFormSdk(...)` with the configured `appearance` and `confirm` handler for the Pro tier (Free tier form unchanged).

### How the Integration Works

1. User clicks a **Pro** button in [index.html](index.html), triggering `openModal('pro')`.
2. The client fetches `publishableKey` from `GET /api/config` and initializes `Stripe(publishableKey)`.
3. The client sends `POST /api/create-checkout-session` to [server.js](server.js), which calls `stripe.checkout.sessions.create(...)` with `ui_mode: "form"` and returns `{ client_secret }`.
4. The client passes `{ clientSecret, appearance }` to `stripe.initCheckoutFormSdk(...)`, creates the expanded form with `checkout.createForm({ layout: 'expanded' })`, mounts it into `#checkout-form`, calls `checkout.loadActions()`, and wires `form.on('confirm', ...)` to `loadActionsResult.actions.confirm({ formConfirmEvent: event })`.
5. After confirmation, Stripe redirects the customer to `/return?session_id={CHECKOUT_SESSION_ID}` ([return.html](return.html)), which queries `GET /api/session-status`.
6. Asynchronously, Stripe sends `checkout.session.completed` to `POST /api/webhook` so your server can fulfill the purchase reliably.

### Testing Credit Card Numbers & Test Mode

Use your test-mode keys (`pk_test_...` / `sk_test_...`) and Stripe's standard test cards (see https://docs.stripe.com/testing):

| Scenario | Card Number | Expiry | CVC |
|----------|------------|--------|-----|
| Successful payment (Visa) | `4242 4242 4242 4242` | Any future date | Any 3 digits |
| Declined (insufficient funds) | `4000 0000 0000 9995` | Any future date | Any 3 digits |
| 3D Secure authentication required | `4000 0027 6000 3184` | Any future date | Any 3 digits |

To test webhooks locally with the Stripe CLI:
```bash
stripe listen --forward-to localhost:4242/api/webhook
```
Copy the printed `whsec_...` signing secret into `STRIPE_WEBHOOK_SECRET` in [.env](.env) and restart `npm start`. Trigger a test event with:
```bash
stripe trigger checkout.session.completed
```

### Next Steps

- **Products & pricing:** Create the $9.99 OmniVault Pro product/price in Stripe (test and live modes) and update `line_items[0].price` in [server.js](server.js).
- **Fulfillment & license keys:** Implement activation key generation, storage, and email delivery inside the `checkout.session.completed` handler in `POST /api/webhook` (and guard against duplicate deliveries using `event.id` or `session.id`).
- **Order tracking:** Persist `session.id`, `customer`, `payment_status`, and issued license keys in your datastore once added.
- **Deployment:** Note that static-only hosting (such as plain Cloudflare Pages as described in [DEPLOY-CLOUDFLARE.md](DEPLOY-CLOUDFLARE.md)) does not execute `server.js`. Either host the Node/Express app on a server runtime (Render, Fly.io, Railway, Cloud Run, etc.) or port the `/api/*` endpoints to Cloudflare Workers / Pages Functions when deploying.
- **Live mode checklist:** Swap in `pk_live_...`, `sk_live_...`, a live `price_...`, a live webhook endpoint + `whsec_...`, and set `DOMAIN` to your HTTPS production URL.

### Resources

- Stripe Support: https://support.stripe.com
- Stripe MCP Documentation: https://docs.stripe.com/mcp
