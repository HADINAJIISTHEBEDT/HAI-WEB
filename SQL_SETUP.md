# XAMPP MySQL setup

The site uses its existing Node.js API to connect to MySQL. XAMPP runs the MySQL service; Node.js runs the website and API. Do not put database credentials in browser JavaScript.

## One-time setup

1. Start **MySQL** in the XAMPP Control Panel.
2. Open phpMyAdmin at `http://localhost/phpmyadmin`, create a database named `hai_web` with the `utf8mb4_general_ci` collation, then select that database and import [`server/mysql-schema.sql`](./server/mysql-schema.sql). The API also creates these tables on startup.
3. In the project folder, copy `.env.example` to `.env` if `.env` does not already exist. Set `ADMIN_EMAIL` and a unique `ADMIN_PASSWORD` and check the `MYSQL_HOST`, `MYSQL_PORT`, `MYSQL_DATABASE`, `MYSQL_USER`, and `MYSQL_PASSWORD` values. A default XAMPP install commonly uses `root` with an empty password; use your own MySQL credentials if configured differently.
4. Install dependencies once with `npm install`.
5. Start the website with `run-web.bat` (starts the web control + Node API so the admin Run Web / Stop Web menu works) or `npm start`, then open `http://localhost:5500`. Sign in at `http://localhost:5500/admin.html` with your `ADMIN_EMAIL` and `ADMIN_PASSWORD`.

The API stores editable website content and admin sessions in MySQL. Contact messages are stored in `contact_messages` and newsletter addresses in `newsletter_subscribers`; repeated newsletter signups do not create duplicate rows.

## Existing `.env`

If `.env` already exists, keep it private and add/update the `MYSQL_*` settings there. Setting `MYSQL_DATABASE` makes the app use MySQL even if an old `DATABASE_URL` is also present. Never put a database password in `index.html`, `api-service.js`, or other public files.

This setup is local to the computer running XAMPP. GitHub Pages cannot connect to your local database; a public deployment needs a reachable server/API and a secured, remotely hosted database.
