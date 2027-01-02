import type { MouseEvent, ReactElement, ReactNode } from 'react';

import type {
  AlertElement,
  AlertTone,
  AppFrameElement,
  AppFrameLink,
  AppFrameModule,
  AppFrameNav,
  AppFrameStep,
  AutocompleteFieldElement,
  AvatarElement,
  AvatarShape,
  AvatarSize,
  BadgeAppearance,
  BadgeElement,
  BadgeTone,
  BreadcrumbElement,
  BreadcrumbItemElement,
  ButtonElement,
  ButtonSize,
  ButtonType,
  ButtonVariant,
  CalendarCreateDetail,
  CalendarEvent,
  CalendarEventLoader,
  CalendarEventMenu,
  CardButtonElement,
  CardElement,
  CenterElement,
  CheckboxElement,
  CheckboxGroupElement,
  ClusterElement,
  CockpitElement,
  CockpitNav,
  CockpitPage,
  ColumnElement,
  ColumnsElement,
  ComboFieldElement,
  ContextMenuElement,
  DateFieldElement,
  DatePickerCalendarSize,
  DatePickerElement,
  DatePickerSelectionMode,
  DescriptionListElement,
  DescriptionListItemElement,
  DialogClosedBy,
  DialogElement,
  DialogSurface,
  DialogWidth,
  EmailFieldElement,
  EventCalendarElement,
  EventCalendarView,
  FieldOption,
  FieldOptionElement,
  FieldOptionLoader,
  FileItem,
  FileUploadDensity,
  FileUploadDropzonePosition,
  FileUploadElement,
  FlankElement,
  FlankSide,
  FormActionsElement,
  FormLayoutElement,
  FormLayoutLabels,
  FormSectionElement,
  GridElement,
  HeadingElement,
  HeadingLevel,
  I18nAdapter,
  IconContent,
  LayoutAlign,
  LayoutGap,
  LayoutJustify,
  LinkElement,
  ListDetailElement,
  ListDetailGroup,
  ListDetailItem,
  LoginElement,
  LoginProvider,
  MenuButtonElement,
  MenuEntry,
  MenuPlacement,
  MeterElement,
  MeterTone,
  NavTreeDensity,
  NavTreeElement,
  NavTreeFolder,
  NavTreeGroup,
  NavTreeGroupDisplay,
  NavTreeItem,
  NumberFieldElement,
  OptionsOrientation,
  PageHeaderElement,
  PaginationAppearance,
  PaginationElement,
  PasswordFieldElement,
  PopoverElement,
  QuickSearchAppearance,
  QuickSearchElement,
  QuickSearchItem,
  QuickSearchLoader,
  RadioGroupAppearance,
  RadioGroupElement,
  SelectFieldElement,
  SelectFieldVariant,
  SelectionAppearance,
  SparklineAppearance,
  SparklineCurve,
  SparklineElement,
  SparklineTone,
  SplitPanelElement,
  SplitPanelOrientation,
  SplitPanelPane,
  StackElement,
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
  TextElement,
  TextFieldElement,
  TextSize,
  TextTone,
  Theme,
  TimelineElement,
  TimelineItemElement,
  TimelineTone,
  TooltipElement,
  TopBarAction,
  TopBarElement,
  TopBarUser,
  TreeViewElement,
  TreeViewNode,
  UploadFunction,
} from '../../index.js';
import type { ElementProps } from './element-props.js';

export type {
  AlertProps,
  AppFrameCrumb,
  AppFrameProps,
  AppRootProps,
  AutocompleteFieldProps,
  AvatarProps,
  BadgeProps,
  BreadcrumbItem,
  BreadcrumbItemProps,
  BreadcrumbProps,
  ButtonProps,
  CardButtonProps,
  CardProps,
  CenterProps,
  CheckboxGroupProps,
  CheckboxProps,
  ChoiceFieldProps,
  ClusterProps,
  CockpitProps,
  ColumnProps,
  ColumnsProps,
  ComboFieldProps,
  ContextMenuProps,
  DateFieldProps,
  DatePickerProps,
  DescriptionListItemProps,
  DescriptionListProps,
  DialogProps,
  EmailFieldProps,
  EventCalendarProps,
  FieldBinding,
  FileUploadProps,
  FlankProps,
  FormActionsProps,
  FormLayoutProps,
  FormSectionProps,
  GridProps,
  HeadingProps,
  LinkProps,
  ListDetailProps,
  LoginProps,
  MenuButtonProps,
  MeterProps,
  NavTreeProps,
  NumberFieldProps,
  OptionProps,
  PageHeaderProps,
  PaginationProps,
  PasswordFieldProps,
  PopoverProps,
  QuickSearchProps,
  RadioGroupProps,
  SelectFieldProps,
  SparklineProps,
  SplitPanelProps,
  StackProps,
  StatusViewProps,
  SwitchProps,
  TabPanelProps,
  TabProps,
  TabsProps,
  TextareaFieldProps,
  TextFieldProps,
  TextProps,
  TimelineItemProps,
  TimelineProps,
  TooltipProps,
  TopBarProps,
  TreeViewProps,
};

/** The props of `AppRoot`. */
type AppRootProps = {
  /**
   * The app's i18n adapter for the fields inside; the outer provider's when left out, else English.
   * It should stay the same object while nothing changes (a new one renders every field's texts
   * anew); a change of the language is its `onChange`.
   */
  i18n?: I18nAdapter;
  /**
   * The look of the fields and buttons inside (`createTheme()` of `picoui/themes`); the outer
   * provider's when left out, else the design language's. Compared by its values: a new object with
   * the same values is no change.
   */
  theme?: Theme;
  children?: ReactNode;
};

/**
 * A field's binding to a field of the app's form (its form engine's): `<TextField bind={…} />`. The
 * value and its change, the blur, the error and the schema's constraints. A prop given explicitly
 * wins over the binding's; the binding's `onChange` and `onBlur` are called before the props'.
 */
type FieldBinding<V> = {
  value: V;
  onChange: (value: V) => void;
  onBlur?: () => void;
  /** The name in the form's data. */
  name?: string;
  /** The field's label (e.g. translated by the form engine). */
  label?: string;
  /**
   * The form's message for the field, shown at once (the element's `error`); `''` or none: no
   * error.
   */
  error?: string;
  required?: boolean;
  /** A number field's limits. */
  min?: number;
  max?: number;
  /** A text field's limits. */
  minLength?: number;
  maxLength?: number;
};

/**
 * The props of the text field; a prop without a note of its own sets the element's property of the
 * same name.
 */
type TextFieldProps<E extends HTMLElement = TextFieldElement> = ElementProps<E, {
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
  /**
   * The input's `autocomplete`: `'off'` by default; suggestions with a value (`'on'`, `'email'`,
   * …).
   */
  autoComplete?: string;
  /** Every change of the value by the user. */
  onChange?: (value: string) => void;
  /** The field lost the focus. */
  onBlur?: () => void;
  error?: string;
  /**
   * The binding to a field of the app's form: its value, its change, its blur, its error and its
   * limits.
   */
  bind?: FieldBinding<string>;
  clearable?: boolean;
  /** Before the text, inside the input's frame (the slot `start`; the text field only). */
  startContent?: ReactNode;
}>;

/** The props of the email field: the text field's, without its own. */
type EmailFieldProps = Omit<TextFieldProps<EmailFieldElement>, 'clearable' | 'startContent'>;

/** The props of the password field: the text field's, without its own. */
type PasswordFieldProps = Omit<TextFieldProps<PasswordFieldElement>, 'clearable' | 'startContent'>;

/** The props of the textarea field: the text field's (without its own), and its lines. */
type TextareaFieldProps = Omit<TextFieldProps<TextareaFieldElement>, 'clearable' | 'startContent'> & {
  rows?: number;
  maxRows?: number;
};

/**
 * The props of the number field; a prop without a note of its own sets the element's property of
 * the same name.
 */
type NumberFieldProps = ElementProps<NumberFieldElement, {
  name?: string;
  label?: string;
  description?: string;
  placeholder?: string;
  /**
   * The number, `null` for none; set whenever it changes (not set: the field keeps the user's
   * value).
   */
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
}>;

/**
 * The props of the alert; a prop without a note of its own sets the element's property of the same
 * name.
 */
type AlertProps = ElementProps<AlertElement, {
  tone?: AlertTone;
  heading?: string;
  banner?: boolean;
  closable?: boolean;
  /** At the end of the alert, e.g. a small `Button` (in a `<span slot="actions">`). */
  actions?: ReactNode;
  /** The message: a text, links. */
  children?: ReactNode;
  /** The user clicked its close button; the alert hides itself. */
  onClose?: () => void;
}>;

/**
 * The props of the avatar; a prop without a note of its own sets the element's property of the same
 * name.
 */
type AvatarProps = ElementProps<AvatarElement, {
  name?: string;
  src?: string;
  size?: AvatarSize;
  shape?: AvatarShape;
  /** In place of the initials, e.g. an icon. */
  children?: ReactNode;
}>;

/**
 * The props of the badge; a prop without a note of its own sets the element's property of the same
 * name.
 */
type BadgeProps = ElementProps<BadgeElement, {
  tone?: BadgeTone;
  appearance?: BadgeAppearance;
  /** The content: a short text, icons. */
  children?: ReactNode;
}>;

/**
 * The props of the meter; a prop without a note of its own sets the element's property of the same
 * name.
 */
type MeterProps = ElementProps<MeterElement, {
  value?: number;
  max?: number;
  label?: string;
  valueText?: string;
  tone?: MeterTone;
  color?: string;
}>;

/**
 * The props of the sparkline; a prop without a note of its own sets the element's property of the
 * same name.
 */
type SparklineProps = ElementProps<SparklineElement, {
  values?: readonly number[];
  appearance?: SparklineAppearance;
  curve?: SparklineCurve;
  tone?: SparklineTone;
  label?: string;
}>;

/**
 * The props of `Heading`; a prop without a note of its own sets the element's property of the same
 * name.
 */
type HeadingProps = ElementProps<HeadingElement, {
  level?: HeadingLevel;
  size?: HeadingLevel | null;
  /** The heading's text. */
  children?: ReactNode;
}>;

/**
 * The props of `Text`; a prop without a note of its own sets the element's property of the same
 * name.
 */
type TextProps = ElementProps<TextElement, {
  size?: TextSize;
  tone?: TextTone;
  /** The text, with any inline content. */
  children?: ReactNode;
}>;

/**
 * The props of `Stack`; a prop without a note of its own sets the element's property of the same
 * name.
 */
type StackProps = ElementProps<StackElement, {
  gap?: LayoutGap;
  align?: LayoutAlign;
  /** The children, one below the other. */
  children?: ReactNode;
}>;

/**
 * The props of `Cluster`; a prop without a note of its own sets the element's property of the same
 * name.
 */
type ClusterProps = ElementProps<ClusterElement, {
  gap?: LayoutGap;
  align?: LayoutAlign;
  justify?: LayoutJustify;
  /** The children, side by side. */
  children?: ReactNode;
}>;

/**
 * The props of `Flank`; a prop without a note of its own sets the element's property of the same
 * name.
 */
type FlankProps = ElementProps<FlankElement, {
  gap?: LayoutGap;
  align?: LayoutAlign;
  side?: FlankSide;
  flankWidth?: string;
  contentMinWidth?: string;
  /** The two children: the flank and the other one. */
  children?: ReactNode;
}>;

/**
 * The props of `Grid`; a prop without a note of its own sets the element's property of the same
 * name.
 */
type GridProps = ElementProps<GridElement, {
  gap?: LayoutGap;
  minColumnWidth?: string;
  /** The children, a cell each. */
  children?: ReactNode;
}>;

/**
 * The props of `Columns`; a prop without a note of its own sets the element's property of the
 * same name.
 */
type ColumnsProps = ElementProps<ColumnsElement, {
  columns?: number;
  gap?: LayoutGap;
  align?: LayoutAlign;
  /** The columns: `Column`s. */
  children?: ReactNode;
}>;

/**
 * The props of `Column`; a prop without a note of its own sets the element's property of the same
 * name.
 */
type ColumnProps = ElementProps<ColumnElement, {
  span?: number;
  spanMedium?: number | null;
  spanLarge?: number | null;
  start?: number | null;
  startMedium?: number | null;
  startLarge?: number | null;
  rowSpan?: number;
  /** The column's content. */
  children?: ReactNode;
}>;

/**
 * The props of `Center`; a prop without a note of its own sets the element's property of the same
 * name.
 */
type CenterProps = ElementProps<CenterElement, {
  maxWidth?: string;
  gutter?: LayoutGap;
  /** The content. */
  children?: ReactNode;
}>;

/**
 * The props of the button; a prop without a note of its own sets the element's property of the same
 * name.
 */
type ButtonProps = ElementProps<ButtonElement, {
  type?: ButtonType;
  variant?: ButtonVariant;
  danger?: boolean;
  size?: ButtonSize;
  disabled?: boolean;
  name?: string;
  value?: string;
  /** The `id` of its form, for a button outside of it (like a `<button>`'s). */
  form?: string;
  /** The content: text, icons. */
  children?: ReactNode;
  /**
   * A click; not while disabled. Canceling it (`preventDefault()`) keeps the form from being
   * submitted or reset.
   */
  onClick?: (event: MouseEvent<ButtonElement>) => void;
}>;

/**
 * The props of `DatePicker`; a prop without a note of its own sets the element's property of the
 * same name.
 */
type DatePickerProps = ElementProps<DatePickerElement, {
  /** The picker's text; set whenever it changes (not set: the picker keeps the user's value). */
  value?: string;
  selectionMode?: DatePickerSelectionMode;
  minDate?: string;
  maxDate?: string;
  maxSheetCount?: number;
  calendar?: string;
  calendarSize?: DatePickerCalendarSize;
  accentuateHeader?: boolean;
  showWeekNumbers?: boolean;
  highlightCurrent?: boolean;
  highlightWeekends?: boolean;
  disableWeekends?: boolean;
  enableCenturyView?: boolean;
  minuteStep?: number;
  /** Every change of the value by the user. */
  onChange?: (value: string) => void;
}>;

/**
 * The props of `TreeView`; a prop without a note of its own sets the element's property of the same
 * name.
 */
type TreeViewProps = ElementProps<TreeViewElement, {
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
}>;

/**
 * The props of `ListDetail`; a prop without a note of its own sets the element's property of the
 * same name.
 */
type ListDetailProps = ElementProps<ListDetailElement, {
  items: readonly ListDetailItem[];
  groups?: readonly ListDetailGroup[];
  /** The chosen entry's id; left out, the element keeps the user's choice. */
  selected?: string;
  label?: string;
  listWidth?: string;
  resizable?: boolean;
  /** Fixed above the list, e.g. a search (in a `<span slot="top">`). */
  topContent?: ReactNode;
  /** In place of the content while no entry is chosen (in a `<span slot="empty">`). */
  emptyContent?: ReactNode;
  /** The chosen entry's content. */
  children?: ReactNode;
  /** The user chose an entry, or went back to the list (`''`). */
  onSelect?: (id: string) => void;
  /** The user gave the list another width (`resizable`). */
  onResize?: (listWidth: string) => void;
}>;

/**
 * The props of `EventCalendar`; a prop without a note of its own sets the element's property of the
 * same name.
 */
type EventCalendarProps = ElementProps<EventCalendarElement, {
  events?: readonly CalendarEvent[];
  load?: CalendarEventLoader | null;
  eventMenu?: CalendarEventMenu | null;
  /** What is shown; left out, the element keeps the user's choice. */
  view?: EventCalendarView;
  views?: readonly EventCalendarView[];
  /** A day of what is shown; left out, the element keeps where the user went. */
  date?: string;
  /** The id of the event whose details show; left out, the element keeps the user's choice. */
  selected?: string;
  editable?: boolean;
  creatable?: boolean;
  dayStart?: number;
  dayEnd?: number;
  minuteStep?: number;
  hideWeekends?: boolean;
  showWeekNumbers?: boolean;
  timeZone?: string;
  label?: string;
  /** The selected event's details, in place of the built-in ones. */
  details?: ReactNode;
  /** Below the details: a row of buttons, e.g. "Edit". */
  detailsActions?: ReactNode;
  /** The toolbar's end: the app's own buttons. */
  actions?: ReactNode;
  /** The user chose an event; canceled (`preventDefault()`), no details show. */
  onSelect?: (id: string, event: Event) => void;
  /** The user opened or closed an event's details: its id, or `''`. */
  onToggle?: (selected: string) => void;
  /** The user chose a free time for a new event (`creatable`). */
  onCreate?: (time: CalendarCreateDetail) => void;
  /** The user moved or resized an event (`editable`): as it is now, and as it was. */
  onChange?: (event: CalendarEvent, previous: CalendarEvent) => void;
  /** The user went to another date or view. */
  onViewChange?: (view: EventCalendarView, date: string) => void;
}>;

/**
 * The props of `Tabs`; a prop without a note of its own sets the element's property of the same
 * name.
 */
type TabsProps = ElementProps<TabsElement, {
  /**
   * The selected tab's value; left out, the element keeps the user's choice (at first the first
   * enabled tab).
   */
  value?: string;
  orientation?: TabsOrientation;
  tabAlign?: TabsAlign;
  label?: string;
  /** The `Tab`s and the `TabPanel`s. */
  children?: ReactNode;
  /** The user chose a tab: its value. */
  onChange?: (value: string) => void;
}>;

/** The props of `Tab`. */
type TabProps = ElementProps<TabElement, {
  /** The value that pairs it with its `TabPanel`. */
  value: string;
  disabled?: boolean;
  /** Its label: text, icons. */
  children?: ReactNode;
}>;

/** The props of `TabPanel`. */
type TabPanelProps = ElementProps<TabPanelElement, {
  /** The value of its `Tab`. */
  value: string;
  children?: ReactNode;
}>;

/** The props of the form layout. */
type FormLayoutProps = ElementProps<FormLayoutElement, {
  labels?: FormLayoutLabels;
  /**
   * The fields (only direct children are laid out), and anything else, which spans both columns.
   */
  children?: ReactNode;
}>;

/**
 * A crumb of the app frame's breadcrumb; its label is anything React renders (a name that is
 * loaded).
 */
type AppFrameCrumb = {
  label: ReactNode;
  href?: string;
};

/**
 * The props of the app frame; `heading` to `forward` set the element's properties of the same
 * names.
 */
type AppFrameProps = ElementProps<AppFrameElement, {
  /** The app's icon, on a tile before the title (in a `<span slot="icon">`). */
  icon?: ReactNode;
  heading?: string;
  subheading?: string;
  nav?: AppFrameNav;
  /**
   * The column of `nav="tree"` as a rail; controlled only when given, else the user's choice
   * stays.
   */
  collapsed?: boolean;
  /**
   * The width of the open column; a change of the prop sets it, else the user's stays.
   */
  sidebarWidth?: string;
  modules?: readonly AppFrameModule[];
  active?: string;
  homeHref?: string;
  hideBreadcrumb?: boolean;
  /** The breadcrumb after "Home"; the last one is the current page. */
  crumbs?: readonly AppFrameCrumb[];
  switcher?: readonly AppFrameLink[];
  activeSwitcherItem?: string;
  /** The signed-in user; with `userMenu` a button of its menu. */
  user?: TopBarUser | null;
  userMenu?: readonly MenuEntry[];
  back?: AppFrameStep | null;
  forward?: AppFrameStep | null;
  closable?: boolean;
  /** At the end of the header's line, e.g. a user menu (in a `<span slot="end">`). */
  endContent?: ReactNode;
  /** The app's router navigates to `href`; without it the browser opens the page. */
  onNavigate?: (href: string) => void;
  /** The app's router goes back; without it the browser's history does. */
  onBack?: () => void;
  /** The app's router goes forward; without it the browser's history does. */
  onForward?: () => void;
  /** The user collapsed or expanded the column of `nav="tree"`. */
  onToggle?: (collapsed: boolean) => void;
  /** The user changed the width of the open column. */
  onResize?: (sidebarWidth: string) => void;
  /** The user clicked the close button of `closable`. */
  onClose?: () => void;
  /** The app's content, below the header. */
  children?: ReactNode;
}>;

/** The props of the page header. */
type PageHeaderProps = ElementProps<PageHeaderElement, {
  heading?: string;
  subheading?: string;
  /** After the title, e.g. a status: `Badge`s (in a `<span slot="badges">`). */
  badges?: ReactNode;
  /** At the end of the line, e.g. `Button`s (in a `<span slot="actions">`). */
  actions?: ReactNode;
}>;

/** The props of the form actions. */
type FormActionsProps = ElementProps<FormActionsElement, {
  /** The buttons. */
  children?: ReactNode;
}>;

/** The props of the form section. */
type FormSectionProps = ElementProps<FormSectionElement, {
  heading?: string;
  /**
   * The section's actions at the end of its header (e.g. a `Button`), in a `<span slot="actions">`.
   */
  actions?: ReactNode;
  /** The section's fields. */
  children?: ReactNode;
}>;

/**
 * The props of the card; a prop without a note of its own sets the element's property of the same
 * name.
 */
type CardProps = ElementProps<CardElement, {
  heading?: string;
  /**
   * At the end of the header, e.g. a small `Button` or a `Badge` (in a `<span slot="actions">`).
   */
  actions?: ReactNode;
  /** Below the content, after a line (in a `<span slot="footer">`). */
  footer?: ReactNode;
  /** The card's content. */
  children?: ReactNode;
}>;

/** The props of the description list. */
type DescriptionListProps = ElementProps<DescriptionListElement, {
  /** The entries: `DescriptionListItem`s. */
  children?: ReactNode;
}>;

/**
 * The props of an entry of a description list; a prop without a note of its own sets the element's
 * property of the same name.
 */
type DescriptionListItemProps = ElementProps<DescriptionListItemElement, {
  label?: string;
  /** The value: a text, or anything else (a `Badge`, a `Link`). */
  children?: ReactNode;
}>;

/**
 * The props of `Dialog`; a prop without a note of its own sets the element's property of the same
 * name.
 */
type DialogProps = ElementProps<DialogElement, {
  /** Whether it is shown; left out, the element keeps what the user did. */
  open?: boolean;
  heading?: string;
  subheading?: string;
  surface?: DialogSurface;
  width?: DialogWidth;
  maximizable?: boolean;
  /**
   * Whether it fills the window: set only when this prop changes, so the user's choice by the
   * Maximize button stays meanwhile.
   */
  maximized?: boolean;
  closedBy?: DialogClosedBy;
  /** Before the heading (in a `<span slot="icon">`). */
  icon?: ReactNode;
  /** At the end of the header, before the close button, e.g. a small subtle `Button`. */
  actions?: ReactNode;
  /** The row below the body, its content at the end: the dialog's buttons. */
  footer?: ReactNode;
  /** The body: the dialog's content, which scrolls. */
  children?: ReactNode;
  /** It opened or closed, by the user or the app. */
  onToggle?: (open: boolean) => void;
  /**
   * The user asks to close it (Escape, the close button, a click on the backdrop); canceled
   * (`preventDefault()`), it stays open.
   */
  onCancel?: (event: Event) => void;
}>;

/** The props of the context menu of its children. */
type ContextMenuProps = ElementProps<ContextMenuElement, {
  items?: readonly MenuEntry[];
  disabled?: boolean;
  /** The area whose context menu it is. */
  children?: ReactNode;
}>;

/**
 * The props of `SplitPanel`; a prop without a note of its own sets the element's property of the
 * same name.
 */
type SplitPanelProps = ElementProps<SplitPanelElement, {
  /**
   * The primary pane's size, a CSS length; left out, the element keeps where the user put the
   * divider.
   */
  position?: string;
  primary?: SplitPanelPane;
  min?: string;
  max?: string;
  orientation?: SplitPanelOrientation;
  disabled?: boolean;
  singleBelow?: string;
  shown?: SplitPanelPane;
  label?: string;
  /** The first pane's content. */
  startContent?: ReactNode;
  /** The second pane's content. */
  endContent?: ReactNode;
  /** The user moved the divider: with each step of a drag and each key. */
  onInput?: (position: string) => void;
  /** The user is done moving the divider. */
  onChange?: (position: string) => void;
  /** One pane shows from now on (`true`), or both again. */
  onToggle?: (single: boolean) => void;
}>;

/**
 * The props of `Pagination`; a prop without a note of its own sets the element's property of the
 * same name.
 */
type PaginationProps = ElementProps<PaginationElement, {
  /** The page shown, from 1 on; left out, the element keeps the user's choice. */
  page?: number;
  /** How many items a page has; left out, the element keeps the user's choice. */
  pageSize?: number;
  total?: number;
  pageSizeOptions?: readonly number[];
  showRange?: boolean;
  appearance?: PaginationAppearance;
  loading?: boolean;
  label?: string;
  /** The user chose another page or another page size. */
  onChange?: (page: number, pageSize: number) => void;
}>;

/** The props of the popover of its children. */
type PopoverProps = ElementProps<PopoverElement, {
  /** Whether it is shown; left out, the element keeps what the user did. */
  open?: boolean;
  label?: string;
  /** What the popover shows (in a `<span slot="content">`). */
  content?: ReactNode;
  /** The trigger: one element, e.g. a `Button`. */
  children?: ReactNode;
  /** It opened or closed, by the user or the app. */
  onToggle?: (open: boolean) => void;
}>;

/**
 * The props of `QuickSearch`; a prop without a note of its own sets the element's property of the
 * same name.
 */
type QuickSearchProps = ElementProps<QuickSearchElement, {
  items?: readonly QuickSearchItem[];
  load?: QuickSearchLoader | null;
  recent?: readonly string[];
  /** Whether it is shown; left out, the element keeps what the user did. */
  open?: boolean;
  shortcut?: string;
  placeholder?: string;
  label?: string;
  anchor?: Element | null;
  appearance?: QuickSearchAppearance;
  /**
   * The user chose an entry without an `onSelect` of its own: the app's router navigates. With it,
   * the element opens no `href` itself.
   */
  onSelect?: (id: string, href: string | undefined) => void;
  /** It opened or closed, by the user or the app. */
  onToggle?: (open: boolean) => void;
}>;

/**
 * The props of the card button; a prop without a note of its own sets the element's property of the
 * same name.
 */
type CardButtonProps = ElementProps<CardButtonElement, {
  heading?: string;
  description?: string;
  href?: string;
  disabled?: boolean;
  /** The icon before the texts; without one, the heading's initials. */
  icon?: ReactNode;
  /** At the end of the heading's line, e.g. a badge with a count. */
  endContent?: ReactNode;
  /** The app's router navigates to `href`; without it the page is opened by script. */
  onNavigate?: (href: string) => void;
}>;

/** The props of the timeline; its children are its `TimelineItem`s. */
type TimelineProps = ElementProps<TimelineElement, {
  label?: string;
  /** The entries: `TimelineItem`s. */
  children?: ReactNode;
}>;

/**
 * The props of a timeline's entry; a prop without a note of its own sets the element's property of
 * the same name.
 */
type TimelineItemProps = ElementProps<TimelineItemElement, {
  heading?: string;
  time?: string;
  tone?: TimelineTone;
  /** What the marker shows, in a larger marker: an icon, a small avatar. */
  icon?: ReactNode;
  /** The entry's content, below its heading. */
  children?: ReactNode;
}>;

/** The props of the tooltip of its children. */
type TooltipProps = ElementProps<TooltipElement, {
  text?: string;
  /** The trigger: one element, e.g. a `Button`. */
  children?: ReactNode;
}>;

/**
 * An entry of the breadcrumb; its label is anything React renders (a name that is loaded).
 */
type BreadcrumbItem = {
  label: ReactNode;
  /** Where it leads; left out: only text. The last entry, the current page, is always text. */
  href?: string;
  /** Before the label; left out: none. */
  icon?: IconContent;
};

/**
 * The props of the breadcrumb; a prop without a note of its own sets the element's property of the
 * same name.
 */
type BreadcrumbProps = ElementProps<BreadcrumbElement, {
  /** The entries as data, the last one the current page. */
  items?: readonly BreadcrumbItem[];
  /** The entries as children, `BreadcrumbItem`s, while `items` is empty. */
  children?: ReactNode;
  label?: string;
  compact?: boolean;
  /** The app's router navigates to `href`; without it the browser opens the page. */
  onNavigate?: (href: string) => void;
}>;

/**
 * The props of the link; a prop without a note of its own sets the element's property of the same
 * name.
 */
type LinkProps = ElementProps<LinkElement, {
  href?: string;
  target?: string;
  rel?: string;
  /**
   * The link's text; without an `href`, the app's own link (an `<a>`, a router's link component).
   */
  children?: ReactNode;
  /** The app's router navigates to `href`; without it the browser follows the link. */
  onNavigate?: (href: string) => void;
}>;

/**
 * The props of the menu button; a prop without a note of its own sets the element's property of the
 * same name.
 */
type MenuButtonProps = ElementProps<MenuButtonElement, {
  variant?: ButtonVariant;
  danger?: boolean;
  size?: ButtonSize;
  disabled?: boolean;
  placement?: MenuPlacement;
  chevronless?: boolean;
  items?: readonly MenuEntry[];
  /** The button's content: text, icons (the chevron is its own). */
  children?: ReactNode;
}>;

/**
 * The props the select, combo and autocomplete fields share; a prop without a note of its own sets
 * the element's property of the same name. With a binding, `multiple` must match its value: set for
 * an array, not for a string.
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
type ChoiceFieldCommonProps<E extends HTMLElement> = ElementProps<E, {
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
}>;

/** The props of the select field. */
type SelectFieldProps = ChoiceFieldProps<SelectFieldElement> & {
  /** The options as data; once given, they replace the `Option`s among the children for good. */
  options?: readonly FieldOption[];
  variant?: SelectFieldVariant;
  /** The options as children, `Option`s, while `options` is not given. */
  children?: ReactNode;
};

/**
 * The props of an option of a select or a combo field; a prop without a note of its own sets the
 * element's property of the same name.
 */
type OptionProps = ElementProps<FieldOptionElement, {
  /** What the form gets, and the option's identity; left out: the label. */
  value?: string;
  description?: string;
  disabled?: boolean;
  /** The label: text only. */
  children?: ReactNode;
}>;

/**
 * The props of an entry of a breadcrumb; a prop without a note of its own sets the element's
 * property of the same name.
 */
type BreadcrumbItemProps = ElementProps<BreadcrumbItemElement, {
  href?: string;
  /** The label: text only. */
  children?: ReactNode;
}>;

/** The props of the combo field. */
type ComboFieldProps = ChoiceFieldProps<ComboFieldElement> & {
  /** The options as data; once given, they replace the `Option`s among the children for good. */
  options?: readonly FieldOption[];
  /** The options as children, `Option`s, while `options` is not given. */
  children?: ReactNode;
};

/** The props of the autocomplete field. */
type AutocompleteFieldProps = ChoiceFieldProps<AutocompleteFieldElement> & {
  load: FieldOptionLoader;
  minQueryLength?: number;
  selectedOptions?: readonly FieldOption[];
};

/**
 * The props of the date field; a prop without a note of its own sets the element's property of the
 * same name.
 */
type DateFieldProps = ElementProps<DateFieldElement, {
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
  calendar?: string;
  /** The picker's text; set whenever it changes (not set: the field keeps the user's value). */
  value?: string;
  /** Every change of the value by the user. */
  onChange?: (value: string) => void;
  /** The field lost the focus. */
  onBlur?: () => void;
  error?: string;
  /** The binding to a field of the app's form. */
  bind?: FieldBinding<string>;
}>;

/**
 * The props of the checkbox; a prop without a note of its own sets the element's property of the
 * same name.
 */
type CheckboxProps<E extends HTMLElement = CheckboxElement> = ElementProps<E, {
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
}>;

/** The props of the switch: the checkbox's (`checked`: on). */
type SwitchProps = CheckboxProps<SwitchElement>;

/**
 * The props the two groups share; a prop without a note of its own sets the element's property of
 * the same name.
 */
type OptionGroupProps = {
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
type CheckboxGroupProps = ElementProps<
  CheckboxGroupElement,
  OptionGroupProps & {
    /**
     * The checked options' values; set whenever they change (not set: the group keeps the user's
     * choice).
     */
    values?: readonly string[];
    /** The user checked or unchecked an option. */
    onChange?: (values: readonly string[]) => void;
    /** The binding to a field of the app's form. */
    bind?: FieldBinding<readonly string[]>;
  }
>;

/** The props of the radio group. */
type RadioGroupProps = ElementProps<
  RadioGroupElement,
  OptionGroupProps & {
    appearance?: RadioGroupAppearance;
    /**
     * The chosen option's value (`''` for none); set whenever it changes (not set: the group keeps
     * the user's choice).
     */
    value?: string;
    /** The user chose an option. */
    onChange?: (value: string) => void;
    /** The binding to a field of the app's form. */
    bind?: FieldBinding<string>;
  }
>;

/**
 * The props of the status view; a prop without a note of its own sets the element's property of the
 * same name.
 */
type StatusViewProps = ElementProps<StatusViewElement, {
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
}>;

/**
 * The props of the login; a prop without a note of its own sets the element's property of the same
 * name.
 */
type LoginProps = ElementProps<LoginElement, {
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
}>;

/**
 * The props of the nav tree; a prop without a note of its own sets the element's property of the
 * same name.
 */
type NavTreeProps = ElementProps<NavTreeElement, {
  items?: readonly NavTreeItem[];
  folders?: readonly NavTreeFolder[];
  headline?: string;
  headlineIcon?: IconContent;
  active?: string;
  marked?: readonly string[];
  collapsedFolders?: boolean;
  groupDisplay?: NavTreeGroupDisplay;
  density?: NavTreeDensity;
  selectionAppearance?: SelectionAppearance;
  /** Fixed above the list, below the headline, e.g. a filter (in a `<span slot="top">`). */
  topContent?: ReactNode;
  /** Fixed below the list, e.g. links (in a `<span slot="bottom">`). */
  bottomContent?: ReactNode;
  /**
   * The app's router: the user chose an item. With it, the element's `navigate` is canceled (no
   * page load).
   */
  onNavigate?: (id: string, href: string) => void;
}>;

/**
 * The props of the top bar; a prop without a note of its own sets the element's property of the
 * same name.
 */
type TopBarProps = ElementProps<TopBarElement, {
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
  endContent?: ReactNode;
  /**
   * On top of the user's menu, in place of the avatar, the name and the detail; only to look at (in
   * a `<span slot="user-menu-header">`, without a box of its own).
   */
  userMenuHeader?: ReactNode;
  /**
   * The app's router: the user chose an item, or the brand (the id `''`). With it, the element's
   * `navigate` is canceled (no page load).
   */
  onNavigate?: (id: string, href: string) => void;
}>;

/**
 * The props of the cockpit; a prop without a note of its own sets the element's property of the
 * same name.
 */
type CockpitProps = ElementProps<CockpitElement, {
  headline?: string;
  subheadline?: string;
  items?: readonly NavTreeItem[];
  folders?: readonly NavTreeFolder[];
  groups?: readonly NavTreeGroup[];
  active?: string;
  nav?: CockpitNav;
  /**
   * The start page: `true` the items as cards, an element the app's own (in a `<span
   * slot="start-page">`, without a box of its own).
   */
  startPage?: boolean | ReactElement;
  startHref?: string;
  startLabel?: string;
  startIcon?: IconContent;
  actions?: readonly TopBarAction[];
  user?: TopBarUser | null;
  userMenu?: readonly MenuEntry[];
  open?: readonly string[];
  pages?: readonly CockpitPage[];
  /** In place of the default logo, before the headline (in a `<span slot="logo">`). */
  logo?: ReactNode;
  /** The app's own in the navigation (in a `<span slot="end">`). */
  endContent?: ReactNode;
  /**
   * On top of the user's menu, in place of the avatar, the name and the detail; only to look at (in
   * a `<span slot="user-menu-header">`, without a box of its own).
   */
  userMenuHeader?: ReactNode;
  /** The app's content. */
  children?: ReactNode;
  /**
   * The app's router: the user chose an item, a card, a task or the entry "Home" (the id `''`).
   * With it, the element's `navigate` is canceled (no page load).
   */
  onNavigate?: (id: string, href: string) => void;
  /** The user closed a task: the app removes its id from `open`. */
  onClose?: (id: string) => void;
}>;

/** The props of the file upload. */
type FileUploadProps = ElementProps<FileUploadElement, {
  upload?: UploadFunction;
  accept?: string;
  maxFiles?: number;
  maxFileSize?: number;
  maxParallel?: number;
  multiple?: boolean;
  manualUpload?: boolean;
  previews?: boolean;
  removeDone?: boolean;
  density?: FileUploadDensity;
  dropzonePosition?: FileUploadDropzonePosition;
  disabled?: boolean;
  name?: string;
  required?: boolean;
  label?: string;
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
   * The binding to a field of the app's form: its `onChange` gets the results of the uploaded
   * files. Its `value` is not read: files cannot be made from it.
   */
  bind?: FieldBinding<readonly string[]>;
}>;
