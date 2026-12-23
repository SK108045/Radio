# RIENG event ticketing deployment

## Ticket categories

| Category | Price | Description |
| --- | ---: | --- |
| Advance | KSh 700 | One entry ticket at the advance rate. |
| Gate | KSh 1,300 | One entry ticket, purchased at the event gate only. |
| VIP | KSh 2,500 | One VIP admission ticket. |
| Table of 5 | KSh 10,000 | A table for five, with a platter included. |
| Couple Tickets | KSh 1,000 | Two separate entry tickets for two guests. |
| Group of 5 | KSh 3,000 | Five separate entry tickets for a group. |

Gate tickets are not offered through online checkout. Online group and table purchases issue five separate QR admissions. The checkout API derives price and admission count from the selected server-side category, never from a client-submitted amount.

## Infrastructure

- Cloudflare Worker: `rieng-event-tickets`
- R2 bucket: `rieng-event-tickets`
- Supabase event ticket tables and one-time gate redemption.
- Radio backend URL: `https://rieng-event-tickets.johnwakaba146.workers.dev`

Set `RADIO_BACKEND_URL` and `RADIO_BACKEND_TOKEN` as server-side Vercel environment variables. Keep the Worker auth token, Supabase service role key and Paystack secret in server-side secret stores; do not use `NEXT_PUBLIC_` variables for secrets.

## Payment flow

- The API derives the KES amount and ticket count from the server-side category config.
- Paystack confirmation verifies the reference, currency and exact amount.
- Advance and VIP each issue one QR; Couple issues two; Group of 5 and Table of 5 issue five individual QR admissions.
- Ticket issuance is idempotent; refreshes do not generate duplicate tickets.
- Gate redemption is atomic and one-time.

Before public promotion, complete a low-value test purchase for each price tier, confirm QR count, scan one ticket successfully, and confirm a second scan rejects an already redeemed ticket.
