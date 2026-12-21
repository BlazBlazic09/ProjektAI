import * as SQLite from 'expo-sqlite';

const DB_NAME = 'lifeos.db';

let dbInstance: SQLite.SQLiteDatabase | null = null;

/**
 * Vrne enojno instanco lokalne SQLite baze za LifeOS.
 * Ob prvem klicu inicializira tabele in tuje ključe.
 */
export async function getDatabase(): Promise<SQLite.SQLiteDatabase> {
  if (dbInstance) {
    return dbInstance;
  }

  const db = await SQLite.openDatabaseAsync(DB_NAME);
  await initDatabase(db);
  dbInstance = db;
  return db;
}

/**
 * Ustvari osnovne tabele v SQLite bazi, če še ne obstajajo.
 */
export async function initDatabase(db: SQLite.SQLiteDatabase): Promise<void> {
  await db.execAsync(`
    PRAGMA foreign_keys = ON;

    CREATE TABLE IF NOT EXISTS uporabniki (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      ime TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      geslo_hash TEXT NOT NULL,
      ustvarjeno TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS opravila (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      uporabnik_id INTEGER NOT NULL,
      naslov TEXT NOT NULL,
      opis TEXT,
      rok TEXT,
      opomnik TEXT,
      dokoncano INTEGER NOT NULL DEFAULT 0,
      prioriteta TEXT NOT NULL DEFAULT 'srednja',
      ustvarjeno TEXT NOT NULL DEFAULT (datetime('now')),
      posodobljeno TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (uporabnik_id) REFERENCES uporabniki(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS navade (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      uporabnik_id INTEGER NOT NULL,
      naziv TEXT NOT NULL,
      cilj_dnevno INTEGER NOT NULL DEFAULT 1,
      zaporedje INTEGER NOT NULL DEFAULT 0,
      ustvarjeno TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (uporabnik_id) REFERENCES uporabniki(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS navade_dnevi (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      navada_id INTEGER NOT NULL,
      datum TEXT NOT NULL,
      opravljeno INTEGER NOT NULL DEFAULT 0,
      UNIQUE(navada_id, datum),
      FOREIGN KEY (navada_id) REFERENCES navade(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS api_predpomnilnik (
      kljuc TEXT PRIMARY KEY,
      podatki TEXT NOT NULL,
      potek_ob TEXT NOT NULL,
      ustvarjeno TEXT NOT NULL DEFAULT (datetime('now'))
    );
  `);
}
