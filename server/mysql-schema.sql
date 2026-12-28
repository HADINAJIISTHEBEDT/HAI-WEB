CREATE TABLE IF NOT EXISTS site_content (
  id VARCHAR(64) NOT NULL PRIMARY KEY,
  payload LONGTEXT NOT NULL,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS site_settings (
  id VARCHAR(64) NOT NULL PRIMARY KEY,
  company_name TEXT NOT NULL,
  tagline TEXT NOT NULL,
  logo_url LONGTEXT,
  hero_image_url LONGTEXT,
  primary_color VARCHAR(32) NOT NULL DEFAULT '#1e72ff',
  default_language VARCHAR(12) NOT NULL DEFAULT 'en',
  footer_order JSON,
  contact_block JSON,
  newsletter_block JSON,
  badges JSON,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS site_navigation (
  id VARCHAR(128) NOT NULL PRIMARY KEY,
  section_type VARCHAR(64),
  label_en TEXT,
  label_ar TEXT,
  href VARCHAR(255),
  sort_order INT NOT NULL DEFAULT 0,
  enabled TINYINT(1) NOT NULL DEFAULT 1,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS site_sections (
  id VARCHAR(128) NOT NULL PRIMARY KEY,
  section_type VARCHAR(64),
  title TEXT,
  description LONGTEXT,
  enabled TINYINT(1) NOT NULL DEFAULT 1,
  sort_order INT NOT NULL DEFAULT 0,
  buttons JSON,
  image_url LONGTEXT,
  i18n JSON,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS site_section_items (
  id VARCHAR(255) NOT NULL PRIMARY KEY,
  section_id VARCHAR(128) NOT NULL,
  sort_order INT NOT NULL DEFAULT 0,
  title TEXT,
  description LONGTEXT,
  url LONGTEXT,
  action_type VARCHAR(32),
  item_json LONGTEXT NOT NULL,
  INDEX idx_site_section_items_section (section_id, sort_order)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS site_links (
  id VARCHAR(255) NOT NULL PRIMARY KEY,
  scope VARCHAR(40) NOT NULL,
  owner_id VARCHAR(128) NOT NULL,
  item_index INT NOT NULL DEFAULT 0,
  label TEXT,
  url LONGTEXT NOT NULL,
  link_kind VARCHAR(24) NOT NULL DEFAULT 'other',
  gmail_address VARCHAR(254),
  link_meta JSON,
  INDEX idx_site_links_scope (scope, owner_id, item_index)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS site_translations (
  language VARCHAR(12) NOT NULL,
  translation_key VARCHAR(128) NOT NULL,
  value JSON NOT NULL,
  PRIMARY KEY (language, translation_key)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS site_text_overrides (
  language VARCHAR(12) NOT NULL,
  override_key VARCHAR(255) NOT NULL,
  value LONGTEXT,
  PRIMARY KEY (language, override_key)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS site_image_overrides (
  override_key VARCHAR(255) NOT NULL PRIMARY KEY,
  value LONGTEXT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS admin_users (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  email VARCHAR(254) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS admin_sessions (
  token CHAR(64) NOT NULL PRIMARY KEY,
  admin_id BIGINT UNSIGNED,
  expires_at TIMESTAMP NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_admin_sessions_expires_at (expires_at),
  INDEX idx_admin_sessions_admin_id (admin_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS contact_messages (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(200) NOT NULL,
  email VARCHAR(254) NOT NULL,
  message TEXT NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_contact_messages_created_at (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS newsletter_subscribers (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  email VARCHAR(254) NOT NULL UNIQUE,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS link_click_events (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  link_url LONGTEXT NOT NULL,
  link_kind VARCHAR(24) NOT NULL,
  gmail_address VARCHAR(254),
  link_label TEXT,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_link_click_events_created_at (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
CREATE TABLE IF NOT EXISTS site_hero_ads (
  id VARCHAR(64) NOT NULL PRIMARY KEY,
  enabled TINYINT(1) NOT NULL DEFAULT 0,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS site_hero_ad_slides (
  id VARCHAR(255) NOT NULL PRIMARY KEY,
  title TEXT,
  description LONGTEXT,
  image_url LONGTEXT,
  video_url LONGTEXT,
  video_type VARCHAR(32) NOT NULL DEFAULT 'youtube',
  button_text TEXT,
  button_url LONGTEXT,
  font_family VARCHAR(255),
  font_size VARCHAR(64),
  text_color VARCHAR(64),
  bg_color VARCHAR(128),
  sort_order INT NOT NULL DEFAULT 0,
  enabled TINYINT(1) NOT NULL DEFAULT 1,
  slide_json LONGTEXT NOT NULL,
  INDEX idx_site_hero_ad_slides_sort (sort_order)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
CREATE TABLE IF NOT EXISTS site_custom_buttons (
  id VARCHAR(255) NOT NULL PRIMARY KEY,
  label TEXT,
  href LONGTEXT,
  btn_style VARCHAR(32) NOT NULL DEFAULT 'primary',
  zone VARCHAR(32) NOT NULL DEFAULT 'hero',
  sort_order INT NOT NULL DEFAULT 0,
  enabled TINYINT(1) NOT NULL DEFAULT 1,
  btn_json LONGTEXT NOT NULL,
  INDEX idx_site_custom_buttons_zone (zone, sort_order)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
