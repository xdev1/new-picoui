import type { FileItem, FileStatus, UiParams, UiTextKey } from '../../index.js';
import { constant } from '../shared/utils.js';

export type { Action, Invalidity, Limits, Localizer, StatusIcon };
export { actionsOf, actionTexts, formatSize, hintsOf, invalidityOf, statusIconOf, statusTextOf };

// The texts in the adapter's language (the package's localizer), and a size in its locale.
type Localizer = {
  readonly text: <K extends UiTextKey>(key: K, params: UiParams[K]) => string;
  readonly formatSize: (bytes: number) => string;
};

// The actions of a row.
type Action = 'upload' | 'cancel' | 'stop' | 'retry' | 'remove';

// The icon in the first column of a row, when it shows no preview.
type StatusIcon = 'file' | 'spinner' | 'done' | 'warning';

// Why the element is invalid as a form control: the key of its message.
type Invalidity = 'fileUploadValidationFailed' | 'fileUploadValidationPending' | 'fileUploadValidationRequired';

type Limits = {
  accept: string;
  maxFiles: number;
  maxFileSize: number;
};

const ACTIONS = constant(
  {
    ready: ['upload', 'remove'],
    queued: ['cancel'],
    uploading: ['stop'],
    done: ['remove'],
    error: ['retry', 'remove'],
    aborted: ['retry', 'remove'],
    rejected: ['remove'],
  } as const satisfies Record<FileStatus, readonly Action[]>,
);

// The label of each action.
const actionTexts = constant(
  {
    upload: 'fileUploadUpload',
    cancel: 'fileUploadCancel',
    stop: 'fileUploadStop',
    retry: 'fileUploadRetry',
    remove: 'fileUploadRemove',
  } as const satisfies Record<Action, UiTextKey>,
);

const sizeUnits = constant(['byte', 'kilobyte', 'megabyte', 'gigabyte', 'terabyte']);

// A size in bytes with the unit that fits (1 kB = 1024 bytes), in the locale.
function formatSize(bytes: number, locale: string): string {
  let value = bytes;
  let unit = 0;

  while (value >= 1024 && unit < sizeUnits.length - 1) {
    value /= 1024;
    unit++;
  }

  return new Intl.NumberFormat(locale, {
    style: 'unit',
    unit: sizeUnits[unit] ?? 'byte',
    unitDisplay: 'short',
    maximumFractionDigits: unit === 0 ? 0 : 1,
  }).format(value);
}

function actionsOf(status: FileStatus): readonly Action[] {
  return ACTIONS[status];
}

const STATUS_ICONS = constant(
  {
    ready: 'file',
    queued: 'file',
    uploading: 'spinner',
    done: 'done',
    error: 'warning',
    aborted: 'file',
    rejected: 'warning',
  } as const satisfies Record<FileStatus, StatusIcon>,
);

function statusIconOf(status: FileStatus): StatusIcon {
  return STATUS_ICONS[status];
}

// The hints below the drop area: only for the limits that are set.
function hintsOf(limits: Limits, { text, formatSize }: Localizer): readonly string[] {
  const { accept, maxFiles, maxFileSize } = limits;

  return [
    accept.trim()
      ? text('fileUploadHintAccept', { types: accept.split(',').map((type) => type.trim()).join(', ') })
      : undefined,
    Number.isFinite(maxFiles) ? text('fileUploadHintMaxFiles', { count: maxFiles }) : undefined,
    Number.isFinite(maxFileSize) ? text('fileUploadHintMaxFileSize', { size: formatSize(maxFileSize) }) : undefined,
  ].filter((hint) => hint !== undefined);
}

function statusTextOf(item: FileItem, limits: Limits, { text, formatSize }: Localizer): string {
  switch (item.status) {
    case 'ready':
      return text('fileUploadStatusReady', null);
    case 'queued':
      return text('fileUploadStatusQueued', null);
    case 'uploading':
      return text('fileUploadStatusUploading', { percent: Math.round(item.progress * 100) });
    case 'done':
      return text('fileUploadStatusDone', null);
    case 'error':
      return text('fileUploadStatusError', null);
    case 'aborted':
      return text('fileUploadStatusAborted', null);
    case 'rejected':
      switch (item.rejection ?? 'type') {
        case 'type':
          return text('fileUploadRejectedType', null);
        case 'size':
          return text('fileUploadRejectedSize', { size: formatSize(limits.maxFileSize) });
        case 'count':
          return text('fileUploadRejectedCount', { count: limits.maxFiles });
      }
  }
}

// The first failing check wins: failed files, then unfinished ones, then `required` without a done file. Rejected files
// never make the element invalid.
function invalidityOf(items: readonly FileItem[], required: boolean): Invalidity | undefined {
  const has = (...statuses: readonly FileStatus[]) => items.some((item) => statuses.includes(item.status));

  if (has('error', 'aborted')) {
    return 'fileUploadValidationFailed';
  }

  if (has('ready', 'queued', 'uploading')) {
    return 'fileUploadValidationPending';
  }

  return required && !has('done') ? 'fileUploadValidationRequired' : undefined;
}
