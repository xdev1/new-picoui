import type { ReactElement, ReactNode } from 'react';

import { Tab, TabPanel, Tabs } from 'picoui/react';

import type { PlacedGrid, RecordPart } from '../../record/placed-fields.js';
import { openTabOf } from '../../record/placed-fields.js';

export { RecordParts };

type RecordPartsProps<Item> = {
  parts: readonly RecordPart<Item>[];
  openTabs: ReadonlyMap<string, string>;
  onOpenTab: (part: string, tab: string) => void;
  /** `last`: the last part of all, which has the record's buttons, in line with its fields. */
  showGrid: (grid: PlacedGrid<Item>, last: boolean) => ReactNode;
};

/** A record's fields, shown or edited: its grids, below or beside each other, and its tabs. */
function RecordParts<Item>({ parts, openTabs, onOpenTab, showGrid }: RecordPartsProps<Item>): ReactElement {
  const partView = (part: RecordPart<Item>, last = false): ReactElement => {
    switch (part.kind) {
      case 'grid':
        return <div key={part.key} className="app-kit__record-part">{showGrid(part.grid, last)}</div>;

      case 'beside':
        return (
          <div key={part.key} className="app-kit__beside">
            {part.grids.map((grid) => <div key={grid.key} className="app-kit__record-part">{showGrid(grid, false)}
            </div>)}
          </div>
        );

      case 'tabs':
        return (
          <Tabs key={part.key} value={openTabOf(part, openTabs)} onChange={(tab) => onOpenTab(part.key, tab)}>
            {part.tabs.map(({ key, label }) => <Tab key={key} value={key}>{label}</Tab>)}
            {part.tabs.map(({ key, parts }) => (
              <TabPanel key={key} value={key}>
                <div className="app-kit__tab">{parts.map((each) => partView(each))}</div>
              </TabPanel>
            ))}
          </Tabs>
        );
    }
  };

  return <>{parts.map((part, index) => partView(part, index === parts.length - 1))}</>;
}
