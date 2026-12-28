import { isList } from '../shared/utils.js';
import type { BlocksOf, LayoutOf, RowsOf, SectionOf } from '../shared/views.js';
import { isBeside, isSection, mapLayout, runsOf } from '../shared/views.js';

export type { PlacedField, PlacedGrid, PlacedSection, RecordPart, RecordTab };
export { endsWithGrid, gridOf, openTabOf, recordPartsOf };

/**
 * A field at its place: over the whole width, or in a row of several, `first` or beside the one before it (`next`).
 */
type PlacedField<Item> = { readonly item: Item; readonly place: 'whole' | 'first' | 'next' };

/** Fields one after the other, below their heading. */
type PlacedSection<Item> = {
  readonly key: string;
  readonly heading: string | undefined;
  readonly fields: readonly PlacedField<Item>[];
};

/** Fields as a stack puts them into one grid, so the labels of every row and section are in line. */
type PlacedGrid<Item> = {
  readonly key: string;
  /** The most fields side by side; more than three go on in the next line. */
  readonly columns: number;
  readonly sections: readonly PlacedSection<Item>[];
};

/** What a record shows, one part after the other: a grid, several of them side by side, or tabs. */
type RecordPart<Item> =
  | { readonly kind: 'grid'; readonly key: string; readonly grid: PlacedGrid<Item> }
  | { readonly kind: 'beside'; readonly key: string; readonly grids: readonly PlacedGrid<Item>[] }
  | { readonly kind: 'tabs'; readonly key: string; readonly tabs: readonly RecordTab<Item>[] };

type RecordTab<Item> = { readonly key: string; readonly label: string; readonly parts: readonly RecordPart<Item>[] };

const MAX_COLUMNS = 3;

/**
 * A layout's parts with what stands for each of its fields; `labelOf`: a section's heading, a tab's label. The keys are
 * those of the whole layout, so a part keeps its own while others come and go.
 */
function recordPartsOf<View, Item>(
  layout: LayoutOf<View>,
  toItems: (view: View) => readonly Item[],
  labelOf: (key: string) => string,
): readonly RecordPart<Item>[] {
  const partsOf = (blocks: BlocksOf<View>, place: string): readonly RecordPart<Item>[] => {
    const parts: RecordPart<Item>[] = [];
    let open: BlocksOf<View>[number][] = [];

    const close = (index: number) => {
      const key = `${place}.${index}`;
      const grid = gridOf(mapLayout(open, toItems) as GridLayout<Item>, labelOf, key);

      if (grid.sections.length > 0) {
        parts.push({ kind: 'grid', key, grid });
      }

      open = [];
    };

    blocks.forEach((entry, index) => {
      if (!isBeside(entry)) {
        open.push(entry);

        return;
      }

      const key = `${place}.beside.${index}`;

      close(index);

      const grids = entry
        .map((section) => gridOf(mapLayout([section], toItems) as GridLayout<Item>, labelOf, section.section))
        .filter(({ sections }) => sections.length > 0);

      if (grids.length > 0) {
        parts.push({ kind: 'beside', key, grids });
      }
    });

    close(blocks.length);

    return parts;
  };

  return runsOf(layout).flatMap((run, index): readonly RecordPart<Item>[] => {
    const key = String(index);

    if (run.kind === 'blocks') {
      return partsOf(run.blocks, key);
    }

    const tabs = run.tabs
      .map(({ tab, fields }) => ({ key: tab, label: labelOf(tab), parts: partsOf(fields, tab) }))
      .filter(({ parts }) => parts.length > 0);

    return tabs.length === 0 ? [] : [{ kind: 'tabs', key, tabs }];
  });
}

/** The shown tab: the one the user opened, else the first. */
const openTabOf = (
  { key, tabs }: Extract<RecordPart<unknown>, { readonly kind: 'tabs' }>,
  openTabs: ReadonlyMap<string, string>,
): string => tabs.find((tab) => tab.key === openTabs.get(key))?.key ?? tabs[0]?.key ?? '';

/** Whether the last part is a grid, which has the record's buttons then; else they are below all parts. */
const endsWithGrid = (parts: readonly RecordPart<unknown>[]): boolean => parts.at(-1)?.kind === 'grid';

type GridLayout<Item> = readonly (Item | readonly Item[] | SectionOf<Item>)[];

/** Rows and sections with the fields' places; the fields outside a section are a section without a heading. */
function gridOf<Item>(
  layout: GridLayout<Item>,
  labelOf = (section: string) => section,
  key = '',
): PlacedGrid<Item> {
  const sections: { key: string; heading: string | undefined; fields: PlacedField<Item>[] }[] = [];
  let columns = 1;

  for (const entry of layout) {
    if (isSection<Item>(entry)) {
      sections.push({ key: entry.section, heading: labelOf(entry.section), fields: placesOf(entry.fields) });
      columns = Math.max(columns, ...entry.fields.map(lengthOf));
    } else {
      const last = sections.at(-1);
      const fields = placesOf<Item>([entry as Item | readonly Item[]]);

      columns = Math.max(columns, lengthOf(entry));

      if (last !== undefined && last.heading === undefined) {
        last.fields.push(...fields);
      } else {
        sections.push({ key: `after:${last?.key ?? ''}`, heading: undefined, fields });
      }
    }
  }

  return { key, columns: Math.min(columns, MAX_COLUMNS), sections };
}

const lengthOf = (entry: unknown): number => (isList(entry) ? (entry as readonly unknown[]).length : 1);

const placesOf = <Item>(rows: RowsOf<Item>): PlacedField<Item>[] =>
  rows.flatMap((entry): PlacedField<Item>[] =>
    isList(entry)
      ? (entry as readonly Item[]).map((item, index) => ({ item, place: index === 0 ? 'first' : 'next' }))
      : [{ item: entry as Item, place: 'whole' }]
  );
