# Accounts setup

Until these three settings exist in Render, the app runs as before and shows no sign-in button.

| Setting | What it is | Where it comes from |
|---|---|---|
| `DATABASE_URL` | A Postgres database. Tables are made on first use. | Any Postgres host. Use one that keeps data permanently. |
| `RESEND_API_KEY` | Sends the six-digit codes | resend.com, after verifying the domain |
| `ACCOUNT_EMAIL_FROM` | The sender, for example `Human Weather <hello@humanweather.social>` | An address on the verified domain |

`STRIPE_SECRET_KEY` must also be set, as it is today. That is how someone who paid before accounts existed is recognized: they sign in with the email they paid with.

## What is stored

- The email address, a scrambled copy of the current code, and sign-in sessions.
- Memberships: the payment reference, the address and the end date.
- One locked bundle of letters per person, for members who turn on backup. It is locked on the phone with a passphrase (PBKDF2-SHA-256, 600,000 rounds, then AES-256-GCM). The server never receives the passphrase, so a lost one cannot be recovered.

Deleting an account removes the sessions and the backup. The payment record stays, so signing in again finds the membership.

## Moving from the old files

Once `DATABASE_URL` is set, payments and used access codes are recorded in the database instead of `.data`. Earlier payments are found in Stripe when their owner signs in.
