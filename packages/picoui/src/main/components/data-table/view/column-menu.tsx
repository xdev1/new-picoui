/** @jsxRuntime classic */
/** @jsx h */
/** @jsxFrag Fragment */
import type { MenuEntry } from '../../../index.js';
import { h } from '../../shared/vdom/vdom.js';
import { iconImage } from '../icons.js';
import type { ViewContext } from './context.js';
import { Icon, Tag } from './parts.js';

export { ColumnMenu, hasColumnMenu, isColumnMenuInHeader };

type Props<Row> = { context: ViewContext<Row> };

// The column menu is there when it has something to offer: a hideable column, or the layout choice.
function hasColumnMenu<Row>({ view }: ViewContext<Row>): boolean {
  return view.columnToggles.length > 0 || view.layoutChoice !== undefined;
}

// The column menu is in the header row, at its end, where it would be the only thing in the toolbar's bar: a bar
// for one small button is an empty line above the table. Not for cards (no header row), and not in a table with a
// selection: its selection bar takes the bar's place, so the bar keeps that room.
function isColumnMenuInHeader<Row>(context: ViewContext<Row>): boolean {
  const { view } = context;
  const { settings } = view;

  return hasColumnMenu(context)
    && !view.cards
    && view.selection === 'none'
    && view.pinnedActions.length === 0
    && view.generalActions.length === 0
    && view.filterEntries.length === 0
    && !settings.reloadable
    && !settings.searchable
    && !(settings.pagerPosition === 'toolbar' && view.footerShown);
}

// The column menu: the layout choice (unless the app fixes the layout), the column widths, then a checkbox item per
// hideable column.
function ColumnMenu<Row>({ context }: Props<Row>) {
  const { view, model } = context;
  const { text } = view;

  const layouts = [
    { value: 'auto', label: text('tableLayoutAuto', null) },
    { value: 'table', label: text('tableLayoutTable', null) },
    { value: 'cards', label: text('tableLayoutCards', null) },
  ] as const;

  const items: MenuEntry[] = [
    ...(view.layoutChoice === undefined ? [] : [{
      label: text('tableLayout', null),
      items: layouts.map(({ value, label }) => ({
        label,
        kind: 'radio' as const,
        checked: view.layoutChoice === value,
        onSelect: () => model.chooseLayout(value),
      })),
    }]),
    {
      // The column widths are the table's: disabled while the rows are cards.
      items: [{
        label: text('tableOptimizeColumnWidths', null),
        icon: iconImage('fitWidth'),
        disabled: view.cards,
        onSelect: () =>
          model.columns.optimize(
            view.layout.leaves.map(({ column }) => column),
            view.grid.tracks,
            view.grid.leafTrackStart,
          ),
      }, {
        label: text('tableResetColumnWidths', null),
        icon: iconImage('arrowBackUp'),
        disabled: view.cards || !model.columns.hasResized,
        onSelect: () => model.columns.reset(),
      }],
    },
    ...(view.columnToggles.length === 0 ? [] : [{
      label: text('tableColumns', null),
      items: view.columnToggles.map(({ key, label, checked, disabled }) => ({
        label,
        kind: 'checkbox' as const,
        checked,
        disabled,
        onSelect: () => model.columns.toggle(key, !checked),
      })),
    }]),
  ];

  return (
    <Tag
      of="menuButton"
      class="data-table__icon-button data-table__column-menu"
      variant="subtle"
      placement="bottom-end"
      chevronless
      aria-label={text('tableColumns', null)}
      data-tip={text('tableColumns', null)}
      items={items}
    >
      <Icon name="columns" />
    </Tag>
  );
}
