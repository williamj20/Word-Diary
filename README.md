## Getting Started

Install dependencies with `npm ci`.

This project uses Supabase for authentication and for a PostgreSQL database. Its configuration and migrations are already tracked in `supabase/`.

With Docker running, start the local Supabase stack:

```
npm run db:start
```

Configure `.env.local` as described in [Environment Variables](#environment-variables), then start the development server, which runs webpack to resolve hot reload issues with the global CSS file:

```
npm run dev
```

## Environment Variables

Create `.env.local` in the repository root. Run the following command to get the Supabase env variables:

```
npx supabase status
```

```
DICTIONARY_API_KEY // Merriam-Webster API key
NEXT_PUBLIC_SUPABASE_URL  // Project URL
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY // Publishable key
DATABASE_URL // Database URL
CONFIRMATION_COOKIE_SIGNING_KEY
```

`CONFIRMATION_COOKIE_SIGNING_KEY` signs the cookies that allow confirmation emails to be resent. Run the following command once to obtain a value for`CONFIRMATION_COOKIE_SIGNING_KEY`.

```sh
openssl rand -hex 32
```
