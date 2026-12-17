import type { CSSProperties, MouseEvent, ReactNode, Ref } from 'react';

import type {
  AppFrameElement,
  AppFrameLink,
  AppFrameModule,
  AppFrameStep,
  AutocompleteFieldElement,
  BadgeElement,
  BadgeTone,
  ButtonElement,
  ButtonSize,
  ButtonType,
  ButtonVariant,
  CheckboxElement,
  CheckboxGroupElement,
  CockpitElement,
  CockpitNav,
  ComboFieldElement,
  ContextMenuElement,
  DateFieldElement,
  DatePickerSelectionMode,
  DialogsControllerConfig,
  EmailFieldElement,
  FieldOption,
  FieldOptionLoader,
  FileItem,
  FileUploadDensity,
  FileUploadDropzonePosition,
  FileUploadElement,
  FormLayoutElement,
  FormLayoutLabels,
  FormSectionElement,
  I18nAdapter,
  LoginElement,
  LoginProvider,
  MenuButtonElement,
  MenuEntry,
  MenuPlacement,
  NavTreeDensity,
  NavTreeElement,
  NavTreeFolder,
  NavTreeGroup,
  NavTreeGroupDisplay,
  NavTreeItem,
  NumberFieldElement,
  OptionsOrientation,
  PageHeaderElement,
  PasswordFieldElement,
  RadioGroupAppearance,
  RadioGroupElement,
  SelectFieldElement,
  SelectFieldVariant,
  StatusViewElement,
  StatusViewKind,
  StatusViewLayout,
  SwitchElement,
  TabElement,
  TabPanelElement,
  TabsAlign,
  TabsElement,
  TabsOrientation,
  TextareaFieldElement,
  TextFieldElement,
  TopBarAction,
  TopBarElement,
  TopBarUser,
  TreeViewElement,
  TreeViewNode,
  UiTheme,
  UploadFunction,
} from '../../index.js';

export type {
  AppFrameCrumb,
  AppFrameProps,
  AppRootProps,
  AutocompleteFieldProps,
  BadgeProps,
  ButtonProps,
  CheckboxGroupProps,
  CheckboxProps,
  ChoiceFieldProps,
  CockpitProps,
  ComboFieldProps,
  ContextMenuProps,
  DateFieldProps,
  EmailFieldProps,
  FieldBinding,
  FileUploadProps,
  FormLayoutProps,
  FormSectionProps,
  LoginProps,
  MenuButtonProps,
  NavTreeProps,
  NumberFieldProps,
  PageHeaderProps,
  PasswordFieldProps,
  RadioGroupProps,
  SelectFieldProps,
  StatusViewProps,
  SwitchProps,
  TabPanelProps,
  TabProps,
  TabsProps,
  TextareaFieldProps,
  TextFieldProps,
  TopBarProps,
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

/** The props of the text field; a prop without a note of its own sets the element's property of the same name. */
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
  error?: string;
  /** The binding to a field of the app's form: its value, its change, its blur, its error and its limits. */
  bind?: FieldBinding<string>;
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
  rows?: number;
  maxRows?: number;
};

/** The props of the number field; a prop without a note of its own sets the element's property of the same name. */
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
  step?: number;
  /** Every change of the value by the user (`null` while the text is empty or no number). */
  onChange?: (value: number | null) => void;
  /** The field lost the focus. */
  onBlur?: () => void;
  error?: string;
  /** The binding to a field of the app's form. */
  bind?: FieldBinding<number | null>;
};

/** The props of the badge; a prop without a note of its own sets the element's property of the same name. */
type BadgeProps = {
  ref?: Ref<BadgeElement>;
  id?: string;
  className?: string;
  style?: CSSProperties;
  lang?: string;
  tone?: BadgeTone;
  /** The content: a short text, icons. */
  children?: ReactNode;
};

/** The props of the button; a prop without a note of its own sets the element's property of the same name. */
type ButtonProps = {
  ref?: Ref<ButtonElement>;
  id?: string;
  className?: string;
  style?: CSSProperties;
  lang?: string;
  type?: ButtonType;
  variant?: ButtonVariant;
  size?: ButtonSize;
  disabled?: boolean;
  /** The content: text, icons. */
  children?: ReactNode;
  /** A click; not while disabled. Canceling it (`preventDefault()`) keeps the form from being submitted or reset. */
  onClick?: (event: MouseEvent<ButtonElement>) => void;
};

/** The props of `TreeView`; a prop without a note of its own sets the element's property of the same name. */
type TreeViewProps = {
  ref?: Ref<TreeViewElement>;
  id?: string;
  className?: string;
  style?: CSSProperties;
  lang?: string;
  nodes: readonly TreeViewNode[];
  /** The selected node's id; left out, the element keeps the user's choice. */
  selected?: string;
  /** The ids of the expanded nodes; left out, the element keeps what the user expanded. */
  expanded?: readonly string[];
  label?: string;
  /** The user chose a node. */
  onSelect?: (id: string) => void;
  /** The user expanded or collapsed a node: the ids of the expanded nodes now. */
  onToggle?: (expanded: readonly string[]) => void;
};

/** The props of `Tabs`; a prop without a note of its own sets the element's property of the same name. */
type TabsProps = {
  ref?: Ref<TabsElement>;
  id?: string;
  className?: string;
  style?: CSSProperties;
  lang?: string;
  /** The selected tab's value; left out, the element keeps the user's choice (at first the first enabled tab). */
  value?: string;
  orientation?: TabsOrientation;
  tabAlign?: TabsAlign;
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
  heading?: string;
  modules?: readonly AppFrameModule[];
  active?: string;
  homeHref?: string;
  /** The breadcrumb after "Home"; the last one is the current page. */
  crumbs?: readonly AppFrameCrumb[];
  switcher?: readonly AppFrameLink[];
  activeSwitcherItem?: string;
  back?: AppFrameStep | null;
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
  heading?: string;
  subheading?: string;
  /** After the title, e.g. a status: `Badge`s (in a `<span slot="badges">`). */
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
  heading?: string;
  /** The section's actions at the end of its header (e.g. a `Button`), in a `<span slot="actions">`. */
  actions?: ReactNode;
  /** The section's fields. */
  children?: ReactNode;
};

/** The props of the context menu of its children. */
type ContextMenuProps = {
  ref?: Ref<ContextMenuElement>;
  items?: readonly MenuEntry[];
  disabled?: boolean;
  /** The area whose context menu it is. */
  children?: ReactNode;
};

/** The props of the menu button; a prop without a note of its own sets the element's property of the same name. */
type MenuButtonProps = {
  ref?: Ref<MenuButtonElement>;
  id?: string;
  className?: string;
  style?: CSSProperties;
  lang?: string;
  variant?: ButtonVariant;
  size?: ButtonSize;
  disabled?: boolean;
  placement?: MenuPlacement;
  items?: readonly MenuEntry[];
  /** The button's content: text, icons (the chevron is its own). */
  children?: ReactNode;
};

/**
 * The props the select, combo and autocomplete fields share; a prop without a note of its own sets the element's property of the same name. With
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
  maxChips?: number;
  /** The values; set whenever they change (not set: the field keeps the user's picks). */
  values?: readonly string[];
  /** The value (one): `values` for one value, `''` for none; ignored when `values` is given. */
  value?: string;
  /** Every pick and removal by the user: all values. */
  onChange?: (values: readonly string[]) => void;
  /** The field lost the focus. */
  onBlur?: () => void;
  error?: string;
};

/** The props of the select field. */
type SelectFieldProps = ChoiceFieldProps<SelectFieldElement> & {
  options: readonly FieldOption[];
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
  selectedOptions?: readonly FieldOption[];
};

/** The props of the date field; a prop without a note of its own sets the element's property of the same name. */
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
  selectionMode?: DatePickerSelectionMode;
  minDate?: string;
  maxDate?: string;
  maxSheetCount?: number;
  /** The picker's text; set whenever it changes (not set: the field keeps the user's value). */
  value?: string;
  /** Every change of the value by the user. */
  onChange?: (value: string) => void;
  /** The field lost the focus. */
  onBlur?: () => void;
  error?: string;
  /** The binding to a field of the app's form. */
  bind?: FieldBinding<string>;
};

/** The props of the checkbox; a prop without a note of its own sets the element's property of the same name. */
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
  error?: string;
  /** The binding to a field of the app's form. */
  bind?: FieldBinding<boolean>;
};

/** The props of the switch: the checkbox's (`checked`: on). */
type SwitchProps = CheckboxProps<SwitchElement>;

/** The props the two groups share; a prop without a note of its own sets the element's property of the same name. */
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
  orientation?: OptionsOrientation;
  /** The focus left the group. */
  onBlur?: () => void;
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
  appearance?: RadioGroupAppearance;
  /** The chosen option's value (`''` for none); set whenever it changes (not set: the group keeps the user's choice). */
  value?: string;
  /** The user chose an option. */
  onChange?: (value: string) => void;
  /** The binding to a field of the app's form. */
  bind?: FieldBinding<string>;
};

/** The props of the status view; a prop without a note of its own sets the element's property of the same name. */
type StatusViewProps = {
  ref?: Ref<StatusViewElement>;
  id?: string;
  className?: string;
  style?: CSSProperties;
  lang?: string;
  layout?: StatusViewLayout;
  kind?: StatusViewKind;
  headline?: string;
  subheadline?: string;
  heading?: string;
  message?: string;
  actionLabel?: string;
  /** In place of the kind's icon (in a `<span slot="icon">`). */
  icon?: ReactNode;
  /** In place of the default logo, with the brand (in a `<span slot="logo">`). */
  logo?: ReactNode;
  /** Below a line, centered (in a `<span slot="footer">`). */
  footer?: ReactNode;
  /** A small note at the end (in a `<span slot="hint">`). */
  hint?: ReactNode;
  /** The app's extras, below the message (e.g. an error id). */
  children?: ReactNode;
  /** Its button was clicked. */
  onAction?: () => void;
};

/** The props of the login; a prop without a note of its own sets the element's property of the same name. */
type LoginProps = {
  ref?: Ref<LoginElement>;
  id?: string;
  className?: string;
  style?: CSSProperties;
  lang?: string;
  headline?: string;
  subheadline?: string;
  heading?: string;
  submitLabel?: string;
  submitting?: boolean;
  error?: string;
  providers?: readonly LoginProvider[];
  signInWith?: (providerId: string) => void | Promise<void>;
  /** In place of the default logo, with the brand (in a `<span slot="logo">`). */
  logo?: ReactNode;
  /** Below a line, centered (in a `<span slot="footer">`). */
  footer?: ReactNode;
  /** A small note below the card (in a `<span slot="hint">`). */
  hint?: ReactNode;
  /** The view: the app's form (the submit button submits it), notes. */
  children?: ReactNode;
};

/** The props of the nav tree; a prop without a note of its own sets the element's property of the same name. */
type NavTreeProps = {
  ref?: Ref<NavTreeElement>;
  id?: string;
  className?: string;
  style?: CSSProperties;
  lang?: string;
  items?: readonly NavTreeItem[];
  folders?: readonly NavTreeFolder[];
  headline?: string;
  headlineIcon?: string;
  active?: string;
  marked?: readonly string[];
  collapsibleGroups?: boolean;
  groupDisplay?: NavTreeGroupDisplay;
  density?: NavTreeDensity;
  /** Fixed above the list, below the headline, e.g. a filter (in a `<span slot="top">`). */
  top?: ReactNode;
  /** Fixed below the list, e.g. links (in a `<span slot="bottom">`). */
  bottom?: ReactNode;
  /** The app's router: the user chose an item. With it, the element's `navigate` is canceled (no page load). */
  onNavigate?: (id: string, href: string) => void;
};

/** The props of the top bar; a prop without a note of its own sets the element's property of the same name. */
type TopBarProps = {
  ref?: Ref<TopBarElement>;
  id?: string;
  className?: string;
  style?: CSSProperties;
  lang?: string;
  headline?: string;
  subheadline?: string;
  startHref?: string;
  items?: readonly NavTreeItem[];
  folders?: readonly NavTreeFolder[];
  groups?: readonly NavTreeGroup[];
  active?: string;
  actions?: readonly TopBarAction[];
  user?: TopBarUser | null;
  userMenu?: readonly MenuEntry[];
  /** In place of the default logo, before the headline (in a `<span slot="logo">`). */
  logo?: ReactNode;
  /** After the navigation, before the actions and the user (in a `<span slot="end">`). */
  end?: ReactNode;
  /**
   * The app's router: the user chose an item, or the brand (the id `''`). With it, the element's `navigate` is
   * canceled (no page load).
   */
  onNavigate?: (id: string, href: string) => void;
};

/** The props of the cockpit; a prop without a note of its own sets the element's property of the same name. */
type CockpitProps = {
  ref?: Ref<CockpitElement>;
  id?: string;
  className?: string;
  style?: CSSProperties;
  lang?: string;
  headline?: string;
  subheadline?: string;
  items?: readonly NavTreeItem[];
  folders?: readonly NavTreeFolder[];
  groups?: readonly NavTreeGroup[];
  active?: string;
  nav?: CockpitNav;
  startPage?: boolean;
  startHref?: string;
  actions?: readonly TopBarAction[];
  user?: TopBarUser | null;
  userMenu?: readonly MenuEntry[];
  open?: readonly string[];
  /** In place of the default logo, before the headline (in a `<span slot="logo">`). */
  logo?: ReactNode;
  /** The app's own in the navigation (in a `<span slot="end">`). */
  end?: ReactNode;
  /** The app's content. */
  children?: ReactNode;
  /**
   * The app's router: the user chose an item, a card, a task or the brand (the id `''`). With it, the element's
   * `navigate` is canceled (no page load).
   */
  onNavigate?: (id: string, href: string) => void;
  /** The user closed a task: the app removes its id from `open`. */
  onClose?: (id: string) => void;
};

/** The props of the file upload. */
type FileUploadProps = {
  ref?: Ref<FileUploadElement>;
  id?: string;
  className?: string;
  style?: CSSProperties;
  lang?: string;
  /** Uploads one file; files wait while there is none. */
  upload?: UploadFunction;
  /** The allowed types, like a file input's (`'.pdf, image/*'`); all by default. */
  accept?: string;
  /** At most this many files in the list; no limit by default. */
  maxFiles?: number;
  /** At most this many bytes per file; no limit by default. */
  maxFileSize?: number;
  /** Uploads at a time; 3 by default. */
  maxParallel?: number;
  /** Several files; else a new file replaces the current one. */
  multiple?: boolean;
  /** The files wait until the user starts them. */
  manualUpload?: boolean;
  /** Thumbnails of images. */
  previews?: boolean;
  /** Uploaded files leave the list by themselves after a moment. */
  removeDone?: boolean;
  /** The vertical room of the rows; `normal` by default. */
  density?: FileUploadDensity;
  /** The dropzone below the list (`bottom`, the default) or above it. */
  dropzonePosition?: FileUploadDropzonePosition;
  /** Nothing can be added or changed. */
  disabled?: boolean;
  /** The name in the form's data: an entry per uploaded file, its result. */
  name?: string;
  /** Invalid until a file is uploaded. */
  required?: boolean;
  /** The label above it. */
  label?: string;
  /** The app's error, shown below it. */
  error?: string;
  /** In place of the dropzone's icon (in a `<span slot="icon">`). */
  icon?: ReactNode;
  /** In place of the text before "Browse" (in a `<span slot="prompt">`). */
  prompt?: ReactNode;
  /** In place of the hints of the limits (in a `<span slot="limits">`). */
  limits?: ReactNode;
  /** The list changed (a file added or removed, its progress or status). */
  onChange?: (items: readonly FileItem[]) => void;
  /** The focus left it. */
  onBlur?: () => void;
  /**
   * The binding to a field of the app's form: its `onChange` gets the results of the uploaded files. Its `value` is not
   * read: files cannot be made from it.
   */
  bind?: FieldBinding<readonly string[]>;
};
