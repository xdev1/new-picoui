import { act, cleanup, waitFor } from '@testing-library/react';
import { afterEach, expect, it } from 'vitest';

import { domain } from '../../../../../domain-spec/src/test/board-manager.js';
import { EntityTable, useSavedFilters } from '../main/index.js';
import { renderView, tableOf } from './view.js';

afterEach(() => {
  cleanup();
  localStorage.clear();
});

function Meetings({ list = 'test:meetings' }: { list?: string }) {
  return (
    <EntityTable
      entity={domain.entities.meeting}
      columns={{ title: 'Title', 'board.name': 'Board' }}
      savedFilters={useSavedFilters(list)}
    />
  );
}

const budget = { title: { text: 'bud', match: 'contains' } };
const audit = { title: { text: 'aud', match: 'contains' } };

const savedOf = (container: HTMLElement) => tableOf(container)?.savedFilters;
const namesOf = (container: HTMLElement) => savedOf(container)?.items.map(({ name }) => name);

it('keeps the filters by their names, each list its own', async () => {
  const { container, show } = renderView(<Meetings />);

  expect(namesOf(container)).toEqual([]);

  await act(async () => savedOf(container)?.save('Mine', budget, { shared: false }));
  await act(async () => savedOf(container)?.save('Other', budget, { shared: false }));
  await act(async () => savedOf(container)?.save('Mine', audit, { shared: false }));
  expect(namesOf(container)).toEqual(['Other', 'Mine']);

  show(<Meetings list="test:others" />);
  expect(namesOf(container)).toEqual([]);

  cleanup();

  const again = renderView(<Meetings />);

  expect(savedOf(again.container)?.items.at(-1)).toMatchObject({ name: 'Mine', filters: audit });

  await act(async () => savedOf(again.container)?.remove('Mine'));
  expect(namesOf(again.container)).toEqual(['Other']);
});

it('has none where something else is stored', () => {
  localStorage.setItem('test:meetings', '{ broken');

  expect(namesOf(renderView(<Meetings />).container)).toEqual([]);
});

it('shows the names of the records a filter has by their ids', async () => {
  localStorage.setItem(
    'test:meetings',
    JSON.stringify([{ id: 'Mine', name: 'Mine', filters: { 'board.name': ['b1'] } }]),
  );

  const { container } = renderView(<Meetings />);
  const table = tableOf(container);
  const inTable = <T extends HTMLElement>(selector: string) => table?.shadowRoot?.querySelector<T>(selector);

  // In the table itself: jsdom has no modal dialogs.
  if (table !== undefined) {
    table.filterPlacement = 'table';
  }

  await act(async () => inTable('.data-table__filter-button')?.click());
  await act(async () =>
    inTable<HTMLElement & { items: readonly { onSelect: () => void }[] }>('.data-table__saved-filters')
      ?.items[0]?.onSelect()
  );
  await act(async () => inTable('.data-table__apply')?.click());

  await waitFor(() => expect(inTable('.data-table__pill-value')?.textContent).toBe('Supervisory board'));
});
