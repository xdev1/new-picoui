import type { Model } from '../api/index.js';
import { constraintsSql } from './constraints.js';
import type { Column, ColumnType, SupabaseOptions } from './tables.js';
import { namesOf, tableOf } from './tables.js';

export type { SchemaOptions };
export {
  CONFLICT_CODE,
  columnTypeSql,
  FORBIDDEN_CODE,
  filesSql,
  functionsSql,
  literal,
  quoted,
  sqlTypes,
  supabaseSchema,
  tableSql,
};

type SchemaOptions = SupabaseOptions & {
  /** The bucket of the files' contents, made with the tables; without one, no files. */
  readonly bucket?: string;
};

/** The error code of a row that somebody else changed meanwhile. */
const CONFLICT_CODE = 'DS001';

/** The error code of a row the user may not change, by the tables' policies. */
const FORBIDDEN_CODE = 'DS002';

const sqlTypes = {
  text: 'text',
  number: 'double precision',
  boolean: 'boolean',
  date: 'date',
  time: 'time',
  instant: 'timestamptz',
  dateTime: 'timestamp',
} as const satisfies Record<ColumnType, string>;

const quoted = (name: string) => `"${name.replaceAll('"', '""')}"`;
const literal = (text: string) => `'${text.replaceAll('\'', '\'\'')}'`;

const columnTypeSql = ({ type, isMany }: Column) => `${sqlTypes[type]}${isMany ? '[]' : ''}`;

// Who is logged in reads and changes everything: the rights are the engine's, until they are policies.
function accessSql(table: string): string {
  return [
    `alter table ${quoted(table)} enable row level security;`,
    ...['the logged in', 'read', 'create', 'update', 'remove'].map((policy) =>
      `drop policy if exists ${quoted(policy)} on ${quoted(table)};`
    ),
    `create policy "the logged in" on ${quoted(table)} for all to authenticated using (true) with check (true);`,
    `revoke all on ${quoted(table)} from anon;`,
    `grant select, insert, update, delete on ${quoted(table)} to authenticated, service_role;`,
  ].join('\n');
}

function tableSql(model: Model, entity: string, options: SupabaseOptions): string {
  const { name, columns } = tableOf(model, entity);
  const table = namesOf(options).table(entity);

  // A relation is followed from its other end: the rows that point to a record.
  const indexes = columns.filter(({ field }) => model.entities[entity]?.fields[field]?.kind === 'belongsTo').map((
    each,
  ) =>
    `create index if not exists ${quoted(`${table}_${each.name}`)} on ${quoted(table)}`
    + ` using ${each.isMany ? 'gin' : 'btree'} (${quoted(each.name)});`
  );

  return [
    `-- ${entity}${name === entity ? '' : ` (${name})`}`,
    `create table if not exists ${quoted(table)} (`,
    '  id text primary key,',
    '  _version text not null,',
    '  _position double precision not null,',
    '  _seq bigint generated always as identity,',
    '  _rest jsonb not null default \'{}\'',
    ');',
    // Also the columns of fields that are new to a table that is there.
    ...columns.map((each) =>
      `alter table ${quoted(table)} add column if not exists ${quoted(each.name)} ${columnTypeSql(each)};`
    ),
    ...indexes,
    accessSql(table),
  ].join('\n');
}

function functionsSql(options: SupabaseOptions): string {
  const names = namesOf(options);
  const { prefix = '' } = options;
  const [where, key, rows, count, apply, collation] = [
    names.where,
    names.key,
    names.rows,
    names.count,
    names.apply,
    names.collation,
  ].map(quoted);
  const types = Object.entries(sqlTypes).map(([type, sql]) => `when ${literal(type)} then ${literal(sql)}`).join(' ');

  return /* sql */ `
-- A text's order as the engine's: without regard to case and accents, digits by their number.
create collation if not exists ${collation} (provider = icu, locale = 'en-u-ks-level1-kn', deterministic = false);

-- What a value is compared by: a text in the collation, a choice by its place in its list.
create or replace function ${key}(operand text, how text, list jsonb) returns text
language sql immutable as $$
  select case how
    when 'text' then format('%s collate %I', operand, ${literal(names.collation)})
    when 'choice' then
      format('array_position(%L::text[], %s)', array(select jsonb_array_elements_text(list)), operand)
    else operand
  end
$$;

-- A stored condition as SQL on a table's row "t": never null, so "not" turns it around.
create or replace function ${where}(node jsonb) returns text
language plpgsql immutable as $$
declare
  kind text := node->>'kind';
  parts text[];
  type text;
  col text;
  x text;
  test text;
  is_many boolean;
begin
  if kind in ('and', 'or') then
    select array_agg(${where}(each)) into parts from jsonb_array_elements(node->'conditions') each;

    if parts is null then
      return case kind when 'and' then 'true' else 'false' end;
    end if;

    return '(' || array_to_string(parts, ' ' || kind || ' ') || ')';
  elsif kind = 'not' then
    return '(not ' || ${where}(node->'condition') || ')';
  end if;

  type := case node->>'type' ${types} end;

  if type is null then
    raise exception 'There is no type "%".', node->>'type';
  end if;

  is_many := coalesce((node->>'many')::boolean, false);
  col := format('t.%I', node->>'column');
  x := case when is_many then 'u' else col end;

  case node->>'op'
    when 'empty' then
      test := case when is_many then format('coalesce(cardinality(%s), 0) = 0', col) else col || ' is null' end;

      return case when (node->>'value')::boolean then '(' || test || ')' else '(not ' || test || ')' end;
    when 'is', 'not' then
      test := format('%s = %L::%s', x, node->>'value', type);
    when 'in' then
      test := format('%s = any(%L::%s[])', x, array(select jsonb_array_elements_text(node->'value')), type);
    when 'contains' then
      test := format('position(lower(%L) in lower(%s::text)) > 0', node->>'value', x);
    when 'range' then
      parts := '{}';

      if node ? 'min' then
        parts := parts || format(
          '%s >= %s',
          ${key}(x, node->>'order', node->'values'),
          ${key}(format('%L::%s', node->>'min', type), node->>'order', node->'values')
        );
      end if;

      if node ? 'max' then
        parts := parts || format(
          '%s <= %s',
          ${key}(x, node->>'order', node->'values'),
          ${key}(format('%L::%s', node->>'max', type), node->>'order', node->'values')
        );
      end if;

      test := array_to_string(parts, ' and ');
    else
      raise exception 'There is no condition "%".', node->>'op';
  end case;

  if is_many then
    test := format('exists (select 1 from unnest(%s) u where %s)', col, test);
  end if;

  test := format('coalesce(%s, false)', test);

  return case node->>'op' when 'not' then '(not ' || test || ')' else test end;
end
$$;

-- The rows of a stored query, as JSON, in its order: an empty value last, equal ones by their
-- position, then as they were first put.
create or replace function ${rows}(entity text, query jsonb default '{}') returns jsonb
language plpgsql stable as $$
declare
  keys text[] := '{}';
  each jsonb;
  key text;
  sql text;
  result jsonb;
begin
  for each in select * from jsonb_array_elements(coalesce(query->'sort', '[]')) loop
    key := ${key}(
      format('t.%I', each->>'column') || case when (each->>'many')::boolean then '[1]' else '' end,
      each->>'order',
      each->'values'
    );
    keys := keys || format('(%s) is null', key)
      || format('%s %s', key, case each->>'direction' when 'desc' then 'desc' else 'asc' end);
  end loop;

  if query ? 'sort' then
    keys := keys || 't._position'::text;
  end if;

  keys := keys || 't._seq'::text;
  sql := format(
    'select t.*, row_number() over (order by %s) as _n from %I t',
    array_to_string(keys, ', '),
    ${literal(prefix)} || entity
  );

  if query ? 'where' then
    sql := sql || ' where ' || ${where}(query->'where');
  end if;

  sql := sql || ' order by _n';

  if query ? 'page' then
    sql := sql || format(
      ' limit %s offset %s',
      (query->'page'->>'limit')::bigint,
      (query->'page'->>'offset')::bigint
    );
  end if;

  execute format('select coalesce(jsonb_agg(to_jsonb(r) - ''_n'' order by r._n), ''[]'') from (%s) r', sql)
    into result;

  return result;
end
$$;

-- How many rows a stored query's condition finds.
create or replace function ${count}(entity text, query jsonb default '{}') returns bigint
language plpgsql stable as $$
declare
  result bigint;
begin
  execute format(
    'select count(*) from %I t where %s',
    ${literal(prefix)} || entity,
    case when query ? 'where' then ${where}(query->'where') else 'true' end
  ) into result;

  return result;
end
$$;

-- A transaction's rows, put and deleted: all of them or none. A row with "expected" must still have
-- that version (null: must not be there), else somebody changed it meanwhile. A row the policies do
-- not let the user change is forbidden. A row its table refuses (a required value, a unique one, a
-- relation's target) is a conflict too: the engine asked before it wrote, so somebody else's change
-- came between.
create or replace function ${apply}(writes jsonb) returns void
language plpgsql as $$
declare
  write jsonb;
  target text;
  found text;
  again text;
  names text;
  broken text;
  changed bigint;
begin
  for write in select * from jsonb_array_elements(writes) loop
    target := ${literal(prefix)} || (write->>'entity');

    execute format('select _version from %I where id = $1', target) into found using write->>'id';

    if write ? 'expected' and found is distinct from (write->>'expected') then
      raise exception 'The row "%" of "%" was changed meanwhile.', write->>'id', write->>'entity'
        using errcode = ${literal(CONFLICT_CODE)};
    end if;

    if write ? 'row' and found is null then
      select string_agg(format('%I', name), ', ') into names from jsonb_object_keys(write->'row') name;

      -- A row that is there but not to be seen, or one the user may not create.
      begin
        execute format(
          'insert into %I (%s) select %s from jsonb_populate_record(null::%I, $1)',
          target, names, names, target
        ) using write->'row';
      exception
        when unique_violation or check_violation then
          get stacked diagnostics broken = constraint_name;

          -- Its id is taken: by a row that is there but not to be seen.
          if broken = target || '_pkey' then
            raise exception 'The row "%" of "%" may not be written.', write->>'id', write->>'entity'
              using errcode = ${literal(FORBIDDEN_CODE)};
          end if;

          raise exception 'The row "%" of "%" is refused by its table (%).', write->>'id', write->>'entity', broken
            using errcode = ${literal(CONFLICT_CODE)};
        when insufficient_privilege then
          raise exception 'The row "%" of "%" may not be written.', write->>'id', write->>'entity'
            using errcode = ${literal(FORBIDDEN_CODE)};
      end;
    elsif found is not null then
      -- Only the row as it was read: one that changed since then is not touched.
      if write ? 'row' then
        select string_agg(format('%I', name), ', ') into names from jsonb_object_keys(write->'row') name;

        begin
          execute format(
            'update %I set (%s) = (select %s from jsonb_populate_record(null::%I, $1)) where id = $2 and _version = $3',
            target, names, names, target
          ) using write->'row', write->>'id', found;
          get diagnostics changed = row_count;
        exception
          when unique_violation or check_violation then
            get stacked diagnostics broken = constraint_name;

            raise exception 'The row "%" of "%" is refused by its table (%).', write->>'id', write->>'entity', broken
              using errcode = ${literal(CONFLICT_CODE)};
          -- The row as it would be is not one the user may write.
          when insufficient_privilege then
            changed := 0;
        end;
      else
        execute format('delete from %I where id = $1 and _version = $2', target) using write->>'id', found;
        get diagnostics changed = row_count;
      end if;

      if changed = 0 then
        execute format('select _version from %I where id = $1', target) into again using write->>'id';

        if again is distinct from found then
          raise exception 'The row "%" of "%" was changed meanwhile.', write->>'id', write->>'entity'
            using errcode = ${literal(CONFLICT_CODE)};
        end if;

        raise exception 'The row "%" of "%" may not be changed.', write->>'id', write->>'entity'
          using errcode = ${literal(FORBIDDEN_CODE)};
      end if;
    end if;
  end loop;

  -- The relations' targets, asked now and not after the function, so the answer is this one's.
  begin
    set constraints all immediate;
  exception when foreign_key_violation then
    get stacked diagnostics broken = constraint_name;

    raise exception 'A row points to a record that is not there, or one that is pointed to is gone (%).', broken
      using errcode = ${literal(CONFLICT_CODE)};
  end;
end
$$;

revoke all on function ${rows}(text, jsonb), ${count}(text, jsonb), ${apply}(jsonb) from public, anon;
grant execute on function ${rows}(text, jsonb), ${count}(text, jsonb), ${apply}(jsonb) to authenticated, service_role;
`.trim();
}

function filesSql(options: SchemaOptions): string {
  const files = namesOf(options).files;
  const { bucket } = options;
  const policy = quoted(`${bucket} for the logged in`);

  return [
    '-- What is known of each file; its content is in the bucket, under its id.',
    `create table if not exists ${quoted(files)} (`,
    '  id text primary key,',
    '  name text not null,',
    '  type text not null,',
    '  size bigint not null,',
    '  uploaded_at timestamptz not null,',
    '  uploaded_by text not null,',
    '  staged boolean not null default true',
    ');',
    accessSql(files),
    ...(bucket === undefined ? [] : [
      `insert into storage.buckets (id, name) values (${literal(bucket)}, ${
        literal(bucket)
      }) on conflict (id) do nothing;`,
      `drop policy if exists ${policy} on storage.objects;`,
      `create policy ${policy} on storage.objects for all to authenticated`
      + ` using (bucket_id = ${literal(bucket)}) with check (bucket_id = ${literal(bucket)});`,
    ]),
  ].join('\n');
}

/**
 * The SQL that makes a model's tables and what the store calls: a table per entity, a column per
 * field the database is asked by, the functions of the queries and the transactions. To run again
 * does no harm, and adds the columns of new fields. A part of `supabaseUpgrade()`, which an app calls.
 */
function supabaseSchema(model: Model, options: SchemaOptions = {}): string {
  return [
    functionsSql(options),
    ...Object.keys(model.entities).map((entity) => tableSql(model, entity, options)),
    ...Object.keys(model.entities).map((entity) => constraintsSql(model, entity, options)),
    filesSql(options),
    'notify pgrst, \'reload schema\';',
  ].join('\n\n') + '\n';
}
