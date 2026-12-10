"use strict";

const crypto = require("crypto");
const express = require("express");
const fs = require("fs");
const path = require("path");
const vm = require("vm");
const { createStore } = require("./db");

const ROOT = path.join(__dirname, "..");
require("dotenv").config({ path: path.join(ROOT, ".env") });

const PORT = Number(process.env.PORT || 5500);
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD;
const SESSION_DAYS = Number(process.env.SESSION_DAYS || 7);

if (!ADMIN_PASSWORD || ADMIN_PASSWORD === "replace-with-a-unique-strong-password") {
  throw new Error("Set ADMIN_PASSWORD in the environment or project .env file before starting.");
}

const store = createStore();
const app = express();

app.use(express.json({ limit: "25mb" }));

function readDataModule() {
  const source = fs.readFileSync(path.join(ROOT, "data.js"), "utf8");
  const sandbox = { window: {} };
  vm.runInNewContext(source, sandbox);
  return sandbox.window.HaiSiteData;
}

function defaultSiteData() {
  return readDataModule().DEFAULT_SITE_DATA;
}

function normalizeSiteData(data) {
  return readDataModule().normalize(data);
}

function createToken() {
  return crypto.randomBytes(32).toString("hex");
}

function sessionExpiry() {
  return new Date(Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000);
}

async function requireAuth(req, res, next) {
  const header = req.headers.authorization || "";
  const token = header.startsWith("Bearer ") ? header.slice(7).trim() : "";
  if (!token) {
    res.status(401).json({ error: "Authentication required." });
    return;
  }
  try {
    const valid = await store.hasSession(token);
    if (!valid) {
      res.status(401).json({ error: "Session expired or invalid." });
      return;
    }
    req.authToken = token;
    next();
  } catch (error) {
    res.status(500).json({ error: "Auth check failed." });
  }
}

app.get("/api/health", async (_req, res) => {
  res.json({ ok: true, database: store.kind });
});

app.get("/api/content", async (_req, res) => {
  try {
    const row = await store.getContent();
    if (!row) {
      res.json({ data: normalizeSiteData(defaultSiteData()), updatedAt: null, source: "default" });
      return;
    }
    res.json({
      data: normalizeSiteData(row.data),
      updatedAt: row.updatedAt,
      source: "database"
    });
  } catch (error) {
    res.status(500).json({ error: error.message || "Could not load content." });
  }
});

app.put("/api/content", requireAuth, async (req, res) => {
  try {
    const normalized = normalizeSiteData(req.body || {});
    const updatedAt = await store.saveContent(normalized);
    res.json({ data: normalized, updatedAt });
  } catch (error) {
    res.status(500).json({ error: error.message || "Could not save content." });
  }
});

app.post("/api/auth/login", async (req, res) => {
  const password = String((req.body && req.body.password) || "");
  if (!password || password !== ADMIN_PASSWORD) {
    res.status(401).json({ error: "Invalid password." });
    return;
  }

  try {
    const token = createToken();
    const expiresAt = sessionExpiry();
    await store.createSession(token, expiresAt);
    res.json({ token, expiresAt: expiresAt.toISOString() });
  } catch (error) {
    res.status(500).json({ error: error.message || "Login failed." });
  }
});

app.post("/api/auth/logout", requireAuth, async (req, res) => {
  try {
    await store.deleteSession(req.authToken);
    res.json({ ok: true });
  } catch (error) {
    res.status(500).json({ error: error.message || "Logout failed." });
  }
});

app.use(express.static(ROOT));

app.get("*", (_req, res) => {
  res.sendFile(path.join(ROOT, "index.html"));
});

app.listen(PORT, () => {
  console.log(`HAI WEB running on http://localhost:${PORT} (${store.kind})`);
});
