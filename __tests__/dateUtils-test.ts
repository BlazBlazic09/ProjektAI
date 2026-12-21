import {
  addDays,
  filterOpravilaByView,
  formatDateShortSi,
  getLast7Dates,
  getStartOfWeek,
  getWeekDates,
  getWeekdayShortSi,
  isDateInWeek,
  isOverdue,
} from '../src/utils/dateUtils';
import { Opravilo } from '../src/types/models';

const makeTask = (overrides: Partial<Opravilo>): Opravilo => ({
  id: 1,
  uporabnik_id: 1,
  naslov: 'Testno opravilo',
  opis: null,
  rok: null,
  opomnik: null,
  dokoncano: 0,
  prioriteta: 'srednja',
  ustvarjeno: '2026-12-21 10:00:00',
  posodobljeno: '2026-12-21 10:00:00',
  ...overrides,
});

describe('dateUtils', () => {
  test('addDays pravilno prestavi datum čez konec meseca in leta', () => {
    expect(addDays('2026-12-30', 3)).toBe('2027-01-02');
    expect(addDays('2026-12-01', -1)).toBe('2026-11-30');
  });

  test('getStartOfWeek začne teden v ponedeljek (tudi za nedeljo)', () => {
    // 2026-12-21 je ponedeljek, 2026-12-27 je nedelja
    expect(getStartOfWeek('2026-12-21')).toBe('2026-12-21');
    expect(getStartOfWeek('2026-12-24')).toBe('2026-12-21');
    expect(getStartOfWeek('2026-12-27')).toBe('2026-12-21');
  });

  test('getWeekDates vrne 7 dni od ponedeljka do nedelje', () => {
    const dates = getWeekDates('2026-12-23');
    expect(dates).toHaveLength(7);
    expect(dates[0]).toBe('2026-12-21');
    expect(dates[6]).toBe('2026-12-27');
  });

  test('getLast7Dates se konča z referenčnim datumom', () => {
    const dates = getLast7Dates('2026-12-21');
    expect(dates[0]).toBe('2026-12-15');
    expect(dates[6]).toBe('2026-12-21');
  });

  test('formatDateShortSi in getWeekdayShortSi uporabita slovensko obliko', () => {
    expect(formatDateShortSi('2026-12-21')).toBe('21. 12.');
    expect(getWeekdayShortSi('2026-12-21')).toBe('Pon');
    expect(getWeekdayShortSi('2026-12-27')).toBe('Ned');
  });

  test('isDateInWeek pravilno loči datume znotraj in zunaj tedna', () => {
    expect(isDateInWeek('2026-12-22', '2026-12-21')).toBe(true);
    expect(isDateInWeek('2026-12-28', '2026-12-21')).toBe(false);
  });

  test('isOverdue zazna samo nedokončana opravila s preteklim rokom', () => {
    expect(isOverdue('2026-12-20', 0, '2026-12-21')).toBe(true);
    expect(isOverdue('2026-12-20', 1, '2026-12-21')).toBe(false);
    expect(isOverdue('2026-12-21', 0, '2026-12-21')).toBe(false);
    expect(isOverdue(null, 0, '2026-12-21')).toBe(false);
  });

  test('filterOpravilaByView filtrira dnevni, tedenski in dokončani pogled', () => {
    const today = '2026-12-21';
    const tasks = [
      makeTask({ id: 1, rok: '2026-12-20', dokoncano: 0 }), // zamujeno
      makeTask({ id: 2, rok: '2026-12-21', dokoncano: 0 }), // danes
      makeTask({ id: 3, rok: '2026-12-25', dokoncano: 0 }), // ta teden
      makeTask({ id: 4, rok: null, dokoncano: 0 }), // brez roka
      makeTask({ id: 5, rok: '2026-12-21', dokoncano: 1 }), // dokončano
    ];

    expect(filterOpravilaByView(tasks, 'dnevno', today).map((t) => t.id)).toEqual([
      1, 2, 4,
    ]);
    expect(filterOpravilaByView(tasks, 'tedensko', today).map((t) => t.id)).toEqual([
      1, 2, 3,
    ]);
    expect(filterOpravilaByView(tasks, 'dokoncana', today).map((t) => t.id)).toEqual([
      5,
    ]);
    expect(filterOpravilaByView(tasks, 'vsa', today)).toHaveLength(5);
  });
});
