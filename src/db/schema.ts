// Tüm tablolar. Her tablo bir işe yarıyor, yorumlarda yazıyor.
export const SCHEMA = `
PRAGMA foreign_keys = ON;

-- Giriş yapan herkes: koç ya da oyuncu. unit: koçun birimi (OFF/DEF).
CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  username TEXT NOT NULL UNIQUE,
  password TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('coach','player')),
  unit TEXT CHECK (unit IN ('OFF','DEF')),
  full_name TEXT NOT NULL
);

-- Oyuncu profili. Boy ve kilo puanlanmaz, hesaplarda kullanılır.
CREATE TABLE IF NOT EXISTS players (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER UNIQUE REFERENCES users(id) ON DELETE SET NULL,
  full_name TEXT NOT NULL,
  jersey_no INTEGER,
  position TEXT NOT NULL,
  unit TEXT NOT NULL CHECK (unit IN ('OFF','DEF')),
  height_cm REAL,
  weight_kg REAL
);

-- Tek kriter listesi. kind: nasıl puanlanacağını belirler.
--  RATING: koç 1-10 verir | LIFT: kg / vücut kilosu | SPEED: speed score
--  JUMP: cm (büyük iyi)   | TIME: saniye (küçük iyi)
CREATE TABLE IF NOT EXISTS criteria (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  code TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  description TEXT NOT NULL,
  kind TEXT NOT NULL CHECK (kind IN ('RATING','LIFT','SPEED','JUMP','TIME')),
  frequency TEXT NOT NULL CHECK (frequency IN ('WEEKLY','PERIODIC')),
  target REAL,
  sort_order INTEGER NOT NULL DEFAULT 0
);

-- Haftalık puanlama başlığı: hangi koç, hangi oyuncuya, hangi hafta.
CREATE TABLE IF NOT EXISTS ratings (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  player_id INTEGER NOT NULL REFERENCES players(id) ON DELETE CASCADE,
  coach_id INTEGER NOT NULL REFERENCES users(id),
  week_start TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE (player_id, coach_id, week_start)
);

CREATE TABLE IF NOT EXISTS rating_scores (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  rating_id INTEGER NOT NULL REFERENCES ratings(id) ON DELETE CASCADE,
  criterion_id INTEGER NOT NULL REFERENCES criteria(id),
  score REAL NOT NULL CHECK (score BETWEEN 1 AND 10),
  UNIQUE (rating_id, criterion_id)
);

-- Dönemlik ölçümler. value: ham değer, score: 1-10'a çevrilmiş hali.
CREATE TABLE IF NOT EXISTS test_results (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  player_id INTEGER NOT NULL REFERENCES players(id) ON DELETE CASCADE,
  criterion_id INTEGER NOT NULL REFERENCES criteria(id),
  value REAL NOT NULL,
  score REAL NOT NULL,
  weight_kg_at_test REAL,
  tested_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS events (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  title TEXT NOT NULL,
  type TEXT NOT NULL CHECK (type IN ('ANTRENMAN','TOPLANTI','MAC','ETKINLIK')),
  start_at TEXT NOT NULL,
  location TEXT,
  note TEXT,
  created_by INTEGER REFERENCES users(id)
);

-- Yoklama: oyuncu etkinlik öncesi formu doldurur.
CREATE TABLE IF NOT EXISTS attendance (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  event_id INTEGER NOT NULL REFERENCES events(id) ON DELETE CASCADE,
  player_id INTEGER NOT NULL REFERENCES players(id) ON DELETE CASCADE,
  status TEXT NOT NULL CHECK (status IN ('GELIYOR','GELMIYOR')),
  excuse TEXT,
  UNIQUE (event_id, player_id)
);

-- Koç değerlendirme: oyuncu kendi birimindeki koçu puanlar (aynı 7 kriter).
CREATE TABLE IF NOT EXISTS coach_reviews (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  player_id INTEGER NOT NULL REFERENCES players(id) ON DELETE CASCADE,
  coach_id INTEGER NOT NULL REFERENCES users(id),
  week_start TEXT NOT NULL,
  UNIQUE (player_id, coach_id, week_start)
);

-- Koçları değerlendirme kriterleri (oyuncu kriterlerinden ayrı liste).
CREATE TABLE IF NOT EXISTS coach_criteria (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  description TEXT NOT NULL,
  sort_order INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS coach_review_scores (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  review_id INTEGER NOT NULL REFERENCES coach_reviews(id) ON DELETE CASCADE,
  criterion_id INTEGER NOT NULL REFERENCES coach_criteria(id),
  score REAL NOT NULL CHECK (score BETWEEN 1 AND 10),
  UNIQUE (review_id, criterion_id)
);

-- Koçların takıma yazdığı duyurular.
CREATE TABLE IF NOT EXISTS announcements (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  title TEXT NOT NULL,
  body TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  created_by INTEGER REFERENCES users(id)
);
`;
