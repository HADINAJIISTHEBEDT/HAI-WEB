"use strict";

const crypto = require("crypto");

const DEFAULT_ADMIN_EMAIL = "haisoftwareintellegence@gmail.com";

function adminEmail() {
  return String(process.env.ADMIN_EMAIL || DEFAULT_ADMIN_EMAIL).trim().toLowerCase();
}

function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString("hex");
  const hash = crypto.scryptSync(String(password), salt, 64).toString("hex");
  return "scrypt$" + salt + "$" + hash;
}

function verifyPassword(password, storedHash) {
  if (!storedHash || typeof storedHash !== "string") return false;
  const parts = storedHash.split("$");
  if (parts.length !== 3 || parts[0] !== "scrypt") return false;
  const salt = parts[1];
  const expected = Buffer.from(parts[2], "hex");
  const actual = crypto.scryptSync(String(password), salt, expected.length);
  return expected.length === actual.length && crypto.timingSafeEqual(expected, actual);
}

function createToken() {
  return crypto.randomBytes(32).toString("hex");
}

function isValidEmail(email) {
  return typeof email === "string" && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

function classifyLink(url) {
  const value = String(url || "").trim();
  if (/^mailto:/i.test(value)) return "email";
  if (/^#/.test(value)) return "anchor";
  if (/^(https?:)?\/\//i.test(value)) return "external";
  if (/^tel:/i.test(value)) return "phone";
  return "other";
}

function extractEmailTarget(url) {
  const value = String(url || "").trim();
  let match = /^mailto:([^?#]+)/i.exec(value);
  let source = match && match[1] ? decodeURIComponent(match[1]) : "";
  let query = value.indexOf("?") >= 0 ? value.slice(value.indexOf("?") + 1) : "";

  if (!source && /mail\.google\.com\/mail/i.test(value)) {
    const q = new URLSearchParams(query);
    source = q.get("to") || "";
  }
  const recipient = String(source || "").split(",")[0].trim();
  const params = new URLSearchParams(query);
  return {
    recipient: /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(recipient) ? recipient.toLowerCase() : "",
    subject: params.get("subject") || "",
    body: params.get("body") || ""
  };
}

module.exports = {
  DEFAULT_ADMIN_EMAIL,
  adminEmail,
  hashPassword,
  verifyPassword,
  createToken,
  isValidEmail,
  classifyLink,
  extractEmailTarget
};
