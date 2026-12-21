import { getDatabase } from './database';
import { Opravilo, Prioriteta } from '../types/models';

export interface NovoOpraviloInput {
  uporabnik_id: number;
  naslov: string;
  opis?: string | null;
  rok?: string | null;
  opomnik?: string | null;
  prioriteta?: Prioriteta;
}

/**
 * Zagotovi, da obstaja privzeti lokalni uporabnik (id = 1),
 * dokler ni dodana polna registracija in prijava.
 */
export async function ensureDefaultUser(): Promise<number> {
  const db = await getDatabase();
  const existing = await db.getFirstAsync<{ id: number }>(
    'SELECT id FROM uporabniki WHERE id = 1'
  );
  if (existing) {
    return existing.id;
  }

  await db.runAsync(
    'INSERT INTO uporabniki (id, ime, email, geslo_hash) VALUES (1, ?, ?, ?)',
    ['Uporabnik', 'lokalni@lifeos.app', 'lokalni']
  );
  return 1;
}

export async function getOpravilaByUser(uporabnikId: number): Promise<Opravilo[]> {
  const db = await getDatabase();
  return db.getAllAsync<Opravilo>(
    `SELECT * FROM opravila
     WHERE uporabnik_id = ?
     ORDER BY dokoncano ASC, ustvarjeno DESC`,
    [uporabnikId]
  );
}

export async function createOpravilo(input: NovoOpraviloInput): Promise<Opravilo> {
  const db = await getDatabase();
  const result = await db.runAsync(
    `INSERT INTO opravila (uporabnik_id, naslov, opis, rok, opomnik, prioriteta)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [
      input.uporabnik_id,
      input.naslov.trim(),
      input.opis ?? null,
      input.rok ?? null,
      input.opomnik ?? null,
      input.prioriteta ?? 'srednja',
    ]
  );

  const created = await db.getFirstAsync<Opravilo>(
    'SELECT * FROM opravila WHERE id = ?',
    [result.lastInsertRowId]
  );
  if (!created) {
    throw new Error('Napaka pri branju novega opravila iz baze.');
  }
  return created;
}

export async function toggleOpraviloDokoncano(id: number, dokoncano: boolean): Promise<void> {
  const db = await getDatabase();
  await db.runAsync(
    `UPDATE opravila
     SET dokoncano = ?, posodobljeno = datetime('now')
     WHERE id = ?`,
    [dokoncano ? 1 : 0, id]
  );
}

export async function updateOpraviloNaslov(id: number, naslov: string): Promise<void> {
  const db = await getDatabase();
  await db.runAsync(
    `UPDATE opravila
     SET naslov = ?, posodobljeno = datetime('now')
     WHERE id = ?`,
    [naslov.trim(), id]
  );
}

export async function deleteOpravilo(id: number): Promise<void> {
  const db = await getDatabase();
  await db.runAsync('DELETE FROM opravila WHERE id = ?', [id]);
}
