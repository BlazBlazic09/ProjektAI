const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const ISO_DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;
const REMINDER_REGEX = /^(\d{4}-\d{2}-\d{2})\s([01]\d|2[0-3]):([0-5]\d)$/;
const BARCODE_REGEX = /^\d{8,14}$/;

export function isValidEmail(email: string): boolean {
  return EMAIL_REGEX.test(email.trim());
}

export function isValidIsoDate(value: string): boolean {
  const trimmed = value.trim();
  if (!ISO_DATE_REGEX.test(trimmed)) return false;

  const [y, m, d] = trimmed.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  return (
    dt.getFullYear() === y &&
    dt.getMonth() === m - 1 &&
    dt.getDate() === d
  );
}

export function isValidReminder(value: string): boolean {
  const trimmed = value.trim();
  const match = REMINDER_REGEX.exec(trimmed);
  if (!match) return false;
  return isValidIsoDate(match[1]);
}

export function isValidBarcode(barcode: string): boolean {
  return BARCODE_REGEX.test(barcode.trim());
}

export interface TaskValidationInput {
  naslov: string;
  rok?: string | null;
  opomnik?: string | null;
}

export function validateTaskInput(input: TaskValidationInput): string | null {
  if (!input.naslov.trim()) {
    return 'Naslov opravila ne sme biti prazen.';
  }
  if (input.rok && input.rok.trim() !== '' && !isValidIsoDate(input.rok)) {
    return 'Rok mora biti v obliki LLLL-MM-DD (npr. 2026-12-25).';
  }
  if (input.opomnik && input.opomnik.trim() !== '' && !isValidReminder(input.opomnik)) {
    return 'Opomnik mora biti v obliki LLLL-MM-DD UU:mm (npr. 2026-12-25 09:00).';
  }
  return null;
}
