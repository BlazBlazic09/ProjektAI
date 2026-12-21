import { Opravilo, OpravilaPogled } from '../types/models';

const DNEVI_SI = ['Ned', 'Pon', 'Tor', 'Sre', 'Čet', 'Pet', 'Sob'] as const;

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

/**
 * Vrne datum v lokalnem časovnem pasu v obliki YYYY-MM-DD.
 */
export function toIsoDate(date: Date = new Date()): string {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
}

/**
 * Razčleni YYYY-MM-DD v lokalni Date (opozorilo: brez UTC zamika).
 */
export function parseIsoDate(isoDate: string): Date {
  const [y, m, d] = isoDate.split('-').map(Number);
  return new Date(y, m - 1, d);
}

/**
 * Doda ali odšteje število dni od danega YYYY-MM-DD datuma.
 */
export function addDays(isoDate: string, days: number): string {
  const dt = parseIsoDate(isoDate);
  dt.setDate(dt.getDate() + days);
  return toIsoDate(dt);
}

/**
 * Vrne ponedeljek tedna, ki vsebuje podani datum (slovenski teden Pon–Ned).
 */
export function getStartOfWeek(isoDate: string = toIsoDate()): string {
  const dt = parseIsoDate(isoDate);
  const day = dt.getDay(); // 0 = nedelja, 1 = ponedeljek ...
  const diff = day === 0 ? -6 : 1 - day;
  dt.setDate(dt.getDate() + diff);
  return toIsoDate(dt);
}

/**
 * Vrne 7 datumov trenutnega tedna (od ponedeljka do nedelje).
 */
export function getWeekDates(referenceIso: string = toIsoDate()): string[] {
  const start = getStartOfWeek(referenceIso);
  return Array.from({ length: 7 }, (_, i) => addDays(start, i));
}

/**
 * Vrne zadnjih 7 dni vključno z današnjim datumom (od najstarejšega do najnovejšega).
 */
export function getLast7Dates(referenceIso: string = toIsoDate()): string[] {
  return Array.from({ length: 7 }, (_, i) => addDays(referenceIso, i - 6));
}

/**
 * Kratko slovensko oblikovanje datuma (npr. "21. 12.").
 */
export function formatDateShortSi(isoDate: string): string {
  const [, m, d] = isoDate.split('-').map(Number);
  if (!m || !d) return isoDate;
  return `${d}. ${m}.`;
}

/**
 * Kratko slovensko ime dneva v tednu (npr. "Pon").
 */
export function getWeekdayShortSi(isoDate: string): string {
  const dt = parseIsoDate(isoDate);
  return DNEVI_SI[dt.getDay()];
}

/**
 * Preveri, ali je datum v istem tednu (Pon–Ned) kot referenčni datum.
 */
export function isDateInWeek(isoDate: string, referenceIso: string = toIsoDate()): boolean {
  const start = getStartOfWeek(referenceIso);
  const end = addDays(start, 6);
  return isoDate >= start && isoDate <= end;
}

/**
 * Preveri, ali je nedokončano opravilo po roku.
 */
export function isOverdue(
  rok: string | null,
  dokoncano: number,
  todayIso: string = toIsoDate()
): boolean {
  if (!rok || dokoncano === 1) return false;
  return rok < todayIso;
}

/**
 * Filtrira opravila glede na izbrani pogled (dnevno / tedensko / vsa / dokoncana).
 */
export function filterOpravilaByView(
  opravila: Opravilo[],
  view: OpravilaPogled,
  todayIso: string = toIsoDate()
): Opravilo[] {
  switch (view) {
    case 'dnevno':
      return opravila.filter(
        (o) =>
          o.dokoncano === 0 &&
          (o.rok === todayIso || (o.rok !== null && o.rok < todayIso) || o.rok === null)
      );
    case 'tedensko':
      return opravila.filter(
        (o) =>
          o.dokoncano === 0 &&
          o.rok !== null &&
          (isDateInWeek(o.rok, todayIso) || o.rok < todayIso)
      );
    case 'dokoncana':
      return opravila.filter((o) => o.dokoncano === 1);
    case 'vsa':
    default:
      return opravila;
  }
}
