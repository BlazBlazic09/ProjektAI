import { getDatabase } from './database';
import { ApiPredpomnilnik } from '../types/models';

export interface CacheLookupResult<T> {
  podatki: T;
  zastarelo: boolean;
  potekOb: string;
}

export async function getCachedEntry<T>(
  kljuc: string,
  nowMs: number = Date.now()
): Promise<CacheLookupResult<T> | null> {
  const db = await getDatabase();
  const row = await db.getFirstAsync<ApiPredpomnilnik>(
    'SELECT * FROM api_predpomnilnik WHERE kljuc = ?',
    [kljuc]
  );
  if (!row) return null;

  try {
    const podatki = JSON.parse(row.podatki) as T;
    const potekMs = Date.parse(row.potek_ob);
    const zastarelo = Number.isNaN(potekMs) || nowMs >= potekMs;
    return {
      podatki,
      zastarelo,
      potekOb: row.potek_ob,
    };
  } catch {
    return null;
  }
}

export async function setCachedEntry<T>(
  kljuc: string,
  podatki: T,
  ttlMinutes: number,
  nowMs: number = Date.now()
): Promise<void> {
  const db = await getDatabase();
  const potekOb = new Date(nowMs + ttlMinutes * 60_000).toISOString();
  await db.runAsync(
    `INSERT INTO api_predpomnilnik (kljuc, podatki, potek_ob, ustvarjeno)
     VALUES (?, ?, ?, datetime('now'))
     ON CONFLICT(kljuc) DO UPDATE SET
       podatki = excluded.podatki,
       potek_ob = excluded.potek_ob,
       ustvarjeno = datetime('now')`,
    [kljuc, JSON.stringify(podatki), potekOb]
  );
}

export async function deleteExpiredCache(nowIso: string = new Date().toISOString()): Promise<void> {
  const db = await getDatabase();
  await db.runAsync('DELETE FROM api_predpomnilnik WHERE potek_ob <= ?', [nowIso]);
}

export async function getCacheStats(nowIso: string = new Date().toISOString()): Promise<{
  vseh: number;
  veljavnih: number;
}> {
  const db = await getDatabase();
  const total = await db.getFirstAsync<{ count: number }>(
    'SELECT COUNT(*) AS count FROM api_predpomnilnik'
  );
  const valid = await db.getFirstAsync<{ count: number }>(
    'SELECT COUNT(*) AS count FROM api_predpomnilnik WHERE potek_ob > ?',
    [nowIso]
  );
  return {
    vseh: total?.count ?? 0,
    veljavnih: valid?.count ?? 0,
  };
}
