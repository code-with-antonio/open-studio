# OpenStudio

AI video, image and audio generation for teams. Next.js 16, Clerk (auth, organizations, billing), Railway (Postgres and a private bucket), Trigger.dev (generation tasks) and the AI SDK through AI Gateway.

## How it fits together

- **Organizations.** Every signed-in session has an active Clerk organization. Generations, uploads and credits belong to the organization, and everyone in it sees the same library.
- **Credits.** Organizations subscribe to a Clerk Billing plan (`studio`, `scale`). Each paid billing period adds that plan's credits to the organization's ledger (`lib/billing.ts`, `lib/plan-credits.ts`). One credit is one US cent of retail value.
- **Charging.** A generation is charged up front: what the model costs us (`lib/models.ts`) plus the margin in `lib/billing.ts`. The balance check and the charge happen in one statement (`lib/credits.ts`), and a failed generation is refunded.
- **Generating.** `POST /api/generations` records and charges the generation, then triggers `generate-video`, `generate-image` or `generate-audio` in `src/trigger/`. The task stores the result in the bucket and the browser follows the run live.
- **Artwork.** Preset, style and marketing images are static files in `public/art/`, generated in Paper. User content is the only thing in the bucket.

## Setup

```bash
npm install
npm run db:migrate
npm run dev
npx trigger.dev@latest dev
```

Environment (`.env.local`):

| Variable | For |
| --- | --- |
| `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`, `CLERK_SECRET_KEY` | Clerk |
| `CLERK_WEBHOOK_SIGNING_SECRET` | Verifying Clerk Billing webhooks |
| `DATABASE_URL` | Railway Postgres |
| `AWS_ENDPOINT_URL`, `AWS_S3_BUCKET_NAME`, `AWS_DEFAULT_REGION`, `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY` | Railway bucket |
| `TRIGGER_SECRET_KEY` | Trigger.dev |
| `AI_GATEWAY_API_KEY` | AI Gateway, read by the Trigger.dev tasks |

### Clerk Billing webhook

Add an endpoint in the Clerk dashboard pointing at `/api/webhooks/clerk`, subscribed to the `subscription.*`, `subscriptionItem.*` and `paymentAttempt.*` events, and set its signing secret as `CLERK_WEBHOOK_SIGNING_SECRET`. Locally, relay it with:

```bash
clerk webhooks listen --token "$(clerk webhooks token)" --forward-to http://localhost:3000/api/webhooks/clerk
```

The webhook makes plan credits arrive promptly. Reading the balance also collects any that are due, so a missed delivery does not leave a paying organization without credits.
