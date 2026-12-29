"use strict";

const fs = require("fs");
const path = require("path");

const SCHEMA = fs.readFileSync(path.join(__dirname, "schema.sql"), "utf8");
const MYSQL_SCHEMA = fs.readFileSync(path.join(__dirname, "mysql-schema.sql"), "utf8");
const CONTENT_ID = "main";

function nowIso() {
  return new Date().toISOString();
}

function asArray(v){ return Array.isArray(v)?v:[]; }
function asObj(v){ return v && typeof v==='object' && !Array.isArray(v) ? v : {}; }
function jsonVal(v){ return JSON.stringify(v == null ? null : v); }
function textVal(v){ return v == null ? '' : String(v); }

function normalizedRows(data){
  const d = asObj(data);
  const settings = {
    id: CONTENT_ID,
    company_name: textVal(d.companyName),
    tagline: textVal(d.tagline),
    logo_url: d.logoUrl || null,
    hero_image_url: d.heroImageUrl || null,
    primary_color: textVal(d.primaryColor || '#1e72ff'),
    default_language: textVal(d.defaultLanguage || 'en'),
    footer_order: jsonVal(asArray(d.footerOrder).length ? d.footerOrder : ['brand','links','social']),
    contact_block: jsonVal(asObj(d.contactBlock)),
    newsletter_block: jsonVal(asObj(d.newsletterBlock)),
    badges: jsonVal(asArray(d.badges))
  };
  const sections = asArray(d.sections).map((section, idx) => ({
    id: textVal(section.id || ('section_' + (idx+1))),
    section_type: textVal(section.type || 'custom'),
    title: textVal(section.title || ''),
    description: textVal(section.description || ''),
    enabled: section.enabled === false ? 0 : 1,
    sort_order: idx,
    buttons: jsonVal(asArray(section.buttons)),
    image_url: section.imageUrl || null,
    i18n: jsonVal(asObj(section.i18n))
  }));
  const items = [];
  asArray(d.sections).forEach((section, sIdx) => {
    const sectionId = textVal(section.id || ('section_' + (sIdx+1)));
    asArray(section.items).forEach((item, iIdx) => {
      items.push({
        id: textVal(sectionId + '__' + (item.id || ('item_' + (iIdx+1)))),
        section_id: sectionId,
        sort_order: iIdx,
        title: textVal(item.title || ''),
        description: textVal(item.description || ''),
        url: item.url || null,
        action_type: item.actionType || null,
        item_json: JSON.stringify(item || {})
      });
    });
  });
  const links = [];
  asArray(d.footerLinks).forEach((item, iIdx) => {
    links.push({ id: textVal('footer__' + (item.id || (iIdx+1))), scope:'footer', owner_id:'footer', item_index:iIdx, label:textVal(item.label||''), url:textVal(item.href||''), meta: jsonVal(item||{}) });
  });
  asArray(d.socialLinks).forEach((item, iIdx) => {
    links.push({ id: textVal('social__' + (item.id || (iIdx+1))), scope:'social', owner_id:'social', item_index:iIdx, label:textVal(item.label||item.platform||''), url:textVal(item.url||''), meta: jsonVal(item||{}) });
  });
  asArray(d.heroCtas).forEach((item, iIdx) => {
    links.push({ id: textVal('hero_cta__' + (item.id || (iIdx+1))), scope:'hero_cta', owner_id:'hero', item_index:iIdx, label:textVal(item.label||''), url:textVal(item.href||''), meta: jsonVal(item||{}) });
  });
  asArray(d.sections).forEach((section, sIdx) => {
    const sectionId = textVal(section.id || ('section_' + (sIdx+1)));
    asArray(section.items).forEach((item, iIdx) => {
      const url = textVal(item.url || item.videoUrl || item.actionUrl || '');
      if (url) links.push({ id: textVal('section_item__' + sectionId + '__' + (item.id || (iIdx+1))), scope:'section_item', owner_id:sectionId, item_index:iIdx, label:textVal(item.title||item.actionLabel||''), url:url, meta: jsonVal({actionType:item.actionType||null, actionLabel:item.actionLabel||null}) });
    });
  });
  const translations = [];
  const tr = asObj(d.translations);
  Object.keys(tr).forEach((lang) => {
    translations.push({ language: textVal(lang), translation_key: 'bundle', value: jsonVal(tr[lang]) });
  });
  const overrides = [];
  const ov = asObj(d.textOverridesByLanguage);
  Object.keys(ov).forEach((lang) => {
    const langMap = asObj(ov[lang]);
    Object.keys(langMap).forEach((k) => { overrides.push({ language: textVal(lang), override_key: textVal(k), value: textVal(langMap[k]) }); });
  });
  const flatOv = asObj(d.textOverrides);
  Object.keys(flatOv).forEach((k) => { overrides.push({ language: 'global', override_key: textVal(k), value: textVal(flatOv[k]) }); });
  const imageOverrides = [];
  const io = asObj(d.imageOverrides);
  Object.keys(io).forEach((k)=>{ imageOverrides.push({ override_key:textVal(k), value: textVal(io[k]) }); });
  const ha = asObj(d.heroAds);
  const heroAds = {
    enabled: ha.enabled === true ? 1 : 0,
    slides: asArray(ha.slides).map((slide, idx) => {
      const s = asObj(slide);
      return {
        id: textVal(s.id || ('hero_ad_' + (idx + 1))),
        title: textVal(s.title || ''),
        description: textVal(s.description || ''),
        image_url: (Array.isArray(s.images) && s.images[0]) || s.imageUrl || null,
        video_url: s.videoUrl || null,
        video_type: textVal(s.videoType || 'youtube'),
        button_text: textVal(s.buttonText || ''),
        button_url: textVal(s.buttonUrl || ''),
        font_family: textVal(s.fontFamily || 'system-ui'),
        font_size: textVal(s.fontSize || '1.15rem'),
        text_color: textVal(s.textColor || '#ffffff'),
        bg_color: textVal(s.bgColor || 'rgba(0, 0, 0, 0.5)'),
        sort_order: typeof s.sortOrder === 'number' ? s.sortOrder : idx,
        enabled: s.enabled === false ? 0 : 1,
        slide_json: JSON.stringify(s)
      };
    })
  };
  const customButtons = asArray(d.customButtons).map((btn, idx) => {
    const b = asObj(btn);
    return {
      id: textVal(b.id || ('custom_btn_' + (idx + 1))),
      label: textVal(b.label || 'Button'),
      href: textVal(b.href || '#contact'),
      btn_style: textVal(b.style || 'primary'),
      zone: textVal(b.zone || 'hero'),
      sort_order: typeof b.sortOrder === 'number' ? b.sortOrder : idx,
      enabled: b.enabled === false ? 0 : 1,
      btn_json: JSON.stringify(b)
    };
  });
  return { settings, sections, items, links, translations, overrides, imageOverrides, heroAds, customButtons };
}

function classifyLinkUrl(url){
  const v=String(url||'');
  if(/^mailto:/i.test(v)) return 'email';
  if(/^#/.test(v)) return 'anchor';
  if(/^tel:/i.test(v)) return 'phone';
  if(/^(https?:)?\/\//i.test(v) || v.startsWith('/')) return /gmail/i.test(v) ? 'email' : 'external';
  return 'other';
}
function extractGmail(url){
  try {
    const v=String(url||'');
    const m=/^mailto:([^?#]+)/i.exec(v);
    let addr = m ? decodeURIComponent(m[1]).split(',')[0].trim().toLowerCase() : '';
    const q=v.indexOf('?')>=0?new URLSearchParams(v.slice(v.indexOf('?')+1)):null;
    if(!addr && /mail\.google\.com\/mail/i.test(v) && q) addr=(q.get('to')||'').split(',')[0].trim().toLowerCase();
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(addr) ? addr : '';
  } catch(e){ return ''; }
}


function createFileStore(dataDir) {
  if (!fs.existsSync(dataDir)) fs.mkdirSync(dataDir, { recursive: true });

  const contentPath = path.join(dataDir, "site-content.json");
  const sessionsPath = path.join(dataDir, "sessions.json");
  const usersPath = path.join(dataDir, "admin-users.json");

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
  function readUsers() {
    return readJson(usersPath, []);
  }
  function writeUsers(rows) {
    writeJson(usersPath, rows);
  }
  function appendJson(fileName, value) {
    const filePath = path.join(dataDir, fileName);
    const rows = readJson(filePath, []);
    rows.push(value);
    writeJson(filePath, rows);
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
      return { data: row.data, updatedAt: row.updated_at || null };
    },
    async saveContent(data) {
      const updatedAt = nowIso();
      writeJson(contentPath, { id: CONTENT_ID, data: data, updated_at: updatedAt });
      // also persist normalized table-like JSON for local/dev visibility
      writeJson(path.join(dataDir, "site-normalized.json"), normalizedRows(data));
      return updatedAt;
    },
    async ensureAdminUser(email, passwordHash) {
      const rows = readUsers();
      let row = rows.find(function (item) { return item.email === email; });
      if (!row) {
        row = {
          id: rows.length ? Math.max.apply(null, rows.map(function (item) { return Number(item.id) || 0; })) + 1 : 1,
          email: email,
          password_hash: passwordHash,
          created_at: nowIso(),
          updated_at: nowIso()
        };
        rows.push(row);
        writeUsers(rows);
      } else if (passwordHash && row.password_hash !== passwordHash) {
        row.password_hash = passwordHash;
        row.updated_at = nowIso();
        writeUsers(rows);
      }
      return { id: row.id, email: row.email, passwordHash: row.password_hash };
    },
    async getAdminUserByEmail(email) {
      const row = readUsers().find(function (item) { return item.email === email; });
      if (!row) return null;
      return { id: row.id, email: row.email, passwordHash: row.password_hash };
    },
    async createSession(token, expiresAt, adminId) {
      const rows = purgeExpiredSessions(readSessions());
      rows.push({ token: token, admin_id: adminId || null, expires_at: expiresAt.toISOString(), created_at: nowIso() });
      writeSessions(rows);
    },
    async deleteSession(token) {
      writeSessions(purgeExpiredSessions(readSessions()).filter(function (row) { return row.token !== token; }));
    },
    async hasSession(token) {
      const rows = purgeExpiredSessions(readSessions());
      writeSessions(rows);
      return rows.some(function (row) { return row.token === token; });
    },
    async saveContact(contact) {
      appendJson("contact-messages.json", { name: contact.name, email: contact.email, message: contact.message, created_at: nowIso() });
    },
    async subscribeNewsletter(email) {
      const filePath = path.join(dataDir, "newsletter-subscribers.json");
      const rows = readJson(filePath, []);
      if (rows.some(function (row) { return row.email === email; })) return;
      rows.push({ email: email, created_at: nowIso() });
      writeJson(filePath, rows);
    },
    async logLinkClick(event) {
      appendJson("link-click-events.json", {
        link_url: event.url,
        link_kind: event.kind,
        gmail_address: event.gmailAddress || null,
        link_label: event.label || null,
        created_at: nowIso()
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
    const migrations = [
      "ALTER TABLE admin_sessions ADD COLUMN IF NOT EXISTS admin_id BIGINT",
      "ALTER TABLE admin_sessions ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()"
    ];
    for (const statement of migrations) {
      try {
        await pool.query(statement);
      } catch (error) {
        // column already exists or is not supported; keep going
      }
    }
    initialized = true;
  }

  return {
    kind: "postgres",
    async getContent() {
      await ensureSchema();
      const result = await pool.query("SELECT payload, updated_at FROM site_content WHERE id = $1", [CONTENT_ID]);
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
      const client = await pool.connect();
      try {
        await client.query('BEGIN');
        const result = await client.query(
          `INSERT INTO site_content (id, payload, updated_at)
           VALUES ($1, $2, NOW())
           ON CONFLICT (id) DO UPDATE
           SET payload = EXCLUDED.payload, updated_at = NOW()
           RETURNING updated_at`,
          [CONTENT_ID, payload]
        );
        const n = normalizedRows(data);
        await client.query(
          `INSERT INTO site_settings (id, company_name, tagline, logo_url, hero_image_url, primary_color, default_language, footer_order, contact_block, newsletter_block, badges, updated_at)
           VALUES ($1,$2,$3,$4,$5,$6,$7,$8::jsonb,$9::jsonb,$10::jsonb,$11::jsonb,NOW())
           ON CONFLICT (id) DO UPDATE SET company_name=EXCLUDED.company_name, tagline=EXCLUDED.tagline, logo_url=EXCLUDED.logo_url, hero_image_url=EXCLUDED.hero_image_url, primary_color=EXCLUDED.primary_color, default_language=EXCLUDED.default_language, footer_order=EXCLUDED.footer_order, contact_block=EXCLUDED.contact_block, newsletter_block=EXCLUDED.newsletter_block, badges=EXCLUDED.badges, updated_at=NOW()`,
          [n.settings.id, n.settings.company_name, n.settings.tagline, n.settings.logo_url, n.settings.hero_image_url, n.settings.primary_color, n.settings.default_language, n.settings.footer_order, n.settings.contact_block, n.settings.newsletter_block, n.settings.badges]
        );
        await client.query('DELETE FROM site_section_items');
        await client.query('DELETE FROM site_sections');
        for (const srow of n.sections) {
          await client.query(`INSERT INTO site_sections (id, section_type, title, description, enabled, sort_order, buttons, image_url, i18n, updated_at) VALUES ($1,$2,$3,$4,$5,$6,$7::jsonb,$8,$9::jsonb,NOW())`, [srow.id,srow.section_type,srow.title,srow.description,!!srow.enabled,srow.sort_order,srow.buttons,srow.image_url,srow.i18n]);
        }
        for (const it of n.items) {
          await client.query(`INSERT INTO site_section_items (id, section_id, sort_order, title, description, url, action_type, item_json) VALUES ($1,$2,$3,$4,$5,$6,$7,$8)`, [it.id,it.section_id,it.sort_order,it.title,it.description,it.url,it.action_type,it.item_json]);
        }
        await client.query('DELETE FROM site_links');
        for (const l of n.links) {
          await client.query(`INSERT INTO site_links (id, scope, owner_id, item_index, label, url, link_kind, gmail_address, link_meta) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9::jsonb)`, [l.id,l.scope,l.owner_id,l.item_index,l.label,l.url,classifyLinkUrl(l.url),extractGmail(l.url)||null,l.meta]);
        }
        await client.query('DELETE FROM site_translations');
        for (const t of n.translations) {
          await client.query(`INSERT INTO site_translations (language, translation_key, value) VALUES ($1,$2,$3::jsonb) ON CONFLICT (language, translation_key) DO UPDATE SET value=EXCLUDED.value`, [t.language,t.translation_key,t.value]);
        }
        await client.query('DELETE FROM site_text_overrides');
        for (const o of n.overrides) {
          await client.query(`INSERT INTO site_text_overrides (language, override_key, value) VALUES ($1,$2,$3) ON CONFLICT (language, override_key) DO UPDATE SET value=EXCLUDED.value`, [o.language,o.override_key,o.value]);
        }
        await client.query('DELETE FROM site_image_overrides');
        for (const io of n.imageOverrides) {
          await client.query(`INSERT INTO site_image_overrides (override_key, value) VALUES ($1,$2) ON CONFLICT (override_key) DO UPDATE SET value=EXCLUDED.value`, [io.override_key,io.value]);
        }
        await client.query('DELETE FROM site_hero_ad_slides');
        await client.query('DELETE FROM site_hero_ads');
        await client.query(
          `INSERT INTO site_hero_ads (id, enabled, updated_at) VALUES ($1,$2,NOW())
           ON CONFLICT (id) DO UPDATE SET enabled=EXCLUDED.enabled, updated_at=NOW()`,
          [CONTENT_ID, !!n.heroAds.enabled]
        );
        for (const sl of n.heroAds.slides) {
          await client.query(
            `INSERT INTO site_hero_ad_slides (id, title, description, image_url, video_url, video_type, button_text, button_url, font_family, font_size, text_color, bg_color, sort_order, enabled, slide_json)
             VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15)`,
            [sl.id, sl.title, sl.description, sl.image_url, sl.video_url, sl.video_type, sl.button_text, sl.button_url, sl.font_family, sl.font_size, sl.text_color, sl.bg_color, sl.sort_order, !!sl.enabled, sl.slide_json]
          );
        }
        await client.query('DELETE FROM site_custom_buttons');
        for (const cb of n.customButtons) {
          await client.query(
            `INSERT INTO site_custom_buttons (id, label, href, btn_style, zone, sort_order, enabled, btn_json)
             VALUES ($1,$2,$3,$4,$5,$6,$7,$8)`,
            [cb.id, cb.label, cb.href, cb.btn_style, cb.zone, cb.sort_order, !!cb.enabled, cb.btn_json]
          );
        }
        await client.query('COMMIT');
        return new Date(result.rows[0].updated_at).toISOString();
      } catch (err) {
        await client.query('ROLLBACK');
        throw err;
      } finally {
        client.release();
      }
    },
    async ensureAdminUser(email, passwordHash) {
      await ensureSchema();
      const existing = await pool.query("SELECT id, email, password_hash FROM admin_users WHERE email = $1", [email]);
      if (!existing.rows.length) {
        const inserted = await pool.query(
          "INSERT INTO admin_users (email, password_hash) VALUES ($1, $2) RETURNING id, email, password_hash",
          [email, passwordHash]
        );
        const row = inserted.rows[0];
        return { id: row.id, email: row.email, passwordHash: row.password_hash };
      }
      const row = existing.rows[0];
      if (passwordHash && row.password_hash !== passwordHash) {
        await pool.query("UPDATE admin_users SET password_hash = $1, updated_at = NOW() WHERE id = $2", [passwordHash, row.id]);
        row.password_hash = passwordHash;
      }
      return { id: row.id, email: row.email, passwordHash: row.password_hash };
    },
    async getAdminUserByEmail(email) {
      await ensureSchema();
      const result = await pool.query("SELECT id, email, password_hash FROM admin_users WHERE email = $1", [email]);
      if (!result.rows.length) return null;
      const row = result.rows[0];
      return { id: row.id, email: row.email, passwordHash: row.password_hash };
    },
    async createSession(token, expiresAt, adminId) {
      await ensureSchema();
      await pool.query("INSERT INTO admin_sessions (token, admin_id, expires_at) VALUES ($1, $2, $3)", [
        token,
        adminId || null,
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
    },
    async saveContact(contact) {
      await ensureSchema();
      await pool.query("INSERT INTO contact_messages (name, email, message) VALUES ($1, $2, $3)", [contact.name, contact.email, contact.message]);
    },
    async subscribeNewsletter(email) {
      await ensureSchema();
      await pool.query("INSERT INTO newsletter_subscribers (email) VALUES ($1) ON CONFLICT (email) DO NOTHING", [email]);
    },
    async logLinkClick(event) {
      await ensureSchema();
      await pool.query(
        "INSERT INTO link_click_events (link_url, link_kind, gmail_address, link_label) VALUES ($1, $2, $3, $4)",
        [event.url, event.kind, event.gmailAddress || null, event.label || null]
      );
    }
  };
}

function createMysqlStore() {
  const mysql = require("mysql2/promise");
  const pool = mysql.createPool({
    host: process.env.MYSQL_HOST || "127.0.0.1",
    port: Number(process.env.MYSQL_PORT || 3306),
    user: process.env.MYSQL_USER || "root",
    password: process.env.MYSQL_PASSWORD || "",
    database: process.env.MYSQL_DATABASE,
    waitForConnections: true,
    connectionLimit: 10,
    charset: "utf8mb4"
  });

  let initialized = false;
  async function ensureSchema() {
    if (initialized) return;
    for (const statement of MYSQL_SCHEMA.split(";").map((part) => part.trim()).filter(Boolean)) {
      await pool.query(statement);
    }
    const migrations = [
      "ALTER TABLE admin_sessions ADD COLUMN admin_id BIGINT UNSIGNED NULL",
      "ALTER TABLE admin_sessions ADD COLUMN created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP",
      "ALTER TABLE site_settings ADD COLUMN updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP",
      "ALTER TABLE site_sections ADD COLUMN updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP",
      "ALTER TABLE site_content MODIFY payload LONGTEXT NOT NULL"
    ];
    for (const statement of migrations) {
      try {
        await pool.query(statement);
      } catch (error) {
        // column already exists; migration is idempotent
      }
    }
    initialized = true;
  }

  return {
    kind: "mysql",
    async getContent() {
      await ensureSchema();
      const [rows] = await pool.query("SELECT payload, updated_at FROM site_content WHERE id = ?", [CONTENT_ID]);
      if (!rows.length) return null;
      const row = rows[0];
      return {
        data: typeof row.payload === "string" ? JSON.parse(row.payload) : row.payload,
        updatedAt: row.updated_at ? new Date(row.updated_at).toISOString() : null
      };
    },
    async saveContent(data) {
      await ensureSchema();
      const payload = JSON.stringify(data);
      const conn = await pool.getConnection();
      try {
        await conn.beginTransaction();
        await conn.query(
          `INSERT INTO site_content (id, payload, updated_at)
           VALUES (?, ?, CURRENT_TIMESTAMP)
           ON DUPLICATE KEY UPDATE
             payload = VALUES(payload), updated_at = CURRENT_TIMESTAMP`,
          [CONTENT_ID, payload]
        );
        const n = normalizedRows(data);
        await conn.query(
          `INSERT INTO site_settings (id, company_name, tagline, logo_url, hero_image_url, primary_color, default_language, footer_order, contact_block, newsletter_block, badges, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP)
           ON DUPLICATE KEY UPDATE company_name=VALUES(company_name), tagline=VALUES(tagline), logo_url=VALUES(logo_url), hero_image_url=VALUES(hero_image_url), primary_color=VALUES(primary_color), default_language=VALUES(default_language), footer_order=VALUES(footer_order), contact_block=VALUES(contact_block), newsletter_block=VALUES(newsletter_block), badges=VALUES(badges), updated_at=CURRENT_TIMESTAMP`,
          [n.settings.id, n.settings.company_name, n.settings.tagline, n.settings.logo_url, n.settings.hero_image_url, n.settings.primary_color, n.settings.default_language, n.settings.footer_order, n.settings.contact_block, n.settings.newsletter_block, n.settings.badges]
        );
        await conn.query('DELETE FROM site_section_items');
        await conn.query('DELETE FROM site_sections');
        for (const srow of n.sections) {
          await conn.query(
            `INSERT INTO site_sections (id, section_type, title, description, enabled, sort_order, buttons, image_url, i18n, updated_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP)`,
            [srow.id, srow.section_type, srow.title, srow.description, srow.enabled, srow.sort_order, srow.buttons, srow.image_url, srow.i18n]
          );
        }
        for (const it of n.items) {
          await conn.query(
            `INSERT INTO site_section_items (id, section_id, sort_order, title, description, url, action_type, item_json)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
            [it.id, it.section_id, it.sort_order, it.title, it.description, it.url, it.action_type, it.item_json]
          );
        }
        await conn.query('DELETE FROM site_links');
        for (const l of n.links) {
          await conn.query(
            `INSERT INTO site_links (id, scope, owner_id, item_index, label, url, link_kind, gmail_address, link_meta)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [l.id, l.scope, l.owner_id, l.item_index, l.label, l.url, classifyLinkUrl(l.url), extractGmail(l.url) || null, l.meta]
          );
        }
        await conn.query('DELETE FROM site_translations');
        for (const t of n.translations) {
          await conn.query('INSERT INTO site_translations (language, translation_key, value) VALUES (?, ?, ?)', [t.language, t.translation_key, t.value]);
        }
        await conn.query('DELETE FROM site_text_overrides');
        for (const o of n.overrides) {
          await conn.query('INSERT INTO site_text_overrides (language, override_key, value) VALUES (?, ?, ?)', [o.language, o.override_key, o.value]);
        }
        await conn.query('DELETE FROM site_image_overrides');
        for (const io of n.imageOverrides) {
          await conn.query('INSERT INTO site_image_overrides (override_key, value) VALUES (?, ?)', [io.override_key, io.value]);
        }
        await conn.query('DELETE FROM site_hero_ad_slides');
        await conn.query('DELETE FROM site_hero_ads');
        await conn.query(
          `INSERT INTO site_hero_ads (id, enabled, updated_at)
           VALUES (?, ?, CURRENT_TIMESTAMP)
           ON DUPLICATE KEY UPDATE enabled=VALUES(enabled), updated_at=CURRENT_TIMESTAMP`,
          [CONTENT_ID, n.heroAds.enabled]
        );
        for (const sl of n.heroAds.slides) {
          await conn.query(
            `INSERT INTO site_hero_ad_slides (id, title, description, image_url, video_url, video_type, button_text, button_url, font_family, font_size, text_color, bg_color, sort_order, enabled, slide_json)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [sl.id, sl.title, sl.description, sl.image_url, sl.video_url, sl.video_type, sl.button_text, sl.button_url, sl.font_family, sl.font_size, sl.text_color, sl.bg_color, sl.sort_order, sl.enabled, sl.slide_json]
          );
        }
        await conn.query('DELETE FROM site_custom_buttons');
        for (const cb of n.customButtons) {
          await conn.query(
            `INSERT INTO site_custom_buttons (id, label, href, btn_style, zone, sort_order, enabled, btn_json)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
            [cb.id, cb.label, cb.href, cb.btn_style, cb.zone, cb.sort_order, cb.enabled, cb.btn_json]
          );
        }
        await conn.commit();
      } catch (err) {
        await conn.rollback();
        throw err;
      } finally {
        conn.release();
      }
      const [rows] = await pool.query("SELECT updated_at FROM site_content WHERE id = ?", [CONTENT_ID]);
      return rows.length && rows[0].updated_at ? new Date(rows[0].updated_at).toISOString() : nowIso();
    },
    async ensureAdminUser(email, passwordHash) {
      await ensureSchema();
      const [rows] = await pool.query("SELECT id, email, password_hash FROM admin_users WHERE email = ?", [email]);
      if (!rows.length) {
        const [result] = await pool.query("INSERT INTO admin_users (email, password_hash) VALUES (?, ?)", [email, passwordHash]);
        return { id: result.insertId, email: email, passwordHash: passwordHash };
      }
      const row = rows[0];
      if (passwordHash && row.password_hash !== passwordHash) {
        await pool.query("UPDATE admin_users SET password_hash = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?", [passwordHash, row.id]);
        row.password_hash = passwordHash;
      }
      return { id: row.id, email: row.email, passwordHash: row.password_hash };
    },
    async getAdminUserByEmail(email) {
      await ensureSchema();
      const [rows] = await pool.query("SELECT id, email, password_hash FROM admin_users WHERE email = ?", [email]);
      if (!rows.length) return null;
      const row = rows[0];
      return { id: row.id, email: row.email, passwordHash: row.password_hash };
    },
    async createSession(token, expiresAt, adminId) {
      await ensureSchema();
      await pool.query("INSERT INTO admin_sessions (token, admin_id, expires_at) VALUES (?, ?, ?)", [token, adminId || null, expiresAt]);
    },
    async deleteSession(token) {
      await ensureSchema();
      await pool.query("DELETE FROM admin_sessions WHERE token = ?", [token]);
    },
    async hasSession(token) {
      await ensureSchema();
      await pool.query("DELETE FROM admin_sessions WHERE expires_at <= CURRENT_TIMESTAMP");
      const [rows] = await pool.query("SELECT token FROM admin_sessions WHERE token = ? AND expires_at > CURRENT_TIMESTAMP", [token]);
      return rows.length > 0;
    },
    async saveContact(contact) {
      await ensureSchema();
      await pool.query("INSERT INTO contact_messages (name, email, message) VALUES (?, ?, ?)", [contact.name, contact.email, contact.message]);
    },
    async subscribeNewsletter(email) {
      await ensureSchema();
      await pool.query("INSERT INTO newsletter_subscribers (email) VALUES (?) ON DUPLICATE KEY UPDATE email = VALUES(email)", [email]);
    },
    async logLinkClick(event) {
      await ensureSchema();
      await pool.query(
        "INSERT INTO link_click_events (link_url, link_kind, gmail_address, link_label) VALUES (?, ?, ?, ?)",
        [event.url, event.kind, event.gmailAddress || null, event.label || null]
      );
    }
  };
}

function createStore() {
  // A hosted Postgres/Supabase URL always wins over local XAMPP MySQL.
  const postgresUrl = process.env.SUPABASE_DB_URL || process.env.DATABASE_URL;
  if (postgresUrl) {
    return createPostgresStore(postgresUrl);
  }
  if (process.env.MYSQL_DATABASE) {
    return createMysqlStore();
  }
  const dataDir = process.env.DATA_DIR || path.join(__dirname, "..", "data");
  return createFileStore(dataDir);
}

module.exports = {
  createStore,
  CONTENT_ID
};
