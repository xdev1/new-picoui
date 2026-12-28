import type {
  ActionConfirm,
  ActionSpec,
  ActionTarget,
  AmongContext,
  AmongResult,
  AnyEntity,
  EntitySpec,
  FieldMap,
  FieldSpec,
  FileRef,
  RecordOf,
  RecordStore,
  StoredRecord,
  ValuesOf,
} from '../api/index.js';
import { belongsTo, computed, dateTime, files, number, text } from './fields.js';

export { action, entity, link };

type Keys<F> = keyof F & string;

/** The fields a file's record has besides its own: its name (its title), the file, and what the file says of itself. */
type FileFields = {
  readonly name: FieldSpec<string, 'required', false>;
  readonly file: FieldSpec<readonly FileRef[], 'always', false>;
  /** The name's extension in capitals (`PDF`). */
  readonly type: FieldSpec<string, 'optional', true>;
  readonly size: FieldSpec<number, 'optional', true>;
  readonly uploadedBy: FieldSpec<string, 'optional', true>;
  readonly uploadedAt: FieldSpec<Temporal.PlainDateTime, 'optional', true>;
};

type WithFile<F, O> = O extends { file: true } ? F & FileFields : F;

type EntityOptions<F extends FieldMap, T extends string, X extends FieldMap> = {
  readonly fields: F;
  /** The field whose value names a record; a file's record: `name`. */
  readonly title: T;
  /** Filters the backend knows besides the fields (`attendee`: the meetings of a person's boards). */
  readonly filters?: X;
  /** The parent field within which the records have an order of their own, kept by the backend. */
  readonly order?: Keys<F>;
  /** A record that is a file: a `name` and the `file`, through the files' port. */
  readonly file?: boolean;
  /** The fields a search looks in (a relation: its records' titles); without it, those of text, and what a file says of itself. */
  readonly search?: readonly Keys<F>[];
  /** The records' sort without one of their own. */
  readonly sort?: Keys<F>;
  /**
   * The choice of records of a relation field limited by the record's values: a query of the other entity (`get` loads
   * a record while the form is filled in).
   */
  readonly among?: {
    readonly [K in Keys<F>]?: (values: Partial<ValuesOf<F>>, context: AmongContext) => AmongResult;
  };
};

const searched = new Set(['text', 'longText', 'email', 'url']);

/** An entity of the business: its fields, its record's title field, and what else the backend knows of it. */
function entity<
  const N extends string,
  const F extends FieldMap,
  const T extends Keys<F> | 'name',
  const X extends FieldMap = {},
  const O extends { file?: boolean } = {},
>(
  name: N,
  options: EntityOptions<F, T, X> & O,
): EntitySpec<N, WithFile<F, O>, T, X> {
  const own = options.file === true
    ? {
      name: text({ required: true }),
      type: computed(text()),
      size: computed(number({ format: 'bytes' })),
      uploadedBy: computed(text()),
      uploadedAt: computed(dateTime()),
      ...options.fields,
      file: files(),
    }
    : options.fields;

  const search = options.search
    ?? [
      ...Object.entries(own).flatMap(([key, field]) => (searched.has(field.kind) && !field.computed ? [key] : [])),
      ...(options.file === true ? ['type', 'uploadedBy'] : []),
    ];

  return Object.freeze({
    kind: 'entity',
    name,
    fields: Object.freeze(own),
    title: options.title,
    filters: Object.freeze(options.filters ?? {}),
    file: options.file === true,
    search,
    among: Object.freeze({ ...options.among }),
    ...(options.order === undefined ? {} : { order: options.order }),
    ...(options.sort === undefined ? {} : { sort: options.sort }),
  }) as unknown as EntitySpec<N, WithFile<F, O>, T, X>;
}

type LinkFields<S extends string> = { readonly [K in S]: FieldSpec<string, 'required', false> };

/**
 * A link of two records of two entities (a board's members), with fields of its own (the role): an entity whose two
 * relation fields are its sides. Two records are linked once at most; a deleted record takes its links with it.
 */
function link<const N extends string, const S extends string, const F extends FieldMap = {}>(
  name: N,
  options: {
    readonly between: { readonly [K in S]: () => void };
    readonly fields?: F;
    /** The links' sort in their tabs. */
    readonly sort?: Keys<F>;
    /** The choice of the records of a side limited by the link's values, as an entity's `among`. */
    readonly among?: {
      readonly [K in S]?: (values: Partial<Readonly<Record<S, string>>>, context: AmongContext) => AmongResult;
    };
  },
): EntitySpec<N, LinkFields<S> & F, '', {}> {
  const sides = Object.keys(options.between) as S[];

  if (sides.length !== 2) {
    throw new Error(`The link "${name}" needs two sides, not ${sides.length}.`);
  }

  const relations = Object.fromEntries(
    sides.map((side) => [side, belongsTo(options.between[side], { required: true, onDelete: 'cascade' })]),
  );

  return Object.freeze({
    kind: 'entity',
    name,
    fields: Object.freeze({ ...relations, ...options.fields }),
    title: '',
    filters: Object.freeze({}),
    file: false,
    link: Object.freeze([sides[0], sides[1]]),
    search: [],
    among: Object.freeze({ ...options.among }),
    ...(options.sort === undefined ? {} : { sort: options.sort }),
  }) as unknown as EntitySpec<N, LinkFields<S> & F, '', {}>;
}

type ActionOptions<E extends AnyEntity, P extends FieldMap> = {
  /** Asked in a form dialog first. */
  readonly params?: P;
  /** A question first: `true`, or `'critical'` with the danger button. */
  readonly confirm?: ActionConfirm;
  /** Whether the record's state allows it (the rights come from the server). */
  readonly when?: (record: RecordOf<E>) => boolean;
  /**
   * What it does: the record's changed values (or nothing), or changes through `records`. Written once: the adapter
   * of the backend the app runs on carries it out.
   */
  readonly run?: NoInfer<
    (record: StoredRecord<E>, params: ValuesOf<P>, records: RecordStore) => Partial<ValuesOf<E['fields']>> | void
  >;
  /** The entities to refresh afterwards; the action's own always. */
  readonly changes?: readonly AnyEntity[];
  /** One record (the default), several (a table's selection) or none (the module's toolbar). */
  readonly target?: ActionTarget;
};

/** An action of the business besides New, Edit and Delete: the definition names it and says what it does. */
function action<E extends AnyEntity, const P extends FieldMap = {}>(
  entity: E,
  name: string,
  options: ActionOptions<E, P> = {},
): ActionSpec<E, P> {
  const { params, confirm = false, when, run, changes = [], target = 'one' } = options;

  return Object.freeze({
    kind: 'action',
    entity,
    name,
    confirm,
    target,
    changes: [entity, ...changes.filter((each) => each !== entity)],
    ...(params === undefined ? {} : { params }),
    ...(when === undefined ? {} : { when }),
    ...(run === undefined ? {} : { run }),
  });
}
