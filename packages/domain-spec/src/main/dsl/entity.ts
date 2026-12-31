import type {
  AnyEntity,
  Entity,
  Field,
  FieldData,
  Fields,
  Id,
  IdType,
  Model,
  ModelOf,
  Sort,
  ValueTraits,
} from '../api/index.js';
import { fieldsOf } from '../reading/fields.js';
import { ownOf } from '../reading/own.js';
import { orderOf } from '../reading/paths.js';
import { checkDescribed } from './described.js';
import { belongsTo } from './fields.js';

export { defineModel, entity, link };

// What a record has besides its fields.
const reservedNames = ['id', 'version', 'hidden', 'related', 'can'] as const;

type EntityOptions<F> = {
  fields: F;
  /** Its records have an order of their own among those of the same parent: the relation to that one. */
  order?: keyof NoInfer<F> & string;
  /** The fields its records are sorted by where nothing else is said. */
  sort?: Sort<keyof NoInfer<F> & string>;
};

/** An entity: what the business has records of. */
function entity<const N extends string, F extends Fields>(
  id: IdType<N>,
  { fields, order, sort }: EntityOptions<F>,
): Entity<N, F> {
  checkNames(id.name, fields);

  return Object.freeze({ kind: 'entity', id, name: id.name, fields, ...placesOf(id.name, fields, order, sort) });
}

// How an entity's records are ordered, checked.
function placesOf(name: string, fields: Fields, order: string | undefined, sort: Sort | undefined) {
  if (order !== undefined && ownOf(fields, order)?.kind !== 'belongsTo') {
    throw new Error(`The entity "${name}": its order "${order}" is no relation.`);
  }

  for (const [path] of orderOf(sort)) {
    if (!Object.hasOwn(fields, path)) {
      throw new Error(`The entity "${name}": it is sorted by "${path}", which is no field of it.`);
    }
  }

  return { ...(order === undefined ? {} : { order }), ...(sort === undefined ? {} : { sort }) };
}

type Pair = Readonly<Record<string, IdType>>;

type PairFields<B extends Pair> = {
  readonly [K in keyof B]: B[K] extends IdType<infer N> ? Field<Id<N>, ValueTraits<'required', false, false>> : never;
};

/** An assignment of two records, with fields of its own: a pair is there once, and goes with either of them. */
function link<const N extends string, const B extends Pair, F extends Fields = Readonly<Record<never, never>>>(
  id: IdType<N>,
  { between, fields, order, sort }: {
    between: B;
    fields?: F;
    /** Its records have an order of their own among those of the same parent: the relation to that one. */
    order?: (keyof B | keyof NoInfer<F>) & string;
    /** The fields its records are sorted by where nothing else is said. */
    sort?: Sort<(keyof B | keyof NoInfer<F>) & string>;
  },
): Entity<N, F & PairFields<B>> {
  const names = Object.keys(between);

  if (names.length !== 2) {
    throw new Error(`The link "${id.name}" is between two records, not ${names.length}.`);
  }

  const pair = Object.fromEntries(
    Object.entries(between).map(([name, target]) => [name, belongsTo(target, { required: true, onDelete: 'cascade' })]),
  );
  const all = { ...pair, ...fields };

  checkNames(id.name, all);

  return Object.freeze({
    kind: 'entity',
    id,
    name: id.name,
    fields: all as unknown as F & PairFields<B>,
    link: names,
    ...placesOf(id.name, all, order, sort),
  });
}

function checkNames(name: string, fields: Fields): void {
  const reserved = reservedNames.find((each) => each in fields);

  if (reserved !== undefined) {
    throw new Error(`The entity "${name}": no field is named "${reserved}", as every record has it.`);
  }

  checkDescribed(`The entity "${name}"`, fields);

  const secret = pathOf(fields, ({ kind }) => kind === 'password');

  if (secret !== undefined) {
    throw new Error(
      `The entity "${name}": "${secret}" is a password, which no record keeps: it is an action's parameter.`,
    );
  }

  const several = pathOf(fields, (field) => field.kind === 'belongsTo' && field.multiple && !field.computed);

  if (several !== undefined) {
    throw new Error(`The entity "${name}": "${several}" points to several records. Many to many is a \`link\`.`);
  }
}

// The path of the first such field, also within a group, a list or a state.
function pathOf(fields: Fields, isIt: (field: FieldData) => boolean, path = ''): string | undefined {
  for (const [name, field] of Object.entries(fields)) {
    const within = field.kind === 'oneOf' ? Object.values(field.states) : [fieldsOf(field) ?? {}];
    const found = isIt(field)
      ? `${path}${name}`
      : within.map((each) => pathOf(each, isIt, `${path}${name}.`)).find((each) => each !== undefined);

    if (found !== undefined) {
      return found;
    }
  }

  return undefined;
}

/** The entities together: whatever looks from one into another gets them (`formulas(model, …)`). */
function defineModel<const L extends readonly AnyEntity[]>(entities: L): Model<ModelOf<L>> {
  const byName = new Map<string, AnyEntity>();

  for (const each of entities) {
    if (byName.has(each.name)) {
      throw new Error(`Two entities are named "${each.name}".`);
    }

    byName.set(each.name, each);
  }

  for (const each of entities) {
    for (const [name, field] of Object.entries(each.fields as Fields)) {
      if (field.kind === 'belongsTo' && field.required && field.onDelete === 'clear') {
        throw new Error(`The entity "${each.name}": "${name}" is required, so nothing clears it (\`onDelete\`).`);
      }
    }

    for (const [name, target] of relationsOf(each.fields)) {
      if (!byName.has(target)) {
        throw new Error(`The entity "${each.name}": "${name}" points to "${target}", which is not in the model.`);
      }
    }
  }

  return Object.freeze({ kind: 'model', entities: Object.freeze(Object.fromEntries(byName)) as ModelOf<L> });
}

// The relations with their targets, also those within a group, a list or a state.
const relationsOf = (fields: Fields, path = ''): readonly (readonly [string, string])[] =>
  Object.entries(fields).flatMap(([name, field]) => {
    const within = field.kind === 'oneOf' ? Object.values(field.states) : [fieldsOf(field) ?? {}];

    return [
      ...(field.kind === 'belongsTo' ? [[`${path}${name}`, field.target] as const] : []),
      ...within.flatMap((each) => relationsOf(each, `${path}${name}.`)),
    ];
  });
