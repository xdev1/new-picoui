import { afterEach, expect, it, vi } from 'vitest';

import type {
  BreadcrumbElement,
  ButtonElement,
  DialogElement,
  FilePickerElement,
  FilePickerEntry,
  FilePickerListRequest,
  FilePickerSelectDetail,
  FilePickerService,
  FileUploadElement,
  NavTreeElement,
  SelectFieldElement,
  TextFieldElement,
} from '../../../main/index.js';
import '../../../main/ui/file-picker.js';

const report: FilePickerEntry = {
  id: 'a',
  kind: 'file',
  name: 'Annual report.pdf',
  size: 2048,
  date: new Date(2026, 11, 4),
};
const budget: FilePickerEntry = { id: 'b', kind: 'file', name: 'Budget.xlsx', size: 4096 };
const photo: FilePickerEntry = { id: 'c', kind: 'file', name: 'Photo.png', size: 1024 };
const old: FilePickerEntry = { id: 'old', kind: 'folder', name: 'Old' };
const draft: FilePickerEntry = { id: 'd', kind: 'file', name: 'Draft.txt' };
const shared: FilePickerEntry = { id: 's', kind: 'file', name: 'Shared.pdf' };

const places = [
  { id: 'docs', label: 'Documents' },
  { id: 'shared', label: 'Shared', section: 'More' },
];

// A storage of two places; "Documents" has a folder.
const contentOf = ({ place, folder }: Pick<FilePickerListRequest, 'place' | 'folder'>): FilePickerEntry[] =>
  folder === 'old' ? [draft] : place === 'shared' ? [shared] : [report, budget, photo, old];

const storage = (): FilePickerService => ({ list: (request) => Promise.resolve(contentOf(request)) });

afterEach(() => document.body.replaceChildren());

const inside = <E extends Element = HTMLElement>(picker: FilePickerElement, selector: string) =>
  picker.shadowRoot!.querySelector<E>(selector)!;

const rows = (picker: FilePickerElement) => [...picker.shadowRoot!.querySelectorAll<HTMLElement>('.row')];

const names = (picker: FilePickerElement) => rows(picker).map((row) => row.querySelector('.name')!.textContent);

const row = (picker: FilePickerElement, name: string) =>
  rows(picker).find((each) => each.querySelector('.name')!.textContent === name)!;

const chosen = (picker: FilePickerElement) =>
  rows(picker).filter((each) => each.ariaSelected === 'true').map((each) => each.dataset.id);

const action = (picker: FilePickerElement, name: string) =>
  inside<ButtonElement>(picker, `.icon-button[data-action="${name}"]`);

const path = (picker: FilePickerElement) =>
  inside<BreadcrumbElement>(picker, '.path').items.map(({ label }) => label).join(' / ');

const shows = (picker: FilePickerElement, expected: readonly string[]) =>
  vi.waitFor(() => expect(names(picker)).toEqual(expected));

// The picker open, with the entries of its first location listed.
async function opened(
  service: FilePickerService | null,
  attributes = '',
  setUp: (picker: FilePickerElement) => void = () => {},
): Promise<FilePickerElement> {
  document.body.innerHTML = `<ui-file-picker ${attributes}></ui-file-picker>`;

  const picker = document.querySelector('ui-file-picker')!;

  picker.service = service;
  setUp(picker);
  picker.open = true;
  await vi.waitFor(() => {
    expect(inside<DialogElement>(picker, '.dialog').shadowRoot!.querySelector('dialog')!.open).toBe(true);
    expect(inside(picker, '.message, .row').textContent).not.toBe('Loading…');
  });

  return picker;
}

function selections(picker: FilePickerElement): FilePickerSelectDetail[] {
  const details: FilePickerSelectDetail[] = [];

  picker.addEventListener('select', (event) => details.push(event.detail));

  return details;
}

function search(picker: FilePickerElement, text: string): void {
  const field = inside<TextFieldElement>(picker, '.search');

  field.value = text;
  field.dispatchEvent(new Event('input'));
}

const press = (picker: FilePickerElement, key: string) =>
  picker.shadowRoot!.activeElement!.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true }));

it('lists the entries when it opens: the folders first, by name, each with its columns', async () => {
  const list = vi.fn(storage().list);

  document.body.innerHTML = '<ui-file-picker></ui-file-picker>';

  const picker = document.querySelector('ui-file-picker')!;

  picker.service = { list };
  expect(list).not.toHaveBeenCalled();
  picker.open = true;
  await shows(picker, ['Old', 'Annual report.pdf', 'Budget.xlsx', 'Photo.png']);

  expect(list.mock.calls[0]![0]).toMatchObject({ place: '', folder: null, path: [] });
  expect([...row(picker, 'Annual report.pdf').querySelectorAll('.cell')].map((cell) => cell.textContent))
    .toEqual(['PDF', '2 kB', 'Dec 4, 2026']);
  expect([...row(picker, 'Old').querySelectorAll('.cell')].map((cell) => cell.textContent)).toEqual(['Folder', '', '']);
  expect(inside(picker, '.status').textContent).toBe('4 items');
  expect(inside<DialogElement>(picker, '.dialog').heading).toBe('Choose a file');
  // Only what the service and the app give: no side, no upload, no "New folder", no filter, no preview.
  for (const part of ['.side', '.upload', '[data-action="newFolder"]', '.filter', '.preview']) {
    expect(inside(picker, part)).toBeNull();
  }
});

it('chooses one file: another click chooses another, Choose closes it and tells the entry and where', async () => {
  const picker = await opened(storage());
  const details = selections(picker);
  const toggled = vi.fn();

  picker.addEventListener('toggle', toggled);
  expect(inside<ButtonElement>(picker, '.choose').disabled).toBe(true);

  row(picker, 'Annual report.pdf').click();
  row(picker, 'Budget.xlsx').click();
  // A folder is opened, not chosen.
  row(picker, 'Old').click();
  expect(chosen(picker)).toEqual(['b']);
  expect(inside(picker, '.status').textContent).toBe('4 items · 1 selected');

  inside(picker, '.choose').click();
  expect(picker.open).toBe(false);
  expect(details).toEqual([{ entries: [budget], location: { place: '', folder: null, path: [] } }]);
  await vi.waitFor(() => expect(toggled).toHaveBeenCalledTimes(1));
});

it('moves through folders: a double click opens one, the path, Up, Back and Forward lead on', async () => {
  const picker = await opened(storage(), 'multiple', (element) => element.places = places);

  expect(path(picker)).toBe('Documents');
  expect(action(picker, 'up').disabled).toBe(true);
  row(picker, 'Budget.xlsx').click();

  row(picker, 'Old').dispatchEvent(new MouseEvent('dblclick', { bubbles: true }));
  await shows(picker, ['Draft.txt']);
  expect(path(picker)).toBe('Documents / Old');
  row(picker, 'Draft.txt').click();
  // What was chosen in the folder before stays chosen.
  expect(inside(picker, '.status').textContent).toBe('1 item · 2 selected');

  action(picker, 'up').click();
  await shows(picker, ['Old', 'Annual report.pdf', 'Budget.xlsx', 'Photo.png']);
  expect(chosen(picker)).toEqual(['b']);
  // The folder left has the tab stop.
  expect(row(picker, 'Old').tabIndex).toBe(0);

  action(picker, 'back').click();
  await shows(picker, ['Draft.txt']);
  action(picker, 'back').click();
  await shows(picker, ['Old', 'Annual report.pdf', 'Budget.xlsx', 'Photo.png']);
  expect(action(picker, 'back').disabled).toBe(true);
  action(picker, 'forward').click();
  await shows(picker, ['Draft.txt']);

  // The path's first entry: the place itself.
  inside(picker, '.path').dispatchEvent(
    new CustomEvent('navigate', { detail: { href: '0' }, bubbles: true, cancelable: true }),
  );
  await shows(picker, ['Old', 'Annual report.pdf', 'Budget.xlsx', 'Photo.png']);
});

it('has the places at its side, under their headings; a click shows a place, and no `navigate` leaves', async () => {
  const picker = await opened(storage(), 'place="shared"', (element) => element.places = places);
  const tree = inside<NavTreeElement>(picker, '.places');
  const navigated = vi.fn();

  document.body.addEventListener('navigate', navigated);
  await shows(picker, ['Shared.pdf']);
  expect(tree.active).toBe('shared');
  expect(tree.items).toEqual([
    { id: 'docs', label: 'Documents', href: '#' },
    { id: 'shared', label: 'Shared', href: '#', group: 'More' },
  ]);

  const item = [...tree.shadowRoot!.querySelectorAll('button')].find((button) =>
    button.textContent.includes('Documents')
  )!;

  item.click();
  await shows(picker, ['Old', 'Annual report.pdf', 'Budget.xlsx', 'Photo.png']);
  expect(tree.active).toBe('docs');
  expect(path(picker)).toBe('Documents');
  expect(navigated).not.toHaveBeenCalled();
  document.body.removeEventListener('navigate', navigated);
});

it('sorts by a column\'s header, a second click the other way round', async () => {
  const picker = await opened(storage());
  const header = (column: string) => inside(picker, `.sort[data-column="${column}"]`);

  header('size').click();
  expect(names(picker)).toEqual(['Old', 'Photo.png', 'Annual report.pdf', 'Budget.xlsx']);
  expect(header('size').dataset.sorted).toBe('ascending');
  header('size').click();
  expect(names(picker)).toEqual(['Old', 'Budget.xlsx', 'Annual report.pdf', 'Photo.png']);
  expect(header('name').dataset.sorted).toBeUndefined();
});

it('shows the entries as details, a list or icons; the user\'s switch sets `view`', async () => {
  const picker = await opened(storage(), 'view="list"');

  expect(inside(picker, '.entries').dataset.view).toBe('list');
  expect(inside(picker, '.header')).toBeNull();
  expect(row(picker, 'Budget.xlsx').querySelector('.cell')).toBeNull();

  action(picker, 'icons').click();
  expect(picker.view).toBe('icons');
  expect(inside(picker, '.entries').dataset.view).toBe('icons');
  expect(action(picker, 'icons').getAttribute('aria-pressed')).toBe('true');
  // Tiles side by side.
  expect(rows(picker)[1]!.offsetTop).toBe(rows(picker)[0]!.offsetTop);

  picker.views = ['details'];
  expect(inside(picker, '.entries').dataset.view).toBe('details');
  expect(action(picker, 'details')).toBeNull();
  expect(() => picker.view = 'tiles' as never).toThrow(RangeError);
});

it('filters by type: the files shown, and those the upload takes', async () => {
  const picker = await opened({ ...storage(), upload: () => Promise.resolve('new') }, '', (element) => {
    element.filters = [{ label: 'All files', accept: '' }, { label: 'Images', accept: 'image/*' }];
  });
  const filter = inside<SelectFieldElement>(picker, '.filter');

  expect(filter.options).toEqual([{ value: '0', label: 'All files' }, { value: '1', label: 'Images' }]);
  filter.value = '1';
  filter.dispatchEvent(new Event('change'));
  expect(names(picker)).toEqual(['Old', 'Photo.png']);
  expect(inside<FileUploadElement>(picker, '.upload').accept).toBe('image/*');
});

it('searches the names shown; with the service\'s `search`, the service, after a rest', async () => {
  const picker = await opened(storage(), 'multiple');

  row(picker, 'Annual report.pdf').click();
  search(picker, 'bud xlsx');
  expect(names(picker)).toEqual(['Budget.xlsx']);
  search(picker, 'nothing like it');
  expect(inside(picker, '.message').textContent).toBe('No matches');
  // What is chosen stays chosen while it is not shown.
  expect(inside(picker, '.status').textContent).toBe('0 items · 1 selected');
  inside(picker, '.cancel').click();

  const find = vi.fn<NonNullable<FilePickerService['search']>>(() => Promise.resolve([draft]));
  const served = await opened({ ...storage(), search: find });

  search(served, 'dr');
  search(served, 'draft');
  await shows(served, ['Draft.txt']);
  expect(find).toHaveBeenCalledTimes(1);
  expect(find.mock.calls[0]![0]).toMatchObject({ place: '', folder: null, query: 'draft' });
  search(served, '');
  expect(names(served)).toEqual(['Old', 'Annual report.pdf', 'Budget.xlsx', 'Photo.png']);
});

it('is used with the keyboard: arrows move, Space chooses, Enter opens a folder or confirms, Backspace goes up', async () => {
  const picker = await opened(storage());
  const details = selections(picker);

  expect(rows(picker).map((each) => each.tabIndex)).toEqual([0, -1, -1, -1]);
  inside<TextFieldElement>(picker, '.search').focus();
  inside(picker, '.search').dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown' }));
  expect(picker.shadowRoot!.activeElement).toBe(row(picker, 'Old'));

  press(picker, 'Enter');
  await shows(picker, ['Draft.txt']);
  // The focus is in the folder's list.
  await vi.waitFor(() => expect(picker.shadowRoot!.activeElement).toBe(row(picker, 'Draft.txt')));
  press(picker, 'Backspace');
  await shows(picker, ['Old', 'Annual report.pdf', 'Budget.xlsx', 'Photo.png']);
  await vi.waitFor(() => expect(picker.shadowRoot!.activeElement).toBe(row(picker, 'Old')));

  press(picker, 'ArrowDown');
  press(picker, ' ');
  expect(chosen(picker)).toEqual(['a']);
  press(picker, 'End');
  expect(picker.shadowRoot!.activeElement).toBe(row(picker, 'Photo.png'));
  press(picker, 'Enter');
  expect(details.map(({ entries }) => entries)).toEqual([[photo]]);
  expect(picker.open).toBe(false);
});

it('chooses folders with `mode="folders"`: one of the list, or with none chosen the folder shown', async () => {
  const picker = await opened({ ...storage(), upload: () => Promise.resolve('new') }, 'mode="folders"');
  const details = selections(picker);

  expect(inside<DialogElement>(picker, '.dialog').heading).toBe('Choose a folder');
  expect(inside(picker, '.upload')).toBeNull();
  expect(row(picker, 'Budget.xlsx').ariaDisabled).toBe('true');
  // The place itself is no folder.
  expect(inside<ButtonElement>(picker, '.choose').disabled).toBe(true);

  row(picker, 'Budget.xlsx').click();
  expect(chosen(picker)).toEqual([]);
  row(picker, 'Old').click();
  expect(chosen(picker)).toEqual(['old']);
  inside(picker, '.choose').click();
  expect(details[0]!.entries).toEqual([old]);

  picker.open = true;
  await shows(picker, ['Old', 'Annual report.pdf', 'Budget.xlsx', 'Photo.png']);
  row(picker, 'Old').dispatchEvent(new MouseEvent('dblclick', { bubbles: true }));
  await shows(picker, ['Draft.txt']);
  inside(picker, '.choose').click();
  expect(details[1]).toEqual({
    entries: [{ id: 'old', kind: 'folder', name: 'Old' }],
    location: { place: '', folder: 'old', path: [{ id: 'old', name: 'Old' }] },
  });
});

it('uploads a file into the folder shown, lists the entries again and chooses the new one', async () => {
  const stored: FilePickerEntry[] = [];
  const upload = vi.fn<NonNullable<FilePickerService['upload']>>(({ file }) => {
    stored.push({ id: 'new', kind: 'file', name: file.name, size: file.size });

    return Promise.resolve('new');
  });

  const picker = await opened({
    list: (request) => Promise.resolve([...contentOf(request), ...(request.folder === 'old' ? stored : [])]),
    upload,
  });

  const details = selections(picker);
  const transfer = new DataTransfer();

  row(picker, 'Budget.xlsx').click();
  row(picker, 'Old').dispatchEvent(new MouseEvent('dblclick', { bubbles: true }));
  await shows(picker, ['Draft.txt']);

  transfer.items.add(new File(['Hello'], 'Notes.txt', { type: 'text/plain' }));
  inside(picker, '.upload').shadowRoot!.querySelector('[part~="root"]')!.dispatchEvent(
    new DragEvent('drop', { dataTransfer: transfer, bubbles: true, cancelable: true }),
  );

  await shows(picker, ['Draft.txt', 'Notes.txt']);
  expect(upload.mock.calls[0]![0]).toMatchObject({ place: '', folder: 'old', path: [{ id: 'old', name: 'Old' }] });
  // One file only: the uploaded one replaces the chosen one.
  expect(chosen(picker)).toEqual(['new']);

  inside(picker, '.choose').click();
  expect(details[0]!.entries.map(({ name }) => name)).toEqual(['Notes.txt']);
});

it('makes a folder where the service can: asked for its name, then listed with the tab stop', async () => {
  const made: FilePickerEntry[] = [];
  const createFolder = vi.fn<NonNullable<FilePickerService['createFolder']>>(({ name }) => {
    if (name === 'Old') {
      return Promise.reject(new Error('"Old" exists already.'));
    }

    made.push({ id: 'made', kind: 'folder', name });

    return Promise.resolve('made');
  });

  const picker = await opened({
    list: (request) => Promise.resolve([...contentOf(request), ...made]),
    createFolder,
  });

  const dialogHost = () => document.querySelector<HTMLElement>('[id^="internal-dialog-"] > *');
  const dialogButton = (label: string) =>
    vi.waitFor(() => {
      const button = [...(dialogHost()?.shadowRoot!.querySelectorAll<ButtonElement>('.action-button') ?? [])].find(
        (each) => each.textContent.trim() === label,
      );

      expect(button).toBeDefined();

      return button!;
    });

  const create = async (name: string) => {
    action(picker, 'newFolder').click();
    await dialogButton('Create');
    dialogHost()!.querySelector<TextFieldElement>('[name]')!.value = name;
    (await dialogButton('Create')).click();
  };

  await create('Old');
  // The service's refusal is shown.
  (await dialogButton('OK')).click();
  expect(names(picker)).not.toContain('New');
  await vi.waitFor(() => expect(dialogHost()).toBeNull(), { timeout: 3000 });

  await create('New');
  await shows(picker, ['New', 'Old', 'Annual report.pdf', 'Budget.xlsx', 'Photo.png']);
  expect(createFolder).toHaveBeenLastCalledWith({ place: '', folder: null, path: [], name: 'New' });
  expect(row(picker, 'New').tabIndex).toBe(0);
});

it('previews the entry with the tab stop: its name and what its columns say', async () => {
  const picker = await opened(storage(), 'preview', (element) => {
    element.columns = ['size', { id: 'owner', label: 'Owner', value: ({ kind }) => (kind === 'file' ? 'Mia' : '') }];
  });
  const facts = () => [...picker.shadowRoot!.querySelectorAll('.facts > *')].map((each) => each.textContent);

  // The app's column, in the details too.
  expect([...row(picker, 'Budget.xlsx').querySelectorAll('.cell')].map((cell) => cell.textContent)).toEqual([
    '4 kB',
    'Mia',
  ]);
  expect(inside(picker, '.preview-name').textContent).toBe('Old');
  expect(facts()).toEqual([]);

  row(picker, 'Budget.xlsx').click();
  expect(inside(picker, '.preview-name').textContent).toBe('Budget.xlsx');
  expect(facts()).toEqual(['Size', '4 kB', 'Owner', 'Mia']);
});

it('says why there are no entries, and loads again on request', async () => {
  const error = vi.spyOn(console, 'error').mockImplementation(() => {});
  const list = vi.fn<FilePickerService['list']>(() => Promise.reject(new Error('Offline')));
  const picker = await opened({ list });

  expect(inside(picker, '.message').textContent).toContain('This could not be loaded.');
  expect(error).toHaveBeenCalled();
  expect(inside(picker, '.status').textContent).toBe('');

  list.mockImplementation(() => Promise.resolve([]));
  inside(picker, '.retry').click();
  await vi.waitFor(() => expect(inside(picker, '.message').textContent).toBe('Nothing here'));
  error.mockRestore();
});

it('starts anew each time it opens; Cancel and Escape close it without a choice', async () => {
  const list = vi.fn(storage().list);
  const picker = await opened({ list });
  const details = selections(picker);

  row(picker, 'Budget.xlsx').click();
  row(picker, 'Old').dispatchEvent(new MouseEvent('dblclick', { bubbles: true }));
  await shows(picker, ['Draft.txt']);
  search(picker, 'dra');
  inside(picker, '.cancel').click();
  expect(picker.open).toBe(false);
  expect(picker.hasAttribute('open')).toBe(false);

  picker.open = true;
  await shows(picker, ['Old', 'Annual report.pdf', 'Budget.xlsx', 'Photo.png']);
  expect(chosen(picker)).toEqual([]);
  expect(inside<TextFieldElement>(picker, '.search').value).toBe('');
  expect(action(picker, 'back').disabled).toBe(true);
  expect(list).toHaveBeenCalledTimes(3);

  // The dialog's own close request.
  inside<DialogElement>(picker, '.dialog').shadowRoot!.querySelector('dialog')!.dispatchEvent(
    new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }),
  );
  await vi.waitFor(() => expect(picker.open).toBe(false));
  expect(details).toEqual([]);
});
