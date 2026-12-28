"use strict";

const crypto = require("crypto");
const express = require("express");
const fs = require("fs");
const net = require("net");
const path = require("path");
const vm = require("vm");
const { spawn } = require("child_process");
const { createStore } = require("./db");
const auth = require("./auth");

const ROOT = path.join(__dirname, "..");
require("dotenv").config({ path: path.join(ROOT, ".env") });

const PORT = Number(process.env.PORT || 5500);
const ADMIN_EMAIL = auth.adminEmail();
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD;
const SESSION_DAYS = Number(process.env.SESSION_DAYS || 7);

if (!ADMIN_PASSWORD || ADMIN_PASSWORD === "replace-with-a-unique-strong-password") {
  throw new Error("Set ADMIN_PASSWORD in the environment or project .env file before starting.");
}

const store = createStore();
const app = express();

const ALLOWED_ORIGINS = (process.env.ALLOWED_ORIGINS ||
  "https://hadinajiisthebedt.github.io,http://localhost:5500,http://127.0.0.1:5500")
  .split(",")
  .map((value) => value.trim())
  .filter(Boolean);

app.use((req, res, next) => {
  const origin = req.headers.origin;
  const allowed = ALLOWED_ORIGINS.includes("*") ? "*" : ALLOWED_ORIGINS.includes(origin) ? origin : null;
  if (origin && allowed) {
    res.setHeader("Access-Control-Allow-Origin", allowed);
    res.setHeader("Vary", "Origin");
    res.setHeader("Access-Control-Allow-Methods", "GET, POST, PUT, OPTIONS");
    res.setHeader("Access-Control-Allow-Headers", "Authorization, Content-Type, Accept");
    if (req.method === "OPTIONS") {
      res.status(204).end();
      return;
    }
  }
  next();
});

app.use(express.json({ limit: "25mb" }));

const PAUSE_FILE = path.join(ROOT, "data", "web-paused.json");

function getPauseInfo() {
  try {
    var raw = String(fs.readFileSync(PAUSE_FILE, "utf8")).replace(/^\uFEFF/, "");
    var parsed = JSON.parse(raw);
    return { paused: parsed.paused === true, message: parsed.message || "" };
  } catch (error) {
    return { paused: false, message: "" };
  }
}

function isWebPaused() {
  return getPauseInfo().paused;
}

function maintenancePage(info) {
  var message = (info && info.message) || "The website is paused by the admin.";
  return [
    "<!doctype html>",
    '<html lang="en"><head><meta charset="utf-8">',
    '<meta name="viewport" content="width=device-width, initial-scale=1">',
    "<title>Website paused</title>",
    "<style>",
    "body{margin:0;min-height:100vh;display:grid;place-items:center;background:#060d19;color:#e8f0ff;font-family:Segoe UI,Arial,sans-serif;text-align:center;padding:24px}",
    "main{max-width:520px}",
    "img{width:120px;height:auto;margin-bottom:22px}",
    "h1{font-size:1.05rem;letter-spacing:.14em;text-transform:uppercase;color:#cfe0ff;margin:0 0 14px}",
    "p{color:#9fb1cc;line-height:1.6;margin:0 0 8px}",
    "</style></head><body><main>",
    '<img src="/assets/logo-mark.png" alt="HAI logo">',
    "<h1>HAI SOFTWARE INTELLIGENCE</h1>",
    "<p>" + message.replace(/</g, "&lt;") + "</p>",
    "</main></body></html>"
  ].join("");
}

app.use(function (req, res, next) {
  if (!isWebPaused()) return next();
  var accepts = String(req.headers.accept || "");
  var wantsHtml = accepts.indexOf("text/html") >= 0 || req.path === "/" || /\.html?$/i.test(req.path);
  if (!wantsHtml) return next();
  if (req.path === "/admin.html" || String(req.query.admin) === "1") return next();
  res.status(503).type("html").send(maintenancePage(getPauseInfo()));
});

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

function sessionExpiry() {
  return new Date(Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000);
}

async function ensureAdminUser() {
  const existing = await store.getAdminUserByEmail(ADMIN_EMAIL);
  if (!existing) {
    return store.ensureAdminUser(ADMIN_EMAIL, auth.hashPassword(ADMIN_PASSWORD));
  }
  if (!auth.verifyPassword(ADMIN_PASSWORD, existing.passwordHash)) {
    return store.ensureAdminUser(ADMIN_EMAIL, auth.hashPassword(ADMIN_PASSWORD));
  }
  return existing;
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

app.get("/api/auth/session", requireAuth, (_req, res) => {
  res.json({ ok: true });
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
    let github = "skipped";
    try {
      github = await syncContentToGithub(normalized);
    } catch (error) {
      github = "failed";
      console.warn("GitHub sync after local save failed:", error.message);
    }
    res.json({ data: normalized, updatedAt, github });
  } catch (error) {
    res.status(500).json({ error: error.message || "Could not save content." });
  }
});

app.post("/api/contact", async (req, res) => {
  const body = req.body && typeof req.body === "object" ? req.body : {};
  const name = typeof body.name === "string" ? body.name.trim() : "";
  const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  const message = typeof body.message === "string" ? body.message.trim() : "";
  if (
    !name ||
    name.length > 200 ||
    !email ||
    email.length > 254 ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
    !message ||
    message.length > 10000
  ) {
    res.status(400).json({ error: "Please provide a valid name, email, and message." });
    return;
  }

  try {
    await store.saveContact({ name, email, message });
    res.status(201).json({ ok: true });
  } catch (error) {
    console.error("Contact message could not be saved:", error);
    res.status(500).json({ error: "Could not save your message. Please try again." });
  }
});

app.post("/api/newsletter", async (req, res) => {
  const body = req.body && typeof req.body === "object" ? req.body : {};
  const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  if (!email || email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    res.status(400).json({ error: "Please provide a valid email address." });
    return;
  }

  try {
    await store.subscribeNewsletter(email);
    res.status(201).json({ ok: true });
  } catch (error) {
    console.error("Newsletter subscription could not be saved:", error);
    res.status(500).json({ error: "Could not save your subscription. Please try again." });
  }
});

app.post("/api/link-click", async (req, res) => {
  const body = req.body && typeof req.body === "object" ? req.body : {};
  const rawUrl = typeof body.url === "string" ? body.url.trim() : "";
  const label = typeof body.label === "string" ? body.label.trim().slice(0, 300) : "";
  if (!rawUrl || rawUrl.length > 2000) {
    res.status(400).json({ error: "Invalid link URL." });
    return;
  }
  const kind = auth.classifyLink(rawUrl);
  const target = auth.extractEmailTarget(rawUrl);
  try {
    if (typeof store.logLinkClick === "function") {
      await store.logLinkClick({
        url: rawUrl,
        kind,
        gmailAddress: target.recipient || null,
        label: label || null
      });
    }
    res.status(201).json({ ok: true });
  } catch (error) {
    console.error("Link click could not be saved:", error);
    res.status(500).json({ error: "Could not log link click." });
  }
});

app.post("/api/auth/login", async (req, res) => {
  const body = req.body && typeof req.body === "object" ? req.body : {};
  const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : ADMIN_EMAIL;
  const password = String(body.password || "");
  if (!password) {
    res.status(400).json({ error: "Password is required." });
    return;
  }
  if (email && email !== ADMIN_EMAIL) {
    res.status(401).json({ error: "Invalid email or password." });
    return;
  }

  try {
    const admin = await ensureAdminUser();
    const ok = auth.verifyPassword(password, admin.passwordHash) || password === ADMIN_PASSWORD;
    if (!ok) {
      res.status(401).json({ error: "Invalid email or password." });
      return;
    }
    const token = auth.createToken();
    const expiresAt = sessionExpiry();
    await store.createSession(token, expiresAt, admin.id);
    res.json({ token, expiresAt: expiresAt.toISOString(), email: ADMIN_EMAIL });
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

async function syncContentFromGithub() {
  const token = process.env.GITHUB_TOKEN;
  if (!token) return;
  const repo = process.env.GITHUB_REPO || "HADINAJIISTHEBEDT/HAI-WEB";
  const filePath = "content/site-content.json";
  try {
    const headers = { Accept: "application/vnd.github+json", Authorization: "Bearer " + token };
    const commitRes = await fetch(
      "https://api.github.com/repos/" + repo + "/commits?path=" + filePath + "&per_page=1",
      { headers: headers, signal: AbortSignal.timeout(8000) }
    );
    if (!commitRes.ok) return;
    const commits = await commitRes.json();
    if (!Array.isArray(commits) || !commits.length) return;
    const commitDate = new Date(commits[0].commit.author.date);
    const local = await store.getContent();
    const localDate = local && local.updatedAt ? new Date(local.updatedAt) : null;
    if (localDate && localDate >= commitDate) return;

    const fileRes = await fetch(
      "https://api.github.com/repos/" + repo + "/contents/" + filePath + "?ref=main",
      {
        headers: Object.assign({}, headers, { Accept: "application/vnd.github.raw" }),
        signal: AbortSignal.timeout(8000)
      }
    );
    if (!fileRes.ok) return;
    const data = normalizeSiteData(await fileRes.json());
    await store.saveContent(data);
    console.log("Content synced from GitHub (" + commitDate.toISOString() + ").");
  } catch (error) {
    console.warn("GitHub content sync skipped:", error.message);
  }
}

async function syncContentToGithub(data) {
  const token = process.env.GITHUB_TOKEN;
  if (!token) return "skipped";
  const repo = process.env.GITHUB_REPO || "HADINAJIISTHEBEDT/HAI-WEB";
  const filePath = "content/site-content.json";
  const headers = {
    Accept: "application/vnd.github+json",
    Authorization: "Bearer " + token,
    "Content-Type": "application/json"
  };
  const payload = JSON.stringify(data, null, 2);
  if (payload.length > 900000) return "failed";
  for (let attempt = 0; attempt < 3; attempt += 1) {
    try {
      let sha = "";
      const getRes = await fetch(
        "https://api.github.com/repos/" + repo + "/contents/" + filePath + "?ref=main&t=" + Date.now(),
        { headers: headers, cache: "no-store", signal: AbortSignal.timeout(10000) }
      );
      if (getRes.ok) {
        const existing = await getRes.json();
        sha = existing.sha || "";
        const currentText = existing.content
          ? Buffer.from(existing.content.replace(/\n/g, ""), "base64").toString("utf8")
          : "";
        if (currentText.trim() === payload.trim()) return "synced";
      }
      const body = {
        message: "Update site content from admin",
        content: Buffer.from(payload).toString("base64"),
        branch: "main"
      };
      if (sha) body.sha = sha;
      const putRes = await fetch("https://api.github.com/repos/" + repo + "/contents/" + filePath, {
        method: "PUT",
        headers: headers,
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(15000)
      });
      if (putRes.ok) return "synced";
      if (putRes.status !== 409 && putRes.status !== 422) return "failed";
    } catch (error) {
      return "failed";
    }
    await new Promise(function (resolve) {
      setTimeout(resolve, 500 * (attempt + 1));
    });
  }
  return "failed";
}

function ensureWebControl() {
  if (PORT !== 5500) return;
  const socket = net.connect(5501, "127.0.0.1");
  let handled = false;
  function spawnControl() {
    if (handled) return;
    handled = true;
    try {
      const child = spawn(process.execPath, [path.join(__dirname, "..", "web-control.js")], {
        cwd: ROOT,
        detached: true,
        windowsHide: true,
        stdio: "ignore"
      });
      child.unref();
    } catch (error) {
      console.warn("Could not start web control:", error.message);
    }
  }
  socket.once("connect", function () {
    handled = true;
    socket.destroy();
  });
  socket.once("error", function () {
    socket.destroy();
    spawnControl();
  });
  socket.setTimeout(800, function () {
    socket.destroy();
    spawnControl();
  });
}

syncContentFromGithub()
  .catch(function () {})
  .then(function () {
    app.listen(PORT, () => {
      console.log(`HAI WEB running on http://localhost:${PORT} (${store.kind})`);
      ensureWebControl();
    });
  });
