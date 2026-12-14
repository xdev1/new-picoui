import type { CSSProperties, MouseEvent, ReactNode, Ref } from 'react';

import type {
  AppFrameElement,
  AppFrameLink,
  AppFrameModule,
  AppFrameStep,
  AutocompleteFieldElement,
  ButtonElement,
  ButtonSize,
  ButtonType,
  ButtonVariant,
  CheckboxElement,
  CheckboxGroupElement,
  ComboFieldElement,
  ContextMenuElement,
  DateFieldElement,
  DatePickerSelectionMode,
  DialogsControllerConfig,
  EmailFieldElement,
  FieldOption,
  FieldOptionLoader,
  FormLayoutElement,
  FormLayoutLabels,
  FormSectionElement,
  I18nAdapter,
  MenuButtonElement,
  MenuEntry,
  MenuPlacement,
  NumberFieldElement,
  OptionsOrientation,
  PageHeaderElement,
  PasswordFieldElement,
  RadioGroupAppearance,
  RadioGroupElement,
  SelectFieldElement,
  SelectFieldVariant,
  SwitchElement,
  TabElement,
  TabPanelElement,
  TabsAlign,
  TabsElement,
  TabsOrientation,
  TextareaFieldElement,
  TextFieldElement,
  TreeViewElement,
  TreeViewNode,
  UiTheme,
} from '../../index.js';

export type {
  AppFrameCrumb,
  AppFrameProps,
  AppRootProps,
  AutocompleteFieldProps,
  ButtonProps,
  CheckboxGroupProps,
  CheckboxProps,
  ChoiceFieldProps,
  ComboFieldProps,
  ContextMenuProps,
  DateFieldProps,
  EmailFieldProps,
  FieldBinding,
  FormLayoutProps,
  FormSectionProps,
  MenuButtonProps,
  NumberFieldProps,
  PageHeaderProps,
  PasswordFieldProps,
  RadioGroupProps,
  SelectFieldProps,
  SwitchProps,
  TabPanelProps,
  TabProps,
  TabsProps,
  TextareaFieldProps,
  TextFieldProps,
  TreeViewProps,
};

/** The props of `AppRoot`. */
type AppRootProps = {
  /**
   * The app's i18n adapter for the fields inside; the outer provider's when left out, else English. It should stay
   * the same object while nothing changes (a new one renders every field's texts anew); a change of the language is
   * its `onChange`.
   */
  i18n?: I18nAdapter;
  /**
   * The look of the fields and buttons inside (`createUiTheme()` of `@local/picoui/themes`); the outer provider's
   * when left out, else the design language's. Compared by its values: a new object with the same values is no change.
   */
  theme?: UiTheme;
  /**
   * The config of the dialogs (`useDialogs()`): the header icons, the forms' validation, the store of the answers the
   * user opted out of. Of the outermost `AppRoot`; read when a dialog opens, so a new object on every render is no
   * change.
   */
  dialogs?: Omit<DialogsControllerConfig, 'mountTarget'>;
  children?: ReactNode;
};

/**
 * A field's binding to a field of the app's form (its form engine's): `<TextField bind={…} />`. The value and its
 * change, the blur, the error and the schema's constraints. A prop given explicitly wins over the binding's; the
 * binding's `onChange` and `onBlur` are called before the props'.
 */
type FieldBinding<V> = {
  value: V;
  onChange: (value: V) => void;
  onBlur?: () => void;
  /** The name in the form's data. */
  name?: string;
  /** The field's label (e.g. translated by the form engine). */
  label?: string;
  /** The form's message for the field, shown at once (the element's `error`); `''` or none: no error. */
  error?: string;
  required?: boolean;
  /** A number field's limits. */
  min?: number;
  max?: number;
  /** A text field's limits. */
  minLength?: number;
  maxLength?: number;
};

/** The props of the text field; each sets the element's property of the same name. */
type TextFieldProps<E extends HTMLElement = TextFieldElement> = {
  ref?: Ref<E>;
  id?: string;
  className?: string;
  style?: CSSProperties;
  lang?: string;
  name?: string;
  label?: string;
  description?: string;
  placeholder?: string;
  /** The value; set whenever it changes (not set: the field keeps the user's value). */
  value?: string;
  /** The value of a new field and after a form's reset. */
  defaultValue?: string;
  required?: boolean;
  disabled?: boolean;
  readOnly?: boolean;
  minLength?: number;
  maxLength?: number;
  /** The input's `autocomplete`: `'off'` by default; suggestions with a value (`'on'`, `'email'`, …). */
  autoComplete?: string;
  /** Every change of the value by the user. */
  onChange?: (value: string) => void;
  /** The field lost the focus. */
  onBlur?: () => void;
  /** The form's message, shown at once (the element's `error`); `''` or none: no error. */
  error?: string;
  /** The binding to a field of the app's form. */
  bind?: FieldBinding<string>;
  /** A clear button while it has a value (the text field only). */
  clearable?: boolean;
  /** Before the text, inside the input's frame (the slot `start`; the text field only). */
  start?: ReactNode;
};

/** The props of the email field: the text field's, without its own. */
type EmailFieldProps = Omit<TextFieldProps<EmailFieldElement>, 'clearable' | 'start'>;

/** The props of the password field: the text field's, without its own. */
type PasswordFieldProps = Omit<TextFieldProps<PasswordFieldElement>, 'clearable' | 'start'>;

/** The props of the textarea field: the text field's (without its own), and its lines. */
type TextareaFieldProps = Omit<TextFieldProps<TextareaFieldElement>, 'clearable' | 'start'> & {
  /** The least number of lines: `2` by default. */
  rows?: number;
  /** The most lines before it scrolls: none by default. */
  maxRows?: number;
};

/** The props of the number field; each sets the element's property of the same name. */
type NumberFieldProps = {
  ref?: Ref<NumberFieldElement>;
  id?: string;
  className?: string;
  style?: CSSProperties;
  lang?: string;
  name?: string;
  label?: string;
  description?: string;
  placeholder?: string;
  /** The number, `null` for none; set whenever it changes (not set: the field keeps the user's value). */
  value?: number | null;
  /** The value of a new field and after a form's reset. */
  defaultValue?: number | null;
  required?: boolean;
  disabled?: boolean;
  readOnly?: boolean;
  min?: number;
  max?: number;
  /** The step of the step buttons (shown only with one), ArrowUp and ArrowDown; without one, the arrows step by 1. */
  step?: number;
  /** Every change of the value by the user (`null` while the text is empty or no number). */
  onChange?: (value: number | null) => void;
  /** The field lost the focus. */
  onBlur?: () => void;
  /** The form's message, shown at once (the element's `error`); `''` or none: no error. */
  error?: string;
  /** The binding to a field of the app's form. */
  bind?: FieldBinding<number | null>;
};

/** The props of the button; each sets the element's property of the same name. */
type ButtonProps = {
  ref?: Ref<ButtonElement>;
  id?: string;
  className?: string;
  style?: CSSProperties;
  lang?: string;
  /** `submit` by default, like a `<button>`. */
  type?: ButtonType;
  variant?: ButtonVariant;
  size?: ButtonSize;
  disabled?: boolean;
  /** The content: text, icons. */
  children?: ReactNode;
  /** A click; not while disabled. Canceling it (`preventDefault()`) keeps the form from being submitted or reset. */
  onClick?: (event: MouseEvent<ButtonElement>) => void;
};

/** The props of `TreeView`; each sets the element's property of the same name. */
type TreeViewProps = {
  ref?: Ref<TreeViewElement>;
  id?: string;
  className?: string;
  style?: CSSProperties;
  lang?: string;
  /** The tree's nodes. */
  nodes: readonly TreeViewNode[];
  /** The selected node's id; left out, the element keeps the user's choice. */
  selected?: string;
  /** The ids of the expanded nodes; left out, the element keeps what the user expanded. */
  expanded?: readonly string[];
  /** The tree's name for a screen reader, e.g. `'Folders'`. */
  label?: string;
  /** The user chose a node. */
  onSelect?: (id: string) => void;
  /** The user expanded or collapsed a node: the ids of the expanded nodes now. */
  onToggle?: (expanded: readonly string[]) => void;
};

/** The props of `Tabs`; each sets the element's property of the same name. */
type TabsProps = {
  ref?: Ref<TabsElement>;
  id?: string;
  className?: string;
  style?: CSSProperties;
  lang?: string;
  /** The selected tab's value; left out, the element keeps the user's choice (at first the first enabled tab). */
  value?: string;
  /** `horizontal` by default: a row of tabs above the panel. */
  orientation?: TabsOrientation;
  /** The side the tabs hug; left out, `start` for a row, `end` for a column. */
  tabAlign?: TabsAlign;
  /** The tablist's name for a screen reader, e.g. `'Settings'`. */
  label?: string;
  /** The `Tab`s and the `TabPanel`s. */
  children?: ReactNode;
  /** The user chose a tab: its value. */
  onChange?: (value: string) => void;
};

/** The props of `Tab`. */
type TabProps = {
  ref?: Ref<TabElement>;
  id?: string;
  className?: string;
  style?: CSSProperties;
  lang?: string;
  /** The value that pairs it with its `TabPanel`. */
  value: string;
  disabled?: boolean;
  /** Its label: text, icons. */
  children?: ReactNode;
};

/** The props of `TabPanel`. */
type TabPanelProps = {
  ref?: Ref<TabPanelElement>;
  id?: string;
  className?: string;
  style?: CSSProperties;
  lang?: string;
  /** The value of its `Tab`. */
  value: string;
  children?: ReactNode;
};

/** The props of the form layout. */
type FormLayoutProps = {
  ref?: Ref<FormLayoutElement>;
  id?: string;
  className?: string;
  style?: CSSProperties;
  lang?: string;
  /**
   * Where the fields' labels go: `above` (the default); `aside` beside them, in a column as wide as the longest,
   * aligned to its end; `aside-start` aligned to its start. Above them where the layout is narrow.
   */
  labels?: FormLayoutLabels;
  /** The fields (only direct children are laid out), and anything else, which spans both columns. */
  children?: ReactNode;
};

/** A crumb of the app frame's breadcrumb; its label is anything React renders (a name that is loaded). */
type AppFrameCrumb = {
  label: ReactNode;
  href?: string;
};

/** The props of the app frame; `heading` to `forward` set the element's properties of the same names. */
type AppFrameProps = {
  ref?: Ref<AppFrameElement>;
  id?: string;
  className?: string;
  style?: CSSProperties;
  lang?: string;
  /** The app's icon, on a tile before the title (in a `<span slot="icon">`). */
  icon?: ReactNode;
  /** The app's title. */
  heading?: string;
  /** The app's modules: tabs of the header; a folder is a tab with a menu. */
  modules?: readonly AppFrameModule[];
  /** The id of the current module. */
  active?: string;
  /** Where "Home", the breadcrumb's first entry, leads; `/` by default. */
  homeHref?: string;
  /** The breadcrumb after "Home"; the last one is the current page. */
  crumbs?: readonly AppFrameCrumb[];
  /** The other apps the title switches to, with this one. */
  switcher?: readonly AppFrameLink[];
  /** The id of the switcher's entry of this app. */
  activeSwitcherItem?: string;
  /** Back in the history is possible; `null` or left out: not. */
  back?: AppFrameStep | null;
  /** Forward in the history is possible; `null` or left out: not. */
  forward?: AppFrameStep | null;
  /** At the end of the header's line, e.g. a user menu (in a `<span slot="end">`). */
  end?: ReactNode;
  /** The app's router navigates to `href`; without it the browser opens the page. */
  onNavigate?: (href: string) => void;
  /** The app's router goes back; without it the browser's history does. */
  onBack?: () => void;
  /** The app's router goes forward; without it the browser's history does. */
  onForward?: () => void;
  /** The app's content, below the header. */
  children?: ReactNode;
};

/** The props of the page header. */
type PageHeaderProps = {
  ref?: Ref<PageHeaderElement>;
  id?: string;
  className?: string;
  style?: CSSProperties;
  lang?: string;
  /** The page's title. */
  heading?: string;
  /** Below the title, muted. */
  subheading?: string;
  /** After the title, e.g. a status (in a `<span slot="badges">`). */
  badges?: ReactNode;
  /** At the end of the line, e.g. `Button`s (in a `<span slot="actions">`). */
  actions?: ReactNode;
};

/** The props of the form section. */
type FormSectionProps = {
  ref?: Ref<FormSectionElement>;
  id?: string;
  className?: string;
  style?: CSSProperties;
  lang?: string;
  /** The section's heading, also its name for assistive tech. */
  heading?: string;
  /** The section's actions at the end of its header (e.g. a `Button`), in a `<span slot="actions">`. */
  actions?: ReactNode;
  /** The section's fields. */
  children?: ReactNode;
};

/** The props of the context menu of its children. */
type ContextMenuProps = {
  ref?: Ref<ContextMenuElement>;
  /** The menu's entries; none: the browser's own menu shows. A new array is a change. */
  items?: readonly MenuEntry[];
  /** A disabled context menu does not open (the browser's own shows). */
  disabled?: boolean;
  /** The area whose context menu it is. */
  children?: ReactNode;
};

/** The props of the menu button; each sets the element's property of the same name. */
type MenuButtonProps = {
  ref?: Ref<MenuButtonElement>;
  id?: string;
  className?: string;
  style?: CSSProperties;
  lang?: string;
  variant?: ButtonVariant;
  size?: ButtonSize;
  disabled?: boolean;
  /** Where the menu opens: `bottom-start` by default. */
  placement?: MenuPlacement;
  /**
   * The menu's entries (actions with their `onSelect`, checkbox and radio items, sections, submenus). A
   * new array is a change: keep it the same while nothing changes, or let it change (the menu takes it at once).
   */
  items?: readonly MenuEntry[];
  /** The button's content: text, icons (the chevron is its own). */
  children?: ReactNode;
};

/**
 * The props the select, combo and autocomplete fields share; each sets the element's property of the same name. With
 * a binding, `multiple` must match its value: set for an array, not for a string.
 */
type ChoiceFieldProps<E extends HTMLElement> = ChoiceFieldCommonProps<E> & ChoiceFieldBinding;

/** One value bound, several bound (with `multiple`), or no binding. */
type ChoiceFieldBinding =
  | {
    /** The binding to a field of the app's form: one value. */
    bind: FieldBinding<string>;
    multiple?: false;
  }
  | {
    /** The binding to a field of the app's form: several values. */
    bind: FieldBinding<readonly string[]>;
    multiple: true;
  }
  | {
    bind?: undefined;
    multiple?: boolean;
  };

/** The props of the three fields besides the binding and `multiple`. */
type ChoiceFieldCommonProps<E extends HTMLElement> = {
  ref?: Ref<E>;
  id?: string;
  className?: string;
  style?: CSSProperties;
  lang?: string;
  name?: string;
  label?: string;
  description?: string;
  placeholder?: string;
  required?: boolean;
  disabled?: boolean;
  /** With `multiple`: how many values show as chips, the rest as `+N`; `0` the values as text. All by default. */
  maxChips?: number;
  /** The values; set whenever they change (not set: the field keeps the user's picks). */
  values?: readonly string[];
  /** The value (one): `values` for one value, `''` for none; ignored when `values` is given. */
  value?: string;
  /** Every pick and removal by the user: all values. */
  onChange?: (values: readonly string[]) => void;
  /** The field lost the focus. */
  onBlur?: () => void;
  /** The form's message, shown at once (the element's `error`); `''` or none: no error. */
  error?: string;
};

/** The props of the select field. */
type SelectFieldProps = ChoiceFieldProps<SelectFieldElement> & {
  options: readonly FieldOption[];
  /** Its look: a form field (the default), or `subtle`: a quiet control without a frame, as wide as its value. */
  variant?: SelectFieldVariant;
};

/** The props of the combo field. */
type ComboFieldProps = ChoiceFieldProps<ComboFieldElement> & {
  options: readonly FieldOption[];
};

/** The props of the autocomplete field. */
type AutocompleteFieldProps = ChoiceFieldProps<AutocompleteFieldElement> & {
  load: FieldOptionLoader;
  minQueryLength?: number;
  /** The values with their labels (the options come and go); in place of `values`. */
  selectedOptions?: readonly FieldOption[];
};

/** The props of the date field; each sets the element's property of the same name. */
type DateFieldProps = {
  ref?: Ref<DateFieldElement>;
  id?: string;
  className?: string;
  style?: CSSProperties;
  lang?: string;
  name?: string;
  label?: string;
  description?: string;
  placeholder?: string;
  required?: boolean;
  disabled?: boolean;
  /** What is picked: `date` by default. */
  selectionMode?: DatePickerSelectionMode;
  /** The first selectable day (`2026-01-01`). */
  minDate?: string;
  /** The last selectable day (`2026-12-31`). */
  maxDate?: string;
  /** The most calendar sheets side by side, from 1 to 3; `1` by default. */
  maxSheetCount?: number;
  /** The picker's text; set whenever it changes (not set: the field keeps the user's value). */
  value?: string;
  /** Every change of the value by the user. */
  onChange?: (value: string) => void;
  /** The field lost the focus. */
  onBlur?: () => void;
  /** The form's message, shown at once (the element's `error`); `''` or none: no error. */
  error?: string;
  /** The binding to a field of the app's form. */
  bind?: FieldBinding<string>;
};

/** The props of the checkbox; each sets the element's property of the same name. */
type CheckboxProps<E extends HTMLElement = CheckboxElement> = {
  ref?: Ref<E>;
  id?: string;
  className?: string;
  style?: CSSProperties;
  lang?: string;
  name?: string;
  label?: string;
  description?: string;
  required?: boolean;
  disabled?: boolean;
  /** What a checked box submits: `on` by default. */
  value?: string;
  /** Whether it is checked; set whenever it changes (not set: the box keeps the user's choice). */
  checked?: boolean;
  /** Checked at the start and after a form's reset. */
  defaultChecked?: boolean;
  /** The user checked or unchecked it. */
  onChange?: (checked: boolean) => void;
  /** The box lost the focus. */
  onBlur?: () => void;
  /** The form's message, shown at once (the element's `error`); `''` or none: no error. */
  error?: string;
  /** The binding to a field of the app's form. */
  bind?: FieldBinding<boolean>;
};

/** The props of the switch: the checkbox's (`checked`: on). */
type SwitchProps = CheckboxProps<SwitchElement>;

/** The props the two groups share; each sets the element's property of the same name. */
type OptionGroupProps<E> = {
  ref?: Ref<E>;
  id?: string;
  className?: string;
  style?: CSSProperties;
  lang?: string;
  name?: string;
  label?: string;
  description?: string;
  required?: boolean;
  disabled?: boolean;
  options?: readonly FieldOption[];
  /** `vertical` (the default) or `horizontal`. */
  orientation?: OptionsOrientation;
  /** The focus left the group. */
  onBlur?: () => void;
  /** The form's message, shown at once (the element's `error`); `''` or none: no error. */
  error?: string;
};

/** The props of the checkbox group. */
type CheckboxGroupProps = OptionGroupProps<CheckboxGroupElement> & {
  /** The checked options' values; set whenever they change (not set: the group keeps the user's choice). */
  values?: readonly string[];
  /** The user checked or unchecked an option. */
  onChange?: (values: readonly string[]) => void;
  /** The binding to a field of the app's form. */
  bind?: FieldBinding<readonly string[]>;
};

/** The props of the radio group. */
type RadioGroupProps = OptionGroupProps<RadioGroupElement> & {
  /** `radios` (the default) or `segmented`. */
  appearance?: RadioGroupAppearance;
  /** The chosen option's value (`''` for none); set whenever it changes (not set: the group keeps the user's choice). */
  value?: string;
  /** The user chose an option. */
  onChange?: (value: string) => void;
  /** The binding to a field of the app's form. */
  bind?: FieldBinding<string>;
};
