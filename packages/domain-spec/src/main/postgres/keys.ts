import type { FieldData, Fields, StoreType } from '../api/index.js';
import { foldText } from '../engine/texts.js';
import { fieldsOf } from '../reading/fields.js';
import { ownOf } from '../reading/own.js';
import { isObject } from '../reading/read.js';

export type { TimeType };
export { isTime, keysOf, storable, timeKey };

type TimeType = 'date' | 'time' | 'dateTime' | 'instant' | 'zonedDateTime';

const timeTypes: readonly unknown[] = ['date', 'time', 'dateTime', 'instant', 'zonedDateTime'] satisfies TimeType[];

const isTime = (type: StoreType): type is TimeType => timeTypes.includes(type);

const epoch = new Temporal.PlainDate(1970, 1, 1);
const NANOSECONDS_PER_DAY = 86_400_000_000_000n;

// More than any moment of `Temporal` is before or after 1970, in nanoseconds: each is above 0 with
// it, and as long as the others.
const KEY_OFFSET = 10n ** 22n;
const KEY_LENGTH = 23;

/** What PostgreSQL can keep of a text: no NUL, no half of a character. */
const storable = (text: string): string => text.toWellFormed().replaceAll('\0', '\uFFFD');

const daysOf = (day: Temporal.PlainDate) => BigInt(epoch.until(day).days) * NANOSECONDS_PER_DAY;

const timeOf = ({ hour, minute, second, millisecond, microsecond, nanosecond }: Temporal.PlainTime) =>
  BigInt(((hour * 60 + minute) * 60 + second) * 1e9 + millisecond * 1e6 + microsecond * 1e3 + nanosecond);

function nanosecondsOf(type: TimeType, text: string): bigint {
  switch (type) {
    case 'date':
      return daysOf(Temporal.PlainDate.from(text));

    case 'time':
      return timeOf(Temporal.PlainTime.from(text));

    case 'dateTime': {
      const moment = Temporal.PlainDateTime.from(text);

      return daysOf(moment.toPlainDate()) + timeOf(moment.toPlainTime());
    }

    case 'instant':
      return Temporal.Instant.from(text).epochNanoseconds;

    case 'zonedDateTime':
      return Temporal.ZonedDateTime.from(text).epochNanoseconds;
  }
}

/**
 * A day or a time as a text that compares as it does, character by character: the database's own
 * types know neither nanoseconds nor the names of the zones in a value, and fewer years.
 */
const timeKey = (type: TimeType, text: string): string =>
  String(nanosecondsOf(type, text) + KEY_OFFSET).padStart(KEY_LENGTH, '0');

/**
 * What the texts and the times of a row's values are compared by, each at the place of its value: a
 * text's fold, a time's key. What has none is `null` there.
 */
const keysOf = (fields: Fields, values: Readonly<Record<string, unknown>>): Readonly<Record<string, unknown>> =>
  Object.fromEntries(Object.entries(values).map(([name, value]) => [name, keyOf(ownOf(fields, name), value)]));

function keyOf(field: FieldData | undefined, value: unknown): unknown {
  if (Array.isArray(value)) {
    return value.map((each) => keyOf(field, each));
  }

  if (isObject(value)) {
    return keysOf(innerOf(field, value), value);
  }

  if (typeof value !== 'string' || value === '') {
    return null;
  }

  const type = field?.kind === 'dateTime' && field.zone ? 'zonedDateTime' : field?.kind;

  // Every other text has its fold, also an id: its field may be a text in a later domain.
  return timeTypes.includes(type) ? timeKey(type as TimeType, value) : foldText(storable(value));
}

function innerOf(field: FieldData | undefined, value: Readonly<Record<string, unknown>>): Fields {
  return field === undefined
    ? {}
    : field.kind === 'oneOf'
    ? ownOf(field.states, String(value['is'])) ?? {}
    : fieldsOf(field) ?? {};
}
