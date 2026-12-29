# Connect the live website to Supabase

`https://hadinajiisthebedt.github.io/HAI-WEB/` is static hosting. It cannot run Node.js, so instead of a local XAMPP tunnel the site can talk directly to your hosted **Supabase** project over HTTPS. No local machine needs to be on.

## Option A - Direct Supabase (recommended, no server to host)

Your Supabase project: `https://laoadxukjsfhocyldgz.supabase.co`

1. **Create the tables and security rules:** open Supabase -> **SQL Editor** -> **New query**, paste the contents of `supabase/schema.sql`, and click **Run** (safe to re-run).
2. **Create the admin user:** Supabase -> **Authentication** -> **Users** -> **Add user**, with email `haisoftwareintellegence@gmail.com` and a strong password. Turn off "Confirm email" (or confirm the user) so sign-in works immediately.
3. **Get the public anon key:** Supabase -> **Project Settings** -> **API Keys** -> copy the **anon / publishable** key (this key is designed to be public in browser code; Row Level Security in `supabase/schema.sql` protects your data).
4. **Connect once in the admin:** open `https://hadinajiisthebedt.github.io/HAI-WEB/admin.html`, paste the project URL and anon key into the connection fields, click **Connect**, then sign in with the Supabase admin email and password. This clears the old dead Cloudflare/XAMPP tunnel URL automatically.
5. **Make it permanent for every visitor:** set `SUPABASE_ANON_KEY` in `api-config.js` to your anon key and push to `main` (GitHub Pages redeploys in about a minute). Visitors then load site content and submit contact/newsletter forms straight from Supabase.
   - You can also pass it in the URL once: `admin.html?supabase=https://laoadxukjsfhocyldgz.supabase.co&anon=YOUR_KEY`.

Notes:
- Site content is stored in `public.site_content` (`id = 'main'`, full JSON in `payload`). Public visitors can read it; only the signed-in admin email can update it.
- Contact messages, newsletter subscribers, and link-click events are stored in their own tables; visitors can only insert, never read.
- Admin session tokens are stored in `localStorage` (`hai_admin_token`) and verified against Supabase Auth on load.

## Option B - Hosted Node API + Supabase Postgres

Use this if you want the database password and admin password to stay server-side, or want the extra normalized tables and server endpoints.

1. In Supabase -> **Project Settings** -> **Database** -> **Connection string**, copy the **Session pooler** URI (port `6543`, includes `sslmode=require`).
2. Deploy this repo to Render/Railway (`render.yaml`) with env vars `DATABASE_URL` (the Supabase URI), `ADMIN_PASSWORD`, and `ADMIN_EMAIL`. Run `server/schema.sql` (or let the server create the tables on first request).
3. On the GitHub Pages admin, paste the deployed HTTPS URL (e.g. `https://hai-web.onrender.com`) into **Supabase URL (or hosted API URL)**, leave the anon key blank, and click **Connect**.
4. Locally, putting `DATABASE_URL` in `.env` makes `npm start` use Supabase instead of XAMPP MySQL.

## Local only (XAMPP)

`http://localhost:5500/admin.html` with `run-web.bat` still works using XAMPP MySQL when no `DATABASE_URL` is set.

## GitHub-only (no database)

Click **Forget** on the admin page to clear saved connections. The admin then signs in with a GitHub token (Contents: Read and write) and saves to `content/site-content.json`.
