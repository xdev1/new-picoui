import type { BadgeTone } from 'picoui';

import type { AnyEntity, AnyFieldSpec, BaseRecord, FieldMap, FileRef, NumberFormat, RecordRef } from '../api/index.js';
import { fieldAt } from '../shared/model.js';
import { textKey } from '../shared/utils.js';
import { isEmpty, readPath } from '../shared/values.js';
import { choiceLabel } from '../texts/labels.js';
import type { KitTexts } from '../texts/texts.js';

export type { ValueContent, ValueLinks, ValuePart };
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
  /** In place of the text: a list's items, a row each. */
  readonly table?: ValueTable;
};

type ValueTable = {
  readonly columns: readonly { readonly label: string; readonly numeric: boolean }[];
  readonly rows: readonly (readonly ValueContent[])[];
};

/** Where a value's links lead: a record's page, a file. */
type ValueLinks = {
  hrefOf(entity: AnyEntity, id: string): string | undefined;
  urlOf(file: FileRef): string | undefined;
};

/** What a value shows: a plain text, or parts, which the element of the values draws (`ValueElement`). */
type ValueContent = string | readonly ValuePart[];

/**
 * A record's value by its field's type, in a cell or on the record page: a relation as links to its records, a choice
 * with tones as badges, a web address and an email as links, a long text with its lines, a date in the language's
 * format, files as links. `''` for none. A list shows its number of items, `whole` the items as a table.
 */
function valueContentOf(
  entity: AnyEntity,
  path: string,
  record: Readonly<Record<string, unknown>>,
  texts: KitTexts,
  links: ValueLinks,
  whole = false,
): ValueContent {
  const field = fieldAt(entity, path);
  const refs = (record as Partial<BaseRecord>).refs ?? {};

  if (field === undefined) {
    return '';
  }

  const context = { labels: entity.name, texts, links };

  return whole && field.kind === 'list'
    ? itemsOf(context, path, field, readPath(record, path), refs)
    : contentOf(context, path, field, readPath(record, path), refs[path] ?? []);
}

type Context = { readonly labels: string; readonly texts: KitTexts; readonly links: ValueLinks };

function contentOf(
  { labels, texts, links }: Context,
  path: string,
  field: AnyFieldSpec,
  value: unknown,
  refs: readonly RecordRef[],
): ValueContent {
  if (isEmpty(value)) {
    return '';
  }

  switch (field.kind) {
    case 'belongsTo': {
      const target = field.target?.();

      return joined(
        refs.map((ref) => ({ text: ref.title, href: target === undefined ? undefined : links.hrefOf(target, ref.id) })),
        ', ',
      );
    }

    case 'choice': {
      const values = [value].flat().map(String);
      const parts = values.map((each) => ({
        text: choiceLabel(texts, labels, path, each, field),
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

    case 'files':
      return joined(
        (value as readonly FileRef[]).map((file) => ({ text: file.name, href: links.urlOf(file), external: true })),
        ', ',
      );

    default:
      return formatValue(field, value, texts);
  }
}

// The items of a list as a table, a column per field.
function itemsOf(
  { labels, texts, links }: Context,
  path: string,
  { fields = {} }: AnyFieldSpec,
  value: unknown,
  refs: Readonly<Record<string, readonly RecordRef[]>>,
): ValueContent {
  const items = (value ?? []) as readonly Readonly<Record<string, unknown>>[];

  if (items.length === 0) {
    return '';
  }

  const context = { labels: textKey(labels, path), texts, links };
  const columns = columnsOf(fields);

  return [{
    text: '',
    table: {
      columns: columns.map(([inner, field]) => ({
        label: texts.label(context.labels, inner),
        numeric: field.kind === 'number',
      })),
      rows: items.map((item) =>
        columns.map(([inner, field]) => {
          const cell = readPath(item, inner);
          const ids = [cell].flat();

          return contentOf(
            context,
            inner,
            field,
            cell,
            (refs[`${path}.${inner}`] ?? []).filter((ref) => ids.includes(ref.id)),
          );
        })
      ),
    },
  }];
}

const columnsOf = (map: FieldMap): readonly (readonly [path: string, field: AnyFieldSpec])[] =>
  Object.entries(map).flatMap(([key, field]) => {
    if (field.kind === 'group') {
      return columnsOf(field.fields ?? {}).map(([inner, innerField]) => [`${key}.${inner}`, innerField] as const);
    }

    return field.kind === 'password' ? [] : [[key, field] as const];
  });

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

// A number with its unit: money, minutes, or bytes in the unit that fits (1 kB = 1024 bytes).
function formatUnit(format: NumberFormat, value: number, locale: string): string {
  if (typeof format === 'object') {
    return new Intl.NumberFormat(locale, { style: 'currency', currency: format.currency }).format(value);
  }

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
