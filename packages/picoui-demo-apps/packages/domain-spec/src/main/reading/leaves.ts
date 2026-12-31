import type { FieldData, Fields } from '../api/index.js';
import { isObject } from './read.js';

export { leavesOf };

type Leaf = {
  /** Where it is (`address.city`, `lines.2.product`). */
  readonly path: string;
  readonly field: FieldData;
  readonly value: unknown;
  /** The field of the record it is in. */
  readonly top: string;
};

type Values = Readonly<Record<string, unknown>>;

/** Every single value of a record with its field, also those within a group, a list and a state; a file is one. */
function* leavesOf(fields: Fields, values: Values, path = '', top?: string): Generator<Leaf> {
  for (const [name, field] of Object.entries(fields)) {
    yield* leavesOfField(field, values[name], `${path}${name}`, top ?? name);
  }
}

function* leavesOfField(field: FieldData, value: unknown, path: string, top: string): Generator<Leaf> {
  if (Array.isArray(value)) {
    for (const [index, each] of value.entries()) {
      yield* field.kind === 'list'
        ? leavesOf(field.fields ?? {}, each as Values, `${path}.${index}.`, top)
        : [{ path, field, value: each, top }];
    }

    return;
  }

  if (field.kind === 'group' && isObject(value)) {
    yield* leavesOf(field.fields ?? {}, value, `${path}.`, top);
  } else if (field.kind === 'oneOf' && isObject(value)) {
    yield* leavesOf(field.states?.[String(value['is'])] ?? {}, value, `${path}.`, top);
  } else if (value !== undefined) {
    yield { path, field, value, top };
  }
}
