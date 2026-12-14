import type { I18nAdapter } from '../../../api/i18n.js';

export type {
  Combo,
  ComboConfig,
  ComboItemSource,
  ComboItems,
  ComboPopupConfig,
  ComboRender,
  ComboSelectionMarkPosition,
  ComboSettings,
  ComboState,
  ComboTheme,
};

// The combo (the behavior of the choice fields: the input's keys and typing, loading, the selection, the popup) and
// its popup: internal, no entry exports them.

/**
 * Loads the items for a query: with `''` when the popup opens, and after typing (debounced). `signal` aborts when a
 * newer query starts, the popup closes or the combo is destroyed.
 */
type ComboItemSource<T> = (query: string, options: { signal: AbortSignal }) => readonly T[] | Promise<readonly T[]>;

/** The items: an array (filtered by `filter`, at once), or a function that loads them (it filters itself). */
type ComboItems<T> = readonly T[] | ComboItemSource<T>;

/**
 * What the client renders the popup and the chips from: on every change, `render(state)` gets a new one. The popup
 * container is shown and placed by the combo (while `open`); what is inside it is the client's.
 */
type ComboState<T> = Readonly<{
  /** The popup is shown. */
  open: boolean;
  /** The text typed since the popup opened (`''`: every item). */
  query: string;
  /** The options to show, in this order (grouped by `getGroup`: a heading where the group changes). */
  options: readonly T[];
  /** The highlighted option (keyboard or pointer), `-1` for none. */
  activeIndex: number;
  /** The picked items: the chips of `multiple`. */
  selected: readonly T[];
  /** A load is slower than 100 ms: time for "Loading…" (the old options, if any, stay meanwhile). */
  loading: boolean;
  /** The last load failed. */
  error: boolean;
  multiple: boolean;
  disabled: boolean;
  /** The `id` of the client's `role="listbox"` element: the combo finds it inside the popup (`aria-controls`). */
  listboxId: string;
  /** The `id` of each `role="option"` element: the combo finds it inside the popup (`aria-activedescendant`). */
  optionId: (index: number) => string;
  isSelected: (item: T) => boolean;
  isDisabled: (item: T) => boolean;
  /** An item's text (the setting `getLabel`). */
  getLabel: (item: T) => string;
  /** An item's group (the setting `getGroup`): a heading where it changes. */
  getGroup: (item: T) => string | undefined;
}>;

/**
 * Renders the popup's content (and the client's chips) from the state, on every change; `combo` for its container and
 * for the handlers (`highlight`, `pick`, `remove`). A ready one: `comboPopup()`.
 */
type ComboRender<T> = (state: ComboState<T>, combo: Combo<T>) => void;

/** What can be changed later by `update()`; an `undefined` field changes nothing. */
type ComboSettings<T> = {
  /** The items to pick from. */
  items: ComboItems<T>;
  /**
   * Renders the popup's content and the chips from the state; called on every change. The library's popup:
   * `comboPopup()`. Or `subscribe()` to the combo (several listeners, React's `useSyncExternalStore`).
   */
  render?: ComboRender<T>;
  /** An item's identity: two items with the same value are the same. Default: the item itself. */
  getValue?: (item: T) => unknown;
  /** The text of an item: the input's text, the type-ahead and the default filter. Default: `String(item)`. */
  getLabel?: (item: T) => string;
  /** The group of an item: the options are ordered by their groups, in the order the groups first appear. */
  getGroup?: (item: T) => string | undefined;
  /** A disabled item cannot be picked, and the keyboard skips it. */
  isDisabled?: (item: T) => boolean;
  /** Whether an item matches the typed text (for an array of items). Default: its label contains the text, any case. */
  filter?: (item: T, query: string) => boolean;
  /** Several items; a pick toggles an item, and the popup stays open. Default: `false`. */
  multiple?: boolean;
  /** `false`: a select; the input is read-only, typing jumps to an option by its first letters. Default: `true`. */
  editable?: boolean;
  /** Disables the input. Default: `false`. */
  disabled?: boolean;
  /** How long a source's query waits after the last keystroke, in ms. Default: `200`. */
  debounce?: number;
  /** The least length of the typed text before there are options (e.g. `3` for an expensive source). Default: `0`. */
  minQueryLength?: number;
  /** The user changed the selection (not called for `setSelected()`). */
  onChange?: (selected: readonly T[]) => void;
};

/**
 * The elements of the client, and the start. The combo sets the input's ARIA and makes the popup container a popover,
 * placed at the anchor; it inserts nothing into the client's DOM. The input may be inside a shadow root (a field
 * component's own input) while the popup is in the page: the ARIA links are element references.
 */
type ComboConfig<T> = ComboSettings<T> & {
  /** The input the user types into (with `editable: false`, the read-only one that opens the popup). */
  inputElement: HTMLInputElement;
  /** The client's element for the popup: it becomes a popover in the top layer, anchored to `anchorElement`. */
  popupContainer: HTMLElement;
  /** What the popup is placed at, and as wide as at least: e.g. the field's frame. Default: `inputElement`. */
  anchorElement?: HTMLElement;
  /** The picked items at the start. */
  selected?: readonly T[];
};

/**
 * A combo, from `createCombo()`. The client's popup and chips call `highlight()` (pointer over an option), `pick()`
 * (a click on an option) and `remove()` (a chip's remove button).
 */
type Combo<T> = {
  /** The current state, as `render` last got it. */
  readonly state: ComboState<T>;
  /** The client's element for the popup (`popupContainer` of the config). */
  readonly popupContainer: HTMLElement;
  /** Calls the listener with each new state (like `render`); returns the function that ends the subscription. */
  subscribe: (listener: (state: ComboState<T>) => void) => () => void;
  /** Opens the popup (e.g. a chevron button) and puts the focus into the input, which closes it on blur. */
  open: () => void;
  /** Closes the popup. */
  close: () => void;
  /** Opens or closes the popup. */
  toggle: () => void;
  /** Highlights an option (`-1`: none); a disabled one is ignored. */
  highlight: (index: number) => void;
  /** Picks an option, like Enter: single picks and closes, multiple toggles. A disabled one is ignored. */
  pick: (index: number) => void;
  /** Removes a picked item (a chip's remove button). */
  remove: (item: T) => void;
  /** Sets the picked items from outside (e.g. a form's reset); `onChange` is not called. */
  setSelected: (selected: readonly T[]) => void;
  /** Changes settings; an `undefined` field changes nothing. */
  update: (settings: Partial<ComboSettings<T>>) => void;
  /** Removes what the combo added: its listeners, the input's ARIA, the popover. */
  destroy: () => void;
};

/** The library's popup (`comboPopup()`): its look, its texts, and an option's content. */
type ComboPopupConfig<T> = {
  /** The look. Default: `createComboTheme()`. */
  theme?: ComboTheme;
  /** The texts of the status line and the locale. Without: English. */
  i18n?: I18nAdapter;
  /** An option's content (beside the tick). Default: its label (`getLabel`). */
  renderOption?: (item: T) => string | Node;
};

/**
 * Where an option's selection mark is: before its content, after it, or none (`selectionMark…Position`).
 */
type ComboSelectionMarkPosition = 'start' | 'end' | 'none';

/**
 * The look of the library's popup (`comboPopup()`): CSS values, put into its stylesheet. `option…`: an option
 * (`Active`: highlighted by keyboard or pointer, `Selected`: picked); `group…`: a group's heading; `status…`: the
 * status line ("Loading…", "No matches"); `selectionMark…`: the mark of a picked option (a tick, a checkbox; `Multiple`:
 * with `multiple`, `MultipleUnselected`: an option that is not picked there, e.g. an empty box). The default:
 * `createComboTheme()`.
 *
 * A mark's icon is a CSS image (`url(…)` of an SVG, or a variable of a UI library), drawn as a mask in its color: only
 * its shape counts. A two-color icon: a second layer behind it (`…SecondaryIcon`, `…SecondaryColor`; `none`: none).
 */
type ComboTheme = {
  backgroundColor: string;
  borderColor: string;
  borderRadius: string;
  boxShadow: string;
  fontFamily: string;
  /** The base size: everything else is relative to it (`em`). */
  fontSize: string;
  groupTextColor: string;
  /** The popup's height at most (never more than the room beside the anchor). */
  maxHeight: string;
  optionActiveBackgroundColor: string;
  optionBorderRadius: string;
  optionDisabledTextColor: string;
  /** A picked option that is highlighted. Default: `optionActiveBackgroundColor`. */
  optionSelectedActiveBackgroundColor?: string;
  optionSelectedBackgroundColor: string;
  optionSelectedFontWeight: string;
  optionSelectedTextColor: string;
  selectionMarkColor: string;
  selectionMarkIcon: string;
  /** Default: `selectionMarkColor`. */
  selectionMarkMultipleColor?: string;
  /** Default: `selectionMarkIcon`. */
  selectionMarkMultipleIcon?: string;
  /** Default: `selectionMarkPosition`. */
  selectionMarkMultiplePosition?: ComboSelectionMarkPosition;
  /** Default: `selectionMarkSecondaryColor`. */
  selectionMarkMultipleSecondaryColor?: string;
  /** Default: `selectionMarkSecondaryIcon`. */
  selectionMarkMultipleSecondaryIcon?: string;
  selectionMarkMultipleUnselectedColor: string;
  selectionMarkMultipleUnselectedIcon: string;
  selectionMarkMultipleUnselectedSecondaryColor: string;
  selectionMarkMultipleUnselectedSecondaryIcon: string;
  selectionMarkPosition: ComboSelectionMarkPosition;
  selectionMarkSecondaryColor: string;
  selectionMarkSecondaryIcon: string;
  statusTextColor: string;
  textColor: string;
};
