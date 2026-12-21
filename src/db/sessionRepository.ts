import { getDatabase } from './database';
import { UporabnikJavni } from '../types/models';

const ACTIVE_USER_KEY = 'aktivni_uporabnik_id';

export async function getActiveUserId(): Promise<number | null> {
  const db = await getDatabase();
  const row = await db.getFirstAsync<{ vrednost: string }>(
    'SELECT vrednost FROM aplikacija_nastavitve WHERE kljuc = ?',
    [ACTIVE_USER_KEY]
  );
  if (!row) return null;
  const parsed = Number(row.vrednost);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : null;
}

export async function setActiveUserId(userId: number | null): Promise<void> {
  const db = await getDatabase();
  if (userId === null) {
    await db.runAsync(
      'DELETE FROM aplikacija_nastavitve WHERE kljuc = ?',
      [ACTIVE_USER_KEY]
    );
    return;
  }

  await db.runAsync(
    `INSERT INTO aplikacija_nastavitve (kljuc, vrednost)
     VALUES (?, ?)
     ON CONFLICT(kljuc) DO UPDATE SET vrednost = excluded.vrednost`,
    [ACTIVE_USER_KEY, String(userId)]
  );
}

export async function getActiveUser(): Promise<UporabnikJavni | null> {
  const userId = await getActiveUserId();
  if (!userId) return null;

  const db = await getDatabase();
  const user = await db.getFirstAsync<UporabnikJavni>(
    'SELECT id, ime, email, ustvarjeno FROM uporabniki WHERE id = ?',
    [userId]
  );
  if (!user) {
    await setActiveUserId(null);
    return null;
  }
  return user;
}
