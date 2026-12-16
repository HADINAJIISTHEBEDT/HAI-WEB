# SQL Setup (HAI Website)

The site now stores all content in SQL instead of Firestore.

## Local development

1. Install dependencies:

```bash
npm install
```

2. Create a private `.env` file from the example and replace the placeholder with a unique admin password:

```powershell
Copy-Item .env.example .env
```

`.env` is ignored by Git. The server will not start until `ADMIN_PASSWORD` is configured. Without `DATABASE_URL`, content is stored in `data/site-content.json` locally. A Render service without `DATABASE_URL` also uses file storage, which should not be treated as persistent storage.

3. Start the server:

```bash
npm start
```

4. Open:

- Site: `http://localhost:5500`
- Admin login: `http://localhost:5500/admin.html`

## Render with Supabase PostgreSQL

1. Push this repo to GitHub.
2. Create a PostgreSQL project in Supabase, or use an existing project.
3. In Supabase, open **Connect** and copy a PostgreSQL connection string. Use the session pooler connection string when connecting from Render.
4. In Render, set these environment variables for the web service:
   - `ADMIN_PASSWORD` — a new, unique admin password
   - `DATABASE_URL` — the Supabase connection string
5. Keep `PGSSL` unset so the server uses TLS for the database connection. Never commit or share the connection string.
6. Deploy or restart the Render service, then verify `GET /api/health` reports `"database":"postgres"`.

The Render Blueprint in `render.yaml` creates only the web service; it does not create a separately billed Render database. Configure `ADMIN_PASSWORD` and `DATABASE_URL` manually in the Render service's Environment settings.

## API

- `GET /api/content` — load public site content
- `PUT /api/content` — save content (requires admin token)
- `POST /api/auth/login` — `{ "password": "..." }` returns `{ "token": "..." }`
- `POST /api/auth/logout` — revoke current token

## Database tables

- `site_content` — full site JSON (`id = main`)
- `admin_sessions` — admin login tokens

Schema file: `server/schema.sql`
