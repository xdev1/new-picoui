import type { Row, RowValues } from './rows.js';

export type { ViewPart };
export { recordView };

/** What is known of a field of a record. */
type ViewPart =
  | { readonly kind: 'value'; readonly value: unknown }
  /** Who reads the record may not see it. */
  | { readonly kind: 'hidden' }
  /** It could not be worked out: told when it is read. */
  | { readonly kind: 'failed'; readonly error: unknown }
  /** Made of the other fields when it is read. */
  | { readonly kind: 'derived'; readonly compute: (record: never) => unknown };

/**
 * A record's fields as an object, `hidden` naming those that are not shown. What a function makes
 * of the others is made when it is read, once.
 */
function recordView(entity: string, { id, version }: Row, parts: ReadonlyMap<string, ViewPart>): RowValues {
  const hidden = [...parts].filter(([, { kind }]) => kind === 'hidden').map(([name]) => name);
  const view = { id, version, hidden };
  const made = new Map<string, unknown>();
  const computing = new Set<string>();

  const read = (name: string, part: ViewPart): unknown => {
    switch (part.kind) {
      case 'value':
        return part.value;

      case 'hidden':
        return undefined;

      case 'failed':
        throw part.error;

      case 'derived': {
        if (computing.has(name)) {
          throw new Error(`"${entity}.${name}" is computed from itself.`);
        }

        if (!made.has(name)) {
          computing.add(name);

          try {
            made.set(name, part.compute(view as never));
          } finally {
            computing.delete(name);
          }
        }

        return made.get(name);
      }
    }
  };

  for (const [name, part] of parts) {
    Object.defineProperty(view, name, { enumerable: true, get: () => read(name, part) });
  }

  return view;
}
