import * as SQLite from 'expo-sqlite';

const DB_NAME = 'lifeos.db';

let dbPromise: Promise<SQLite.SQLiteDatabase> | null = null;

/**
 * Vrne enojno instanco lokalne SQLite baze za LifeOS.
 * Shranjuje Promise, da prepreči vzporedno odpiranje baze ob zagonu.
 */
export function getDatabase(): Promise<SQLite.SQLiteDatabase> {
  if (!dbPromise) {
    dbPromise = (async () => {
      const db = await SQLite.openDatabaseAsync(DB_NAME);
      await initDatabase(db);
      return db;
    })();
    dbPromise.catch(() => {
      dbPromise = null;
    });
  }
  return dbPromise;
}

/**
 * Ustvari osnovne tabele, indekse in tuje ključe v SQLite bazi, če še ne obstajajo.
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

    CREATE TABLE IF NOT EXISTS aplikacija_nastavitve (
      kljuc TEXT PRIMARY KEY,
      vrednost TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_opravila_uporabnik
      ON opravila(uporabnik_id);

    CREATE INDEX IF NOT EXISTS idx_navade_uporabnik
      ON navade(uporabnik_id);

    CREATE INDEX IF NOT EXISTS idx_navade_dnevi_navada_datum
      ON navade_dnevi(navada_id, datum);
  `);
}
