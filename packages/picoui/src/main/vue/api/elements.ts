import type { AllowedComponentProps, ComponentPublicInstance, VNode, VNodeProps } from 'vue';

import type {
  AlertElement,
  AppFrameElement,
  AutocompleteFieldElement,
  AvatarElement,
  BadgeElement,
  BreadcrumbElement,
  BreadcrumbItemElement,
  ButtonElement,
  CalendarCreateDetail,
  CalendarEvent,
  CalendarSelectDetail,
  CardButtonElement,
  CardElement,
  CenterElement,
  CheckboxElement,
  CheckboxGroupElement,
  ClusterElement,
  CockpitElement,
  ColumnElement,
  ColumnsElement,
  ContextMenuElement,
  DateFieldElement,
  DatePickerElement,
  DescriptionListElement,
  DescriptionListItemElement,
  DialogClosedBy,
  DialogElement,
  EventCalendarElement,
  EventCalendarView,
  FieldOption,
  FieldOptionElement,
  FieldOptionLoader,
  FileItem,
  FileUploadElement,
  FlankElement,
  FormActionsElement,
  FormLayoutElement,
  FormSectionElement,
  GridElement,
  HeadingElement,
  I18nAdapter,
  IconContent,
  LinkElement,
  ListDetailElement,
  LoginElement,
  MenuButtonElement,
  MeterElement,
  NavTreeElement,
  NumberFieldElement,
  PageHeaderElement,
  PaginationElement,
  PopoverElement,
  QuickSearchElement,
  RadioGroupElement,
  SelectFieldElement,
  SparklineElement,
  SplitPanelElement,
  StackElement,
  StatusViewElement,
  TabElement,
  TabPanelElement,
  TabsElement,
  TextareaFieldElement,
  TextElement,
  TextFieldElement,
  Theme,
  TimelineElement,
  TimelineItemElement,
  TooltipElement,
  TopBarElement,
  TreeViewElement,
} from '../../index.js';
import type { VueContent } from './content.js';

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
  ChoiceFieldModel,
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
  FieldModel,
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
  UiComponent,
};

/** A component of this package: its props (with its listeners) and the names of its slots. */
type UiComponent<P, S extends string = never> = new(props: P & VNodeProps & AllowedComponentProps) =>
  & Omit<ComponentPublicInstance, '$props' | '$slots'>
  & {
    $props: P & VNodeProps & AllowedComponentProps;
    $slots: { [K in S]?: () => VNode[] };
  };

/** The props of `AppRoot`. */
type AppRootProps = {
  /**
   * The app's i18n adapter for everything inside; the outer provider's when left out, else English.
   */
  i18n?: I18nAdapter | undefined;
  /**
   * The look of everything inside (`createTheme()` of `picoui/themes`); the outer provider's when
   * left out, else the design language's.
   */
  theme?: Theme | undefined;
};

// The element's own properties as props, all optional.
type ElementProps<E, K extends keyof E> = { [P in K]?: E[P] | undefined } & {
  id?: string | undefined;
  lang?: string | undefined;
};

type CommonProp = 'name' | 'label' | 'description' | 'error' | 'required' | 'disabled';

/** The value of a field, for `v-model`, and the event `blur`. */
type FieldModel<V, W = V> = {
  /** The value (`v-model`); left out, the field keeps the user's. */
  modelValue?: V | undefined;
  /** Every change of the value by the user. */
  'onUpdate:modelValue'?: ((value: W) => void) | undefined;
  /** The field lost the focus. */
  onBlur?: ((event: FocusEvent) => void) | undefined;
};

/** A field the user can read, but not change. */
type ReadonlyProp = { readonly?: boolean | undefined };

// The props of every field of text, by the names they have in markup.
type TextKindProps =
  & ElementProps<TextFieldElement, CommonProp | 'placeholder' | 'autocomplete'>
  & ReadonlyProp
  & FieldModel<string>
  & {
    /** The fewest characters of a value that is not empty. */
    minlength?: number | undefined;
    /** The most characters; the user cannot type more. */
    maxlength?: number | undefined;
  };

/**
 * The props of the text field: the element's, by the names they have in markup. Its slot `start`:
 * before the text.
 */
type TextFieldProps = TextKindProps & ElementProps<TextFieldElement, 'clearable'>;

/** The props of the email field. */
type EmailFieldProps = TextKindProps;

/** The props of the password field. */
type PasswordFieldProps = TextKindProps;

/** The props of the textarea field. */
type TextareaFieldProps = TextKindProps & ElementProps<TextareaFieldElement, 'rows' | 'maxRows'>;

/** The props of the number field; its value is a number, `null` for none. */
type NumberFieldProps =
  & ElementProps<NumberFieldElement, CommonProp | 'placeholder' | 'min' | 'max' | 'step'>
  & ReadonlyProp
  & FieldModel<number | null>;

/** The props of the date field; its value is the picker's text (`2026-12-04`). */
type DateFieldProps =
  & ElementProps<
    DateFieldElement,
    CommonProp | 'placeholder' | 'selectionMode' | 'minDate' | 'maxDate' | 'maxSheetCount' | 'calendar'
  >
  & FieldModel<string>;

/** The value of a choice field: a text (`''` for none), with `multiple` a list of them. */
type ChoiceFieldModel =
  | ({ multiple?: false | undefined } & FieldModel<string>)
  | ({ multiple: true } & FieldModel<readonly string[], string[]>);

type ChoiceFieldProps = ElementProps<SelectFieldElement, CommonProp | 'placeholder' | 'maxChips'> & ChoiceFieldModel;

/** The props of the select field. */
type SelectFieldProps = ChoiceFieldProps & ElementProps<SelectFieldElement, 'variant'> & {
  /** The options as data; once given, they replace the `Option`s in the content for good. */
  options?: readonly FieldOption[] | undefined;
};

/** The props of an option of a select or a combo field; its content is the label, text only. */
type OptionProps = ElementProps<FieldOptionElement, 'description' | 'disabled'> & {
  /** What the form gets, and the option's identity; left out: the label. */
  value?: string | undefined;
};

/** The props of an entry of a breadcrumb; its content is the label, text only. */
type BreadcrumbItemProps = ElementProps<BreadcrumbItemElement, 'href'>;

/** The props of the combo field. */
type ComboFieldProps = ChoiceFieldProps & {
  /** The options as data; once given, they replace the `Option`s in the content for good. */
  options?: readonly FieldOption[] | undefined;
};

/** The props of the autocomplete field. */
type AutocompleteFieldProps = ChoiceFieldProps & ElementProps<AutocompleteFieldElement, 'minQueryLength'> & {
  load: FieldOptionLoader;
  /** The options of the values, for their labels: the field knows only the options it loaded. */
  selectedOptions?: readonly FieldOption[] | undefined;
};

/** The props of the checkbox; `value`: what it submits while checked. */
type CheckboxProps = ElementProps<CheckboxElement, CommonProp | 'value'> & FieldModel<boolean>;

/** The props of the switch: the checkbox's. */
type SwitchProps = CheckboxProps;

/** The props of the checkbox group; its value: the checked options' values. */
type CheckboxGroupProps =
  & ElementProps<CheckboxGroupElement, CommonProp | 'options' | 'orientation'>
  & FieldModel<readonly string[], string[]>;

/** The props of the radio group; its value: the chosen option's, `''` for none. */
type RadioGroupProps =
  & ElementProps<RadioGroupElement, CommonProp | 'options' | 'orientation' | 'appearance'>
  & FieldModel<string>;

/**
 * The props of the file upload. No `v-model`: files cannot be made from a value. Its slots: `icon`,
 * `prompt` and `limits`, in place of the dropzone's own.
 */
type FileUploadProps =
  & ElementProps<
    FileUploadElement,
    | 'upload'
    | 'accept'
    | 'maxFiles'
    | 'maxFileSize'
    | 'maxParallel'
    | 'multiple'
    | 'manualUpload'
    | 'previews'
    | 'removeDone'
    | 'density'
    | 'dropzonePosition'
    | 'disabled'
    | 'name'
    | 'required'
    | 'label'
    | 'error'
  >
  & {
    /** The list changed (a file added or removed, its progress or status). */
    onChange?: ((items: readonly FileItem[]) => void) | undefined;
    /** The focus left it. */
    onBlur?: ((event: FocusEvent) => void) | undefined;
  };

/** The props of the button. */
type ButtonProps =
  & ElementProps<ButtonElement, 'type' | 'variant' | 'danger' | 'size' | 'disabled' | 'name' | 'value'>
  & {
    /** A click; not while disabled. Canceling it keeps the form from being submitted or reset. */
    onClick?: ((event: MouseEvent) => void) | undefined;
  };

/** The props of the avatar. */
type AvatarProps = ElementProps<AvatarElement, 'name' | 'src' | 'size' | 'shape'>;

/** The props of the badge. */
type BadgeProps = ElementProps<BadgeElement, 'tone' | 'appearance'>;

/** The props of the meter. */
type MeterProps = ElementProps<MeterElement, 'value' | 'max' | 'label' | 'valueText' | 'tone' | 'color'>;

/** The props of the sparkline. */
type SparklineProps = ElementProps<SparklineElement, 'values' | 'appearance' | 'curve' | 'tone' | 'label'>;

/**
 * The props of the alert; its content is the message. Its slot `actions`: at the end of the alert.
 */
type AlertProps = ElementProps<AlertElement, 'tone' | 'heading' | 'banner' | 'closable'> & {
  /** The user clicked its close button; the alert hides itself. */
  onClose?: (() => void) | undefined;
};

/** The props of `Heading`; its content is its text. */
type HeadingProps = ElementProps<HeadingElement, 'level' | 'size'>;

/** The props of `Stack`; its content is its children. */
type StackProps = ElementProps<StackElement, 'gap' | 'align'>;

/** The props of `Cluster`; its content is its children. */
type ClusterProps = ElementProps<ClusterElement, 'gap' | 'align' | 'justify'>;

/** The props of `Flank`; its content is its children. */
type FlankProps = ElementProps<FlankElement, 'gap' | 'align' | 'side' | 'flankWidth' | 'contentMinWidth'>;

/** The props of `Grid`; its content is its children. */
type GridProps = ElementProps<GridElement, 'gap' | 'minColumnWidth'>;

/** The props of `Columns`; its content are its `Column`s. */
type ColumnsProps = ElementProps<ColumnsElement, 'columns' | 'gap' | 'align'>;

/** The props of `Column`; its content is its children. */
type ColumnProps = ElementProps<
  ColumnElement,
  'span' | 'spanMedium' | 'spanLarge' | 'start' | 'startMedium' | 'startLarge' | 'rowSpan'
>;

/** The props of `Center`; its content is its children. */
type CenterProps = ElementProps<CenterElement, 'maxWidth' | 'gutter'>;

/** The props of `Text`; its content is the text. */
type TextProps = ElementProps<TextElement, 'size' | 'tone'>;

/** The props of the menu button; its content is the button's. */
type MenuButtonProps = ElementProps<
  MenuButtonElement,
  'items' | 'placement' | 'variant' | 'danger' | 'size' | 'chevronless' | 'disabled'
>;

/** The props of the context menu; its content is the area whose context menu it is. */
type ContextMenuProps = ElementProps<ContextMenuElement, 'items' | 'disabled'>;

/**
 * An entry of the breadcrumb; its label is a text, or anything Vue renders (a name that is loaded).
 */
type BreadcrumbItem = {
  label: VueContent;
  /** Where it leads; left out: only text. The last entry, the current page, is always text. */
  href?: string;
  /** Before the label; left out: none. */
  icon?: IconContent;
};

/** The props of the breadcrumb. */
type BreadcrumbProps = ElementProps<BreadcrumbElement, 'label' | 'compact'> & {
  /** The entries as data, the last the current page; none: the `BreadcrumbItem`s in the content. */
  items?: readonly BreadcrumbItem[] | undefined;
  /** The app's router navigates to `href`; without a listener the browser opens the page. */
  onNavigate?: ((href: string) => void) | undefined;
};

/**
 * The props of the link; its content is the link's text, without an `href` the app's own link (an
 * `<a>`, a router's link component).
 */
type LinkProps = ElementProps<LinkElement, 'href' | 'target' | 'rel'> & {
  /** The app's router navigates to `href`; without a listener the browser follows the link. */
  onNavigate?: ((href: string) => void) | undefined;
};

/** The props of the pagination. */
type PaginationProps =
  & ElementProps<PaginationElement, 'total' | 'pageSizeOptions' | 'showRange' | 'appearance' | 'loading' | 'label'>
  & {
    /** The page shown, from 1 on (`v-model:page`); left out, the element keeps the user's. */
    page?: number | undefined;
    'onUpdate:page'?: ((page: number) => void) | undefined;
    /** A page's items (`v-model:page-size`); left out, the element keeps the user's choice. */
    pageSize?: number | undefined;
    'onUpdate:pageSize'?: ((pageSize: number) => void) | undefined;
  };

/**
 * The props of the popover; its content is the trigger: one element, e.g. a `Button`. Its slot
 * `content`: what the popover shows.
 */
type PopoverProps = ElementProps<PopoverElement, 'label'> & {
  /** Whether it is shown (`v-model:open`); left out, the element keeps what the user did. */
  open?: boolean | undefined;
  'onUpdate:open'?: ((open: boolean) => void) | undefined;
};

/** The props of `Dialog`; its content is the body, its slots `icon`, `actions` and `footer`. */
type DialogProps =
  & ElementProps<
    DialogElement,
    'heading' | 'subheading' | 'surface' | 'width' | 'maximizable' | 'maximized'
  >
  & {
    /** What closes it, by the name it has in markup (`closedBy`). */
    closedby?: DialogClosedBy | undefined;
    /** Whether it is shown (`v-model:open`); left out, the element keeps what the user did. */
    open?: boolean | undefined;
    'onUpdate:open'?: ((open: boolean) => void) | undefined;
    /**
     * The user asks to close it (Escape, the close button, a click on the backdrop); canceled
     * (`preventDefault()`), it stays open.
     */
    onCancel?: ((event: Event) => void) | undefined;
  };

/** The props of the quick search. */
type QuickSearchProps =
  & ElementProps<
    QuickSearchElement,
    'items' | 'load' | 'recent' | 'shortcut' | 'placeholder' | 'label' | 'anchor' | 'appearance'
  >
  & {
    /** Whether it is shown (`v-model:open`); left out, the element keeps what the user did. */
    open?: boolean | undefined;
    'onUpdate:open'?: ((open: boolean) => void) | undefined;
    /**
     * The user chose an entry without an `onSelect` of its own: the app's router navigates; without
     * a listener the element opens the entry's `href`.
     */
    onSelect?: ((id: string, href: string | undefined) => void) | undefined;
  };

/**
 * The props of the card button. Its slots: `icon` before the texts, `end` at the end of the
 * heading's line.
 */
type CardButtonProps = ElementProps<CardButtonElement, 'heading' | 'description' | 'href' | 'disabled'> & {
  /** The app's router navigates to `href`; without a listener the page is opened by script. */
  onNavigate?: ((href: string) => void) | undefined;
};

/** The props of the timeline; its content are its `TimelineItem`s. */
type TimelineProps = ElementProps<TimelineElement, 'label'>;

/** The props of a timeline's entry. */
type TimelineItemProps = ElementProps<TimelineItemElement, 'heading' | 'time' | 'tone'>;

/** The props of the tooltip; its content is the trigger: one element, e.g. a `Button`. */
type TooltipProps = ElementProps<TooltipElement, 'text'>;

/**
 * The props of the form layout; its content are the fields, and anything else, which spans both
 * columns.
 */
type FormLayoutProps = ElementProps<FormLayoutElement, 'labels'>;

/** The props of the form actions; their content are the buttons. */
type FormActionsProps = ElementProps<FormActionsElement, never>;

/** The props of the form section. Its slot `actions`: at the end of its header. */
type FormSectionProps = ElementProps<FormSectionElement, 'heading'>;

/**
 * The props of the card; its content is the card's. Its slots: `actions` at the end of the header,
 * `footer` below the content.
 */
type CardProps = ElementProps<CardElement, 'heading'>;

/** The props of the description list; its content are its `DescriptionListItem`s. */
type DescriptionListProps = ElementProps<DescriptionListElement, never>;

/** The props of an entry of a description list; its content is the value. */
type DescriptionListItemProps = ElementProps<DescriptionListItemElement, 'label'>;

/** The props of `Tabs`; its content are the `Tab`s and the `TabPanel`s. */
type TabsProps = ElementProps<TabsElement, 'orientation' | 'tabAlign' | 'label'> & {
  /**
   * The selected tab's value (`v-model`); left out, the element keeps the user's choice (at first
   * the first tab).
   */
  modelValue?: string | undefined;
  'onUpdate:modelValue'?: ((value: string) => void) | undefined;
};

/** The props of `DatePicker`. */
type DatePickerProps =
  & ElementProps<
    DatePickerElement,
    | 'selectionMode'
    | 'minDate'
    | 'maxDate'
    | 'maxSheetCount'
    | 'calendar'
    | 'calendarSize'
    | 'accentuateHeader'
    | 'showWeekNumbers'
    | 'highlightCurrent'
    | 'highlightWeekends'
    | 'disableWeekends'
    | 'enableCenturyView'
    | 'minuteStep'
  >
  & {
    /** The picker's text (`v-model`); left out, the picker keeps the user's value. */
    modelValue?: string | undefined;
    'onUpdate:modelValue'?: ((value: string) => void) | undefined;
  };

/** The props of `Tab`; its content is its label. */
type TabProps = ElementProps<TabElement, 'disabled'> & {
  /** The value that pairs it with its `TabPanel`. */
  value: string;
};

/** The props of `TabPanel`. */
type TabPanelProps = ElementProps<TabPanelElement, never> & {
  /** The value of its `Tab`. */
  value: string;
};

/**
 * The props of the status view. Its slots: `icon` and `logo` in place of its own, `footer` below a
 * line, `hint` a small note at the end; its content: the app's extras, below the message.
 */
type StatusViewProps =
  & ElementProps<
    StatusViewElement,
    'layout' | 'kind' | 'headline' | 'subheadline' | 'heading' | 'message' | 'actionLabel'
  >
  & {
    /** Its button was clicked. */
    onAction?: (() => void) | undefined;
  };

/** The props of the login; its content is the app's form. Its slots: `logo`, `footer`, `hint`. */
type LoginProps = ElementProps<
  LoginElement,
  'headline' | 'subheadline' | 'heading' | 'submitLabel' | 'submitting' | 'error' | 'providers' | 'signInWith'
>;

/** The event of a navigation. */
type NavigateEvent = {
  /**
   * The user chose an item (the brand: the id `''`), for the app's router. With a listener the
   * browser does not open the page itself.
   */
  onNavigate?: ((id: string, href: string) => void) | undefined;
};

/** The props of the nav tree. Its slots: `top` above the list, `bottom` below it. */
type NavTreeProps =
  & ElementProps<
    NavTreeElement,
    | 'items'
    | 'folders'
    | 'headline'
    | 'headlineIcon'
    | 'active'
    | 'marked'
    | 'collapsedFolders'
    | 'groupDisplay'
    | 'density'
    | 'selectionAppearance'
  >
  & NavigateEvent;

type BarProp =
  | 'headline'
  | 'subheadline'
  | 'startHref'
  | 'items'
  | 'folders'
  | 'groups'
  | 'active'
  | 'actions'
  | 'user'
  | 'userMenu';

/**
 * The props of the top bar. Its slots: `logo` in place of its own, `end` before the actions and the
 * user, `user-menu-header` on top of the user's menu.
 */
type TopBarProps = ElementProps<TopBarElement, BarProp> & NavigateEvent;

/**
 * The props of the cockpit; its content is the app's. Its slots: `logo`, `end`,
 * `user-menu-header` (on top of the user's menu), `start-page` (the app's own start page).
 */
type CockpitProps =
  & ElementProps<
    CockpitElement,
    BarProp | 'nav' | 'startPage' | 'startLabel' | 'startIcon' | 'open' | 'pages'
  >
  & NavigateEvent
  & {
    /** The user closed a task: the app removes its id from `open`. */
    onClose?: ((id: string) => void) | undefined;
  };

/**
 * A crumb of the app frame's breadcrumb; its label is a text, or anything Vue renders (a name that
 * is loaded).
 */
type AppFrameCrumb = {
  label: VueContent;
  href?: string;
};

/**
 * The props of the app frame; its content is the app's. Its slots: `icon` before the title, `end` a
 * user menu.
 */
type AppFrameProps =
  & ElementProps<
    AppFrameElement,
    | 'heading'
    | 'subheading'
    | 'nav'
    | 'active'
    | 'homeHref'
    | 'hideBreadcrumb'
    | 'modules'
    | 'switcher'
    | 'activeSwitcherItem'
    | 'user'
    | 'userMenu'
    | 'back'
    | 'forward'
    | 'closable'
  >
  & {
    /** The breadcrumb after "Home"; the last one is the current page. */
    crumbs?: readonly AppFrameCrumb[] | undefined;
    /** The app's router navigates to `href`; without it the browser opens the page. */
    onNavigate?: ((href: string) => void) | undefined;
    /** The app's router goes back; without it the browser's history does. */
    onBack?: (() => void) | undefined;
    /** The app's router goes forward; without it the browser's history does. */
    onForward?: (() => void) | undefined;
    /** The user clicked the close button of `closable`. */
    onClose?: (() => void) | undefined;
    /**
     * The column of `nav="tree"` as a rail (`v-model:collapsed`); left out, the user's choice
     * stays.
     */
    collapsed?: boolean | undefined;
    'onUpdate:collapsed'?: ((collapsed: boolean) => void) | undefined;
    /**
     * The width of the open column (`v-model:sidebar-width`); left out, the user's stays.
     */
    sidebarWidth?: string | undefined;
    'onUpdate:sidebarWidth'?: ((sidebarWidth: string) => void) | undefined;
  };

/**
 * The props of the page header. Its slots: `badges` after the title, `actions` at the end of the
 * line.
 */
type PageHeaderProps = ElementProps<PageHeaderElement, 'heading' | 'subheading'>;

/**
 * The props of the event calendar. Its slots: `details`, the selected event's details in place of
 * the built-in ones; `details-actions`, buttons below them; `actions`, buttons at the toolbar's
 * end.
 */
type EventCalendarProps =
  & ElementProps<
    EventCalendarElement,
    | 'load'
    | 'eventMenu'
    | 'views'
    | 'editable'
    | 'creatable'
    | 'dayStart'
    | 'dayEnd'
    | 'minuteStep'
    | 'hideWeekends'
    | 'showWeekNumbers'
    | 'timeZone'
    | 'label'
  >
  & {
    /** The events, also those the user moves (`v-model:events`). */
    events?: readonly CalendarEvent[] | undefined;
    'onUpdate:events'?: ((events: CalendarEvent[]) => void) | undefined;
    /** What is shown (`v-model:view`); left out, the element keeps the user's choice. */
    view?: EventCalendarView | undefined;
    'onUpdate:view'?: ((view: EventCalendarView) => void) | undefined;
    /** A day of what is shown (`v-model:date`); left out, the element keeps where the user went. */
    date?: string | undefined;
    'onUpdate:date'?: ((date: string) => void) | undefined;
    /**
     * The id of the event whose details show (`v-model:selected`); left out, the element keeps the
     * user's choice.
     */
    selected?: string | undefined;
    'onUpdate:selected'?: ((id: string) => void) | undefined;
    /** The user chose an event; canceled (`preventDefault()`), no details show. */
    onSelect?: ((event: CustomEvent<CalendarSelectDetail>) => void) | undefined;
    /** The user chose a free time for a new event (`creatable`). */
    onCreate?: ((time: CalendarCreateDetail) => void) | undefined;
  };

/** The props of the split panel; its slots `start` and `end` are the panes' content. */
type SplitPanelProps =
  & ElementProps<
    SplitPanelElement,
    'primary' | 'min' | 'max' | 'orientation' | 'disabled' | 'singleBelow' | 'shown' | 'label'
  >
  & {
    /**
     * The primary pane's size, a CSS length (`v-model:position`); left out, the element keeps where
     * the user put the divider.
     */
    position?: string | undefined;
    'onUpdate:position'?: ((position: string) => void) | undefined;
    /** The user is done moving the divider. */
    onChange?: ((position: string) => void) | undefined;
    /** One pane shows from now on (`true`), or both again. */
    onToggle?: ((single: boolean) => void) | undefined;
  };

/** The props of the list with its detail. */
type ListDetailProps = ElementProps<ListDetailElement, 'items' | 'groups' | 'label' | 'resizable'> & {
  /** The chosen entry's id (`v-model:selected`); left out, the element keeps the user's choice. */
  selected?: string | undefined;
  'onUpdate:selected'?: ((id: string) => void) | undefined;
  /**
   * The list's width (`v-model:list-width`), which the user changes while `resizable`; left out,
   * `20em` and then what the user chose.
   */
  listWidth?: string | undefined;
  'onUpdate:listWidth'?: ((listWidth: string) => void) | undefined;
};

/** The props of the tree view. */
type TreeViewProps = ElementProps<TreeViewElement, 'nodes' | 'label'> & {
  /** The selected node's id (`v-model:selected`); left out, the element keeps the user's choice. */
  selected?: string | undefined;
  'onUpdate:selected'?: ((id: string) => void) | undefined;
  /**
   * The ids of the expanded nodes (`v-model:expanded`); left out, the element keeps what the user
   * expanded.
   */
  expanded?: readonly string[] | undefined;
  'onUpdate:expanded'?: ((ids: string[]) => void) | undefined;
};
