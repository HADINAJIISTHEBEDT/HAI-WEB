# Connect the GitHub Pages admin to your database

`https://hadinajiisthebedt.github.io/HAI-WEB/` is static hosting. It cannot run Node.js and cannot reach MySQL on your XAMPP PC directly, so the live admin/forms must call this project's Node API over **public HTTPS**.

The admin page remembers the API URL permanently in your browser (`localStorage`). Once connected, it keeps using that URL on every visit - but the URL must still point to a running server.

## Option A - XAMPP + tunnel (your local database)

1. Start **XAMPP MySQL**.
2. Start the site/API: `run-web.bat` (or `npm start`) - uses `hai_web` in XAMPP MySQL.
3. Expose port 5500 with an HTTPS tunnel:
   - Cloudflare quick tunnel: `cloudflared tunnel --url http://localhost:5500`
   - or ngrok: `ngrok http 5500`
4. Open `https://hadinajiisthebedt.github.io/HAI-WEB/admin.html`.
5. If the API URL field is shown, paste the HTTPS tunnel URL and press **Connect** (or open `admin.html?api=https://YOUR-TUNNEL-URL` once).
6. Sign in with `ADMIN_EMAIL` / `ADMIN_PASSWORD` from your local `.env`.

Notes:
- Quick tunnel URLs change when the tunnel restarts. Reconnect with the new URL when that happens (the old one is replaced automatically).
- Your PC, XAMPP, Node server and tunnel must all be running for the live site to save.
- For a URL that never changes, use a **named Cloudflare tunnel** (needs a Cloudflare account and a domain) or an **ngrok static domain** (needs a free ngrok account). Put that stable URL in the Connect field once.

## Option B - hosted API (always online)

Deploy the Node API to a host (Render/Railway/etc.) with a hosted MySQL database (`MYSQL_*` env vars) - see `render.yaml`. Set the deployed API URL in `api-config.js` (`DEPLOYED_API_URL`) or connect it once from the admin page. Then GitHub Pages works without your PC being on.

## Local only

`http://localhost:5500/admin.html` saves to XAMPP MySQL with no tunnel and no API URL needed.

## Option C - GitHub only (no server at all)

The site content can live in this repository as `content/site-content.json`:

- Public pages read that file directly from GitHub Pages.
- The admin signs in with the admin email and a **GitHub token** (fine-grained token for this repo with **Contents: Read and write**). Create it at https://github.com/settings/tokens.
- Every edit is committed to the repo automatically (Pages redeploys in about a minute).
- Contact and newsletter forms open Gmail with the message ready to send, since there is no server to store them.

To switch back to a server, connect an API URL on the admin page.
