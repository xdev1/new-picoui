import { afterEach, describe, expect, it, vi } from 'vitest';
import { h, nextTick, ref } from 'vue';

import type {
  AppFrameElement,
  AvatarElement,
  BreadcrumbElement,
  CardButtonElement,
  CockpitElement,
  ColumnElement,
  ColumnsElement,
  DatePickerElement,
  DialogElement,
  EventCalendarElement,
  FormActionsElement,
  GridElement,
  HeadingElement,
  LinkElement,
  ListDetailElement,
  MenuButtonElement,
  MeterElement,
  NavTreeElement,
  PageHeaderElement,
  PaginationElement,
  PopoverElement,
  QuickSearchElement,
  SparklineElement,
  SplitPanelElement,
  StatusViewElement,
  TabsElement,
  TextElement,
  TimelineElement,
  TimelineItemElement,
  TooltipElement,
  TreeViewElement,
} from '../../main/index.js';
import {
  Alert,
  AppFrame,
  Avatar,
  Badge,
  Breadcrumb,
  BreadcrumbItem,
  Button,
  Card,
  CardButton,
  Checkbox,
  Cockpit,
  Column,
  Columns,
  DatePicker,
  DescriptionList,
  DescriptionListItem,
  Dialog,
  EventCalendar,
  FormActions,
  Grid,
  Heading,
  Link,
  ListDetail,
  MenuButton,
  Meter,
  NavTree,
  PageHeader,
  Pagination,
  Popover,
  QuickSearch,
  Sparkline,
  SplitPanel,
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
} from '../../main/vue/index.js';
import { mount } from './helpers.js';

afterEach(() => {
  vi.restoreAllMocks();
});

const navigate = (detail: object) => new CustomEvent('navigate', { detail, bubbles: true, cancelable: true });

describe('the Vue components of the elements', () => {
  it('place the named slots, a row without a box of its own', () => {
    const warn = vi.spyOn(console, 'warn');
    const header = mount<PageHeaderElement>(() =>
      h(PageHeader, { heading: 'Board' }, {
        badges: () => [h(Badge, { tone: 'success' }, { default: () => 'Active' })],
        actions: () => [h(Button, null, { default: () => 'Edit' }), h(Button, null, { default: () => 'Delete' })],
      })
    );
    const [badges, actions] = [...header.children] as HTMLElement[];

    expect(header.heading).toBe('Board');
    expect([badges!.slot, badges!.textContent, badges!.style.display]).toEqual(['badges', 'Active', 'contents']);
    expect([actions!.slot, actions!.childElementCount]).toEqual(['actions', 2]);
    expect(warn).not.toHaveBeenCalled();
  });

  it('hold a form\'s buttons', () => {
    const actions = mount<FormActionsElement>(() =>
      h(FormActions, null, { default: () => h(Button, { type: 'button' }, { default: () => 'Save' }) })
    );

    expect(actions.localName).toMatch(/^internal-form-actions-\d+$/);
    expect(actions.textContent).toBe('Save');
  });

  it('bind the chosen entry of a list with its detail', async () => {
    const selected = ref('');

    const list = mount<ListDetailElement>(() =>
      h(ListDetail, {
        items: [{ id: 'a', label: 'Anna' }],
        selected: selected.value,
        'onUpdate:selected': (id) => (selected.value = id),
      }, { top: () => 'Search', default: () => 'Content' })
    );

    list.shadowRoot!.querySelector<HTMLElement>('[data-id="a"]')!.click();

    expect(selected.value).toBe('a');
    expect(list.querySelector('[slot="top"]')!.textContent).toBe('Search');
  });

  it('bind the width of the list of a list with its detail', () => {
    const width = ref('18em');

    const list = mount<ListDetailElement>(() =>
      h(ListDetail, {
        items: [{ id: 'a', label: 'Anna' }],
        resizable: true,
        listWidth: width.value,
        'onUpdate:listWidth': (value: string) => (width.value = value),
      })
    );

    expect([list.resizable, list.listWidth]).toEqual([true, '18em']);

    list.listWidth = '25em';
    list.dispatchEvent(new Event('resize'));

    expect(width.value).toBe('25em');
  });

  it('set the avatar\'s properties, with its content in its default slot', () => {
    const avatar = mount<AvatarElement>(() =>
      h(Avatar, { name: 'Priya Nair', src: '/priya.jpg', size: 'large', shape: 'square' }, { default: () => '#' })
    );

    expect([avatar.name, avatar.src, avatar.size, avatar.shape]).toEqual([
      'Priya Nair',
      '/priya.jpg',
      'large',
      'square',
    ]);
    expect(avatar.textContent).toBe('#');
  });

  it('set the meter\'s properties', () => {
    const meter = mount<MeterElement>(() =>
      h(Meter, {
        label: 'Budget',
        value: 23,
        max: 20,
        valueText: '23 of 20 h',
      })
    );

    expect([meter.label, meter.value, meter.max, meter.valueText]).toEqual(['Budget', 23, 20, '23 of 20 h']);
  });

  it('render a timeline of items, an item\'s icon in its slot', () => {
    const timeline = mount<TimelineElement>(() =>
      h(Timeline, { label: 'History' }, {
        default: () =>
          h(TimelineItem, { heading: 'Paid', time: 'Today', tone: 'success' }, {
            icon: () => h('i', '✓'),
            default: () => 'By card.',
          }),
      })
    );
    const item = timeline.firstElementChild as TimelineItemElement;

    expect(timeline.label).toBe('History');
    expect([item.heading, item.time, item.tone]).toEqual(['Paid', 'Today', 'success']);
    expect(item.querySelector(':scope > [slot="icon"]')!.textContent).toBe('✓');
  });

  it('bind the pagination\'s page and page size', async () => {
    const page = ref(1);
    const pageSize = ref(10);

    const pagination = mount<PaginationElement>(() =>
      h(Pagination, {
        'page': page.value,
        'onUpdate:page': (value: number) => (page.value = value),
        'pageSize': pageSize.value,
        'onUpdate:pageSize': (value: number) => (pageSize.value = value),
        'total': 45,
        'showRange': true,
      })
    );

    expect([pagination.page, pagination.pageSize, pagination.total, pagination.showRange]).toEqual([1, 10, 45, true]);

    [...pagination.shadowRoot!.querySelectorAll<HTMLElement>('.page')][2]!.click();
    await nextTick();

    expect([page.value, pageSize.value, pagination.page]).toEqual([3, 10, 3]);
  });

  it('keep a given page of the pagination until the app changes it', async () => {
    const chosen: number[] = [];

    const pagination = mount<PaginationElement>(() =>
      h(Pagination, { 'page': 1, 'onUpdate:page': (value: number) => chosen.push(value), 'pageSize': 10, 'total': 45 })
    );

    [...pagination.shadowRoot!.querySelectorAll<HTMLElement>('.page')][2]!.click();
    await nextTick();

    expect([chosen, pagination.page]).toEqual([[3], 1]);
  });

  it('set the sparkline\'s properties', () => {
    const sparkline = mount<SparklineElement>(() =>
      h(Sparkline, {
        values: [3, 5, 4],
        appearance: 'filled',
        curve: 'step',
        tone: 'danger',
      })
    );

    expect([sparkline.values, sparkline.appearance, sparkline.curve, sparkline.tone]).toEqual([
      [3, 5, 4],
      'filled',
      'step',
      'danger',
    ]);
  });

  it('keep the content while a named slot comes and goes', async () => {
    const withIcon = ref(false);
    const view = mount<StatusViewElement>(() =>
      h(StatusView, { heading: 'Nothing' }, {
        default: () => [h('input')],
        ...(withIcon.value ? { icon: () => [h('i')] } : {}),
      })
    );
    const input = view.querySelector('input');

    withIcon.value = true;
    await nextTick();
    expect(view.querySelector('[slot="icon"] i')).not.toBeNull();
    expect(view.querySelector('input')).toBe(input);
  });

  it('bind the tabs, not touched by a field in a panel', async () => {
    const selected = ref('b');
    const onUpdate = vi.fn((value: string) => {
      selected.value = value;
    });
    const tabs = mount<TabsElement>(() =>
      h(Tabs, { modelValue: selected.value, 'onUpdate:modelValue': onUpdate }, {
        default: () => [
          h(Tab, { value: 'a' }, { default: () => 'A' }),
          h(Tab, { value: 'b' }, { default: () => 'B' }),
          h(TabPanel, { value: 'a' }, { default: () => 'Panel A' }),
          h(TabPanel, { value: 'b' }, { default: () => h(Checkbox, { label: 'Yes' }) }),
        ],
      })
    );

    expect(tabs.value).toBe('b');
    tabs.querySelector('[label="Yes"]')!.dispatchEvent(new Event('change', { bubbles: true }));
    expect(onUpdate).not.toHaveBeenCalled();

    (tabs.firstElementChild as HTMLElement).click();
    expect(onUpdate).toHaveBeenCalledWith('a');

    selected.value = 'b';
    await nextTick();
    expect(tabs.value).toBe('b');
  });

  it('bind the event calendar\'s events, its view, its date and its selected event', async () => {
    const lunch = { id: 'lunch', title: 'Lunch', start: '2026-12-23T12:00', end: '2026-12-23T13:00' };
    const events = ref([lunch]);
    const change = vi.fn();
    const seen: unknown[] = [];

    const calendar = mount<EventCalendarElement>(() =>
      h(EventCalendar, {
        date: '2026-12-23',
        editable: true,
        events: events.value,
        'onUpdate:events': (value) => {
          events.value = [...value] as typeof events.value;
        },
        'onUpdate:view': (value) => seen.push(value),
        'onUpdate:date': (value) => seen.push(value),
        'onUpdate:selected': (value) => seen.push(value),
        onChange: change,
      }, { 'details-actions': () => h(Button, null, { default: () => 'Edit' }) })
    );
    const find = (selector: string) => calendar.shadowRoot!.querySelector<HTMLElement>(selector)!;

    expect(calendar.querySelector<HTMLElement>('[slot="details-actions"]')!.textContent).toBe('Edit');

    find('[data-id="lunch"]').click();
    find('[data-id="lunch"]').dispatchEvent(
      new KeyboardEvent('keydown', { key: 'ArrowRight', altKey: true, bubbles: true }),
    );
    await nextTick();

    expect(events.value[0]!.start).toBe('2026-12-24T12:00');
    expect(calendar.events[0]!.start).toBe('2026-12-24T12:00');
    expect(change).toHaveBeenCalledOnce();

    find('.steps > :last-child').click();
    expect(seen).toEqual(['lunch', 'month', '2027-01-01']);
  });

  it('give the heading its level and its size, the text its size and its tone, with their content', () => {
    const heading = mount<HeadingElement>(() => h(Heading, { level: 1, size: 3 }, { default: () => 'Board' }));

    expect([heading.level, heading.size, heading.textContent]).toEqual([1, 3, 'Board']);

    const text = mount<TextElement>(() => h(Text, { size: 'large', tone: 'muted' }, { default: () => 'Note' }));

    expect([text.size, text.tone, text.textContent]).toEqual(['large', 'muted', 'Note']);
  });

  it('give the split panel its panes, bind `position`, and tell its own `change` only', async () => {
    const position = ref('15em');
    const onChange = vi.fn();
    const panel = mount<SplitPanelElement>(() =>
      h(
        SplitPanel,
        {
          'min': '10em',
          'position': position.value,
          'onUpdate:position': (value: string) => (position.value = value),
          onChange,
        },
        { start: () => h('input'), end: () => h('main', 'Table') },
      )
    );

    expect([panel.position, panel.min]).toEqual(['15em', '10em']);
    expect([...panel.children].map((child) => child.slot)).toEqual(['start', 'end']);

    panel.position = '20em';
    panel.dispatchEvent(new Event('input'));
    panel.dispatchEvent(new Event('change'));

    expect(position.value).toBe('20em');
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange).toHaveBeenCalledWith('20em');

    // A field's `change` in a pane is not the panel's.
    panel.querySelector('input')!.dispatchEvent(new Event('change', { bubbles: true }));

    expect(onChange).toHaveBeenCalledTimes(1);

    position.value = '30%';
    await nextTick();

    expect(panel.position).toBe('30%');
  });

  it('give the popover its trigger and its content, and bind `open`', async () => {
    const open = ref(false);
    const popover = mount<PopoverElement>(() =>
      h(
        Popover,
        { 'label': 'Filters', 'open': open.value, 'onUpdate:open': (value: boolean) => (open.value = value) },
        {
          default: () => h('button', { type: 'button' }, 'Filters'),
          content: () => h('b', 'Status'),
        },
      )
    );

    expect([popover.label, popover.open]).toEqual(['Filters', false]);
    expect([...popover.children].map((child) => [child.slot, child.textContent])).toEqual([
      ['content', 'Status'],
      ['', 'Filters'],
    ]);

    popover.open = true;
    popover.dispatchEvent(new Event('toggle'));

    expect(open.value).toBe(true);

    open.value = false;
    await nextTick();

    expect(popover.open).toBe(false);
  });

  it('give the dialog its props and slots, bind `open`, and pass `cancel` on', async () => {
    const open = ref(false);
    const onCancel = vi.fn();
    const dialog = mount<DialogElement>(() =>
      h(
        Dialog,
        {
          'heading': 'Settings',
          'surface': 'drawer',
          'closedby': 'any',
          'open': open.value,
          'onUpdate:open': (value: boolean) => (open.value = value),
          onCancel,
        },
        {
          default: () => h('p', 'Text'),
          icon: () => h('b', '!'),
          footer: () => h('button', { type: 'button' }, 'OK'),
        },
      )
    );

    expect([dialog.heading, dialog.surface, dialog.closedBy, dialog.open]).toEqual([
      'Settings',
      'drawer',
      'any',
      false,
    ]);
    expect([...dialog.children].map((child) => [child.slot, child.textContent])).toEqual([
      ['icon', '!'],
      ['footer', 'OK'],
      ['', 'Text'],
    ]);

    open.value = true;
    await nextTick();
    expect(dialog.open).toBe(true);

    dialog.dispatchEvent(new Event('cancel', { cancelable: true }));
    expect(onCancel).toHaveBeenCalledOnce();

    dialog.open = false;
    dialog.dispatchEvent(new Event('toggle'));
    expect(open.value).toBe(false);
  });

  it('give the tooltip its text, around its trigger', () => {
    const tooltip = mount<TooltipElement>(() =>
      h(Tooltip, { text: 'Delete' }, { default: () => h('button', { type: 'button' }, 'X') })
    );

    expect(tooltip.text).toBe('Delete');
    expect(tooltip.firstElementChild!.textContent).toBe('X');
  });

  it('give a layout element its values, with its children', () => {
    const grid = mount<GridElement>(() =>
      h(Grid, { gap: 'small', minColumnWidth: '10em' }, { default: () => [h('div', 'A'), h('div', 'B')] })
    );

    expect([grid.gap, grid.minColumnWidth, grid.childElementCount]).toEqual(['small', '10em', 2]);
  });

  it('give the columns and a column their values', () => {
    const columns = mount<ColumnsElement>(() =>
      h(Columns, { columns: 6 }, { default: () => h(Column, { spanMedium: 3, rowSpan: 2 }, () => 'A') })
    );
    const column = columns.firstElementChild as ColumnElement;

    expect([columns.columns, column.span, column.spanMedium, column.rowSpan, column.textContent]).toEqual([
      6,
      Infinity,
      3,
      2,
      'A',
    ]);
  });

  it('bind the date picker\'s value, set after its mode', async () => {
    const value = ref('2026-W49');
    const picker = mount<DatePickerElement>(() =>
      h(DatePicker, {
        selectionMode: 'week',
        showWeekNumbers: true,
        modelValue: value.value,
        'onUpdate:modelValue': (text: string) => (value.value = text),
      })
    );

    expect([picker.selectionMode, picker.value, picker.showWeekNumbers]).toEqual(['week', '2026-W49', true]);

    picker.value = '2026-W50';
    picker.dispatchEvent(new Event('change'));
    expect(value.value).toBe('2026-W50');

    value.value = '2026-W51';
    await nextTick();
    expect(picker.value).toBe('2026-W51');
  });

  it('bind the tree view\'s selected and expanded nodes', async () => {
    const selected = ref('x');
    const expanded = ref(['x']);
    const tree = mount<TreeViewElement>(() =>
      h(TreeView, {
        nodes: [{ id: 'x', label: 'X', children: [{ id: 'y', label: 'Y' }] }],
        selected: selected.value,
        'onUpdate:selected': (id) => (selected.value = id),
        expanded: expanded.value,
        'onUpdate:expanded': (ids) => (expanded.value = ids),
      })
    );

    expect([tree.selected, tree.expanded]).toEqual(['x', ['x']]);

    tree.dispatchEvent(new CustomEvent('select', { detail: { id: 'y' } }));
    expect(selected.value).toBe('y');

    tree.expanded = [];
    tree.dispatchEvent(new Event('toggle'));
    expect(expanded.value).toEqual([]);

    expanded.value.push('x');
    await nextTick();
    expect([tree.selected, tree.expanded]).toEqual(['y', ['x']]);
  });

  it('bind whether the quick search is open, and tell the entry the user chose', async () => {
    const open = ref(false);
    const onSelect = vi.fn();
    const search = mount<QuickSearchElement>(() =>
      h(QuickSearch, {
        items: [{ id: 'home', label: 'Home', href: '#home' }],
        recent: ['home'],
        shortcut: '/',
        open: open.value,
        'onUpdate:open': (value) => (open.value = value),
        onSelect,
      })
    );

    expect([search.items.length, search.recent, search.shortcut, search.open]).toEqual([1, ['home'], '/', false]);

    open.value = true;
    await nextTick();
    expect(search.open).toBe(true);

    search.shadowRoot!.querySelector<HTMLElement>('[part="option"]')!.click();
    expect(onSelect).toHaveBeenCalledWith('home', '#home');
    expect(open.value).toBe(false);
  });

  it('let the app\'s router navigate, only with a listener', () => {
    const onNavigate = vi.fn();
    const withRouter = ref(true);
    const items = [{ id: 'home', label: 'Home', href: '/' }];
    const tree = mount<NavTreeElement>(() => h(NavTree, { items, onNavigate }));
    const event = navigate({ id: 'home', href: '/' });

    tree.dispatchEvent(event);
    expect(onNavigate).toHaveBeenCalledWith('home', '/');
    expect([event.defaultPrevented, withRouter.value]).toEqual([true, true]);

    const plain = mount<NavTreeElement>(() => h(NavTree, { items }));
    const free = navigate({ id: 'home', href: '/' });

    plain.dispatchEvent(free);
    expect(free.defaultPrevented).toBe(false);
  });

  it('give a breadcrumb its entries, one that is no text in its slot, and let the app\'s router navigate', () => {
    const onNavigate = vi.fn();
    const items = [{ label: 'Boards', href: '/boards' }, { label: () => h('em', 'Supervisory Board') }];
    const breadcrumb = mount<BreadcrumbElement>(() => h(Breadcrumb, { items, compact: true, onNavigate }));
    const event = navigate({ href: '/boards' });

    expect(breadcrumb.items).toEqual([{ label: 'Boards', href: '/boards' }, { label: '' }]);
    expect(breadcrumb.compact).toBe(true);
    expect(breadcrumb.querySelector('[slot="item-1"]')!.textContent).toBe('Supervisory Board');

    breadcrumb.dispatchEvent(event);
    expect(onNavigate).toHaveBeenCalledWith('/boards');
    expect(event.defaultPrevented).toBe(true);
  });

  it('give a breadcrumb its entries as item components too', async () => {
    const board = ref('Supervisory Board');
    const breadcrumb = mount<BreadcrumbElement>(() =>
      h(Breadcrumb, null, () => [
        h(BreadcrumbItem, { href: '/boards' }, () => 'Boards'),
        h(BreadcrumbItem, null, () => board.value),
      ])
    );
    const crumbs = () =>
      [...breadcrumb.shadowRoot!.querySelectorAll('[part~="crumb"]')].map((crumb) => crumb.textContent);

    expect(breadcrumb.firstElementChild!.localName).toMatch(/^internal-breadcrumb-item-\d+$/);
    expect(crumbs()).toEqual(['Boards', 'Supervisory Board']);

    board.value = 'Audit Committee';
    await nextTick();
    await Promise.resolve();
    expect(crumbs()).toEqual(['Boards', 'Audit Committee']);
  });

  it('give a card its heading, its actions, its footer and its content', () => {
    const card = mount<HTMLElement & { heading: string }>(() =>
      h(Card, { heading: 'Next meetings' }, {
        actions: () => h('b', '6'),
        footer: () => h('i', 'All meetings'),
        default: () => h('p', 'Content'),
      })
    );

    expect(card.heading).toBe('Next meetings');
    expect([...card.children].map((child) => [child.slot, child.textContent]).toSorted()).toEqual([
      ['', 'Content'],
      ['actions', '6'],
      ['footer', 'All meetings'],
    ]);
  });

  it('give an alert its tone, its heading, its actions and its message', () => {
    const alert = mount<HTMLElement & { tone: string; heading: string; banner: boolean }>(() =>
      h(Alert, { tone: 'warning', heading: 'Not approved', banner: true }, {
        actions: () => h('b', 'Approve'),
        default: () => h('p', 'The minutes can still be changed.'),
      })
    );

    expect([alert.tone, alert.heading, alert.banner]).toEqual(['warning', 'Not approved', true]);
    expect(alert.shadowRoot!.querySelector('[part="close"]')).toBeNull();
    expect([...alert.children].map((child) => [child.slot, child.textContent]).toSorted()).toEqual([
      ['', 'The minutes can still be changed.'],
      ['actions', 'Approve'],
    ]);
  });

  it('tell when the user closes an alert', () => {
    const onClose = vi.fn();
    const alert = mount<HTMLElement>(() => h(Alert, { closable: true, onClose }, { default: () => 'Sent.' }));

    alert.shadowRoot!.querySelector<HTMLElement>('[part="close"]')!.click();

    expect(onClose).toHaveBeenCalledTimes(1);
    expect(alert.hidden).toBe(true);
  });

  it('give a description list its items, each with its label and its value', () => {
    const list = mount<HTMLElement>(() =>
      h(DescriptionList, null, {
        default: () => [
          h(DescriptionListItem, { label: 'Status' }, { default: () => h('b', 'Planned') }),
          h(DescriptionListItem, { label: 'Room' }, { default: () => 'Berlin' }),
        ],
      })
    );

    const items = [...list.children] as (HTMLElement & { label: string })[];

    expect(items.map((item) => [item.label, item.textContent])).toEqual([['Status', 'Planned'], ['Room', 'Berlin']]);
  });

  it('set a link\'s href, and let the app\'s router navigate', () => {
    const onNavigate = vi.fn();
    const link = mount<LinkElement>(() =>
      h(Link, { href: '/boards', target: '_blank', onNavigate }, { default: () => 'Boards' })
    );
    const event = navigate({ href: '/boards' });

    expect([link.href, link.target, link.rel, link.textContent]).toEqual(['/boards', '_blank', '', 'Boards']);

    link.dispatchEvent(event);
    expect(onNavigate).toHaveBeenCalledWith('/boards');
    expect(event.defaultPrevented).toBe(true);
  });

  it('set a card button\'s properties and slots, and let the app\'s router navigate', () => {
    const onNavigate = vi.fn();
    const cardButton = mount<CardButtonElement>(() =>
      h(CardButton, { heading: 'Members', description: 'Add people.', href: '/members', onNavigate }, {
        icon: () => h('i', '*'),
        end: () => h('b', '2'),
      })
    );
    const event = navigate({ href: '/members' });

    expect([cardButton.heading, cardButton.description, cardButton.href, cardButton.disabled]).toEqual([
      'Members',
      'Add people.',
      '/members',
      false,
    ]);
    expect(cardButton.querySelector('[slot="icon"] i')?.textContent).toBe('*');
    expect(cardButton.querySelector('[slot="end"] b')?.textContent).toBe('2');

    cardButton.dispatchEvent(event);
    expect(onNavigate).toHaveBeenCalledWith('/members');
    expect(event.defaultPrevented).toBe(true);
  });

  it('have the header of the user\'s menu in the slot of the top bar and of the cockpit', () => {
    for (const component of [TopBar, Cockpit]) {
      const element = mount<HTMLElement>(() => h(component, {}, { 'user-menu-header': () => h('b', 'Anna') }));

      expect(element.querySelector('[slot="user-menu-header"]')!.textContent).toBe('Anna');
    }
  });

  it('give the cockpit its start entry\'s label and icon', () => {
    const cockpit = mount<CockpitElement>(() =>
      h(Cockpit, { startPage: true, startLabel: 'Dashboard', startIcon: 'url("d.svg")' })
    );

    expect([cockpit.startPage, cockpit.startLabel, cockpit.startIcon]).toEqual([true, 'Dashboard', 'url("d.svg")']);
  });

  it('tell the cockpit\'s own events from those of its content', () => {
    const onNavigate = vi.fn();
    const onClose = vi.fn();
    const inner = vi.fn();
    const cockpit = mount<CockpitElement>(() =>
      h(Cockpit, { headline: 'App', onNavigate, onClose }, { default: () => h(NavTree, { onNavigate: inner }) })
    );

    cockpit.lastElementChild!.dispatchEvent(navigate({ id: 'inner', href: '#' }));
    expect([inner.mock.calls.length, onNavigate.mock.calls.length]).toEqual([1, 0]);

    cockpit.dispatchEvent(new CustomEvent('close', { detail: { id: 'task' } }));
    expect(onClose).toHaveBeenCalledWith('task');
  });

  it('render a crumb of the app frame that is no text in its slot', async () => {
    const name = ref('…');
    const onBack = vi.fn();
    const frame = mount<AppFrameElement>(() =>
      h(AppFrame, {
        heading: 'Files',
        crumbs: [{ label: 'Storage', href: '/s' }, { label: () => h('b', name.value) }],
        onBack,
      })
    );

    expect(frame.crumbs).toEqual([{ label: 'Storage', href: '/s' }, { label: '' }]);
    expect(frame.querySelector('[slot="crumb-1"]')!.textContent).toBe('…');

    name.value = 'Contracts';
    await nextTick();
    expect(frame.querySelector('[slot="crumb-1"]')!.textContent).toBe('Contracts');

    frame.dispatchEvent(new Event('back', { cancelable: true }));
    expect(onBack).toHaveBeenCalledOnce();
  });

  it('give the app frame its `nav`, and bind `collapsed`', async () => {
    const collapsed = ref(false);
    const frame = mount<AppFrameElement>(() =>
      h(AppFrame, {
        'nav': 'tree',
        'collapsed': collapsed.value,
        'onUpdate:collapsed': (value: boolean) => (collapsed.value = value),
      })
    );

    expect([frame.nav, frame.collapsed]).toEqual(['tree', false]);

    frame.collapsed = true;
    frame.dispatchEvent(new Event('toggle'));
    expect(collapsed.value).toBe(true);
    await nextTick();

    collapsed.value = false;
    await nextTick();
    expect(frame.collapsed).toBe(false);
  });

  it('give a menu its items, also changed in place', async () => {
    const onSelect = vi.fn();
    const items = ref([{ label: 'Edit', onSelect }]);
    const menu = mount<MenuButtonElement>(() => h(MenuButton, { items: items.value }, { default: () => 'More' }));

    expect(menu.items).toEqual([{ label: 'Edit', onSelect }]);
    items.value.push({ label: 'Delete', onSelect });
    await nextTick();
    expect(menu.items).toHaveLength(2);
  });
});
