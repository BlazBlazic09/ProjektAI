import {
  isValidBarcode,
  isValidEmail,
  isValidIsoDate,
  isValidReminder,
  validateTaskInput,
} from '../src/utils/validation';

describe('validation', () => {
  test('isValidEmail preveri osnovno obliko e-pošte', () => {
    expect(isValidEmail('blaz@example.com')).toBe(true);
    expect(isValidEmail('neveljavno')).toBe(false);
    expect(isValidEmail('a@b')).toBe(false);
  });

  test('isValidIsoDate zavrne neobstoječe koledarske datume', () => {
    expect(isValidIsoDate('2026-12-21')).toBe(true);
    expect(isValidIsoDate('2026-02-30')).toBe(false);
    expect(isValidIsoDate('21.12.2026')).toBe(false);
  });

  test('isValidReminder preveri obliko datuma in ure', () => {
    expect(isValidReminder('2026-12-21 09:30')).toBe(true);
    expect(isValidReminder('2026-12-21 25:00')).toBe(false);
    expect(isValidReminder('2026-12-21')).toBe(false);
  });

  test('isValidBarcode sprejme EAN-8 do 14 števk', () => {
    expect(isValidBarcode('3017620422003')).toBe(true);
    expect(isValidBarcode('12345678')).toBe(true);
    expect(isValidBarcode('abc12345')).toBe(false);
    expect(isValidBarcode('1234')).toBe(false);
  });

  test('validateTaskInput preveri naslov, rok in opomnik', () => {
    expect(validateTaskInput({ naslov: '' })).not.toBeNull();
    expect(validateTaskInput({ naslov: 'Nakup', rok: '2026-99-99' })).not.toBeNull();
    expect(validateTaskInput({ naslov: 'Nakup', opomnik: 'jutri' })).not.toBeNull();
    expect(
      validateTaskInput({
        naslov: 'Nakup',
        rok: '2026-12-22',
        opomnik: '2026-12-22 10:00',
      })
    ).toBeNull();
  });
});
