import { expect, it } from 'vitest';

import {
  acceptsEntry,
  columnsOf,
  matchesQuery,
  sortEntries,
  typeOf,
} from '../../../main/components/file-picker/entries.js';
import { createLocalizer } from '../../../main/components/shared/texts.js';
import type { FilePickerEntry } from '../../../main/index.js';

const text = createLocalizer(undefined);

const file = (name: string, more: Partial<FilePickerEntry> = {}): FilePickerEntry => ({
  id: name,
  kind: 'file',
  name,
  ...more,
});

const folder = (name: string): FilePickerEntry => ({ id: name, kind: 'folder', name });

it('a type filter shows every folder, and the files of its extensions and media types', () => {
  expect(acceptsEntry(file('a.PDF'), '.pdf, image/*')).toBe(true);
  expect(acceptsEntry(file('a.png'), '.pdf, image/*')).toBe(true);
  expect(acceptsEntry(file('a.txt'), '.pdf, image/*')).toBe(false);
  expect(acceptsEntry(file('scan', { mediaType: 'image/tiff' }), 'image/*')).toBe(true);
  expect(acceptsEntry(file('a.png'), 'image/png')).toBe(true);
  expect(acceptsEntry(file('a.txt'), '')).toBe(true);
  expect(acceptsEntry(folder('Old'), '.pdf')).toBe(true);
});

it('a search finds the names with every typed word', () => {
  expect(matchesQuery(file('Budget draft.xlsx'), 'DRAFT bud')).toBe(true);
  expect(matchesQuery(file('Budget.xlsx'), 'draft bud')).toBe(false);
});

it('an entry\'s type is its own, else "Folder" or the extension', () => {
  expect(typeOf(file('a.pdf'), text)).toBe('PDF');
  expect(typeOf(file('a.pdf', { type: 'Invoice' }), text)).toBe('Invoice');
  expect(typeOf(file('README'), text)).toBe('');
  expect(typeOf(folder('Old'), text)).toBe('Folder');
});

it('sorts by a column, the folders first, numbers in names by their value', () => {
  const columns = columnsOf(['type', 'size', 'date'], text, 'en-US');
  const entries = [file('b10.txt', { size: 5 }), folder('Zoo'), file('b2.txt', { size: 900 }), file('a.pdf')];
  const names = (column: string, isDescending = false) =>
    sortEntries(entries, { column, isDescending }, columns, 'en-US').map(({ name }) => name);

  expect(names('name')).toEqual(['Zoo', 'a.pdf', 'b2.txt', 'b10.txt']);
  expect(names('name', true)).toEqual(['Zoo', 'b10.txt', 'b2.txt', 'a.pdf']);
  expect(names('size')).toEqual(['Zoo', 'a.pdf', 'b10.txt', 'b2.txt']);
  expect(names('type')).toEqual(['Zoo', 'a.pdf', 'b2.txt', 'b10.txt']);
});

it('the columns are the picker\'s own by their id, and the app\'s', () => {
  const own = { id: 'owner', label: 'Owner', value: () => 'Mia' };
  const columns = columnsOf(['size', own], text, 'en-US');

  expect(columns.map(({ label }) => label)).toEqual(['Size', 'Owner']);
  expect(columns[0]!.value(file('a', { size: 2048 }))).toBe('2 kB');
  expect(columns[0]!.value(folder('Old'))).toBe('');
  expect(columns[1]).toBe(own);
});
