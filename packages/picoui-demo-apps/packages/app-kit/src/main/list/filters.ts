import type { FilterValue } from 'picoui';

import type { AnyEntity } from '../api/index.js';
import { fieldAt, ownFilterOf } from '../shared/model.js';

export { whereOf };

type Values = Readonly<Record<string, FilterValue>>;

const isObject = (value: FilterValue | undefined): value is Values =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

/**
 * The table's filter values as the data provider's conditions, by the fields' types: a text's `{ text, match }` as
 * `contains` or `startsWith`, a range's `{ from, to }` as `{ min, max }` (dates as Temporal's: a date-time's day from
 * its start to its end), a choice's and a relation's values as `{ in }`, a boolean as itself. A filter of the entity's own
 * gets its value as it is: its rule reads it.
 */
function whereOf(entity: AnyEntity, filters: Readonly<Record<string, FilterValue>>): Record<string, unknown> {
  const result: Record<string, unknown> = {};

  for (const [path, value] of Object.entries(filters)) {
    if (ownFilterOf(entity, path) !== undefined) {
      if (value !== null && value !== '' && !(Array.isArray(value) && value.length === 0)) {
        result[path] = value;
      }

      continue;
    }

    const field = fieldAt(entity, path);

    if (field === undefined || value === null) {
      continue;
    }

    switch (field.kind) {
      case 'number':
      case 'count':
        if (isObject(value)) {
          result[path] = { min: value['from'] ?? undefined, max: value['to'] ?? undefined };
        }

        break;

      case 'date':
      case 'dateTime':
        if (isObject(value)) {
          result[path] = dateRange(field.kind, value);
        }

        break;

      case 'boolean':
        result[path] = value;
        break;

      case 'choice':
      case 'belongsTo': {
        const values = [value].flat();

        if (values.length > 0) {
          result[path] = { in: values };
        }

        break;
      }

      default:
        if (isObject(value) && typeof value['text'] === 'string' && value['text'] !== '') {
          result[path] = value['match'] === 'startsWith' ? { startsWith: value['text'] } : { contains: value['text'] };
        }
    }
  }

  return result;
}

function dateRange(kind: 'date' | 'dateTime', value: Values): { min?: unknown; max?: unknown } {
  const day = (text: FilterValue | undefined) =>
    typeof text === 'string' && text !== '' ? Temporal.PlainDate.from(text) : undefined;
  const from = day(value['from']);
  const to = day(value['to']);

  if (kind === 'date') {
    return { min: from, max: to };
  }

  return {
    min: from?.toPlainDateTime(),
    max: to?.toPlainDateTime({ hour: 23, minute: 59, second: 59, millisecond: 999 }),
  };
}
