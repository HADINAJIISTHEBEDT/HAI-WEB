# GitHub Pages with Supabase

The GitHub Pages site connects directly to Supabase. It does not need Render to load or save site content.

## One-time Supabase setup

1. In Supabase, open **SQL Editor** and run [`supabase/schema.sql`](./supabase/schema.sql). This creates the content and admin-allowlist tables with Row Level Security enabled.
2. In **Authentication → Users**, create your admin account with an email and a strong password. Keep the password private.
3. Copy that user's UUID. In SQL Editor, add the account to the admin allowlist:

   ```sql
   INSERT INTO public.site_admins (user_id)
   VALUES ('PASTE_AUTH_USER_UUID_HERE')
   ON CONFLICT DO NOTHING;
   ```

4. `supabase-config.js` contains the Supabase project URL and **publishable** API key. Publishable keys are intended for browser use; never put a Supabase secret/service-role key or database password in frontend code.
5. Push the site files to GitHub. GitHub Pages will deploy the updated static site.
6. Open `/admin.html` on the GitHub Pages site and sign in with the Supabase admin account. Changes are saved to Supabase when you click **Save**.

The public website can read site content. Only signed-in accounts listed in `site_admins` can write it; database policies enforce this even if someone bypasses the admin interface.

## Password safety

The database connection URI is not used by the GitHub Pages app. A database password that has been shared should still be reset in Supabase. The browser app uses only the project's publishable API key and Supabase Auth.

## Existing pgAdmin data

The pgAdmin database is separate. This setup does not automatically copy or synchronize its existing records. Export/import that content separately if you need to preserve it.
