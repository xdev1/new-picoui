import type { FieldData, Fields } from 'domain-spec/reading';

export type { Place, Values };
export { placesOf, valueIn };

type Values = Readonly<Record<string, unknown>>;

/** A single field at its place in a form: a record's own, or one within a group, a state or a file. */
type Place = {
  /** As the app names it: `title`, `address.city`, `status.is`, `status.cancelled.reason`, `file`, `file.name`. */
  readonly path: string;
  readonly field: FieldData;
  /** The record's field it is in. */
  readonly top: string;
  /** Its name within that one. */
  readonly inner?: string;
  /** The state that has it. */
  readonly state?: string;
  /** Set by the server's own code only, or worked out. */
  readonly isReadOnly: boolean;
};

type PlaceName = { readonly top: string; readonly inner?: string | undefined; readonly state?: string | undefined };

/** The places of the fields. Not there: a list, and what is deeper than one step. */
function placesOf(fields: Fields): readonly Place[] {
  return Object.entries(fields).flatMap(([top, field]): readonly Place[] => {
    const isTopReadOnly = field.computed || field.readOnly;

    const within = (inner: Fields, state?: string) =>
      Object.entries(inner)
        // A relation within another field cannot be asked for its records.
        .filter(([, each]) => !['group', 'file', 'list', 'oneOf', 'belongsTo'].includes(each.kind))
        .map(([name, each]) => ({
          path: state === undefined ? `${top}.${name}` : `${top}.${state}.${name}`,
          field: each,
          top,
          inner: name,
          ...(state === undefined ? {} : { state }),
          isReadOnly: isTopReadOnly || each.computed || each.readOnly,
        }));

    switch (field.kind) {
      case 'list':
        return [];

      case 'group':
        return within(field.fields);

      case 'file':
        return [{ path: top, field, top, isReadOnly: isTopReadOnly }, ...within(field.fields)];

      case 'oneOf': {
        const { states } = field;
        const { required, computed, readOnly, restricted } = field;
        const values = Object.keys(states);
        const name: FieldData = {
          required,
          computed,
          readOnly,
          restricted,
          unique: false,
          kind: 'choice',
          values,
          multiple: false,
        };

        return [
          { path: `${top}.is`, field: name, top, inner: 'is', isReadOnly: isTopReadOnly },
          ...Object.entries(states).flatMap(([state, inner]) => within(inner, state)),
        ];
      }

      default:
        return [{ path: top, field, top, isReadOnly: isTopReadOnly }];
    }
  });
}

/** A place's value in a record; `undefined` also where the record is in another state. */
function valueIn(record: Values, { top, inner, state }: PlaceName): unknown {
  const value = record[top] as Values | undefined;

  if (inner === undefined) {
    return value;
  }

  return state === undefined || value?.['is'] === state ? value?.[inner] : undefined;
}
