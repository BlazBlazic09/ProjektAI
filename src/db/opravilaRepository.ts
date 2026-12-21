import { getDatabase } from './database';
import { Opravilo, Prioriteta } from '../types/models';
import { validateTaskInput } from '../utils/validation';

export interface NovoOpraviloInput {
  uporabnik_id: number;
  naslov: string;
  opis?: string | null;
  rok?: string | null;
  opomnik?: string | null;
  prioriteta?: Prioriteta;
}

export interface PosodobiOpraviloInput {
  naslov: string;
  opis?: string | null;
  rok?: string | null;
  opomnik?: string | null;
  prioriteta: Prioriteta;
}

function normalizeNullable(value?: string | null): string | null {
  const trimmed = value?.trim();
  return trimmed ? trimmed : null;
}

export async function getOpravilaByUser(uporabnikId: number): Promise<Opravilo[]> {
  const db = await getDatabase();
  return db.getAllAsync<Opravilo>(
    `SELECT * FROM opravila
     WHERE uporabnik_id = ?
     ORDER BY
       dokoncano ASC,
       CASE WHEN rok IS NULL THEN 1 ELSE 0 END ASC,
       rok ASC,
       ustvarjeno DESC`,
    [uporabnikId]
  );
}

export async function createOpravilo(input: NovoOpraviloInput): Promise<Opravilo> {
  const validationError = validateTaskInput(input);
  if (validationError) {
    throw new Error(validationError);
  }

  const db = await getDatabase();
  const result = await db.runAsync(
    `INSERT INTO opravila (uporabnik_id, naslov, opis, rok, opomnik, prioriteta)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [
      input.uporabnik_id,
      input.naslov.trim(),
      normalizeNullable(input.opis),
      normalizeNullable(input.rok),
      normalizeNullable(input.opomnik),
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

export async function updateOpravilo(
  id: number,
  input: PosodobiOpraviloInput
): Promise<void> {
  const validationError = validateTaskInput(input);
  if (validationError) {
    throw new Error(validationError);
  }

  const db = await getDatabase();
  await db.runAsync(
    `UPDATE opravila
     SET naslov = ?,
         opis = ?,
         rok = ?,
         opomnik = ?,
         prioriteta = ?,
         posodobljeno = datetime('now')
     WHERE id = ?`,
    [
      input.naslov.trim(),
      normalizeNullable(input.opis),
      normalizeNullable(input.rok),
      normalizeNullable(input.opomnik),
      input.prioriteta,
      id,
    ]
  );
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

export async function deleteOpravilo(id: number): Promise<void> {
  const db = await getDatabase();
  await db.runAsync('DELETE FROM opravila WHERE id = ?', [id]);
}
