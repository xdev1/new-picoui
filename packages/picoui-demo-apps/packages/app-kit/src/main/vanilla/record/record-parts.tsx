/** @jsxRuntime classic */
/** @jsx h */
import type { TabsElement } from 'picoui';
import type { VElement } from 'picoui/internal';
import { h } from 'picoui/internal';

import type { PlacedGrid, RecordPart } from '../../record/placed-fields.js';
import { openTabOf } from '../../record/placed-fields.js';
import { tags } from '../shared/elements.js';

export { recordParts };

type RecordPartsProps<Item> = {
  readonly parts: readonly RecordPart<Item>[];
  readonly openTabs: ReadonlyMap<string, string>;
  readonly onOpenTab: (part: string, tab: string) => void;
  /** `last`: the last part of all, which has the record's buttons, in line with its fields. */
  readonly showGrid: (grid: PlacedGrid<Item>, last: boolean) => VElement;
};

/** A record's fields, shown or edited: its grids, below or beside each other, and its tabs. */
function recordParts<Item>({ parts, openTabs, onOpenTab, showGrid }: RecordPartsProps<Item>): readonly VElement[] {
  const partView = (part: RecordPart<Item>, last = false): VElement => {
    switch (part.kind) {
      case 'grid':
        return <div key={part.key} class="app-kit__record-part">{showGrid(part.grid, last)}</div>;

      case 'beside':
        return (
          <div key={part.key} class="app-kit__beside">
            {part.grids.map((grid) => <div key={grid.key} class="app-kit__record-part">{showGrid(grid, false)}</div>)}
          </div>
        );

      case 'tabs': {
        // Not a change of a field in a tab.
        const changeTab = (event: Event) => {
          if (event.target === event.currentTarget) {
            onOpenTab(part.key, (event.target as TabsElement).value);
          }
        };

        return h(
          tags.tabs(),
          { key: part.key, value: openTabOf(part, openTabs), onchange: changeTab },
          ...part.tabs.map(({ key, label }) => h(tags.tab(), { key: `tab:${key}`, value: key }, label)),
          ...part.tabs.map(({ key, parts }) =>
            h(
              tags.tabPanel(),
              { key: `panel:${key}`, value: key },
              <div class="app-kit__tab">{parts.map((each) => partView(each))}</div>,
            )
          ),
        );
      }
    }
  };

  return parts.map((part, index) => partView(part, index === parts.length - 1));
}
