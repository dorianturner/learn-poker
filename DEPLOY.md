# Deploying Poker Training

Everything runs on free tiers: Vercel Hobby (app), Neon Free (Postgres) and Google Cloud (sign-in only). Allow about 45 minutes the first time. Do the steps in order: each one needs a value from the one before.

You need: a GitHub account, a Google account, and this folder with its git history (`git log` shows the milestone commits).

## 1. Put the code on GitHub

1. Create an empty **private** repository on GitHub (no README, no licence), for example `poker-training`.
2. In this folder:
   ```sh
   git remote add origin git@github.com:<you>/poker-training.git
   git push -u origin main
   ```
3. Check that `.env.local` is **not** on GitHub. It is in `.gitignore`; secrets live only in Vercel.

## 2. Create the database (Neon)

1. Sign up at neon.tech and create a project. Pick the region closest to you (for London: `AWS Europe West 2` or `Azure UK South`). Postgres 17 is fine.
2. On the project dashboard, open **Connect**, tick **Connection pooling**, and copy the connection string. It looks like `postgresql://user:password@ep-xxx-pooler.eu-west-2.aws.neon.tech/neondb?sslmode=require`. This is `DATABASE_URL`.
3. Create the tables from your machine (one time, and again after any future schema change):
   ```sh
   DATABASE_URL='postgresql://…' npm run db:migrate
   ```
   In the Neon **Tables** view you should now see `users`, `accounts`, `decisions`, `rounds`, `spot_state`, `note_reads`, `gates`, `session_logs`, `settings` and `errors`.

## 3. Create the Vercel project

1. Sign up at vercel.com with your GitHub account (Hobby plan).
2. **Add New → Project**, import the repository. Vercel detects Next.js; leave the build command as `npm run build` (it also builds the service worker) and the output as default.
3. Before the first deploy, open **Environment Variables** and add, for **Production** (and **Preview** if you want preview deploys to work):

   | Name | Value |
   |---|---|
   | `AUTH_SECRET` | output of `npx auth secret` (or `openssl rand -base64 33`). New value, not the one in your `.env.local`. |
   | `DATABASE_URL` | the Neon pooled string from step 2 |
   | `AUTH_GOOGLE_ID` | from step 4 (add it after step 4, then redeploy) |
   | `AUTH_GOOGLE_SECRET` | from step 4 |

   Do **not** add `AUTH_DEV_LOGIN` or `NEXT_PUBLIC_DEV_LOGIN` in Vercel. The dev sign-in is also switched off in production code, but leave them out anyway.
   `DATABASE_URL` is required: without it the server falls back to the local PGlite database, which cannot write on Vercel.
4. Deploy. Note the address, for example `https://poker-training-xyz.vercel.app`. A custom domain is optional; if you add one, use it everywhere below instead.

## 4. Set up Google sign-in

1. Go to console.cloud.google.com and create a project, for example "Poker Training".
2. **APIs & Services → OAuth consent screen** (now called **Google Auth Platform**):
   - User type **External**, app name "Poker Training", your email as support and developer contact.
   - Scopes: `openid`, `.../auth/userinfo.email`, `.../auth/userinfo.profile` only. These are non-sensitive, so no Google verification is needed.
   - Publishing status: leave it in **Testing** and add your own Google address under **Test users**, or press **Publish app** so any Google account can sign in. With only basic scopes, publishing does not need review.
3. **Credentials → Create credentials → OAuth client ID**, type **Web application**:
   - Authorised JavaScript origins: `https://poker-training-xyz.vercel.app` (and `http://localhost:3000` for local testing)
   - Authorised redirect URIs: `https://poker-training-xyz.vercel.app/api/auth/callback/google` (and `http://localhost:3000/api/auth/callback/google`)
4. Copy the client ID and secret into Vercel as `AUTH_GOOGLE_ID` and `AUTH_GOOGLE_SECRET`, then **Deployments → … → Redeploy**.
5. To test Google sign-in locally too, put the same two values in `.env.local`.

## 5. Protect the API (Vercel Firewall)

In the project, **Firewall → Configure → New rule** (custom rules are on every plan; if your plan has no rate-limit action, skip this step: the API also rejects oversized batches and unsigned requests):

- Name: `api rate limit`
- If **Request Path** *starts with* `/api/`
- Then **Rate limit**: fixed window, 60 seconds, 120 requests, keyed by IP; action **Deny** (429).

A normal player sends a few sync requests a minute, so this only stops abuse.

## 6. Check it works

On a computer:
1. Open the site. The Learning path loads; play Pot odds blitz as a guest.
2. **Sign in with Google**. You come back to the same page, signed in. Within a few seconds the Progress page shows your guest round (it merged into your account).
3. In Neon, `select count(*) from decisions;` is greater than zero.
4. Account menu → **Export progress** downloads a JSON file.

On an iPhone (Safari):
1. Open the site, then **Share → Add to Home Screen**. The icon is a black square with a white card outline, named "Poker".
2. Open it from the Home Screen. It starts on **Today**, full screen, with no Safari toolbar; the top bar clears the notch and the tab bar clears the home indicator.
3. Sign in with Google from the installed app. The Google page opens inside the app and returns you signed in (no pop-up).
4. Play a Foundations sprint and a BTN vs BB flop round. Cards are readable, buttons are easy to hit, and the feedback slides up as a bottom sheet.
5. Turn on **Airplane mode**, close and reopen the app. Notes and games of unlocked stages still work. Play a round, turn Airplane mode off, and check the round appears on a computer after a refresh.
6. Rotate the phone. Games stay usable (portrait is the intended layout).

## 7. Monthly check (5 minutes)

- **Vercel → Usage**: function invocations, bandwidth and edge requests stay well under the Hobby limits. Solver files are static and cached as immutable, so most traffic never reaches a function.
- **Neon → Usage**: storage is under 0.5 GB and compute hours are within the free allowance. Each decision row is about 200 bytes, so 0.5 GB is over 2 million decisions.
- **Neon → Tables → errors**: read any new rows; they are server errors with a route and message.
- Google Cloud needs nothing; sign-in has no quota you will reach.

## Updating the site

Push to `main`; Vercel builds and deploys. When you change `db/schema.ts`:
```sh
npm run db:generate                          # writes a new migration in drizzle/
DATABASE_URL='postgresql://…' npm run db:migrate
git add drizzle && git commit && git push
```
Run the migration before pushing code that needs the new columns.

When you re-run the solver, commit the new files in `public/solutions/`. They are content-hashed, so clients fetch new files and the old ones simply stop being referenced.

## Troubleshooting

- **"Configuration" error after Google sign-in**: the redirect URI in Google Cloud does not exactly match `https://<your-domain>/api/auth/callback/google`, or `AUTH_SECRET` is missing.
- **"Access blocked: app has not completed verification"**: the consent screen is in Testing and your address is not a test user. Add it, or publish the app.
- **Progress never syncs (the account panel on Progress shows "Sync: error" or a growing "waiting" count)**: open `/api/progress` while signed in. A 503 means `DATABASE_URL` is wrong or Neon is suspended (it wakes on the next request; free projects suspend after 5 idle minutes, and the first request takes about a second).
- **The iPhone app shows an old version**: close it fully and reopen it. The service worker updates on the next launch.
