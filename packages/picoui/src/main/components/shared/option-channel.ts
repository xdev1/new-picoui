import type { FieldOption } from '../../index.js';

export type { OptionSource, OptionsOwner };
export { childOptions, readOption, syncOptions };

// What a field and its option elements say to each other (no entry exports the symbols). The field knows no tag: an
// option element is a child with `[readOption]`, and it tells its parent field each change by `[syncOptions]`.
const syncOptions = Symbol('syncOptions');

const readOption = Symbol('readOption');

type OptionsOwner = { [syncOptions]: () => void };

type OptionSource = { [readOption]: () => FieldOption };

// The options of a field's option elements (its direct children), in their order.
function childOptions(owner: HTMLElement): readonly FieldOption[] {
  const options: FieldOption[] = [];

  for (const child of owner.children) {
    if (readOption in child) {
      options.push((child as unknown as OptionSource)[readOption]());
    }
  }

  return options;
}
