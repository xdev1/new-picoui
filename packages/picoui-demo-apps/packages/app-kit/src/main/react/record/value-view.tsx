import type { ReactNode } from 'react';
import { Fragment } from 'react';

import { Badge, Link } from 'picoui/react';

import type { AnyEntity, AnyFieldSpec, BaseRecord, FileRef, NumberFormat } from '../../api/index.js';
import { fieldAt } from '../../shared/model.js';
import { isEmpty, readPath } from '../../shared/values.js';
import type { KitTexts } from '../../texts/texts.js';
import type { FieldViewSpec } from '../api/index.js';
import { RecordLink } from '../app/navigation.js';
import { choiceLabel } from '../form/form-fields.js';

export { FieldContent, formatValue, ValueView };

type FieldContentProps = {
  entity: AnyEntity;
  view: FieldViewSpec;
  record: BaseRecord & Readonly<Record<string, unknown>>;
  texts: KitTexts;
};

/** What a place shows of a record: the app's own `render`, else the field's value by its type. */
function FieldContent({ entity, view, record, texts }: FieldContentProps): ReactNode {
  return typeof view === 'string'
    ? <ValueView entity={entity} path={view} record={record} texts={texts} />
    : view.render(record);
}

type ValueViewProps = {
  entity: AnyEntity;
  path: string;
  record: Readonly<Record<string, unknown>>;
  texts: KitTexts;
};

/**
 * A record's value by its field's type, in a cell or on the record page: a relation as links to its records, a choice
 * with tones as a badge, a web address and an email as links, a date in the language's format.
 */
function ValueView({ entity, path, record, texts }: ValueViewProps): ReactNode {
  const field = fieldAt(entity, path);
  const value = readPath(record, path);

  if (field === undefined || isEmpty(value)) {
    return null;
  }

  switch (field.kind) {
    case 'belongsTo': {
      const refs = (record as unknown as BaseRecord).refs?.[path] ?? [];
      const target = field.target?.();

      // One element: a table's cell lays out its children side by side.
      return (
        <span>
          {refs.map((ref, index) => (
            <Fragment key={ref.id}>
              {index > 0 && ', '}
              {target === undefined ? ref.title : <RecordLink to={target} id={ref.id}>{ref.title}</RecordLink>}
            </Fragment>
          ))}
        </span>
      );
    }

    case 'choice': {
      const values = [value].flat().map(String);

      if (field.tones === undefined) {
        return values.map((each) => choiceLabel(texts, entity.name, path, each, field)).join(', ');
      }

      return values.map((each, index) => {
        const label = choiceLabel(texts, entity.name, path, each, field);
        const tone = field.tones?.[each];

        return (
          <Fragment key={each}>
            {index > 0 && ' '}
            {tone === undefined ? label : <Badge tone={tone}>{label}</Badge>}
          </Fragment>
        );
      });
    }

    case 'url':
      return (
        <Link href={String(value)} target="_blank" rel="noreferrer">
          {String(value).replace(/^https?:\/\//, '').replace(/\/$/, '')}
        </Link>
      );

    case 'email':
      return <Link href={`mailto:${String(value)}`}>{String(value)}</Link>;

    case 'longText':
      return <span className="app-kit__long-text">{String(value)}</span>;

    default:
      return formatValue(field, value, texts);
  }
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
