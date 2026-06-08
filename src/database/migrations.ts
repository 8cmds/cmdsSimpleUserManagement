import Database from 'better-sqlite3';
import bcrypt from 'bcrypt';

export function runMigrations(db: Database.Database): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id         INTEGER PRIMARY KEY AUTOINCREMENT,
      username   TEXT    UNIQUE NOT NULL,
      password   TEXT    NOT NULL,
      email      TEXT    UNIQUE,
      first_name TEXT,
      last_name  TEXT,
      is_admin   INTEGER NOT NULL DEFAULT 0,
      is_active  INTEGER NOT NULL DEFAULT 1,
      created_at TEXT    NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT    NOT NULL DEFAULT (datetime('now'))
    )
  `);
}

export function seedAdmin(db: Database.Database): void {
  const existing = db.prepare('SELECT id FROM users WHERE username = ?').get('admin');
  if (existing) return;

  const hash = bcrypt.hashSync('Admin123!', 10);
  db.prepare(`
    INSERT INTO users (username, password, is_admin, is_active, created_at, updated_at)
    VALUES (?, ?, 1, 1, datetime('now'), datetime('now'))
  `).run('admin', hash);
}
