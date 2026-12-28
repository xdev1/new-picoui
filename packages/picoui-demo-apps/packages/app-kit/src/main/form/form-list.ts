import { sameValue } from '../shared/values.js';
import type { FormModel } from './form.js';
import type { FormCore, Values } from './form-core.js';
import type { FormLeaf } from './leaves.js';

export type { FormList, FormListItem };
export { createFormList };

/** An item of a list in a form: a form of its own, whose values are a part of the list's. */
type FormListItem = { readonly key: string; readonly form: FormModel };

/** The items of a form's field: each a form, added and removed by the user. */
type FormList = {
  items(): readonly FormListItem[];
  /** One more at the end, whose first field takes the focus. */
  add(): void;
  /** Without the item; "Add" takes the focus. */
  remove(key: string): void;
  valid(): boolean;
  /** The items' forms from the list's value again. */
  reset(): void;
};

/** Makes an item's form: with the values it has, or a new one with its fields' defaults. */
type MakeItem = (values: Values, fresh: boolean, index: () => number) => FormModel;

/**
 * The items of a list in the form `core` is of. The list's value there is that of its items; set by someone else (the
 * app's own field), the items are made anew.
 */
function createFormList(
  core: FormCore,
  { path }: FormLeaf,
  makeItem: MakeItem,
  focus: (path: string) => void,
): FormList {
  let items: readonly FormListItem[] = [];
  let written: unknown;
  let wasValid = true;
  let count = 0;

  const isValid = () => items.every(({ form }) => form.valid());

  const write = () => {
    const values = items.map(({ form }) => form.values());

    if (!sameValue(values, written) || isValid() !== wasValid) {
      written = values;
      wasValid = isValid();
      core.change(path, values);
    }
  };

  const itemOf = (values: Values, fresh: boolean): FormListItem => {
    const key = String(++count);
    const form = makeItem(values, fresh, () => items.findIndex((item) => item.key === key));

    form.subscribe(write);

    return { key, form };
  };

  const read = () => {
    written = core.value(path);
    items = (written as readonly Values[]).map((values) => itemOf(values, false));
    wasValid = isValid();
  };

  const current = () => {
    if (core.value(path) !== written) {
      read();
    }

    return items;
  };

  // Once the stack has rendered.
  const focusLater = (name: string) => requestAnimationFrame(() => focus(name));

  return {
    items: current,
    add: () => {
      const item = itemOf({}, true);

      items = [...current(), item];
      write();
      focusLater(`${path}.${items.length - 1}.${item.form.core.leaves[0]?.path ?? ''}`);
    },
    remove: (key) => {
      items = current().filter((item) => item.key !== key);
      write();
      focusLater(path);
    },
    valid: () => current().every(({ form }) => form.valid()),
    reset: read,
  };
}
