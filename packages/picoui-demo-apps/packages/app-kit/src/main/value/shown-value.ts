import type { FieldData } from 'domain-spec/reading';
import { isMany } from 'domain-spec/reading';

export { shownValue, typedValue };

const minutes = { smallestUnit: 'minute' } as const;

/** A value as its picoui field has it: `''`, `null`, `false` or `[]` while empty, a date as the picker's text. */
function shownValue(field: FieldData, value: unknown): unknown {
  if (isMany(field)) {
    return Array.isArray(value) ? value : [];
  }

  switch (field.kind) {
    case 'file':
      return value;

    case 'number':
      return typeof value === 'number' ? value : null;

    case 'boolean':
      return value === true;

    case 'date':
      return value instanceof Temporal.PlainDate ? value.toString() : '';

    case 'dateTime':
      if (value instanceof Temporal.ZonedDateTime) {
        return value.withTimeZone(Temporal.Now.timeZoneId()).toPlainDateTime().toString(minutes);
      }

      return value instanceof Temporal.PlainDateTime ? value.toString(minutes) : '';

    case 'time':
      return value instanceof Temporal.PlainTime ? value.toString(minutes) : '';

    default:
      return typeof value === 'string' ? value : '';
  }
}

/** The typed value of what a picoui field has; `undefined` while empty. */
function typedValue(field: FieldData, shown: unknown): unknown {
  if (isMany(field) || field.kind === 'boolean' || field.kind === 'file') {
    return shown;
  }

  const value = cleaned(field, shown);

  if (value === null || value === '') {
    return undefined;
  }

  const text = String(value);

  switch (field.kind) {
    case 'date':
      return Temporal.PlainDate.from(text);

    case 'dateTime':
      return field.zone
        ? Temporal.PlainDateTime.from(text).toZonedDateTime(Temporal.Now.timeZoneId())
        : Temporal.PlainDateTime.from(text);

    case 'time':
      return Temporal.PlainTime.from(text);

    default:
      return value;
  }
}

// A line of text without the spaces at its ends; a web address with its scheme, which users leave out.
function cleaned({ kind }: FieldData, value: unknown): unknown {
  if (typeof value !== 'string' || !['text', 'email', 'url'].includes(kind)) {
    return value;
  }

  const text = value.trim();

  return kind === 'url' && text !== '' && !/^[a-z][a-z0-9+.-]*:/i.test(text) ? `https://${text}` : text;
}
