import { useQuery, useQueryClient } from '@tanstack/react-query';
import type { ReactNode } from 'react';

import { Link } from 'picoui/react';

import type { AnyResource, FieldSpec, RecordId, ResourceRecord } from '../api.js';
import { referenceQuery } from '../core/data.js';
import type { CrudTexts } from '../texts/use-texts.js';
import type { Open } from './context.js';

export { pathOf, Reference, showValue };

const pathOf = (resource: AnyResource, id?: RecordId): string =>
  id === undefined ? `/${resource.name}` : `/${resource.name}/${encodeURIComponent(id)}`;

type ReferenceProps = { resource: AnyResource; id: RecordId; open: Open | undefined };

/** The title of a referenced record, as a link to its page. */
function Reference({ resource, id, open }: ReferenceProps): ReactNode {
  const client = useQueryClient();
  const { data, isPending } = useQuery(referenceQuery(client, resource, id));

  if (isPending) {
    return '…';
  }

  const title = data === undefined || data === null ? String(id) : resource.title(data);

  return open === undefined
    ? title
    : <Link href={pathOf(resource, id)} onNavigate={() => open(resource, id)}>{title}</Link>;
}

const dayOf = (value: string, locale: string, withTime: boolean): string => {
  const date = new Date(withTime ? value : `${value}T00:00`);

  return Number.isNaN(date.getTime())
    ? value
    : new Intl.DateTimeFormat(locale, { dateStyle: 'medium', ...(withTime ? { timeStyle: 'short' } : {}) })
      .format(date);
};

/** A record's value of a field, as text or content. */
function showValue(
  field: FieldSpec<ResourceRecord>,
  record: ResourceRecord,
  texts: CrudTexts,
  open: Open | undefined,
): ReactNode {
  if (field.cell !== undefined) {
    return field.cell(record);
  }

  const value = (record as unknown as Readonly<Record<string, unknown>>)[field.key];

  if (value === undefined || value === null || value === '') {
    return '';
  }

  if (field.reference !== undefined) {
    return <Reference resource={field.reference} id={value as RecordId} open={open} />;
  }

  const labelOf = (each: unknown) => field.options?.[String(each)] ?? String(each);

  switch (field.kind) {
    case 'enum':
      return labelOf(value);
    case 'enums':
      return (value as readonly unknown[]).map(labelOf).join(', ');
    case 'boolean':
      return texts.text(value === true ? 'yes' : 'no', null);
    case 'number':
      return new Intl.NumberFormat(texts.locale).format(value as number);
    case 'date':
    case 'dateTime':
      return dayOf(String(value), texts.locale, field.kind === 'dateTime');
    default:
      return String(value);
  }
}
