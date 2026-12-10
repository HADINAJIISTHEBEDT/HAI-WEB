"use strict";

const fs = require("fs");
const path = require("path");

const SCHEMA = fs.readFileSync(path.join(__dirname, "schema.sql"), "utf8");
const CONTENT_ID = "main";

function createFileStore(dataDir) {
  if (!fs.existsSync(dataDir)) fs.mkdirSync(dataDir, { recursive: true });

  const contentPath = path.join(dataDir, "site-content.json");
  const sessionsPath = path.join(dataDir, "sessions.json");

  function readJson(filePath, fallback) {
    if (!fs.existsSync(filePath)) return fallback;
    return JSON.parse(fs.readFileSync(filePath, "utf8"));
  }

  function writeJson(filePath, value) {
    fs.writeFileSync(filePath, JSON.stringify(value, null, 2), "utf8");
  }

  function readSessions() {
    return readJson(sessionsPath, []);
  }

  function writeSessions(rows) {
    writeJson(sessionsPath, rows);
  }

  function purgeExpiredSessions(rows) {
    const now = Date.now();
    return rows.filter(function (row) {
      return new Date(row.expires_at).getTime() > now;
    });
  }

  return {
    kind: "file",
    async getContent() {
      const row = readJson(contentPath, null);
      if (!row) return null;
      return {
        data: row.data,
        updatedAt: row.updated_at || null
      };
    },
    async saveContent(data) {
      const updatedAt = new Date().toISOString();
      writeJson(contentPath, {
        id: CONTENT_ID,
        data: data,
        updated_at: updatedAt
      });
      return updatedAt;
    },
    async createSession(token, expiresAt) {
      const rows = purgeExpiredSessions(readSessions());
      rows.push({ token: token, expires_at: expiresAt.toISOString() });
      writeSessions(rows);
    },
    async deleteSession(token) {
      const rows = purgeExpiredSessions(readSessions()).filter(function (row) {
        return row.token !== token;
      });
      writeSessions(rows);
    },
    async hasSession(token) {
      const rows = purgeExpiredSessions(readSessions());
      writeSessions(rows);
      return rows.some(function (row) {
        return row.token === token;
      });
    }
  };
}

function createPostgresStore(connectionString) {
  const { Pool } = require("pg");
  const pool = new Pool({
    connectionString: connectionString,
    ssl: process.env.PGSSL === "false" ? false : { rejectUnauthorized: false }
  });

  let initialized = false;

  async function ensureSchema() {
    if (initialized) return;
    await pool.query(SCHEMA);
    initialized = true;
  }

  return {
    kind: "postgres",
    async getContent() {
      await ensureSchema();
      const result = await pool.query(
        "SELECT payload, updated_at FROM site_content WHERE id = $1",
        [CONTENT_ID]
      );
      if (!result.rows.length) return null;
      const row = result.rows[0];
      return {
        data: typeof row.payload === "string" ? JSON.parse(row.payload) : row.payload,
        updatedAt: row.updated_at ? new Date(row.updated_at).toISOString() : null
      };
    },
    async saveContent(data) {
      await ensureSchema();
      const payload = JSON.stringify(data);
      const result = await pool.query(
        `INSERT INTO site_content (id, payload, updated_at)
         VALUES ($1, $2, NOW())
         ON CONFLICT (id) DO UPDATE
         SET payload = EXCLUDED.payload, updated_at = NOW()
         RETURNING updated_at`,
        [CONTENT_ID, payload]
      );
      return new Date(result.rows[0].updated_at).toISOString();
    },
    async createSession(token, expiresAt) {
      await ensureSchema();
      await pool.query("INSERT INTO admin_sessions (token, expires_at) VALUES ($1, $2)", [
        token,
        expiresAt.toISOString()
      ]);
    },
    async deleteSession(token) {
      await ensureSchema();
      await pool.query("DELETE FROM admin_sessions WHERE token = $1", [token]);
    },
    async hasSession(token) {
      await ensureSchema();
      await pool.query("DELETE FROM admin_sessions WHERE expires_at <= NOW()");
      const result = await pool.query("SELECT token FROM admin_sessions WHERE token = $1", [token]);
      return result.rows.length > 0;
    }
  };
}

function createStore() {
  const databaseUrl = process.env.DATABASE_URL;
  if (databaseUrl) {
    return createPostgresStore(databaseUrl);
  }

  const dataDir = process.env.DATA_DIR || path.join(__dirname, "..", "data");
  return createFileStore(dataDir);
}

module.exports = {
  createStore,
  CONTENT_ID
};
