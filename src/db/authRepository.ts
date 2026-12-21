import { getDatabase } from './database';
import { Uporabnik, UporabnikJavni } from '../types/models';
import { isValidEmail } from '../utils/validation';

const LOCAL_GUEST_EMAIL = 'lokalni@lifeos.app';

/**
 * Deterministična funkcija za zgoščevanje gesla za lokalno offline SQLite demo bazo.
 * Opomba: za produkcijski strežnik je treba uporabiti kriptografsko varen hash (npr. Argon2/bcrypt).
 */
export function hashGeslo(geslo: string): string {
  let hash = 2166136261;
  for (let i = 0; i < geslo.length; i++) {
    hash ^= geslo.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return `fnv1a_${(hash >>> 0).toString(16)}`;
}

function toPublicUser(user: Uporabnik): UporabnikJavni {
  return {
    id: user.id,
    ime: user.ime,
    email: user.email,
    ustvarjeno: user.ustvarjeno,
  };
}

export async function registerUser(
  ime: string,
  email: string,
  geslo: string
): Promise<UporabnikJavni> {
  const cistoIme = ime.trim();
  const cistEmail = email.trim().toLowerCase();

  if (!cistoIme) {
    throw new Error('Vnesi svoje ime.');
  }
  if (!isValidEmail(cistEmail)) {
    throw new Error('Vnesi veljaven e-poštni naslov.');
  }
  if (geslo.length < 4) {
    throw new Error('Geslo mora imeti vsaj 4 znake.');
  }

  const db = await getDatabase();
  const existing = await db.getFirstAsync<{ id: number }>(
    'SELECT id FROM uporabniki WHERE email = ?',
    [cistEmail]
  );
  if (existing) {
    throw new Error('Uporabnik s tem e-poštnim naslovom že obstaja.');
  }

  const result = await db.runAsync(
    'INSERT INTO uporabniki (ime, email, geslo_hash) VALUES (?, ?, ?)',
    [cistoIme, cistEmail, hashGeslo(geslo)]
  );

  const created = await db.getFirstAsync<Uporabnik>(
    'SELECT * FROM uporabniki WHERE id = ?',
    [result.lastInsertRowId]
  );
  if (!created) {
    throw new Error('Registracija ni uspela.');
  }
  return toPublicUser(created);
}

export async function loginUser(email: string, geslo: string): Promise<UporabnikJavni> {
  const cistEmail = email.trim().toLowerCase();
  if (!isValidEmail(cistEmail)) {
    throw new Error('Vnesi veljaven e-poštni naslov.');
  }

  const db = await getDatabase();
  const user = await db.getFirstAsync<Uporabnik>(
    'SELECT * FROM uporabniki WHERE email = ?',
    [cistEmail]
  );
  if (!user || user.geslo_hash !== hashGeslo(geslo)) {
    throw new Error('Napačen e-poštni naslov ali geslo.');
  }
  return toPublicUser(user);
}

/**
 * Zagotovi, da obstaja lokalni gost račun za hiter offline vstop brez registracije.
 */
export async function ensureLocalGuestUser(): Promise<UporabnikJavni> {
  const db = await getDatabase();
  const existing = await db.getFirstAsync<Uporabnik>(
    'SELECT * FROM uporabniki WHERE email = ?',
    [LOCAL_GUEST_EMAIL]
  );
  if (existing) {
    return toPublicUser(existing);
  }

  const result = await db.runAsync(
    'INSERT INTO uporabniki (ime, email, geslo_hash) VALUES (?, ?, ?)',
    ['Lokalni uporabnik', LOCAL_GUEST_EMAIL, hashGeslo('lokalni')]
  );
  const created = await db.getFirstAsync<Uporabnik>(
    'SELECT * FROM uporabniki WHERE id = ?',
    [result.lastInsertRowId]
  );
  if (!created) {
    throw new Error('Lokalnega računa ni bilo mogoče ustvariti.');
  }
  return toPublicUser(created);
}
