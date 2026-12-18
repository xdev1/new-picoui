import type { ReactNode } from 'react';
import { Fragment } from 'react';

import { Badge } from 'picoui/react';

import type { AnyEntity, AnyFieldSpec, BaseRecord, FileRef } from '../api/index.js';
import { RecordLink } from '../app/navigation.js';
import { choiceLabel } from '../form/form-fields.js';
import { fieldAt } from '../shared/model.js';
import { isEmpty, readPath } from '../shared/values.js';
import type { KitTexts } from '../texts/texts.js';

export { formatValue, ValueView };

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

      return refs.map((ref, index) => (
        <Fragment key={ref.id}>
          {index > 0 && ', '}
          {target === undefined ? ref.title : <RecordLink to={target} id={ref.id}>{ref.title}</RecordLink>}
        </Fragment>
      ));
    }

    case 'choice': {
      const values = [value].flat().map(String);

      return values.map((each, index) => {
        const label = choiceLabel(texts, entity.name, path, each);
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
        <a className="app-kit__link" href={String(value)} target="_blank" rel="noreferrer">
          {String(value).replace(/^https?:\/\//, '')}
        </a>
      );

    case 'email':
      return <a className="app-kit__link" href={`mailto:${String(value)}`}>{String(value)}</a>;

    case 'longText':
      return <span className="app-kit__long-text">{String(value)}</span>;

    default:
      return formatValue(field, value, texts);
  }
}

const DATE: Intl.DateTimeFormatOptions = { dateStyle: 'medium' };
const DATE_TIME: Intl.DateTimeFormatOptions = { dateStyle: 'medium', timeStyle: 'short' };
const TIME: Intl.DateTimeFormatOptions = { timeStyle: 'short' };

/** A value as a text in the language's format: a number, a date, yes or no, a list's number of items. */
function formatValue(field: AnyFieldSpec, value: unknown, texts: KitTexts): string {
  if (isEmpty(value)) {
    return '';
  }

  switch (field.kind) {
    case 'number':
    case 'count':
      return new Intl.NumberFormat(texts.locale).format(Number(value));

    case 'boolean':
      return texts.kit(value === true ? 'yes' : 'no');

    case 'date':
      return (value as Temporal.PlainDate).toLocaleString(texts.locale, DATE);

    case 'dateTime':
      return (value as Temporal.PlainDateTime).toLocaleString(texts.locale, DATE_TIME);

    case 'time':
      return (value as Temporal.PlainTime).toLocaleString(texts.locale, TIME);

    case 'files':
      return (value as readonly FileRef[]).map((file) => file.name).join(', ');

    case 'list':
      return new Intl.NumberFormat(texts.locale).format((value as readonly unknown[]).length);

    default:
      return String(value);
  }
}
