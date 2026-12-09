# RIENG server-cost payment

Open `/domain-payment` for the **KSh 600** RIENG Radio server-cost payment through TrueHost. The page keeps the existing TrueHost logo, CSS and checkout layout. This is a server-cost payment, not a domain registration or transfer. RIENG collects the payment using the existing Swifta merchant API key.

## One-bob test

Open `/payment-test` to send a **real KSh 1 M-Pesa payment** through the same Swifta flow. Enter the paying mobile number and approve the one-bob prompt on that phone. It uses `/api/payment-test`, a separate HttpOnly cookie, browser recovery marker and `RIENG-TEST-` references. A completed test does not pay the KSh 600 server-cost payment.

## Configuration

The existing private `.env` contains `SWIFTA_API_KEY` and `DOMAIN_PAYMENT_SECRET`. These values are server-only. Runtime environment variables override the committed values. No new dependencies or database migration are required.

## Payment flow

- The browser requests a signed, HttpOnly checkout cookie and CSRF token from `GET /api/domain-payment`.
- `POST /api/domain-payment` accepts only a Kenyan mobile number. The server supplies the fixed KSh 600 amount, request reference and RIENG server-cost description, then calls Swifta's `/stkpush` with `x-api-key`.
- Accepted prompts remain pending. Server-side polling of Swifta's `/poll/:checkoutRequestId` endpoint confirms payment only with a valid M-Pesa receipt; a returned amount must equal KSh 600.
- The page polls every ten seconds for five minutes and supports manual checks. Reloads restore the signed checkout cookie for up to seven days.
- Explicit declines and cancellations permit a new attempt. Timeouts, interrupted requests and success responses without a checkout ID remain uncertain and do not automatically trigger another prompt.

Phone numbers and API keys are not logged. The browser receives only the last four phone digits, the request reference, status and confirmed receipt.

## Checks

`npm run test:domain-payment` uses mocked provider responses only. It checks the fixed amount, phone validation, signed cookies, duplicate submissions, interruption handling and receipt verification. No live KSh 600 payment is sent by the test suite.

TrueHost: https://truehost.co.ke/
Registrar contact: https://truehost.co.ke/contact-us/
