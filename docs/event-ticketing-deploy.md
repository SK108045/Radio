# RIENG event ticketing deployment

## What is already provisioned

- Cloudflare Worker: `rieng-event-tickets`
- R2 bucket: `rieng-event-tickets`
- Worker routes: QR upload/read, Paystack initialization/verification, and a private Supabase REST proxy.
- Supabase migration: `202612220001_event_ticketing.sql` applied to the Radio Supabase project.

The payment flow uses the existing Paystack initialize/verify API calls. It does not require a Paystack webhook.

## Cloudflare Worker secrets

The Worker already has `RADIO_BACKEND_TOKEN` and `SUPABASE_URL` configured. Add the two rotated secrets below in Cloudflare Dashboard → Workers & Pages → `rieng-event-tickets` → Settings → Variables and Secrets:

- `SUPABASE_SERVICE_ROLE_KEY`
- `PAYSTACK_SECRET_KEY`

Use newly rotated credentials. The earlier tracked `.env` file contained live-looking credentials and has been removed from the current branch, but deleting a file does not remove it from Git history.

The Worker is configured with an R2 binding named `TICKET_QR` pointing at the `rieng-event-tickets` bucket.

## Radio application environment

Set these as server-side variables in the Radio deployment:

- `RADIO_BACKEND_URL=https://rieng-event-tickets.johnwakaba146.workers.dev`
- `RADIO_BACKEND_TOKEN`: the same random token configured as the Cloudflare Worker secret.

The browser still needs the public Supabase project URL and publishable key already used by the Radio frontend. Do not put the service-role key or Paystack secret in a `NEXT_PUBLIC_` variable.

## Deploy

1. Set the rotated Cloudflare secrets and the two server-side Radio variables above.
2. Deploy the Radio Next.js app.
3. Open `/sales/artist-manager/tickets`, create the event with its Nairobi venue/date/time, then publish it.
4. Open `/events` in a private browser window and complete one low-value test purchase before announcing sales.
5. Scan the issued QR once (must redeem) and again (must reject as already used).

## Payment behaviour

- One ticket costs KSh 600.
- Two tickets cost KSh 1,000 and issue two separate ticket IDs/QR codes.
- The confirmation page verifies the transaction directly with Paystack before issuing tickets.
- Ticket issuance is idempotent in Postgres; closing/reloading the confirmation page does not create duplicate tickets.
- Gate redemption is atomic and one-time.

## Security note

The Supabase audit also reported the pre-existing `public.admin_owner_guard` table has RLS disabled. Review its intended access model and enable RLS with appropriate policies before treating the database security audit as clean. Do not enable RLS blindly without the policies required by the existing application.
