import { describe, expect, it, vi } from 'vitest';

import type { AppRootElement as AppRootType, FileUploadElement, MenuEntry, TextFieldElement } from 'picoui';
import { AppRootElement } from 'picoui';
import { createTheme } from 'picoui/themes';

import type { UploadedFile, UploadService } from '../main/index.js';
import { UploadManagerElement } from '../main/index.js';
import { click as clickDialogButton, closed, noteText, openDialog } from './dialog-helpers.js';

const TAG = 'test-upload-manager';

customElements.define(TAG, class extends UploadManagerElement {});
customElements.define('test-upload-manager-provider', class extends AppRootElement {});

const file = (name: string): UploadedFile => ({
  name,
  size: 2048,
  author: 'Admin',
  date: new Date(2026, 0, 2, 12),
  url: `https://example.com/${name}`,
});

function service(names: readonly string[]) {
  let current = [...names];

  return {
    list: vi.fn(() => Promise.resolve(current.map(file))),
    upload: vi.fn((_params: { file: File }): Promise<string | void> => Promise.resolve()),
    delete: vi.fn((name: string) => {
      current = current.filter((each) => each !== name);

      return Promise.resolve();
    }),
  };
}

// A service that stages: `upload` resolves `staged-<name>`.
function stagedService(names: readonly string[]) {
  return {
    ...service(names),
    upload: vi.fn(({ file: uploaded }: { file: File }) => Promise.resolve(`staged-${uploaded.name}`)),
    commit: vi.fn((_ids: readonly string[]) => Promise.resolve()),
    discard: vi.fn((_ids: readonly string[]) => Promise.resolve()),
  };
}

const tableOf = (manager: UploadManagerElement) => manager.shadowRoot!.querySelector<HTMLElement>('[part="table"]')!;

// The table's own parts (its shadow tree); the manager's content of the cells (the links) are the table's children.
const partsOf = (manager: UploadManagerElement) => tableOf(manager).shadowRoot!;

const textOf = (manager: UploadManagerElement) =>
  `${partsOf(manager).textContent ?? ''} ${tableOf(manager).textContent ?? ''}`;

const placeOf = (manager: UploadManagerElement) => manager.shadowRoot!.querySelector<HTMLElement>('.place')!;
const uploadOf = (manager: UploadManagerElement) => manager.shadowRoot!.querySelector<FileUploadElement>('.upload');

const toastsText = () => document.querySelector('.toasts-container')?.textContent ?? '';

async function mount(files: UploadService, set: (manager: UploadManagerElement) => void = () => {}) {
  const manager = document.createElement(TAG) as UploadManagerElement;

  set(manager);
  manager.service = files;
  document.body.append(manager);
  await vi.waitFor(() => expect(partsOf(manager).querySelector('[data-row-key]')).not.toBeNull());

  return manager;
}

// A click on one of the package's buttons (its inner button), or on a plain element.
function press(element: Element | null | undefined): void {
  expect(element).toBeTruthy();
  (element!.shadowRoot?.querySelector<HTMLElement>('button, input') ?? (element as HTMLElement)).click();
}

// A button of the manager (its own, or its table's) by its text or its accessible name.
function buttonOf(manager: UploadManagerElement, name: string): HTMLElement | undefined {
  const elements = [manager.shadowRoot!, partsOf(manager)].flatMap((root) => [
    ...root.querySelectorAll<HTMLElement>('*'),
  ]);

  return elements.find((element) =>
    element.localName.includes('-button-')
    && (element.textContent?.trim() === name || element.getAttribute('aria-label') === name)
  );
}

function selectRow(manager: UploadManagerElement, name: string): void {
  press(partsOf(manager).querySelector(`[data-row-key="${name}"] [data-select]`));
}

// The entries of the menu "Download" now (of the bar, or of the selection bar), sections flattened.
function downloadEntries(manager: UploadManagerElement): MenuEntry[] {
  return [...partsOf(manager).querySelectorAll<HTMLElement & { items?: readonly MenuEntry[] }>('*')]
    .filter((element) => element.items !== undefined && element.textContent?.trim() === 'Download')
    .flatMap((menu) => menu.items!)
    .flatMap((entry) => ('items' in entry ? entry.items : [entry]));
}

async function chooseDownload(manager: UploadManagerElement, label: string): Promise<void> {
  await vi.waitFor(() => expect(downloadEntries(manager).map((entry) => entry.label)).toContain(label));

  const entry = downloadEntries(manager).find((each) => each.label === label);

  if (entry !== undefined && 'onSelect' in entry) {
    entry.onSelect?.();
  }
}

// The files' URLs answer with a text (`missing…` with a 404); the saved downloads' names and the archives made.
function stubDownloads() {
  const saved: string[] = [];
  const archives: Blob[] = [];
  const fetch = vi.fn((url: string) =>
    Promise.resolve(url.includes('missing') ? new Response('', { status: 404 }) : new Response(`content of ${url}`))
  );

  vi.stubGlobal('fetch', fetch);

  const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function(this: HTMLAnchorElement) {
    saved.push(this.download);
  });

  const createObjectURL = vi.spyOn(URL, 'createObjectURL').mockImplementation((blob) => {
    archives.push(blob as Blob);

    return 'blob:archive';
  });

  const restore = () => {
    click.mockRestore();
    createObjectURL.mockRestore();
    vi.unstubAllGlobals();
  };

  return { saved, archives, fetch, restore };
}

function dropFile(manager: UploadManagerElement, name: string, upload = uploadOf(manager)): void {
  const dropzone = upload?.shadowRoot?.querySelector<HTMLElement>('[part="dropzone"]');
  const drop = new Event('drop', { bubbles: true, cancelable: true });

  Object.defineProperty(drop, 'dataTransfer', { value: { files: [new File(['x'], name)] } });
  expect(dropzone).toBeTruthy();
  dropzone!.dispatchEvent(drop);
}

describe('the upload manager', () => {
  it('lists the files of its service, with their size and author, under its heading', async () => {
    const manager = await mount(service(['b.pdf', 'a.pdf']), (element) => {
      element.heading = 'Attachments';
    });

    expect(textOf(manager)).toContain('Attachments');
    expect(textOf(manager)).toContain('a.pdf');
    expect(textOf(manager)).toContain('2 kB');
    expect(textOf(manager)).toContain('Admin');
    expect(tableOf(manager).querySelector<HTMLAnchorElement>('a[download="a.pdf"]')?.href).toBe(
      'https://example.com/a.pdf',
    );
  });

  it('is compact: 25 rows a page, sorted by name', async () => {
    const names = Array.from({ length: 30 }, (_, index) => `file-${String(29 - index).padStart(2, '0')}.pdf`);
    const manager = await mount(service(names));
    // The rows, as lines or as cards (by the table's width).
    const keys = [
      ...new Set(
        [...partsOf(manager).querySelectorAll<HTMLElement>('[data-row-key]')].map((row) => row.dataset['rowKey']),
      ),
    ];

    expect(keys).toHaveLength(25);
    expect(keys[0]).toBe('file-00.pdf');
    expect(tableOf(manager).getAttribute('density')).toBe('compact');
  });

  it('is empty without a service; a subclass sets the service from its own attribute', async () => {
    const files = service(['place.pdf']);

    customElements.define(
      'test-upload-manager-place',
      class extends UploadManagerElement {
        static readonly observedAttributes = ['place'];

        override attributeChangedCallback(name: string, old: string | null, value: string | null): void {
          super.attributeChangedCallback(name, old, value);

          if (name === 'place') {
            this.service = value === null ? null : files;
          }
        }
      },
    );

    const manager = document.createElement('test-upload-manager-place') as UploadManagerElement;

    document.body.append(manager);
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(files.list).not.toHaveBeenCalled();
    expect(placeOf(manager).hidden).toBe(true);

    manager.setAttribute('place', 'Main');
    await vi.waitFor(() => expect(textOf(manager)).toContain('place.pdf'));
    expect(placeOf(manager).hidden).toBe(false);
  });

  it('a property set before the element is defined is taken over; invalid ones throw', async () => {
    const plain = document.createElement('test-upload-manager-late') as UploadManagerElement;

    plain.uploadPosition = 'drawer';
    plain.fileTypes = ['pdf'];
    document.body.append(plain);
    customElements.define('test-upload-manager-late', class extends UploadManagerElement {});

    expect(plain.getAttribute('upload-position')).toBe('drawer');
    expect(plain.fileTypes).toEqual(['PDF']);

    const manager = document.createElement(TAG) as UploadManagerElement;

    expect(manager.uploadPosition).toBe('inline');
    expect(manager.uploadMode).toBe('direct');
    manager.setAttribute('upload-position', 'nowhere');
    expect(manager.uploadPosition).toBe('inline');
    expect(() => {
      manager.uploadPosition = 'nowhere' as 'inline';
    }).toThrow(RangeError);
    expect(() => {
      manager.uploadMode = 'later' as 'direct';
    }).toThrow(RangeError);
  });
});

describe('the downloads', () => {
  it('the selected files as one ZIP, each fetched from its URL; a gzipped TAR too', async () => {
    const { saved, archives, fetch, restore } = stubDownloads();
    const manager = await mount(service(['a.pdf', 'b.pdf']));

    selectRow(manager, 'a.pdf');
    selectRow(manager, 'b.pdf');
    await chooseDownload(manager, 'Selected files as ZIP');

    await vi.waitFor(() => expect(saved).toEqual(['download.zip']));
    expect(fetch.mock.calls.map(([url]) => url)).toEqual(['https://example.com/a.pdf', 'https://example.com/b.pdf']);
    expect(archives[0]?.type).toBe('application/zip');
    await vi.waitFor(() => expect(toastsText()).toContain('Packed 2 files as ZIP'));

    await chooseDownload(manager, 'Selected files as TAR.GZ');
    await vi.waitFor(() => expect(saved).toEqual(['download.zip', 'download.tar.gz']));
    expect(archives[1]?.type).toBe('application/gzip');
    restore();
  });

  it('one selected file as it is, gzipped, or in an archive; all files without a selection', async () => {
    const { saved, restore } = stubDownloads();
    const manager = await mount(service(['a.pdf', 'b.pdf']));

    // One menu: of all files in the bar, of the selected ones in the selection bar.
    expect(downloadEntries(manager).map((entry) => entry.label)).toEqual(['All files as ZIP', 'All files as TAR.GZ']);

    selectRow(manager, 'a.pdf');
    await vi.waitFor(() =>
      expect(downloadEntries(manager).map((entry) => entry.label)).toEqual([
        'Selected file',
        'Selected file as GZ',
        'Selected file as ZIP',
        'Selected file as TAR.GZ',
      ])
    );

    await chooseDownload(manager, 'Selected file');
    expect(saved).toEqual(['a.pdf']);
    await chooseDownload(manager, 'Selected file as GZ');
    await vi.waitFor(() => expect(saved).toEqual(['a.pdf', 'a.pdf.gz']));

    selectRow(manager, 'a.pdf');
    await chooseDownload(manager, 'All files as ZIP');
    await vi.waitFor(() => expect(saved).toEqual(['a.pdf', 'a.pdf.gz', 'download.zip']));
    restore();
  });

  it('tells when a file cannot be fetched, and saves nothing', async () => {
    const { saved, restore } = stubDownloads();
    const manager = await mount(service(['missing.pdf']));

    await chooseDownload(manager, 'All files as ZIP');
    await vi.waitFor(() => expect(toastsText()).toContain('Could not download: missing.pdf: 404'));
    expect(saved).toEqual([]);
    restore();
  });
});

describe('the upload', () => {
  it('a file dropped on the dropzone goes to the service, and the table loads again', async () => {
    const files = service(['a.pdf']);
    const manager = await mount(files);

    dropFile(manager, 'new.txt');
    await vi.waitFor(() =>
      expect(files.upload).toHaveBeenCalledWith(expect.objectContaining({ file: expect.any(File) }))
    );
    await vi.waitFor(() => expect(files.list).toHaveBeenCalledTimes(2));
    expect(buttonOf(manager, 'Upload')).toBeUndefined();
  });

  it('staged inline: the uploaded files wait for "Add files", or "Discard"', async () => {
    const files = stagedService(['a.pdf']);
    const manager = await mount(files, (element) => {
      element.uploadMode = 'staged';
    });

    dropFile(manager, 'one.txt');
    await vi.waitFor(() => expect(buttonOf(manager, 'Add one file')).toBeDefined());
    expect(files.list).toHaveBeenCalledTimes(1);

    press(buttonOf(manager, 'Add one file'));
    await vi.waitFor(() => expect(files.commit).toHaveBeenCalledWith(['staged-one.txt']));
    await vi.waitFor(() => expect(files.list).toHaveBeenCalledTimes(2));
    await vi.waitFor(() => expect(toastsText()).toContain('Added one file'));

    dropFile(manager, 'two.txt');
    await vi.waitFor(() => expect(buttonOf(manager, 'Add one file')).toBeDefined());
    press(buttonOf(manager, 'Discard'));
    await vi.waitFor(() => expect(files.discard).toHaveBeenCalledWith(['staged-two.txt']));
    expect(files.commit).toHaveBeenCalledTimes(1);
  });

  it('staged: discarded when the manager leaves the page; staged needs the service\'s commit', async () => {
    const files = stagedService(['a.pdf']);
    const manager = await mount(files, (element) => {
      element.uploadMode = 'staged';
    });

    dropFile(manager, 'one.txt');
    await vi.waitFor(() => expect(buttonOf(manager, 'Add one file')).toBeDefined());
    manager.remove();
    await vi.waitFor(() => expect(files.discard).toHaveBeenCalledWith(['staged-one.txt']));

    // Thrown when the table is set up (at the next render): the page gets it as an `error` event.
    const direct = await mount(service(['a.pdf']));
    const errors: unknown[] = [];

    const onError = (event: ErrorEvent) => {
      errors.push(event.error);
      event.preventDefault();
    };

    window.addEventListener('error', onError);
    direct.uploadMode = 'staged';
    await vi.waitFor(() => expect(errors[0]).toBeInstanceOf(TypeError));
    window.removeEventListener('error', onError);
  });

  it('in a drawer: an Upload action opens it with the file upload, which goes back when it closes', async () => {
    const files = service(['a.pdf']);
    const manager = await mount(files, (element) => {
      element.uploadPosition = 'drawer';
    });
    const upload = uploadOf(manager)!;

    expect(placeOf(manager).hidden).toBe(true);
    press(buttonOf(manager, 'Upload'));
    await openDialog();
    expect(upload.getRootNode()).toBe(document);

    dropFile(manager, 'new.txt', upload);
    await vi.waitFor(() => expect(files.upload).toHaveBeenCalled());

    await clickDialogButton('Close');
    await closed();
    expect(upload.getRootNode()).toBe(manager.shadowRoot);
    expect(placeOf(manager).hidden).toBe(true);
  });

  it('staged in the drawer: Apply commits the uploaded files', async () => {
    const files = stagedService(['a.pdf']);
    const manager = await mount(files, (element) => {
      element.uploadPosition = 'drawer';
      element.uploadMode = 'staged';
    });
    const upload = uploadOf(manager)!;

    press(buttonOf(manager, 'Upload'));
    await openDialog();
    dropFile(manager, 'one.txt', upload);
    await vi.waitFor(() => expect(files.upload).toHaveBeenCalled());
    await vi.waitFor(() => expect(upload.items[0]?.status).toBe('done'));

    await clickDialogButton('Apply');
    await closed();
    expect(files.commit).toHaveBeenCalledWith(['staged-one.txt']);
  });
});

describe('rename and delete', () => {
  it('renames in a prompt, the service\'s refusal its note; no Rename without the service\'s rename', async () => {
    const rename = vi.fn((_name: string, newName: string) =>
      newName === 'taken.pdf' ? Promise.reject(new Error('The name is taken.')) : Promise.resolve()
    );
    const manager = await mount({ ...service(['a.pdf']), rename });

    press(buttonOf(manager, 'Rename'));
    await openDialog();

    const field = document.querySelector<TextFieldElement>('form [name="value"]')!;

    // The name is selected without its extension: typing keeps it.
    expect(field.value).toBe('a.pdf');
    await vi.waitFor(() => expect([field.selectionStart, field.selectionEnd]).toEqual([0, 1]));
    field.value = 'taken.pdf';
    await clickDialogButton('Rename');
    await vi.waitFor(() => expect(noteText()).toBe('The name is taken.'));

    field.value = '  ';
    await clickDialogButton('Rename');
    await vi.waitFor(() => expect(noteText()).toBe('Please enter a name.'));

    field.value = 'b.pdf';
    await clickDialogButton('Rename');
    await closed();
    expect(rename).toHaveBeenLastCalledWith('a.pdf', 'b.pdf');
    await vi.waitFor(() => expect(toastsText()).toContain('"b.pdf" renamed'));

    const plain = await mount(service(['c.pdf']));

    expect(buttonOf(plain, 'Rename')).toBeUndefined();
    expect(buttonOf(plain, 'Delete file')).toBeDefined();
  });

  it('delete asks first, then deletes, tells it and loads again', async () => {
    const files = service(['a.pdf', 'b.pdf']);
    const manager = await mount(files);

    press(buttonOf(manager, 'Delete file'));
    await openDialog();
    expect(document.body.textContent).toContain('Delete "a.pdf"? This cannot be undone.');
    await clickDialogButton('Cancel');
    await closed();
    expect(files.delete).not.toHaveBeenCalled();

    selectRow(manager, 'a.pdf');
    selectRow(manager, 'b.pdf');
    await vi.waitFor(() => expect(buttonOf(manager, 'Delete')).toBeDefined());
    press(buttonOf(manager, 'Delete'));
    await openDialog();
    expect(document.body.textContent).toContain('Delete these 2 files?');
    await clickDialogButton('Delete');
    await closed();
    expect(files.delete.mock.calls.map(([name]) => name)).toEqual(['a.pdf', 'b.pdf']);
    await vi.waitFor(() => expect(toastsText()).toContain('Deleted 2 files'));
  });
});

describe('the context menu', () => {
  it('has each action once, for one row and for several', async () => {
    const manager = await mount({ ...service(['a.pdf', 'b.pdf', 'c.pdf']), rename: () => Promise.resolve() });

    await vi.waitFor(() => expect(textOf(manager)).toContain('c.pdf'));

    const menuOf = async (name: string) => {
      const row = partsOf(manager).querySelector(`[data-row-key="${name}"]`)!;

      row.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true, button: 2 }));

      const menu = partsOf(manager).querySelector<HTMLElement & { items: readonly MenuEntry[] }>(
        '.data-table__context-menu',
      )!;

      return menu.items.flatMap((entry) => ('items' in entry ? entry.items : [entry]));
    };

    const entries = await menuOf('a.pdf');
    const download = entries.find((entry) => entry.label === 'Download')!;
    const downloads = ('submenu' in download ? download.submenu : [])
      .flatMap((entry) => ('items' in entry ? entry.items : [entry]));

    expect(entries.map((entry) => entry.label)).toEqual(['Rename', 'Delete', 'Download']);
    expect(downloads.map((entry) => entry.label)).toEqual([
      'Selected file',
      'Selected file as GZ',
      'Selected file as ZIP',
      'Selected file as TAR.GZ',
      'All files as ZIP',
      'All files as TAR.GZ',
    ]);

    selectRow(manager, 'b.pdf');
    await vi.waitFor(() => expect(textOf(manager)).toContain('2 selected'));
    expect((await menuOf('b.pdf')).map((entry) => entry.label)).toEqual(['Delete', 'Download']);
  });
});

describe('the provider', () => {
  it('its theme reaches the file upload, also after a change; its texts the manager', async () => {
    const provider = document.createElement('test-upload-manager-provider') as AppRootType;
    const GERMAN: Record<string, string> = { columnName: 'Dateiname', sizeSmall: 'Klein' };
    const listeners = new Set<() => void>();
    let language = 'en';

    provider.theme = createTheme({ dividerColor: 'rgb(1, 2, 3)' });
    provider.i18n = {
      currentLocale: () => language,
      translate: (
        namespace,
        key,
      ) => (namespace === 'uiUploadManager' && language === 'de' ? (GERMAN[key] ?? null) : null),
      onChange: (listener) => {
        listeners.add(listener);

        return () => listeners.delete(listener);
      },
    };

    const manager = document.createElement(TAG) as UploadManagerElement;

    manager.service = service(['a.pdf']);
    provider.append(manager);
    document.body.append(provider);
    await vi.waitFor(() => expect(textOf(manager)).toContain('a.pdf'));

    const border = () => getComputedStyle(uploadOf(manager)!.shadowRoot!.querySelector('.root')!).borderTopColor;

    const upload = uploadOf(manager)!;

    expect(border()).toBe('rgb(1, 2, 3)');
    provider.theme = createTheme({ dividerColor: 'rgb(3, 2, 1)' });
    await vi.waitFor(() => expect(border()).toBe('rgb(3, 2, 1)'));
    expect(uploadOf(manager)).toBe(upload);

    expect(textOf(manager)).toContain('Name');
    language = 'de';
    listeners.forEach((listener) => listener());
    await vi.waitFor(() => expect(textOf(manager)).toContain('Dateiname'));
  });
});
