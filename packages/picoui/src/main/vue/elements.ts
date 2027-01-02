import type { Prop } from 'vue';

import type { CalendarChangeDetail, CalendarCreateDetail, PaginationChangeDetail } from '../index.js';
import {
  AlertElement,
  AppFrameElement,
  AvatarElement,
  BadgeElement,
  BreadcrumbElement,
  BreadcrumbItemElement,
  ButtonElement,
  CardButtonElement,
  CardElement,
  CenterElement,
  ClusterElement,
  CockpitElement,
  ColumnElement,
  ColumnsElement,
  ContextMenuElement,
  DatePickerElement,
  DescriptionListElement,
  DescriptionListItemElement,
  DialogElement,
  EventCalendarElement,
  FieldOptionElement,
  FlankElement,
  FormActionsElement,
  FormLayoutElement,
  FormSectionElement,
  GridElement,
  HeadingElement,
  LinkElement,
  ListDetailElement,
  LoginElement,
  MenuButtonElement,
  MeterElement,
  NavTreeElement,
  PageHeaderElement,
  PaginationElement,
  PopoverElement,
  QuickSearchElement,
  SparklineElement,
  SplitPanelElement,
  StackElement,
  StatusViewElement,
  TabElement,
  TabPanelElement,
  TabsElement,
  TextElement,
  TimelineElement,
  TimelineItemElement,
  TooltipElement,
  TopBarElement,
  TreeViewElement,
} from '../index.js';
import type {
  AlertProps,
  AppFrameCrumb,
  AppFrameProps,
  AvatarProps,
  BadgeProps,
  BreadcrumbItem,
  BreadcrumbItemProps,
  BreadcrumbProps,
  ButtonProps,
  CardButtonProps,
  CardProps,
  CenterProps,
  ClusterProps,
  CockpitProps,
  ColumnProps,
  ColumnsProps,
  ContextMenuProps,
  DatePickerProps,
  DescriptionListItemProps,
  DescriptionListProps,
  DialogProps,
  EventCalendarProps,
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
  OptionProps,
  PageHeaderProps,
  PaginationProps,
  PopoverProps,
  QuickSearchProps,
  SparklineProps,
  SplitPanelProps,
  StackProps,
  StatusViewProps,
  TabPanelProps,
  TabProps,
  TabsProps,
  TextProps,
  TimelineItemProps,
  TimelineProps,
  TooltipProps,
  TopBarProps,
  TreeViewProps,
  UiComponent,
} from './api/index.js';
import { createComponent } from './create-component.js';

export {
  Alert,
  AppFrame,
  Avatar,
  Badge,
  Breadcrumb,
  BreadcrumbItem,
  Button,
  Card,
  CardButton,
  Center,
  Cluster,
  Cockpit,
  Column,
  Columns,
  ContextMenu,
  DatePicker,
  DescriptionList,
  DescriptionListItem,
  Dialog,
  EventCalendar,
  Flank,
  FormActions,
  FormLayout,
  FormSection,
  Grid,
  Heading,
  Link,
  ListDetail,
  Login,
  MenuButton,
  Meter,
  NavTree,
  Option,
  PageHeader,
  Pagination,
  Popover,
  QuickSearch,
  Sparkline,
  SplitPanel,
  Stack,
  StatusView,
  Tab,
  TabPanel,
  Tabs,
  Text,
  Timeline,
  TimelineItem,
  Tooltip,
  TopBar,
  TreeView,
};

// The app's router navigates in place of the browser.
const navigateEvent = { values: (_element: HTMLElement, event: Event) => detailOf(event, 'id', 'href'), cancel: true };

/** The Vue component of the alert (`AlertElement`): a message in the color and with the icon of its tone. */
const Alert: UiComponent<AlertProps, 'actions' | 'default'> = createComponent('alert', AlertElement, {
  rowSlots: ['actions'],
  events: { close: { values: () => [] } },
});

/**
 * The Vue component of the avatar (`AvatarElement`): who or what something is about, as a small picture: a photo,
 * else an icon (its default slot), else the name's initials.
 */
const Avatar: UiComponent<AvatarProps, 'default'> = createComponent('avatar', AvatarElement);

/** The Vue component of the badge (`BadgeElement`): a short text in a pill, e.g. a status. */
const Badge: UiComponent<BadgeProps, 'default'> = createComponent('badge', BadgeElement);

/** The Vue component of the breadcrumb (`BreadcrumbElement`): the way to the current page. */
const Breadcrumb: UiComponent<BreadcrumbProps, 'default'> = createComponent('breadcrumb', BreadcrumbElement, {
  events: { navigate: { values: (_element, event) => detailOf(event, 'href'), cancel: true } },
  // An entry's text is the element's own; anything else is in the entry's slot.
  toElement: {
    items: (items) =>
      (items as readonly BreadcrumbItem[]).map((item) => ({ ...item, label: isText(item) ? item.label : '' })),
  },
  contents: ({ items = [] }) =>
    Object.fromEntries(
      (items as readonly BreadcrumbItem[]).flatMap((item, index) =>
        isText(item) ? [] : [[`item-${index}`, item.label]]
      ),
    ),
});

/**
 * An entry of a `Breadcrumb` (`BreadcrumbItemElement`), in place of its `items`: its content the
 * label, text only.
 */
const BreadcrumbItem: UiComponent<BreadcrumbItemProps, 'default'> = createComponent(
  'breadcrumb-item',
  BreadcrumbItemElement,
);

/**
 * An option of a `SelectField` or a `ComboField` (`FieldOptionElement`), in place of the field's
 * `options`: its content the label, text only; `value` what the form gets (left out: the label).
 */
const Option: UiComponent<OptionProps, 'default'> = createComponent('option', FieldOptionElement);

/** The Vue component of the heading (`HeadingElement`): a heading of the page's outline. */
const Heading: UiComponent<HeadingProps, 'default'> = createComponent('heading', HeadingElement);

/** The Vue component of the stack (`StackElement`): its children one below the other. */
const Stack: UiComponent<StackProps, 'default'> = createComponent('stack', StackElement);

/** The Vue component of the cluster (`ClusterElement`): its children side by side in a row that wraps. */
const Cluster: UiComponent<ClusterProps, 'default'> = createComponent('cluster', ClusterElement);

/** The Vue component of the flank (`FlankElement`): two children side by side, one keeping its own width. */
const Flank: UiComponent<FlankProps, 'default'> = createComponent('flank', FlankElement);

/** The Vue component of the grid (`GridElement`): its children in columns of equal width, as many as fit. */
const Grid: UiComponent<GridProps, 'default'> = createComponent('grid', GridElement);

/** The Vue component of the columns (`ColumnsElement`): a grid of a fixed number of columns, its `Column`s. */
const Columns: UiComponent<ColumnsProps, 'default'> = createComponent('columns', ColumnsElement);

/** A child of `Columns` (`ColumnElement`): how many of its columns it spans, and from which one on. */
const Column: UiComponent<ColumnProps, 'default'> = createComponent('column', ColumnElement);

/** The Vue component of the center (`CenterElement`): its content in a centered column of at most `maxWidth`. */
const Center: UiComponent<CenterProps, 'default'> = createComponent('center', CenterElement);

/** The Vue component of the text (`TextElement`): a text, e.g. a paragraph. */
const Text: UiComponent<TextProps, 'default'> = createComponent('text', TextElement);

/** The Vue component of the button (`ButtonElement`). */
const Button: UiComponent<ButtonProps, 'default'> = createComponent('button', ButtonElement);

/** The Vue component of the menu button (`MenuButtonElement`). */
const MenuButton: UiComponent<MenuButtonProps, 'default'> = createComponent('menu-button', MenuButtonElement);

/** The Vue component of the meter (`MeterElement`): a bar that shows how much of something is used or reached. */
const Meter: UiComponent<MeterProps> = createComponent('meter', MeterElement);

/** The Vue component of the sparkline (`SparklineElement`): a small line chart without axes. */
const Sparkline: UiComponent<SparklineProps> = createComponent('sparkline', SparklineElement);

/** The Vue component of the context menu (`ContextMenuElement`) of its content. */
const ContextMenu: UiComponent<ContextMenuProps, 'default'> = createComponent('context-menu', ContextMenuElement);

/**
 * The Vue component of the form layout (`FormLayoutElement`): its content one below the other, with `labels="aside"`
 * the fields' labels beside them.
 */
const FormLayout: UiComponent<FormLayoutProps, 'default'> = createComponent('form-layout', FormLayoutElement);

/** The Vue component of the form actions (`FormActionsElement`): a form's buttons side by side. */
const FormActions: UiComponent<FormActionsProps, 'default'> = createComponent('form-actions', FormActionsElement);

/** The Vue component of the form section (`FormSectionElement`): a heading with its actions, above its fields. */
const FormSection: UiComponent<FormSectionProps, 'actions' | 'default'> = createComponent(
  'form-section',
  FormSectionElement,
  { rowSlots: ['actions'] },
);

/** The Vue component of the card (`CardElement`): a surface with a frame, a heading, actions and a footer. */
const Card: UiComponent<CardProps, 'actions' | 'footer' | 'default'> = createComponent('card', CardElement, {
  slots: ['footer'],
  rowSlots: ['actions'],
});

/** The Vue component of the description list (`DescriptionListElement`): its `DescriptionListItem`s. */
const DescriptionList: UiComponent<DescriptionListProps, 'default'> = createComponent(
  'description-list',
  DescriptionListElement,
);

/** An entry of a `DescriptionList` (`DescriptionListItemElement`): its `label`, its content the value. */
const DescriptionListItem: UiComponent<DescriptionListItemProps, 'default'> = createComponent(
  'description-list-item',
  DescriptionListItemElement,
);

/** The Vue component of the tabs (`TabsElement`): `Tab`s and `TabPanel`s, paired by their `value`. */
const Tabs: UiComponent<TabsProps, 'default'> = createComponent('tabs', TabsElement, {
  models: { modelValue: { property: 'value', type: String, event: 'change' } },
});

/** A tab of `Tabs` (`TabElement`): its content is its label, its `value` names its `TabPanel`. */
const Tab: UiComponent<TabProps, 'default'> = createComponent('tab', TabElement);

/** The content of a tab of `Tabs` (`TabPanelElement`), paired with its `Tab` by `value`. */
const TabPanel: UiComponent<TabPanelProps, 'default'> = createComponent('tab-panel', TabPanelElement);

/** The Vue component of the status view (`StatusViewElement`): why there is nothing (else) to show. */
const StatusView: UiComponent<StatusViewProps, 'icon' | 'logo' | 'footer' | 'hint' | 'default'> = createComponent(
  'status-view',
  StatusViewElement,
  { slots: ['icon', 'logo', 'footer', 'hint'], events: { action: { values: () => [] } } },
);

/** The Vue component of the list with its detail (`ListDetailElement`): entries, the chosen one's content beside them. */
const ListDetail: UiComponent<ListDetailProps, 'default' | 'empty' | 'top'> = createComponent(
  'list-detail',
  ListDetailElement,
  {
    models: {
      // The event comes before the element has the new one.
      selected: { property: 'selected', type: String, event: 'select', read: (_, event) => detailOf(event, 'id')[0] },
      listWidth: { property: 'listWidth', type: String, event: 'resize' },
    },
    slots: ['top', 'empty'],
  },
);

/** The Vue component of the split panel (`SplitPanelElement`): two panes with a divider the user drags. */
const SplitPanel: UiComponent<SplitPanelProps, 'start' | 'end'> = createComponent('split-panel', SplitPanelElement, {
  models: { position: { property: 'position', type: String, event: 'input' } },
  events: {
    change: { values: (element) => [element.position] },
    toggle: { values: (element) => [element.single] },
  },
  // Without a box of their own: the app's content is its pane's own child, which may fill the pane.
  rowSlots: ['start', 'end'],
});

/** The Vue component of the login (`LoginElement`): the login screen around the app's form. */
const Login: UiComponent<LoginProps, 'logo' | 'footer' | 'hint' | 'default'> = createComponent('login', LoginElement, {
  slots: ['logo', 'footer', 'hint'],
});

/** The Vue component of the nav tree (`NavTreeElement`): the navigation tree of a sidebar. */
const NavTree: UiComponent<NavTreeProps, 'top' | 'bottom'> = createComponent('nav-tree', NavTreeElement, {
  // Any type: a text, or a node of Vue's.
  more: { headlineIcon: null as unknown as Prop<unknown> },
  slots: ['top', 'bottom'],
  events: { navigate: navigateEvent },
});

/** The Vue component of the top bar (`TopBarElement`): the brand, the navigation, the actions and the user. */
const TopBar: UiComponent<TopBarProps, 'logo' | 'end' | 'user-menu-header'> = createComponent(
  'top-bar',
  TopBarElement,
  {
    slots: ['logo'],
    rowSlots: ['end', 'user-menu-header'],
    events: { navigate: navigateEvent },
  },
);

/**
 * The Vue component of the cockpit (`CockpitElement`): the frame of an app, its navigation, a start page and a
 * taskbar around its content.
 */
const Cockpit: UiComponent<CockpitProps, 'logo' | 'end' | 'user-menu-header' | 'start-page' | 'default'> =
  createComponent(
    'cockpit',
    CockpitElement,
    {
      // Any type: a text, or a node of Vue's.
      more: { startIcon: null as unknown as Prop<unknown> },
      slots: ['logo'],
      rowSlots: ['end', 'user-menu-header', 'start-page'],
      events: { navigate: navigateEvent, close: { values: (_element, event) => detailOf(event, 'id') } },
    },
  );

/** The Vue component of the app frame (`AppFrameElement`): the app's header and its content. */
const AppFrame: UiComponent<AppFrameProps, 'icon' | 'end' | 'default'> = createComponent(
  'app-frame',
  AppFrameElement,
  {
    slots: ['icon'],
    rowSlots: ['end'],
    models: {
      collapsed: { property: 'collapsed', type: Boolean, event: 'toggle' },
      sidebarWidth: { property: 'sidebarWidth', type: String, event: 'resize' },
    },
    events: {
      navigate: { values: (_element, event) => detailOf(event, 'href'), cancel: true },
      back: { values: () => [], cancel: true },
      forward: { values: () => [], cancel: true },
      close: { values: () => [] },
    },
    // A crumb's text is the element's own; anything else is in the crumb's slot.
    toElement: {
      crumbs: (crumbs) =>
        (crumbs as readonly AppFrameCrumb[]).map((crumb) => ({ ...crumb, label: isText(crumb) ? crumb.label : '' })),
    },
    contents: ({ crumbs = [] }) =>
      Object.fromEntries(
        (crumbs as readonly AppFrameCrumb[]).flatMap((crumb, index) =>
          isText(crumb) ? [] : [[`crumb-${index}`, crumb.label]]
        ),
      ),
  },
);

/** The Vue component of the page header (`PageHeaderElement`): a page's title, its badges and its actions. */
const PageHeader: UiComponent<PageHeaderProps, 'badges' | 'actions'> = createComponent(
  'page-header',
  PageHeaderElement,
  { rowSlots: ['badges', 'actions'] },
);

/** The Vue component of the date picker (`DatePickerElement`): the calendar of the date field, always shown. */
const DatePicker: UiComponent<DatePickerProps> = createComponent('date-picker', DatePickerElement, {
  models: { modelValue: { property: 'value', type: String, event: 'change' } },
});

/** The Vue component of the link (`LinkElement`): a link of its own, or the look of the link in its content. */
const Link: UiComponent<LinkProps, 'default'> = createComponent('link', LinkElement, {
  events: { navigate: { values: (_element, event) => detailOf(event, 'href'), cancel: true } },
});

// What the user chose in a pagination, for one of its models. A model that is given is the app's: the element's own
// change is canceled, and it shows what the app gives next (an app that loads the page first gives it later, and the
// element marks it meanwhile). One that is not given, the element takes itself.
function chosenOf(key: keyof PaginationChangeDetail) {
  return (element: HTMLElement, event: Event, props: Readonly<Record<string, unknown>>): number => {
    const { detail } = event as CustomEvent<PaginationChangeDetail>;

    if (props['page'] !== undefined || props['pageSize'] !== undefined) {
      event.preventDefault();

      if (props[key] === undefined) {
        Reflect.set(element, key, detail[key]);
      }
    }

    return detail[key];
  };
}

/**
 * The Vue component of the pagination (`PaginationElement`): the pages of a list, with `v-model:page` and
 * `v-model:page-size`.
 */
const Pagination: UiComponent<PaginationProps> = createComponent('pagination', PaginationElement, {
  models: {
    page: { property: 'page', type: Number, event: 'change', read: chosenOf('page') },
    pageSize: { property: 'pageSize', type: Number, event: 'change', read: chosenOf('pageSize') },
  },
});

/** The Vue component of the popover (`PopoverElement`): its slot `content` on a surface at its content, the trigger. */
const Popover: UiComponent<PopoverProps, 'content' | 'default'> = createComponent('popover', PopoverElement, {
  models: { open: { property: 'open', type: Boolean, event: 'toggle' } },
  slots: ['content'],
});

/**
 * The Vue component of the dialog (`DialogElement`): a modal dialog of the app's own content, opened by
 * `v-model:open`; `@cancel` is the user's request to close it.
 */
const Dialog: UiComponent<DialogProps, 'icon' | 'actions' | 'footer' | 'default'> = createComponent(
  'dialog',
  DialogElement,
  {
    models: { open: { property: 'open', type: Boolean, event: 'toggle' } },
    slots: ['icon'],
    rowSlots: ['actions', 'footer'],
  },
);

/**
 * The Vue component of the quick search (`QuickSearchElement`): a dialog with a field and the entries that fit the
 * typed text, opened by a key or by `v-model:open`.
 */
const QuickSearch: UiComponent<QuickSearchProps, never> = createComponent('quick-search', QuickSearchElement, {
  models: { open: { property: 'open', type: Boolean, event: 'toggle' } },
  events: { select: { values: (_element, event) => detailOf(event, 'id', 'href'), cancel: true } },
});

/**
 * The Vue component of the card button (`CardButtonElement`): a card that is one button, with an icon, a title
 * and a description.
 */
const CardButton: UiComponent<CardButtonProps, 'icon' | 'end'> = createComponent('card-button', CardButtonElement, {
  events: { navigate: { values: (_element, event) => detailOf(event, 'href'), cancel: true } },
  slots: ['icon'],
  rowSlots: ['end'],
});

/** The Vue component of the timeline (`TimelineElement`): its `TimelineItem`s. */
const Timeline: UiComponent<TimelineProps, 'default'> = createComponent('timeline', TimelineElement);

/** An entry of a `Timeline` (`TimelineItemElement`): its heading, its time, its marker, its content. */
const TimelineItem: UiComponent<TimelineItemProps, 'default' | 'icon'> = createComponent(
  'timeline-item',
  TimelineItemElement,
  { slots: ['icon'] },
);

/** The Vue component of the tooltip (`TooltipElement`) of its content, the trigger. */
const Tooltip: UiComponent<TooltipProps, 'default'> = createComponent('tooltip', TooltipElement);

/** The Vue component of the tree view (`TreeViewElement`): a tree of nodes of any depth, one of them selected. */
const TreeView: UiComponent<TreeViewProps> = createComponent('tree-view', TreeViewElement, {
  models: {
    // The event comes before the element has the new one.
    selected: { property: 'selected', type: String, event: 'select', read: (_, event) => detailOf(event, 'id')[0] },
    // After the selected node, whose path is expanded with it: so they are exactly the given ones.
    expanded: {
      property: 'expanded',
      type: Array,
      event: 'toggle',
      read: (element) => [...(element as TreeViewElement).expanded],
    },
  },
});

/**
 * The Vue component of the event calendar (`EventCalendarElement`): a month, a week, a day or a list of events, which
 * the user may choose, move and resize.
 */
const EventCalendar: UiComponent<EventCalendarProps, 'actions' | 'details' | 'details-actions'> = createComponent(
  'event-calendar',
  EventCalendarElement,
  {
    models: {
      // The event comes before the element has the moved one.
      events: {
        property: 'events',
        type: Array,
        event: 'change',
        read: (element, event) => {
          const { event: changed, previous } = (event as CustomEvent<CalendarChangeDetail>).detail;

          return (element as EventCalendarElement).events.map((each) => (each === previous ? changed : each));
        },
      },
      view: { property: 'view', type: String, event: 'viewchange' },
      date: { property: 'date', type: String, event: 'viewchange' },
      selected: { property: 'selected', type: String, event: 'toggle' },
    },
    events: { create: { values: (_element, event) => [(event as CustomEvent<CalendarCreateDetail>).detail] } },
    slots: ['details'],
    rowSlots: ['actions', 'details-actions'],
  },
);

function detailOf(event: Event, ...keys: readonly string[]): readonly unknown[] {
  const { detail } = event as CustomEvent<Readonly<Record<string, unknown>>>;

  return keys.map((key) => detail[key]);
}

const isText = ({ label }: AppFrameCrumb) => typeof label === 'string';
