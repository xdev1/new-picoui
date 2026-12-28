import type { BadgeTone } from 'picoui';

import type { AnyEntity, AnyFieldSpec, BaseRecord, FileRef, NumberFormat } from '../api/index.js';
import { fieldAt } from '../shared/model.js';
import { isEmpty, readPath } from '../shared/values.js';
import { choiceLabel } from '../texts/labels.js';
import type { KitTexts } from '../texts/texts.js';

export type { ValueContent, ValuePart };
export { formatValue, valueContentOf };

/** A part of what a value shows: a text, a link, a badge. */
type ValuePart = {
  readonly text: string;
  readonly href?: string | undefined;
  /** The link leads out of the app: it opens a new tab. */
  readonly external?: boolean;
  readonly tone?: BadgeTone | undefined;
  /** Said in passing, in the muted color. */
  readonly muted?: boolean;
};

/** What a value shows: a plain text, or parts, which the element of the values draws (`ValueElement`). */
type ValueContent = string | readonly ValuePart[];

/**
 * A record's value by its field's type, in a cell or on the record page: a relation as links to its records, a choice
 * with tones as badges, a web address and an email as links, a long text with its lines, a date in the language's
 * format. `''` for none.
 */
function valueContentOf(
  entity: AnyEntity,
  path: string,
  record: Readonly<Record<string, unknown>>,
  texts: KitTexts,
  hrefOf: (entity: AnyEntity, id: string) => string | undefined,
): ValueContent {
  const field = fieldAt(entity, path);
  const value = readPath(record, path);

  if (field === undefined || isEmpty(value)) {
    return '';
  }

  switch (field.kind) {
    case 'belongsTo': {
      const refs = (record as unknown as BaseRecord).refs?.[path] ?? [];
      const target = field.target?.();

      return joined(
        refs.map((ref) => ({ text: ref.title, href: target === undefined ? undefined : hrefOf(target, ref.id) })),
        ', ',
      );
    }

    case 'choice': {
      const values = [value].flat().map(String);
      const parts = values.map((each) => ({
        text: choiceLabel(texts, entity.name, path, each, field),
        tone: field.tones?.[each],
      }));

      return joined(parts, field.tones === undefined ? ', ' : ' ');
    }

    case 'url':
      return [{
        text: String(value).replace(/^https?:\/\//, '').replace(/\/$/, ''),
        href: String(value),
        external: true,
      }];

    case 'email':
      return [{ text: String(value), href: `mailto:${String(value)}` }];

    case 'longText':
      return String(value).includes('\n') ? [{ text: String(value) }] : String(value);

    default:
      return formatValue(field, value, texts);
  }
}

// The parts with a separator between two; a plain text where none is more than that.
function joined(parts: readonly ValuePart[], separator: string): ValueContent {
  return parts.every((part) => part.href === undefined && part.tone === undefined)
    ? parts.map((part) => part.text).join(separator)
    : parts.flatMap((part, index) => (index === 0 ? [part] : [{ text: separator }, part]));
}

const date: Intl.DateTimeFormatOptions = { dateStyle: 'medium' };
const dateTime: Intl.DateTimeFormatOptions = { dateStyle: 'medium', timeStyle: 'short' };
const time: Intl.DateTimeFormatOptions = { timeStyle: 'short' };

/** A value as a text in the language's format: a number, a date, yes or no, a list's number of items. */
function formatValue(field: AnyFieldSpec, value: unknown, texts: KitTexts): string {
  if (isEmpty(value)) {
    return '';
  }

  switch (field.kind) {
    case 'number':
    case 'count':
      if (field.format !== undefined) {
        return formatUnit(field.format, Number(value), texts.locale);
      }

      return new Intl.NumberFormat(texts.locale).format(Number(value));

    case 'boolean':
      return texts.kit(value === true ? 'yes' : 'no');

    case 'date':
      return (value as Temporal.PlainDate).toLocaleString(texts.locale, date);

    case 'dateTime':
      return (value as Temporal.PlainDateTime).toLocaleString(texts.locale, dateTime);

    case 'time':
      return (value as Temporal.PlainTime).toLocaleString(texts.locale, time);

    case 'files':
      return (value as readonly FileRef[]).map((file) => file.name).join(', ');

    case 'list':
      return new Intl.NumberFormat(texts.locale).format((value as readonly unknown[]).length);

    default:
      return String(value);
  }
}

const byteUnits = ['byte', 'kilobyte', 'megabyte', 'gigabyte'] as const;

// A number with its unit: minutes, or bytes in the unit that fits (1 kB = 1024 bytes).
function formatUnit(format: NumberFormat, value: number, locale: string): string {
  const step = format === 'bytes' && value > 0
    ? Math.min(Math.floor(Math.log(value) / Math.log(1024)), byteUnits.length - 1)
    : 0;

  return new Intl.NumberFormat(locale, {
    style: 'unit',
    unit: format === 'minutes' ? 'minute' : (byteUnits[step] ?? 'byte'),
    unitDisplay: 'short',
    maximumFractionDigits: step === 0 ? 0 : 1,
  }).format(value / 1024 ** step);
}
