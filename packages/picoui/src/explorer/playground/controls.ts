import type { CheckboxGroupElement, SelectFieldElement } from '../../main/index.js';
import '../../main/ui/index.js';
import './playground.css';

export type { PlaygroundFlag, PlaygroundSetting, PlaygroundState };
export { createControls, partOf };

/** A setting with a set of values: a select of the controls, labeled by its name (an attribute, a key). */
type PlaygroundSetting = {
  readonly name: string;
  readonly values: readonly string[];
  readonly start: string;
};

/** A setting that is on or off: a checkbox of the controls' group "Options". */
type PlaygroundFlag = {
  readonly name: string;
  readonly label?: string;
  readonly on?: boolean;
};

/** What the controls say: each setting's value and whether a flag is on. */
type PlaygroundState = {
  setting(name: string): string;
  flag(name: string): boolean;
};

type ControlsConfig = {
  readonly settings: readonly PlaygroundSetting[];
  readonly flags?: readonly PlaygroundFlag[];
  /** Called with the controls' state at the start and after each change. */
  readonly onChange: (state: PlaygroundState) => void;
};

/**
 * The controls of a playground: a strip of this package's fields, a select per setting and a checkbox per flag. Only
 * the look of what the playground shows: what it is about stays, so a change keeps its state.
 */
function createControls({ settings, flags = [], onChange }: ControlsConfig): HTMLElement {
  const strip = document.createElement('div');
  const selects = new Map<string, SelectFieldElement>();
  const group = document.createElement('ui-checkbox-group') as CheckboxGroupElement;

  const state: PlaygroundState = {
    setting: (name) => selects.get(name)?.value ?? '',
    flag: (name) => group.values.includes(name),
  };

  strip.className = 'ui-explorer-playground__controls';

  for (const setting of settings) {
    const field = document.createElement('ui-select-field') as SelectFieldElement;

    field.className = 'ui-explorer-playground__select';
    field.label = setting.name;
    // No clear button: a setting always has a value.
    field.required = true;
    field.options = setting.values.map((value) => ({ value, label: value }));
    field.value = setting.start;
    field.addEventListener('change', () => onChange(state));
    selects.set(setting.name, field);
    strip.append(field);
  }

  if (flags.length > 0) {
    group.className = 'ui-explorer-playground__flags';
    group.label = 'Options';
    group.orientation = 'horizontal';
    group.options = flags.map((flag) => ({ value: flag.name, label: flag.label ?? flag.name }));
    group.values = flags.filter((flag) => flag.on === true).map((flag) => flag.name);
    group.addEventListener('change', () => onChange(state));
    strip.append(group);
  }

  onChange(state);

  return strip;
}

/** An element of a playground's markup by its `data-part`. */
function partOf<E extends HTMLElement>(root: ParentNode, name: string): E {
  const part = root.querySelector<E>(`[data-part="${name}"]`);

  if (part === null) {
    throw new Error(`The playground has no part "${name}"`);
  }

  return part;
}
