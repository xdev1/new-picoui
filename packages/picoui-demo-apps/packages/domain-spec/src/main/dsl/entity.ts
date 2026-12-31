import type { AnyEntity, Entity, Field, Fields, Id, IdType, Model, ModelOf } from '../api/index.js';
import { belongsTo } from './fields.js';

export { defineModel, entity, link };

// What a record has besides its fields.
const reservedNames = ['id', 'version', 'hidden', 'related', 'can'] as const;

type EntityOptions<F> = {
  fields: F;
  /** Its records have an order of their own among those of the same parent: the relation to that one. */
  order?: keyof NoInfer<F> & string;
};

/** An entity: what the business has records of. */
function entity<const N extends string, F extends Fields>(
  id: IdType<N>,
  { fields, order }: EntityOptions<F>,
): Entity<N, F> {
  checkNames(id.name, fields);

  if (order !== undefined && fields[order]?.kind !== 'belongsTo') {
    throw new Error(`The entity "${id.name}": its order "${order}" is no relation.`);
  }

  return Object.freeze({ kind: 'entity', id, name: id.name, fields, ...(order === undefined ? {} : { order }) });
}

type Pair = Readonly<Record<string, IdType>>;

type PairFields<B extends Pair> = {
  readonly [K in keyof B]: B[K] extends IdType<infer N> ? Field<Id<N>, 'required', false, never, false> : never;
};

/** An assignment of two records, with fields of its own: a pair is there once, and goes with either of them. */
function link<const N extends string, const B extends Pair, F extends Fields = Readonly<Record<never, never>>>(
  id: IdType<N>,
  { between, fields, sort }: { between: B; fields?: F; sort?: keyof NoInfer<F> & string },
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
    ...(sort === undefined ? {} : { sort }),
  });
}

function checkNames(name: string, fields: Fields): void {
  const reserved = reservedNames.find((each) => each in fields);

  if (reserved !== undefined) {
    throw new Error(`The entity "${name}": no field is named "${reserved}", as every record has it.`);
  }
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
    for (const [name, { required, onDelete }] of Object.entries(each.fields as Fields)) {
      if (required && onDelete === 'clear') {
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
  Object.entries(fields).flatMap(([name, field]) => [
    ...(field.target === undefined ? [] : [[`${path}${name}`, field.target] as const]),
    ...relationsOf(field.fields ?? {}, `${path}${name}.`),
    ...Object.values(field.states ?? {}).flatMap((state) => relationsOf(state, `${path}${name}.`)),
  ]);
