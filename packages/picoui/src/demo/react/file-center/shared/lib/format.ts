import { constant } from '../../../../../main/components/shared/utils.js';
import type { LocaleFormatter } from '../../../kit/index.js';

export { countText, formatSize };

const SIZE_UNITS = constant(['byte', 'kilobyte', 'megabyte', 'gigabyte']);

// A size with the unit that fits (1 kB = 1024 bytes), like the file upload shows it; in the language of `format` (the
// kit's `useFormat()`).
function formatSize(format: LocaleFormatter, bytes: number): string {
  let value = bytes;
  let unit = 0;

  while (value >= 1024 && unit < SIZE_UNITS.length - 1) {
    value /= 1024;
    unit++;
  }

  return format.number(value, {
    style: 'unit',
    unit: SIZE_UNITS[unit] ?? 'byte',
    unitDisplay: 'short',
    maximumFractionDigits: unit === 0 ? 0 : 1,
  });
}

// What a toast or a dialog is about: the name of a single one (`"Logo.svg"`), else the number (`3 items`).
function countText(names: readonly string[], plural: string): string {
  return names.length === 1 ? `"${names[0]}"` : `${names.length} ${plural}`;
}
