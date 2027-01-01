import type {
  Model,
  StoreAnswer,
  StoreOperand,
  StoreOperator,
  StoreQuery,
  StoreSortKey,
  StoreTest,
  StoreType,
  StoreValue,
} from '../api/index.js';
import { isMany, isValue, typeOf } from '../engine/reference.js';
import { foldText } from '../engine/texts.js';
import { ownOf } from '../reading/own.js';
import { isTime, storable, timeKey } from './keys.js';
import { inSchema, jsonAt, quoted, referenceColumn, referencesOf, TEXT_ORDER, textAt } from './tables.js';

export type { Statement };
export { statementOf };

type Statement = {
  readonly text: string;
  readonly values: unknown[];
  /** The answer from the rows of the result. */
  readonly answer: (rows: readonly unknown[]) => StoreAnswer;
};

/** A row that is asked for: the name of its table in the statement, and its entity. */
type Frame = { readonly alias: string; readonly entity: string };

/** The innermost row, then those around it. */
type Frames = readonly Frame[];

/**
 * What is read of a value: as it is kept, as its text, or its key (`keysOf()`), which only a text
 * and a time have.
 */
type Form = 'json' | 'text' | 'key';

/** One value, by a form of it. An SQL expression; `null` where there is none. */
type Read = (form: Form) => string;

/** What a value is read for: to be the same as another one, or before it. */
type Use = 'equality' | 'order';

type Others = Extract<StoreValue, { kind: 'others' }>;

const signs = { equals: '=', atLeast: '>=', atMost: '<=', under: '<' } as const;

/**
 * A query as one SQL statement, which answers it as `answerQuery()` does. Every table in it is read
 * for the one tenant.
 */
function statementOf(model: Model, schema: string, tenant: string, query: StoreQuery): Statement {
  return new Builder(model, schema, tenant).query(query);
}

class Builder {
  readonly #model: Model;
  readonly #schema: string;
  readonly #tenant: string;
  readonly #values: unknown[] = [];
  readonly #parameters = new Map<string, string>();
  #aliases = 0;

  constructor(model: Model, schema: string, tenant: string) {
    this.#model = model;
    this.#schema = schema;
    this.#tenant = tenant;
  }

  query({ entity, where, sort = [], page, select = {}, total }: StoreQuery): Statement {
    const row = this.#frame(entity);
    const names = Object.keys(select);
    const counts = total === true && page !== undefined;
    // Each a text: how the client reads the other types is the app's setting.
    const columns = [
      `${row.alias}.id`,
      `${row.alias}.version`,
      `${row.alias}.position::text`,
      `${row.alias}."values"::text`,
      ...Object.values(select).map((each) => `(${this.#selected(each, [row])})::text`),
      ...(counts ? ['(count(*) over ())::text'] : []),
    ];

    const text = [
      `select ${columns.map((each, index) => `${each} as c${index}`).join(', ')}`,
      this.#from(row, where, []),
      `order by ${this.#order(sort, [row])}`,
      ...(page === undefined
        ? []
        : [`limit ${this.#parameter('bigint', page.limit)} offset ${this.#parameter('bigint', page.offset)}`]),
    ].join('\n');

    return {
      text,
      values: this.#values,
      answer: (rows) => {
        const read = (rows as readonly Readonly<Record<string, string | null>>[]).map((each) => ({
          row: {
            id: each['c0'] as string,
            version: each['c1'] as string,
            position: Number(each['c2']),
            values: JSON.parse(each['c3'] ?? '{}'),
          },
          selected: Object.fromEntries(
            names.map((name, index) => {
              const value = each[`c${4 + index}`];

              return [name, typeof value === 'string' ? JSON.parse(value) : undefined];
            }),
          ),
          total: Number(each[`c${4 + names.length}`]),
        }));

        return {
          rows: read.map((each) => ({ row: each.row, selected: each.selected })),
          ...(total ? { total: counts ? read[0]?.total ?? 0 : read.length } : {}),
        };
      },
    };
  }

  #selected(asked: StoreValue | StoreTest, frames: Frames): string {
    if (!isValue(asked)) {
      return `to_jsonb(coalesce(${this.#test(asked, frames)}, false))`;
    }

    if (!isMany(asked)) {
      return this.#one(asked, frames, 'json');
    }

    const each = this.#alias();

    return `select coalesce(jsonb_agg(${each}.j order by ${each}.o), '[]') from (${
      this.#several(asked, frames)
    }) ${each}`;
  }

  // A test is yes, or else no or `null`: only where it is turned around does that matter.
  #test(test: StoreTest, frames: Frames): string {
    switch (test.kind) {
      case 'compare':
        return this.#compare(test.value, test.operator, test.with, frames);

      case 'empty':
        return isMany(test.value)
          ? `not exists (${this.#several(test.value, frames)})`
          : `(${this.#one(test.value, frames, typeOf(test.value) === 'json' ? 'json' : 'text')}) is null`;

      case 'exists':
        return `exists (select ${this.#from(this.#frame(test.entity), test.where, frames)})`;

      case 'not':
        return `not coalesce(${this.#test(test.test, frames)}, false)`;

      case 'and':
        return test.tests.length === 0
          ? 'true'
          : `(${test.tests.map((each) => this.#test(each, frames)).join(' and ')})`;

      case 'or':
        return test.tests.length === 0
          ? 'false'
          : `(${test.tests.map((each) => this.#test(each, frames)).join(' or ')})`;
    }
  }

  #compare(value: StoreValue, operator: StoreOperator, operand: StoreOperand, frames: Frames): string {
    const type = typeOf(value);

    if (type === 'json' || (operator === 'contains' && type !== 'text')) {
      return 'false';
    }

    const use: Use = operator === 'equals' || operator === 'contains' ? 'equality' : 'order';
    // Where one of the two is several values, one of them is enough.
    const lists: string[] = [];

    const side = (read: StoreValue, of: Frames) => {
      if (!isMany(read)) {
        return this.#typed(type, use, (form) => this.#one(read, of, form));
      }

      const each = this.#alias();

      lists.push(`(${this.#several(read, of)}) ${each}`);

      return this.#typed(type, use, elementOf(each));
    };

    const left = side(value, frames);
    let test: string;

    if (operand.kind === 'outer') {
      const right = side(operand.value, frames.slice(operand.up));

      test = operator === 'contains' ? `strpos(${left}, ${right}) > 0` : `${left} ${signs[operator]} ${right}`;
    } else {
      const constants = this.#constants(type, use, operand.values);

      if (operator === 'contains') {
        const each = this.#alias();

        lists.push(`unnest(${constants}) ${each}(v)`);
        test = `strpos(${left}, ${each}.v) > 0`;
      } else {
        test = `${left} ${signs[operator]} any (${constants})`;
      }
    }

    return lists.length === 0 ? `(${test})` : `exists (select from ${lists.join(', ')} where ${test})`;
  }

  // A value in the type it compares by.
  #typed(type: StoreType, use: Use, read: Read): string {
    if (typeof type === 'object') {
      const name = read('text');

      // What is no longer in the list is before all that is.
      return use === 'equality'
        ? name
        : `case when ${name} is not null then coalesce(array_position(${
          this.#parameter('text[]', type.rank)
        }, ${name}), 0)::double precision end`;
    }

    switch (type) {
      case 'text':
        return use === 'equality' ? read('key') : `(${read('text')}) collate ${inSchema(this.#schema, TEXT_ORDER)}`;

      case 'key':
        return use === 'equality' ? read('text') : `(${read('text')}) collate "C"`;

      case 'number':
        return `(${read('text')})::double precision`;

      case 'boolean':
        return `(${read('text')})::boolean`;

      case 'json':
        // All alike, but before those without one.
        return `case when ${read('json')} is not null then 1 end`;

      default:
        return `(${read('key')}) collate "C"`;
    }
  }

  // Values of the query as `#typed()` gives those of the rows.
  #constants(type: StoreType, use: Use, values: readonly unknown[]): string {
    if (typeof type === 'object' && use === 'order') {
      return this.#parameter('double precision[]', values.map((each) => type.rank.indexOf(String(each)) + 1));
    }

    switch (type) {
      case 'number':
        return this.#parameter('double precision[]', values.map(Number));

      case 'boolean':
        return this.#parameter('boolean[]', values.map(Boolean));

      default: {
        const textOf = isTime(type)
          ? (text: string) => timeKey(type, text)
          : type === 'text' && use === 'equality'
          ? (text: string) => foldText(storable(text))
          : storable;

        return this.#parameter('text[]', values.map((each) => textOf(String(each))));
      }
    }
  }

  // A value that is one or none: an expression.
  #one(value: StoreValue, frames: Frames, form: Form): string {
    const [row] = frames;

    if (row === undefined) {
      throw new Error('The query asks for a row around that is not there.');
    }

    switch (value.kind) {
      case 'id':
        return form === 'json' ? `to_jsonb(${row.alias}.id)` : `${row.alias}.id`;

      case 'field':
        return this.#field(row, value.path, form);

      case 'related': {
        const other = this.#frame(value.entity);
        const inner = [other, ...frames];
        const key = this.#typed('key', 'equality', (each) => this.#one(value.by, frames, each));

        return `(select ${this.#one(value.value, inner, form)} ${
          this.#from(other, value.where, frames, `${other.alias}.id = ${key}`)
        })`;
      }

      case 'others':
        return this.#aggregate(value, frames, form);

      case 'guarded':
        return `case when ${this.#test(value.where, frames)} then ${this.#one(value.value, frames, form)} end`;
    }
  }

  #field({ alias, entity }: Frame, path: readonly string[], form: Form): string {
    const [name = ''] = path;

    switch (form) {
      case 'json':
        return jsonAt(`${alias}."values"`, path);

      case 'key':
        // An empty text has none, but the fold of one that is not may be empty.
        return `(${alias}.keys #>> '{${path.join(',')}}')`;

      case 'text':
        return path.length === 1 && referencesOf(this.#entity(entity)).includes(name)
          ? `${alias}.${quoted(referenceColumn(name))}`
          : textAt(`${alias}."values"`, path);
    }
  }

  #aggregate(value: Others, frames: Frames, form: Form): string {
    const { entity, where, take, of } = value;
    const asForm = (number: string) => (form === 'json' ? `to_jsonb(${number})` : `(${number})::text`);

    if (take === 'count' || of === undefined) {
      return `(select ${asForm('count(*)')} ${this.#from(this.#frame(entity), where, frames)})`;
    }

    const each = this.#alias();
    const from = `from (${this.#elements(value, of, frames)}) ${each}`;
    const read = elementOf(each);

    if (take === 'sum') {
      return `(select ${asForm(`coalesce(sum(${this.#typed('number', 'order', read)}), 0)`)} ${from})`;
    }

    const order = take === 'min' || take === 'max'
      ? `${this.#typed(typeOf(of), 'order', read)} ${take === 'min' ? 'asc' : 'desc'}, `
      : '';

    return `(select ${read(form)} ${from} order by ${order}${each}.o limit 1)`;
  }

  // The values of all other rows, in their order.
  #elements({ entity, where, sort = [] }: Others, of: StoreValue, frames: Frames): string {
    const row = this.#frame(entity);
    const inner = [row, ...frames];
    const each = this.#alias();

    return `select ${each}.j, ${each}.k, row_number() over (order by ${this.#order(sort, inner)}, ${each}.o) as o ${
      this.#from(row, where, frames, undefined, `cross join lateral (${this.#several(of, inner)}) ${each}`)
    }`;
  }

  // A value as rows, for none, one or several of them: each its JSON `j`, its key `k`, its place `o`.
  #several(value: StoreValue, frames: Frames): string {
    if (!isMany(value)) {
      const type = typeOf(value);
      const key = type === 'text' || isTime(type) ? this.#one(value, frames, 'key') : 'null';
      const present = this.#one(value, frames, type === 'json' ? 'json' : 'text');

      return `select ${
        this.#one(value, frames, 'json')
      } as j, ${key}::text as k, 1 as o where (${present}) is not null`;
    }

    const each = this.#alias();

    switch (value.kind) {
      case 'field': {
        const alias = frames[0]?.alias;
        // A list is read through at each name; what it has at the end, too.
        const path = `'lax $${value.path.map((name) => `."${name}"`).join('')}${value.type === 'json' ? '' : '[*]'}'`;

        return `select ${each}.j, ${each}.k #>> '{}' as k, ${each}.o from rows from (`
          + `jsonb_path_query(${alias}."values", ${path}), jsonb_path_query(${alias}.keys, ${path})`
          + `) with ordinality ${each}(j, k, o) where ${each}.j not in ('null', '""', '[]')`;
      }

      case 'related': {
        const other = this.#frame(value.entity);
        const by = this.#alias();

        return `select ${each}.j, ${each}.k, row_number() over (order by ${by}.o, ${each}.o) as o ${
          this.#from(
            other,
            value.where,
            frames,
            `${other.alias}.id = ${by}.j #>> '{}'`,
            `cross join (${this.#several(value.by, frames)}) ${by} cross join lateral (${
              this.#several(value.value, [other, ...frames])
            }) ${each}`,
          )
        }`;
      }

      case 'others': {
        const { of } = value;

        if (of === undefined) {
          throw new Error('The query collects no value.');
        }

        const type = typeOf(of);
        const inner = this.#alias();
        // An equal value once, the first one.
        const same = type === 'json' ? `${inner}.o` : this.#typed(type, 'equality', elementOf(inner));

        return `select ${each}.j, ${each}.k, ${each}.o from (select ${inner}.*, row_number() over (partition by ${same} `
          + `order by ${inner}.o) as n from (${
            this.#elements(value, of, frames)
          }) ${inner}) ${each} where ${each}.n = 1`;
      }

      case 'guarded':
        return `select ${each}.* from (${this.#several(value.value, frames)}) ${each} where ${
          this.#test(value.where, frames)
        }`;

      default:
        throw new Error(`The value "${value.kind}" is never several.`);
    }
  }

  // By the keys, each by the first of its values, none last; then by the rows' places.
  #order(sort: readonly StoreSortKey[], frames: Frames): string {
    const keys = sort.map(({ value, direction }) => {
      const type = typeOf(value);
      let key: string;

      if (isMany(value)) {
        const each = this.#alias();

        key = `(select ${this.#typed(type, 'order', elementOf(each))} from (${
          this.#several(value, frames)
        }) ${each} order by ${each}.o limit 1)`;
      } else {
        key = this.#typed(type, 'order', (form) => this.#one(value, frames, form));
      }

      return `${key} ${direction} nulls last`;
    });

    return [...keys, `${frames[0]?.alias}.position`, `${frames[0]?.alias}.id`].join(', ');
  }

  // The rows of an entity, the tenant's alone.
  #from({ alias, entity }: Frame, where: StoreTest | undefined, around: Frames, by?: string, joins?: string): string {
    return [
      `from ${inSchema(this.#schema, entity)} ${alias}`,
      ...(joins === undefined ? [] : [joins]),
      `where ${alias}.tenant_id = ${this.#parameter('text', this.#tenant)}`,
      ...(by === undefined ? [] : [`and ${by}`]),
      ...(where === undefined ? [] : [`and ${this.#test(where, [{ alias, entity }, ...around])}`]),
    ].join(' ');
  }

  #frame(entity: string): Frame {
    this.#entity(entity);

    return { alias: this.#alias(), entity };
  }

  #entity(name: string) {
    const entity = ownOf(this.#model.entities, name);

    if (entity === undefined) {
      throw new Error(`The entity "${name}" is not in the model.`);
    }

    return entity;
  }

  #alias(): string {
    this.#aliases += 1;

    return `t${this.#aliases}`;
  }

  #parameter(type: string, value: unknown): string {
    return this.#parameters.getOrInsertComputed(JSON.stringify([type, value]), () => {
      this.#values.push(value);

      return `$${this.#values.length}::${type}`;
    });
  }
}

const elementOf = (alias: string): Read => (form) =>
  form === 'json' ? `${alias}.j` : form === 'key' ? `${alias}.k` : `(${alias}.j #>> '{}')`;
