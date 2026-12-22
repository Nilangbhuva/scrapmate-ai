# Private demo lead inbox

`/admin` shows the 100 most recent requests submitted through `/sell`, newest first. A signed admin session is required to read or update seller details. Sellers do not need accounts.

Admins can change a request status (`New`, `Contacted`, `Qualified`, or `Closed`) and save an internal follow-up note of up to 2,000 characters. Notes are stored in Neon and returned only from admin-protected routes; seller pages and APIs do not expose them. The dashboard can search the loaded requests and filter by status. It still does not match or contact buyers.

## Configure access

Set both values in `.env` and restart the app:

- `ADMIN_DASHBOARD_PASSWORD`: a non-empty private password.
- `ADMIN_SESSION_SECRET`: a non-empty signing secret. Use a randomly generated value for stronger session security:

```sh
node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
```

The dashboard stays locked when either value is missing. The login page shows `password@ai47` only during local development; production does not send the demo credential to the browser. Set `ADMIN_DASHBOARD_PASSWORD` to a private credential in production, not the local demo password. Successful sign-in creates an HTTP-only, signed session cookie that expires after eight hours. Production cookies use the `Secure` flag.

After changing `prisma/schema/lead.prisma`, update the database and Prisma Client:

```sh
npm run db:generate
npx prisma db push
```

## Try it

1. Start the app and submit a request at `/sell` with consent checked.
2. Visit `/admin`, sign in with `ADMIN_DASHBOARD_PASSWORD`, and confirm the request appears at the top with status `New`.
3. Change its status, add an internal note, and refresh; confirm both values persist.
4. Filter by status, search by name, phone, city, material, or note, then sign out.
5. Confirm `/admin` returns to sign-in. Unauthenticated requests to `GET /api/admin/leads` and `PATCH /api/admin/leads/[id]` should receive `401`.

Lead data is fetched only after session validation and returned with `Cache-Control: private, no-store`. Status and note updates are also session-protected. The shared admin credential identifies an admin session but does not provide separate accounts or an audit trail for multiple admins.
