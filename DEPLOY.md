# Make GitHub Pages admin save to XAMPP (MySQL)

`https://hadinajiisthebedt.github.io/HAI-WEB/` is static hosting. It cannot run Node.js and cannot directly reach the MySQL database on your XAMPP PC. The GitHub Pages admin/forms must call this project's Node API over **public HTTPS**.

## Option A (XAMPP database) — use your local XAMPP as the database
1. Start XAMPP **MySQL**.
2. Start the site/API: `npm start` (or `run-web.bat`) — uses `hai_web` in XAMPP MySQL.
3. Expose port 5500 with an HTTPS tunnel (Cloudflare Tunnel / ngrok) while you want the live site to save:
   - Cloudflare quick tunnel: `cloudflared tunnel --url http://localhost:5500`
   - or ngrok: `ngrok http 5500`
4. Copy the HTTPS tunnel URL. Open:
   - `https://hadinajiisthebedt.github.io/HAI-WEB/admin.html?api=https://YOUR-TUNNEL-URL`
   This stores the API URL in that browser and connects the live admin/forms to your XAMPP-backed API.
5. Sign in with the `ADMIN_PASSWORD` from your local `.env`. Saves go to XAMPP MySQL.

Notes: the tunnel URL changes when you restart a quick tunnel; repeat step 4 with the new URL. Your PC/XAMPP/Node/tunnel must be running for the live site to save. This is the only way for GitHub Pages to use XAMPP directly.

## Option B — hosted MySQL (always online)
Deploy the Node API to a host (Render/Railway/etc.) and connect it to a hosted MySQL database using `MYSQL_*` env vars. Set `DEPLOYED_API_URL` in `api-config.js` to the deployed API URL, commit and push. See `render.yaml` for the required env vars.

## Local only
`http://localhost:5500/admin.html` saves to XAMPP MySQL with no tunnel.
