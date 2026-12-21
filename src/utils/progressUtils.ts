import { NavadaZStatusom, Opravilo, OsebniNapredek } from '../types/models';
import { addDays, isOverdue, toIsoDate } from './dateUtils';

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, Math.round(value)));
}

/**
 * Izračuna aktivno zaporedje dni (streak) iz seznama opravljenih datumov YYYY-MM-DD.
 * Zaporedje velja, če je bilo opravljeno danes ali včeraj.
 */
export function izracunajZaporedje(
  completedDates: string[],
  todayIso: string = toIsoDate()
): number {
  const uniqueDates = new Set(completedDates);
  if (uniqueDates.size === 0) return 0;

  let cursor = todayIso;
  if (!uniqueDates.has(cursor)) {
    const yesterday = addDays(todayIso, -1);
    if (!uniqueDates.has(yesterday)) {
      return 0;
    }
    cursor = yesterday;
  }

  let streak = 0;
  while (uniqueDates.has(cursor)) {
    streak += 1;
    cursor = addDays(cursor, -1);
  }
  return streak;
}

/**
 * Izračuna osebni napredek, osnovne atribute in oceno OVR (temelj sistema My Career).
 */
export function izracunajNapredek(
  opravila: Opravilo[],
  navade: NavadaZStatusom[],
  todayIso: string = toIsoDate()
): OsebniNapredek {
  const stOpravil = opravila.length;
  const stDokoncanihOpravil = opravila.filter((o) => o.dokoncano === 1).length;
  const delezOpravil = stOpravil > 0 ? Math.round((stDokoncanihOpravil / stOpravil) * 100) : 0;

  const stNavad = navade.length;
  const stOpravljenihNavadDanes = navade.filter((n) => n.opravljeno_danes).length;
  const delezNavadDanes =
    stNavad > 0 ? Math.round((stOpravljenihNavadDanes / stNavad) * 100) : 0;

  const najdaljseZaporedje = navade.reduce((max, n) => Math.max(max, n.zaporedje), 0);
  const stZOpomnikom = opravila.filter((o) => o.dokoncano === 0 && Boolean(o.opomnik)).length;
  const stZamujenih = opravila.filter((o) => isOverdue(o.rok, o.dokoncano, todayIso)).length;

  // Atributi (lestvica 0–99)
  const disciplinaBase = stOpravil > 0 ? 35 + delezOpravil * 0.64 : 30;
  const disciplina = clamp(disciplinaBase - stZamujenih * 4, 0, 99);

  const tedenskihKljukic = navade.reduce(
    (sum, n) => sum + n.zadnjih_7_dni.filter((d) => d.opravljeno).length,
    0
  );
  const maxTedenskih = stNavad * 7;
  const tedenskiDelez = maxTedenskih > 0 ? tedenskihKljukic / maxTedenskih : 0;
  const doslednost = clamp(
    stNavad > 0 ? 30 + tedenskiDelez * 59 + Math.min(najdaljseZaporedje, 10) : 30,
    0,
    99
  );

  const visokeOpravila = opravila.filter((o) => o.prioriteta === 'visoka');
  const visokeDokoncane = visokeOpravila.filter((o) => o.dokoncano === 1).length;
  const fokusDelez =
    visokeOpravila.length > 0 ? visokeDokoncane / visokeOpravila.length : delezOpravil / 100;
  const fokus = clamp(30 + fokusDelez * 60 + (stZOpomnikom > 0 ? 5 : 0), 0, 99);

  const ovr = clamp(disciplina * 0.4 + doslednost * 0.35 + fokus * 0.25, 0, 99);

  let stopnja: OsebniNapredek['stopnja'] = 'Začetnik';
  if (ovr >= 80) stopnja = 'Mojster';
  else if (ovr >= 65) stopnja = 'Zanesljiv';
  else if (ovr >= 45) stopnja = 'Napredujoč';

  return {
    stOpravil,
    stDokoncanihOpravil,
    delezOpravil,
    stNavad,
    stOpravljenihNavadDanes,
    delezNavadDanes,
    najdaljseZaporedje,
    stZOpomnikom,
    stZamujenih,
    atributi: {
      disciplina,
      doslednost,
      fokus,
    },
    ovr,
    stopnja,
  };
}
