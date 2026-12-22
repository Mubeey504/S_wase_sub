# S. Wase Sub — Paybeta Sandbox Backend

This is a starter backend scaffold for safely connecting the S. Wase Sub prototype to Paybeta's sandbox API. It is **not production-ready** and does not include customer login, a database, a wallet ledger, payment verification, webhook signature verification, or admin authentication.

## Safety first

- Never put the Paybeta key in HTML, JavaScript sent to a browser, an Android APK, GitHub, screenshots, or chat.
- Keep the key in the hosting provider's encrypted environment variables.
- Use only a Paybeta **sandbox** key with `https://api.sandbox.paybeta.ng/v2`.
- These routes call sandbox purchase endpoints. Do not connect a customer-facing app or real funds until authentication, database-backed idempotency, wallet accounting, payment verification, webhook verification, audit logs, and security review are implemented.

## Run locally (requires Node.js 20+)

1. Copy `.env.example` to `.env`.
2. Put your sandbox key in `PAYBETA_API_KEY` in `.env` (do not share the file).
3. Run `npm install`.
4. Run `npm start`.
5. Open `http://localhost:3000/health`.

## Routes

- `GET /health`
- `GET /api/data/providers`
- `GET /api/data/plans/:network` where network is `mtn`, `airtel`, `glo`, or `9mobile`
- `POST /api/purchase/airtime` JSON: `{ "network":"mtn", "phoneNumber":"08011111111", "amount":100 }`
- `POST /api/purchase/data` JSON: `{ "network":"mtn", "phoneNumber":"08011111111", "amount":100, "code":"BUNDLE_CODE_FROM_PROVIDER_LIST" }`

A successful API response is not guaranteed; sandbox behavior depends on the test account and test data. Check Paybeta's transaction status/webhook guidance for pending outcomes.

## Before production

Implement a real database and authenticated user/admin sessions; use a ledger with atomic debit/refund rules; validate payment callbacks and signatures; use durable unique references and idempotency; reconcile pending transactions; add monitoring, backups, rate limits, abuse prevention, privacy/terms pages, and obtain Paybeta's live approval. Do not store card PINs, OTPs, or banking passwords.
