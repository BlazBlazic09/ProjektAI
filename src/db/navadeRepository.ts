import { getDatabase } from './database';
import { Navada, NavadaZStatusom } from '../types/models';
import { getLast7Dates, toIsoDate } from '../utils/dateUtils';
import { izracunajZaporedje } from '../utils/progressUtils';

export async function getNavadeWithStatus(
  uporabnikId: number,
  todayIso: string = toIsoDate()
): Promise<NavadaZStatusom[]> {
  const db = await getDatabase();
  const navade = await db.getAllAsync<Navada>(
    `SELECT * FROM navade
     WHERE uporabnik_id = ?
     ORDER BY ustvarjeno DESC`,
    [uporabnikId]
  );

  if (navade.length === 0) {
    return [];
  }

  const last7 = getLast7Dates(todayIso);
  const results: NavadaZStatusom[] = [];

  for (const navada of navade) {
    const doneRows = await db.getAllAsync<{ datum: string }>(
      `SELECT datum FROM navade_dnevi
       WHERE navada_id = ? AND opravljeno = 1
       ORDER BY datum DESC`,
      [navada.id]
    );
    const doneDates = doneRows.map((r) => r.datum);
    const doneSet = new Set(doneDates);
    const zaporedje = izracunajZaporedje(doneDates, todayIso);

    results.push({
      ...navada,
      zaporedje,
      opravljeno_danes: doneSet.has(todayIso),
      zadnjih_7_dni: last7.map((datum) => ({
        datum,
        opravljeno: doneSet.has(datum),
      })),
    });
  }

  return results;
}

export async function createNavada(
  uporabnikId: number,
  naziv: string,
  ciljDnevno = 1
): Promise<Navada> {
  const cistNaziv = naziv.trim();
  if (!cistNaziv) {
    throw new Error('Naziv navade ne sme biti prazen.');
  }

  const db = await getDatabase();
  const result = await db.runAsync(
    'INSERT INTO navade (uporabnik_id, naziv, cilj_dnevno) VALUES (?, ?, ?)',
    [uporabnikId, cistNaziv, Math.max(1, Math.round(ciljDnevno))]
  );

  const created = await db.getFirstAsync<Navada>(
    'SELECT * FROM navade WHERE id = ?',
    [result.lastInsertRowId]
  );
  if (!created) {
    throw new Error('Napaka pri branju nove navade iz baze.');
  }
  return created;
}

export async function updateNavada(
  navadaId: number,
  naziv: string,
  ciljDnevno = 1
): Promise<void> {
  const cistNaziv = naziv.trim();
  if (!cistNaziv) {
    throw new Error('Naziv navade ne sme biti prazen.');
  }

  const db = await getDatabase();
  await db.runAsync(
    'UPDATE navade SET naziv = ?, cilj_dnevno = ? WHERE id = ?',
    [cistNaziv, Math.max(1, Math.round(ciljDnevno)), navadaId]
  );
}

export async function toggleNavadaDan(
  navadaId: number,
  opravljeno: boolean,
  datum: string = toIsoDate(),
  todayIso: string = toIsoDate()
): Promise<void> {
  const db = await getDatabase();
  await db.runAsync(
    `INSERT INTO navade_dnevi (navada_id, datum, opravljeno)
     VALUES (?, ?, ?)
     ON CONFLICT(navada_id, datum) DO UPDATE SET opravljeno = excluded.opravljeno`,
    [navadaId, datum, opravljeno ? 1 : 0]
  );

  const doneRows = await db.getAllAsync<{ datum: string }>(
    `SELECT datum FROM navade_dnevi
     WHERE navada_id = ? AND opravljeno = 1
     ORDER BY datum DESC`,
    [navadaId]
  );
  const streak = izracunajZaporedje(
    doneRows.map((r) => r.datum),
    todayIso
  );

  await db.runAsync('UPDATE navade SET zaporedje = ? WHERE id = ?', [streak, navadaId]);
}

export async function deleteNavada(navadaId: number): Promise<void> {
  const db = await getDatabase();
  await db.runAsync('DELETE FROM navade WHERE id = ?', [navadaId]);
}
