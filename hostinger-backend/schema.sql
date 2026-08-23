-- ============================================================================
-- San Coiffure — MySQL/MariaDB schema for the PHP backend
-- (hostinger-backend/api/) — a straight port of supabase/migrations/*.sql,
-- for hosting where only plain PHP + MySQL are available (e.g. Hostinger
-- shared hosting), not the Supabase/Postgres stack the rest of this repo's
-- history refers to.
--
-- Row Level Security doesn't exist in MySQL — every access rule that used
-- to be a Postgres RLS policy is re-enforced by hand in the PHP endpoints
-- (see api/lib/auth.php's requireRole()/canAccessAppointment() and the
-- per-table permission table at the top of api/table.php). Read this file
-- and that one together if you're auditing what's actually enforced.
--
-- Import via Hostinger hPanel → Databases → phpMyAdmin → your database →
-- Import, or `mysql -u <user> -p <database> < schema.sql` over SSH.
-- ============================================================================

SET NAMES utf8mb4;
SET FOREIGN_KEY_CHECKS = 0;

-- ---------------------------------------------------------------------------
-- Core tables
-- ---------------------------------------------------------------------------

CREATE TABLE staff_members (
  id CHAR(36) NOT NULL PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  slug VARCHAR(255) NOT NULL,
  photo_url TEXT NULL,
  bio TEXT NULL,
  specialty VARCHAR(255) NULL,
  contact_number VARCHAR(50) NULL,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  sort_order INT NOT NULL DEFAULT 0,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY staff_members_slug_uq (slug)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE staff_photos (
  id CHAR(36) NOT NULL PRIMARY KEY,
  staff_id CHAR(36) NOT NULL,
  storage_path VARCHAR(500) NOT NULL,
  sort_order INT NOT NULL DEFAULT 0,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT staff_photos_staff_fk FOREIGN KEY (staff_id) REFERENCES staff_members(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE services (
  id CHAR(36) NOT NULL PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  description TEXT NULL,
  price DECIMAL(10,2) NOT NULL DEFAULT 0,
  duration_minutes INT NOT NULL,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  sort_order INT NOT NULL DEFAULT 0,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT services_duration_positive CHECK (duration_minutes > 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE customers (
  id CHAR(36) NOT NULL PRIMARY KEY,
  full_name VARCHAR(255) NOT NULL,
  phone VARCHAR(50) NOT NULL,
  email VARCHAR(255) NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  KEY customers_phone_idx (phone)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE appointments (
  id CHAR(36) NOT NULL PRIMARY KEY,
  staff_id CHAR(36) NOT NULL,
  customer_id CHAR(36) NULL,
  start_at DATETIME NOT NULL,
  end_at DATETIME NOT NULL,
  status ENUM('pending','confirmed','completed','cancelled','no_show') NOT NULL DEFAULT 'pending',
  -- Snapshot of customer info at booking time — survives customer deletion.
  -- Nullable: unset until a hold (hold_expires_at set) is confirmed.
  customer_name VARCHAR(255) NULL,
  customer_phone VARCHAR(50) NULL,
  customer_email VARCHAR(255) NULL,
  note TEXT NULL,
  total_price DECIMAL(10,2) NOT NULL DEFAULT 0,
  total_duration_minutes INT NOT NULL DEFAULT 0,
  notify_customer TINYINT(1) NOT NULL DEFAULT 1,
  created_by CHAR(36) NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  -- Booking hold mechanism (bookingsystemspec.md §4): set the instant a
  -- visitor picks a slot, cleared once they confirm; a cron job garbage
  -- collects rows where this passed without ever being cleared.
  hold_expires_at DATETIME NULL,
  reminder_sent_at DATETIME NULL,
  CONSTRAINT appointments_staff_fk FOREIGN KEY (staff_id) REFERENCES staff_members(id),
  CONSTRAINT appointments_customer_fk FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE SET NULL,
  CONSTRAINT appointments_time_valid CHECK (end_at > start_at),
  KEY appointments_staff_start_idx (staff_id, start_at),
  KEY appointments_start_idx (start_at),
  KEY appointments_status_idx (status),
  KEY appointments_customer_phone_idx (customer_phone),
  KEY appointments_hold_expires_idx (hold_expires_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE appointment_services (
  id CHAR(36) NOT NULL PRIMARY KEY,
  appointment_id CHAR(36) NOT NULL,
  service_id CHAR(36) NULL,
  -- Snapshot at booking time — a later price change never rewrites history.
  name VARCHAR(255) NOT NULL,
  price DECIMAL(10,2) NOT NULL,
  duration_minutes INT NOT NULL,
  CONSTRAINT appointment_services_appointment_fk FOREIGN KEY (appointment_id) REFERENCES appointments(id) ON DELETE CASCADE,
  CONSTRAINT appointment_services_service_fk FOREIGN KEY (service_id) REFERENCES services(id) ON DELETE SET NULL,
  KEY appointment_services_appointment_idx (appointment_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE working_hours (
  id CHAR(36) NOT NULL PRIMARY KEY,
  staff_id CHAR(36) NOT NULL,
  weekday TINYINT NOT NULL, -- 0 = Sunday .. 6 = Saturday
  is_closed TINYINT(1) NOT NULL DEFAULT 0,
  start_time TIME NULL,
  end_time TIME NULL,
  CONSTRAINT working_hours_weekday_range CHECK (weekday BETWEEN 0 AND 6),
  CONSTRAINT working_hours_staff_fk FOREIGN KEY (staff_id) REFERENCES staff_members(id) ON DELETE CASCADE,
  UNIQUE KEY working_hours_staff_weekday_uq (staff_id, weekday)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE break_times (
  id CHAR(36) NOT NULL PRIMARY KEY,
  staff_id CHAR(36) NOT NULL,
  weekday TINYINT NOT NULL,
  start_time TIME NOT NULL,
  end_time TIME NOT NULL,
  CONSTRAINT break_times_weekday_range CHECK (weekday BETWEEN 0 AND 6),
  CONSTRAINT break_times_valid CHECK (end_time > start_time),
  CONSTRAINT break_times_staff_fk FOREIGN KEY (staff_id) REFERENCES staff_members(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE blocked_times (
  id CHAR(36) NOT NULL PRIMARY KEY,
  staff_id CHAR(36) NULL, -- NULL = whole salon
  start_at DATETIME NOT NULL,
  end_at DATETIME NOT NULL,
  reason TEXT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT blocked_times_valid CHECK (end_at > start_at),
  CONSTRAINT blocked_times_staff_fk FOREIGN KEY (staff_id) REFERENCES staff_members(id) ON DELETE CASCADE,
  KEY blocked_times_range_idx (start_at, end_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE gallery_images (
  id CHAR(36) NOT NULL PRIMARY KEY,
  storage_path VARCHAR(500) NOT NULL,
  alt_text VARCHAR(500) NULL,
  -- Which public pages this image appears on, e.g. ["gallery","about"]. The
  -- homepage "Selected Work" strip is intentionally NOT one of these values
  -- — per spec it's a fixed, code-only asset, never CMS-editable.
  pages JSON NOT NULL,
  sort_order INT NOT NULL DEFAULT 0,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE site_settings (
  `key` VARCHAR(100) NOT NULL PRIMARY KEY,
  value TEXT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE notification_provider_settings (
  id TINYINT(1) NOT NULL PRIMARY KEY DEFAULT 1,
  provider VARCHAR(50) NOT NULL DEFAULT 'click_to_chat',
  notifications_enabled TINYINT(1) NOT NULL DEFAULT 1,
  send_customer_confirmation TINYINT(1) NOT NULL DEFAULT 1,
  send_customer_reminder TINYINT(1) NOT NULL DEFAULT 1,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT notification_provider_settings_singleton CHECK (id = 1)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
INSERT INTO notification_provider_settings (id) VALUES (1);

-- Merges Supabase's separate auth.users + admin_users into one table —
-- there's no separate managed Auth service here, so admin login (email +
-- bcrypt password hash) lives directly on the row that used to just be the
-- role/staff link.
CREATE TABLE admin_users (
  id CHAR(36) NOT NULL PRIMARY KEY,
  email VARCHAR(255) NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  role ENUM('owner','admin','staff') NOT NULL,
  staff_id CHAR(36) NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY admin_users_email_uq (email),
  CONSTRAINT admin_users_staff_fk FOREIGN KEY (staff_id) REFERENCES staff_members(id) ON DELETE SET NULL
  -- "role = 'staff' requires staff_id set" (Postgres CHECK in the original
  -- migration) isn't expressible here: MariaDB rejects a CHECK on a column
  -- that also has an ON DELETE SET NULL foreign key action, since that
  -- action could violate the CHECK on its own. Enforced in PHP instead —
  -- see api/endpoints/staff_login_create.php.
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

SET FOREIGN_KEY_CHECKS = 1;

-- ============================================================================
-- Seed data (from supabase/seed.sql) — safe to re-run; INSERT IGNORE skips
-- rows that already exist (services by name, settings by key).
-- ============================================================================

INSERT IGNORE INTO services (id, name, description, price, duration_minutes, is_active, sort_order) VALUES
  (UUID(), 'Saç Kesimi', 'Yüz hattınıza ve saç yapınıza göre kişiselleştirilmiş kesim.', 800, 45, 1, 1),
  (UUID(), 'Saç Rengi', 'Kalıcı boya, dip boyası ve combé/balyaj uygulamaları.', 1800, 120, 1, 2),
  (UUID(), 'Keratin Bakım', 'Pürüzsüz, canlı ve dayanıklı sonuç için keratin bakım.', 3500, 150, 1, 3),
  (UUID(), 'Fön & Şekillendirme', 'Günlük veya özel gün için profesyonel fön.', 500, 40, 1, 4),
  (UUID(), 'Gelin & Özel Gün Saçı', 'Prova dahil, özel güne özel saç tasarımı.', 4500, 120, 1, 5),
  (UUID(), 'Bakım Kürü', 'Yıpranmış saçlar için yoğun onarıcı bakım.', 900, 45, 1, 6);

INSERT IGNORE INTO site_settings (`key`, value) VALUES
  ('business_name', 'San Kuaför Bahçeşehir'),
  ('brand_name', 'San Coiffure'),
  ('phone', '+90 532 419 29 33'),
  ('whatsapp', '+905324192933'),
  ('address_line_1', 'Koza Mahallesi, 1638. Sokak'),
  ('address_line_2', 'Crown Deluxe Çarşı Dükkanları'),
  ('district', 'Bahçeşehir, Esenyurt'),
  ('city', 'İstanbul'),
  ('postal_code', '34538'),
  ('google_maps_url', 'https://www.google.com/maps/search/?api=1&query=San+Kuaf%C3%B6r+Bah%C3%A7e%C5%9Fehir+Esenyurt+%C4%B0stanbul'),
  ('instagram_url', 'https://www.instagram.com/'),
  ('hours_note', 'Pazar günleri kapalıyız'),
  ('seo_title', 'San Kuaför Bahçeşehir | San Coiffure'),
  ('seo_description', 'Bahçeşehir\'de saç kesimi, renklendirme ve keratin bakımında butik kuaför deneyimi.');
