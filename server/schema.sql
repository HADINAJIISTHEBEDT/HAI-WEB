CREATE TABLE IF NOT EXISTS site_content (
  id TEXT PRIMARY KEY,
  payload TEXT NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL
);

CREATE TABLE IF NOT EXISTS site_settings (
  id TEXT PRIMARY KEY,
  company_name TEXT NOT NULL,
  tagline TEXT NOT NULL,
  logo_url TEXT,
  hero_image_url TEXT,
  primary_color TEXT NOT NULL DEFAULT '#1e72ff',
  default_language TEXT NOT NULL DEFAULT 'en',
  footer_order JSONB,
  contact_block JSONB,
  newsletter_block JSONB,
  badges JSONB,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS site_sections (
  id TEXT PRIMARY KEY,
  section_type TEXT,
  title TEXT,
  description TEXT,
  enabled BOOLEAN NOT NULL DEFAULT TRUE,
  sort_order INT NOT NULL DEFAULT 0,
  buttons JSONB,
  image_url TEXT,
  i18n JSONB,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS site_section_items (
  id TEXT PRIMARY KEY,
  section_id TEXT NOT NULL,
  sort_order INT NOT NULL DEFAULT 0,
  title TEXT,
  description TEXT,
  url TEXT,
  action_type TEXT,
  item_json TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS site_links (
  id TEXT PRIMARY KEY,
  scope TEXT NOT NULL,
  owner_id TEXT NOT NULL,
  item_index INT NOT NULL DEFAULT 0,
  label TEXT,
  url TEXT NOT NULL,
  link_kind TEXT NOT NULL DEFAULT 'other',
  gmail_address TEXT,
  link_meta JSONB
);

CREATE TABLE IF NOT EXISTS site_translations (
  language TEXT NOT NULL,
  translation_key TEXT NOT NULL,
  value JSONB NOT NULL,
  PRIMARY KEY (language, translation_key)
);

CREATE TABLE IF NOT EXISTS site_text_overrides (
  language TEXT NOT NULL,
  override_key TEXT NOT NULL,
  value TEXT,
  PRIMARY KEY (language, override_key)
);

CREATE TABLE IF NOT EXISTS site_image_overrides (
  override_key TEXT PRIMARY KEY,
  value TEXT
);

CREATE TABLE IF NOT EXISTS admin_users (
  id BIGSERIAL PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS admin_sessions (
  token TEXT PRIMARY KEY,
  admin_id BIGINT REFERENCES admin_users(id) ON DELETE CASCADE,
  expires_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS contact_messages (
  id BIGSERIAL PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  message TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS newsletter_subscribers (
  id BIGSERIAL PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS link_click_events (
  id BIGSERIAL PRIMARY KEY,
  link_url TEXT NOT NULL,
  link_kind TEXT NOT NULL,
  gmail_address TEXT,
  link_label TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE TABLE IF NOT EXISTS site_hero_ads (
  id TEXT PRIMARY KEY,
  enabled BOOLEAN NOT NULL DEFAULT FALSE,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS site_hero_ad_slides (
  id TEXT PRIMARY KEY,
  title TEXT,
  description TEXT,
  image_url TEXT,
  video_url TEXT,
  video_type TEXT NOT NULL DEFAULT 'youtube',
  button_text TEXT,
  button_url TEXT,
  font_family TEXT,
  font_size TEXT,
  text_color TEXT,
  bg_color TEXT,
  sort_order INT NOT NULL DEFAULT 0,
  enabled BOOLEAN NOT NULL DEFAULT TRUE,
  slide_json TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS site_custom_buttons (
  id TEXT PRIMARY KEY,
  label TEXT,
  href TEXT,
  btn_style TEXT NOT NULL DEFAULT 'primary',
  zone TEXT NOT NULL DEFAULT 'hero',
  sort_order INT NOT NULL DEFAULT 0,
  enabled BOOLEAN NOT NULL DEFAULT TRUE,
  btn_json TEXT NOT NULL
);
