import type { Field, Id, IdType, Named, Problem, Result, ValueType } from '../api/index.js';
import { checkValue } from '../reading/check.js';
import { isEmpty, readValue } from '../reading/read.js';
import { checkName } from './described.js';

export { id, valueType };

/** The id of an entity, as a type of its own: another entity's id in its place is a type error. */
function id<const N extends string>(name: N): IdType<N> {
  checkName('The entity', name);

  const parse = (value: unknown): Result<Id<N>> =>
    typeof value === 'string' && value !== ''
      ? { ok: true, value: value as Id<N> }
      : failed([{ field: '', code: isEmpty(value) ? 'required' : 'type' }]);

  return Object.freeze({ kind: 'id', name, of: (value: string) => valid(name, parse(value)), parse });
}

/**
 * A type of the app's own: its name, its check and its unit are said once.
 *
 * ```ts
 * const Percent = valueType('percent', number({ min: 0, max: 100 }));
 *
 * const fields = { share: Percent({ required: true }) };
 * const half = Percent.of(50);
 * ```
 */
function valueType<const N extends string, V>(name: N, field: Field<V>): ValueType<N, V> {
  type Value = Named<N, V>;

  const parse = (input: unknown): Result<Value> => {
    const problems: Problem[] = [];
    const value = readValue(field, input, '', problems);

    if (problems.length === 0) {
      problems.push(...checkValue({ ...field, required: true }, value, ''));
    }

    return problems.length === 0 ? { ok: true, value: value as Value } : failed(problems);
  };

  // The type's own `required` and `default` are no matter of it: each field says them.
  const type: Record<string, unknown> = { ...field, required: false };

  delete type['default'];

  const asField = (options: { readonly multiple?: boolean } = {}) => {
    if (options.multiple === true && field.kind !== 'choice') {
      throw new Error(`Several values of "${name}": only a type over a choice has them (\`multiple\`).`);
    }

    return Object.freeze({ ...type, ...options, valueType: name });
  };

  return Object.freeze(
    Object.assign(asField, { of: (value: V) => valid(name, parse(value)), parse }),
  ) as unknown as ValueType<N, V>;
}

function valid<V>(name: string, result: Result<V>): V {
  if (!result.ok) {
    const [problem] = result.error.problems;

    throw new RangeError(`This is no "${name}": ${[problem?.field, problem?.code].filter(Boolean).join(' ')}.`);
  }

  return result.value;
}

const failed = (problems: readonly Problem[]) => ({ ok: false, error: { kind: 'invalid', problems } } as const);
