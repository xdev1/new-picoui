import type { ActionSeparator, TableActions, TableColumns, TableFilters } from 'picoui';
import { dateRangeFilter, generalAction, multiRowAction, selectFilter, singleRowAction, textFilter } from 'picoui';

import type { ArchiveFormat } from './downloads.js';
import { archiveFormats, archives, downloadFile } from './downloads.js';
import { formatDate, formatSize } from './format.js';
import { icons } from './icons.js';
import type { Localizer } from './texts/localizer.js';
import type { UploadedFileRow } from './uploaded-files.js';
import { sizeClasses } from './uploaded-files.js';

export type { FileCommands };
export { fileActions, fileColumns, fileFilters };

/** What the table's actions do. */
type FileCommands = {
  /** Opens the drawer; `null`: the upload is below the table. */
  upload: (() => void) | null;
  /** `null`: the service cannot. */
  rename: ((row: UploadedFileRow) => void) | null;
  remove: (rows: readonly UploadedFileRow[]) => void;
  download: (rows: readonly UploadedFileRow[], format: ArchiveFormat) => void;
  downloadGzipped: (row: UploadedFileRow) => void;
  /** Every file of the service, not only the page's. */
  downloadAll: (format: ArchiveFormat) => void;
  selectedCount: () => number;
};

const sizeTexts = { small: 'sizeSmall', medium: 'sizeMedium', large: 'sizeLarge' } as const;

const separator: ActionSeparator = { type: 'separator' };

// `text` and `locale` are asked at each call: the table calls its functions again when the language changes.
function fileColumns(text: Localizer, locale: () => string): TableColumns<UploadedFileRow> {
  return [
    {
      key: 'name',
      header: () => text('columnName', null),
      width: 2.6,
      sortable: true,
      render: downloadLink,
    },
    {
      key: 'type',
      header: () => text('columnType', null),
      width: 1,
      sortable: true,
    },
    {
      key: 'size',
      header: () => text('columnSize', null),
      width: 1.2,
      sortable: true,
      align: 'end',
      render: (row) => formatSize(row.size, locale()),
    },
    {
      key: 'date',
      header: () => text('columnDate', null),
      width: 2.5,
      sortable: true,
      wrap: true,
      render: (row) => formatDate(row.date, locale()),
    },
    {
      key: 'author',
      header: () => text('columnAuthor', null),
      width: 1.6,
      sortable: true,
    },
  ];
}

// The labels of the sizes are in the language now: made again when it changes.
function fileFilters(text: Localizer, fileTypes: readonly string[]): TableFilters {
  return {
    name: textFilter(),
    ...(fileTypes.length > 0 && { type: selectFilter({ options: fileTypes, multiple: true }) }),
    size: selectFilter({
      options: sizeClasses.map(({ value }) => ({ value, label: text(sizeTexts[value], null) })),
      multiple: true,
    }),
    date: dateRangeFilter(),
    author: textFilter(),
  };
}

function fileActions(text: Localizer, commands: FileCommands): TableActions<UploadedFileRow> {
  const { upload, rename, remove, download, downloadGzipped, downloadAll, selectedCount } = commands;
  const allLabel = (format: ArchiveFormat) => () => text('downloadAll', { format: archives[format].label });

  return [
    ...(upload === null ? [] : [
      generalAction('upload', upload, {
        label: () => text('upload', null),
        icon: icons.upload,
        variant: 'primary',
      }),
    ]),
    multiRowAction<UploadedFileRow>('delete', remove, {
      icon: icons.delete,
      tip: () => text('delete', null),
      danger: true,
    }),
    {
      type: 'menu',
      key: 'download',
      label: () => text('download', null),
      icon: icons.download,
      actions: [
        singleRowAction<UploadedFileRow>('download-selected-file', downloadFile, {
          label: () => text('downloadSelectedFile', null),
          show: 'toolbar',
        }),
        // gzip holds one file: only for a single one.
        singleRowAction<UploadedFileRow>('download-selected-file-gz', downloadGzipped, {
          label: () => text('downloadSelectedFileGz', null),
          show: 'toolbar',
        }),
        separator,
        ...archiveFormats.map((format) =>
          multiRowAction<UploadedFileRow>(`download-selected-${format}`, (rows) => download(rows, format), {
            label: () => text('downloadSelected', { count: selectedCount(), format: archives[format].label }),
          })
        ),
        separator,
        ...archiveFormats.map((format) =>
          generalAction(`download-all-${format}`, () => downloadAll(format), { label: allLabel(format) })
        ),
      ],
    },
    // Not in the context menu: "Selected file" of the menu "Download" is there.
    singleRowAction<UploadedFileRow>('download-one', downloadFile, {
      icon: icons.download,
      tip: () => text('download', null),
      show: 'column',
      contextMenu: false,
    }),
    ...(rename === null ? [] : [
      singleRowAction<UploadedFileRow>('rename', rename, {
        icon: icons.rename,
        label: () => text('rename', null),
        tip: () => text('renameTitle', null),
        show: 'column',
      }),
    ]),
    // Not in the context menu: the selection's "Delete" is there.
    singleRowAction<UploadedFileRow>('delete-one', (row) => remove([row]), {
      icon: icons.delete,
      tip: () => text('deleteOne', null),
      danger: true,
      show: 'column',
      contextMenu: false,
    }),
  ];
}

function downloadLink({ url, name }: UploadedFileRow): HTMLAnchorElement {
  const link = document.createElement('a');

  link.href = url;
  link.download = name;
  link.textContent = name;

  return link;
}
