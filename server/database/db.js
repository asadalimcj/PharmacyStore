const Database = require('better-sqlite3');
const path     = require('path');
const fs       = require('fs');

// Store DB in user's app data folder so it persists across updates
const getDbPath = () => {
  const appData = process.env.APPDATA
    || (process.platform === 'darwin'
      ? path.join(process.env.HOME, 'Library/Application Support')
      : path.join(process.env.HOME, '.config'));

  const appDir = path.join(appData, 'PharmaPOS');
  if (!fs.existsSync(appDir)) fs.mkdirSync(appDir, { recursive: true });
  return path.join(appDir, 'pharmacy.db');
};

const dbPath = process.env.DB_PATH || getDbPath();
const db = new Database(dbPath);

// Enable WAL mode for better performance
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

// ── Create all tables ──
db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    name        TEXT    NOT NULL,
    email       TEXT    NOT NULL UNIQUE,
    password    TEXT    NOT NULL,
    role        TEXT    NOT NULL DEFAULT 'cashier'
                        CHECK(role IN ('admin','pharmacist','cashier')),
    is_active   INTEGER NOT NULL DEFAULT 1,
    created_at  TEXT    NOT NULL DEFAULT (datetime('now')),
    updated_at  TEXT    NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS products (
    id                    INTEGER PRIMARY KEY AUTOINCREMENT,
    name                  TEXT    NOT NULL,
    generic_name          TEXT,
    barcode               TEXT    UNIQUE,
    category              TEXT    DEFAULT 'other'
                                  CHECK(category IN
                                  ('tablet','capsule','syrup','injection',
                                   'cream','drops','inhaler','other')),
    manufacturer          TEXT,
    description           TEXT,
    cost_price            REAL    NOT NULL DEFAULT 0,
    sale_price            REAL    NOT NULL DEFAULT 0,
    stock                 INTEGER NOT NULL DEFAULT 0,
    reorder_level         INTEGER NOT NULL DEFAULT 10,
    unit                  TEXT    DEFAULT 'pcs',
    expiry_date           TEXT,
    batch_number          TEXT,
    requires_prescription INTEGER NOT NULL DEFAULT 0,
    is_active             INTEGER NOT NULL DEFAULT 1,
    created_at            TEXT    NOT NULL DEFAULT (datetime('now')),
    updated_at            TEXT    NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS sales (
    id                INTEGER PRIMARY KEY AUTOINCREMENT,
    invoice_no        TEXT    NOT NULL UNIQUE,
    subtotal          REAL    NOT NULL DEFAULT 0,
    discount_amount   REAL    NOT NULL DEFAULT 0,
    tax               REAL    NOT NULL DEFAULT 0,
    total             REAL    NOT NULL DEFAULT 0,
    amount_paid       REAL    NOT NULL DEFAULT 0,
    change_amount     REAL    NOT NULL DEFAULT 0,
    payment_method    TEXT    NOT NULL DEFAULT 'cash'
                              CHECK(payment_method IN
                              ('cash','card','insurance','mixed')),
    insurance_amount  REAL    NOT NULL DEFAULT 0,
    insurance_provider TEXT,
    patient_name      TEXT,
    patient_phone     TEXT,
    prescription      TEXT,
    note              TEXT,
    cashier_id        INTEGER REFERENCES users(id),
    status            TEXT    NOT NULL DEFAULT 'completed'
                              CHECK(status IN ('completed','refunded')),
    created_at        TEXT    NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS sale_items (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    sale_id     INTEGER NOT NULL REFERENCES sales(id) ON DELETE CASCADE,
    product_id  INTEGER NOT NULL REFERENCES products(id),
    name        TEXT    NOT NULL,
    barcode     TEXT,
    quantity    INTEGER NOT NULL,
    cost_price  REAL    NOT NULL DEFAULT 0,
    sale_price  REAL    NOT NULL DEFAULT 0,
    discount    REAL    NOT NULL DEFAULT 0,
    total       REAL    NOT NULL DEFAULT 0
  );

  CREATE TABLE IF NOT EXISTS inventory_transactions (
    id             INTEGER PRIMARY KEY AUTOINCREMENT,
    product_id     INTEGER NOT NULL REFERENCES products(id),
    type           TEXT    NOT NULL
                           CHECK(type IN
                           ('purchase','sale','return','adjustment','expired')),
    quantity       INTEGER NOT NULL,
    previous_stock INTEGER,
    new_stock      INTEGER,
    reference      TEXT,
    supplier       TEXT,
    note           TEXT,
    created_by     INTEGER REFERENCES users(id),
    created_at     TEXT    NOT NULL DEFAULT (datetime('now'))
  );
`);

console.log(`SQLite database ready at: ${dbPath}`);
module.exports = db;