import { izracunajNapredek, izracunajZaporedje } from '../src/utils/progressUtils';
import { NavadaZStatusom, Opravilo } from '../src/types/models';

const makeTask = (overrides: Partial<Opravilo>): Opravilo => ({
  id: 1,
  uporabnik_id: 1,
  naslov: 'Opravilo',
  opis: null,
  rok: null,
  opomnik: null,
  dokoncano: 0,
  prioriteta: 'srednja',
  ustvarjeno: '2026-12-21 10:00:00',
  posodobljeno: '2026-12-21 10:00:00',
  ...overrides,
});

describe('progressUtils', () => {
  test('izracunajZaporedje vrne 0 ob praznem seznamu ali prekinjenem zaporedju', () => {
    expect(izracunajZaporedje([], '2026-12-21')).toBe(0);
    expect(izracunajZaporedje(['2026-12-18'], '2026-12-21')).toBe(0);
  });

  test('izracunajZaporedje šteje zaporedne dni do danes ali včeraj', () => {
    expect(
      izracunajZaporedje(
        ['2026-12-21', '2026-12-20', '2026-12-19', '2026-12-17'],
        '2026-12-21'
      )
    ).toBe(3);
    expect(
      izracunajZaporedje(['2026-12-20', '2026-12-19'], '2026-12-21')
    ).toBe(2);
  });

  test('izracunajNapredek deluje tudi brez opravil in navad', () => {
    const res = izracunajNapredek([], [], '2026-12-21');
    expect(res.stOpravil).toBe(0);
    expect(res.delezOpravil).toBe(0);
    expect(res.ovr).toBeGreaterThanOrEqual(0);
    expect(res.ovr).toBeLessThanOrEqual(99);
    expect(res.stopnja).toBe('Začetnik');
  });

  test('izracunajNapredek dvigne OVR ob dokončanih opravilih in navadah', () => {
    const tasks: Opravilo[] = [
      makeTask({ id: 1, dokoncano: 1, prioriteta: 'visoka' }),
      makeTask({ id: 2, dokoncano: 1, prioriteta: 'srednja' }),
    ];
    const habits: NavadaZStatusom[] = [
      {
        id: 1,
        uporabnik_id: 1,
        naziv: 'Voda',
        cilj_dnevno: 1,
        zaporedje: 7,
        ustvarjeno: '2026-12-01',
        opravljeno_danes: true,
        zadnjih_7_dni: Array.from({ length: 7 }, (_, i) => ({
          datum: `2026-12-1${i + 5}`,
          opravljeno: true,
        })),
      },
    ];

    const res = izracunajNapredek(tasks, habits, '2026-12-21');
    expect(res.delezOpravil).toBe(100);
    expect(res.delezNavadDanes).toBe(100);
    expect(res.najdaljseZaporedje).toBe(7);
    expect(res.ovr).toBeGreaterThanOrEqual(80);
    expect(res.stopnja).toBe('Mojster');
  });
});
