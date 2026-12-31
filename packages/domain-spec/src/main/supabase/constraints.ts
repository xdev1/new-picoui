import type { AnyEntity, Fields, Model } from '../api/index.js';
import { isUnique, targetOf } from '../reading/fields.js';
import { literal, quoted } from './schema.js';
import type { SupabaseOptions } from './tables.js';
import { namesOf, tableOf } from './tables.js';

export { constraintsSql, MARK };

// In the name of every constraint and index of these, after the table's name: so those of the
// domain before are found, and no other of the table is touched.
const MARK = '__ds_';

/**
 * What a table refuses itself, of what its entity's fields say: a required field left empty, a
 * unique value twice (a link's pair too), a relation to a record that is not there. Written anew
 * each time, so they are those of the domain as it is. Only the fields with a column of their own;
 * a relation of several values has no target to check.
 *
 * - An empty field and a missing target are refused in the rows written from now on (`not valid`):
 *   a row that is there stays. A unique value needs a table without doubles.
 * - A target is asked at the transaction's end, so the order of its rows does not matter.
 */
function constraintsSql(model: Model, entity: string, options: SupabaseOptions): string {
  const names = namesOf(options);
  const definition = model.entities[entity] as AnyEntity;
  const fields = definition.fields as Fields;
  const { columns } = tableOf(model, entity);
  const name = names.table(entity);
  const table = quoted(name);
  const called = (what: string, column: string) => `${name}${MARK}${what}_${column}`;
  const add = (constraint: string, rule: string) =>
    `alter table ${table} add constraint ${quoted(constraint)} ${rule} not valid;`;

  const required = columns.filter(({ field }) => fields[field]?.required).map((each) =>
    add(
      called('required', each.name),
      `check (${quoted(each.name)} is not null${each.isMany ? ` and cardinality(${quoted(each.name)}) > 0` : ''})`,
    )
  );

  const targets = columns.filter((each) => !each.isMany).flatMap((each) => {
    const target = targetOf(fields[each.field]);

    return target === undefined ? [] : [
      add(
        called('target', each.name),
        `foreign key (${quoted(each.name)}) references ${quoted(names.table(target))} (id)`
          + ' deferrable initially deferred',
      ),
    ];
  });

  const columnOf = (field: string) => columns.find((each) => each.field === field && !each.isMany)?.name;
  const pair = (definition.link ?? []).map(columnOf);
  const unique = [
    ...columns.filter(({ field, isMany }) => !isMany && isUnique(fields[field])).map((each) => [each.name]),
    ...(pair.length > 1 && pair.every((each) => each !== undefined) ? [pair as string[]] : []),
  ].map((all) => ({ index: called('unique', all.join('_')), columns: all }));

  return [
    `-- ${entity}: what its table refuses`,
    'do $constraints$',
    'declare',
    '  found text;',
    'begin',
    `  for found in select conname from pg_constraint where conrelid = ${literal(table)}::regclass`,
    `    and starts_with(conname, ${literal(`${name}${MARK}`)}) loop`,
    `    execute format('alter table ${table} drop constraint %I', found);`,
    '  end loop;',
    '',
    // An index that is still one of the domain's stays: to make it again costs a look at every row.
    `  for found in select indexname from pg_indexes where schemaname = current_schema() and tablename = ${
      literal(name)
    }`,
    `    and starts_with(indexname, ${literal(`${name}${MARK}`)})`,
    `    and not indexname = any(${literal(`{${unique.map(({ index }) => `"${index}"`).join(',')}}`)}::text[]) loop`,
    '    execute format(\'drop index %I\', found);',
    '  end loop;',
    'end',
    '$constraints$;',
    ...required,
    ...targets,
    ...unique.map(({ index, columns: all }) =>
      `create unique index if not exists ${quoted(index)} on ${table} (${all.map(quoted).join(', ')});`
    ),
  ].join('\n');
}
