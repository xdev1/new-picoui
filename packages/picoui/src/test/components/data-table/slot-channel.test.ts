import { afterEach, describe, expect, it } from 'vitest';

import type { SlotMap } from '../../../main/components/data-table/slot-channel.js';
import { slotsOf, slottedContent, watchSlots } from '../../../main/components/data-table/slot-channel.js';
import type { Person } from './fixture.js';
import { click, find, inside, mountTable, peopleSource } from './fixture.js';

// A host that renders the app's content itself: a child of the table per slot, like the React component.
function fill(table: Element, slots: SlotMap): void {
  for (const child of [...table.children]) {
    if (!slots.has(child.slot)) {
      child.remove();
    }
  }

  for (const [name, { value }] of slots) {
    if (table.querySelector(`[slot="${name}"]`) === null) {
      const child = document.createElement('span');

      child.slot = name;
      child.textContent = String(value);
      table.append(child);
    }
  }
}

afterEach(() => {
  document.body.replaceChildren();
});

describe('the slots of a host\'s own content', () => {
  it('renders a slot of the content\'s name at its place, and tells the host its slots', async () => {
    const { table } = await mountTable<Person>({
      source: peopleSource().source,
      columns: [{ key: 'name', render: (person) => slottedContent(`name-${person.id}`, person.name) }],
    }, { 'page-size': '2' });

    expect([...table[slotsOf]()]).toEqual([
      ['name-p1', { value: 'Person 01', label: undefined }],
      ['name-p2', { value: 'Person 02', label: undefined }],
    ]);

    expect(
      [...inside(table).querySelectorAll('[role="row"][data-row-key] slot')].map((slot) => slot.getAttribute('name')),
    ).toEqual(['name-p1', 'name-p2']);
  });

  it('tells a change only: first the slots that stay, then, the tree changed, the new ones', async () => {
    const { table } = await mountTable<Person>({
      source: peopleSource().source,
      columns: [{ key: 'name', render: (person) => slottedContent(`name-${person.id}`, person.name) }],
      actions: [],
    }, { 'page-size': '2' });

    const told: string[][] = [];

    fill(table, table[slotsOf]());

    table[watchSlots](() => {
      const slots = [...inside(table).querySelectorAll('[role="row"][data-row-key] slot')];

      told.push([...table[slotsOf]().keys()], slots.map((slot) => slot.getAttribute('name') ?? ''));
      fill(table, table[slotsOf]());
    });

    // A render without another content: nothing is told.
    table.toggleAttribute('striped', true);
    await click(find(table, '[aria-label="Next page"]'));

    // The host removes its content of the page before while the tree still has that page's slots.
    expect(told).toEqual([[], ['name-p1', 'name-p2'], ['name-p3', 'name-p4'], ['name-p3', 'name-p4']]);
    expect([...table.children].map((child) => child.slot)).toEqual(['name-p3', 'name-p4']);
  });

  it('has no slots without a controller', async () => {
    const { table } = await mountTable<Person>({
      source: peopleSource().source,
      columns: [{ key: 'name', render: (person) => slottedContent(`name-${person.id}`, person.name) }],
    });

    let told = 0;

    table[watchSlots](() => told++);
    table.controller = null;

    expect([told, table[slotsOf]().size]).toEqual([1, 0]);
  });
});
