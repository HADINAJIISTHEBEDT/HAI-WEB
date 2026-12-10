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

`.env` is ignored by Git. The server will not start until `ADMIN_PASSWORD` is configured. Without `DATABASE_URL`, content is stored in `data/site-content.json` locally. On Render, PostgreSQL is used automatically.

3. Start the server:

```bash
npm start
```

4. Open:

- Site: `http://localhost:5500`
- Admin login: `http://localhost:5500/admin.html`

## Render deployment

1. Push this repo to GitHub.
2. In Render, create a **Blueprint** from `render.yaml`, or create:
   - A **PostgreSQL** database named `hai-db`
   - A **Web Service** using Node
3. Set environment variables:
   - `ADMIN_PASSWORD` — your admin password
   - `DATABASE_URL` — linked automatically from the PostgreSQL service
4. Deploy.

## API

- `GET /api/content` — load public site content
- `PUT /api/content` — save content (requires admin token)
- `POST /api/auth/login` — `{ "password": "..." }` returns `{ "token": "..." }`
- `POST /api/auth/logout` — revoke current token

## Database tables

- `site_content` — full site JSON (`id = main`)
- `admin_sessions` — admin login tokens

Schema file: `server/schema.sql`
