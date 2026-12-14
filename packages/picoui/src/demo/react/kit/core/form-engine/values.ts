import type { FieldInfo } from './schema.js';

export { coerce, readValue };

function isEventLike(arg: unknown): arg is { target: unknown } {
  return (
    typeof arg === 'object'
    && arg !== null
    && 'target' in arg
    && ('nativeEvent' in arg || (typeof Event !== 'undefined' && arg instanceof Event))
  );
}

/** The universal convention: an event or a bare value. */
function readValue(arg: unknown): unknown {
  if (!isEventLike(arg)) return arg;
  const t = arg.target as HTMLInputElement | null;
  if (!t) return undefined;
  if (t.type === 'checkbox') return t.checked;
  if (t.type === 'radio') return t.checked ? t.value : undefined;
  return t.value;
}

function coerce(info: FieldInfo, raw: unknown): unknown {
  if (raw === null || raw === '' || (Array.isArray(raw) && raw.length === 0)) return undefined;
  if (info.kind === 'number' && typeof raw === 'string') {
    const s = raw.trim();
    if (s === '') return undefined;
    const normalized = /^-?\d+,\d+$/.test(s) ? s.replace(',', '.') : s;
    const n = Number(normalized);
    return Number.isNaN(n) ? raw : n; // an invalid number stays a string, Zod reports "number.type"
  }
  if (info.kind === 'date' && typeof raw === 'string') return toDate(raw);
  return raw;
}

// A date or date-time without a zone (e.g. `2026-11-25`, `2026-11-25 14:30:00`) in local time: `new Date()` reads a
// date alone as UTC (the day before, west of UTC), and a date-time with a space differently per browser.
const LOCAL_DATE_TIME = /^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{2}):(\d{2})(?::(\d{2}))?)?$/;

function toDate(raw: string): Date {
  const m = LOCAL_DATE_TIME.exec(raw.trim());
  if (!m) return new Date(raw);
  const [, y, mo, d, h = '0', mi = '0', s = '0'] = m;
  return new Date(Number(y), Number(mo) - 1, Number(d), Number(h), Number(mi), Number(s));
}
