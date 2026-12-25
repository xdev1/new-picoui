import type { FileCriteria, FileSortKey, Paging, Sort } from '../../main/file-center/domain/index.js';
import { fileKinds, fileSortKeys } from '../../main/file-center/domain/index.js';
import type { StorageChanges, StorageLevel } from '../../main/file-center/infra/http/api.js';
import { FileCenterError } from './file-center-error.js';
import type { ModifiedRange } from './file-library.js';

export { bodyOf, criteriaOf, idsOf, modifiedRangeOf, pagingOf, sortOf, storageChangesOf, textOf };

// A request's parts, checked: what is wrong is `invalid`.

type Body = Partial<Record<string, unknown>>;

const levels: readonly unknown[] = ['view', 'edit'] satisfies readonly StorageLevel[];

async function bodyOf(request: Request): Promise<Body> {
  const body: unknown = await request.json().catch(() => null);

  return isObject(body) ? body : invalid();
}

const textOf = (value: unknown): string => typeof value === 'string' ? value : invalid();

/** Each once. */
function idsOf({ ids }: Body): readonly string[] {
  return Array.isArray(ids) ? [...new Set(ids.map(textOf))] : invalid();
}

function storageChangesOf({ name, access }: Body): StorageChanges {
  if (access !== undefined && !(isObject(access) && Object.values(access).every((level) => levels.includes(level)))) {
    return invalid();
  }

  return {
    ...(name === undefined ? {} : { name: textOf(name) }),
    ...(access === undefined ? {} : { access: access as NonNullable<StorageChanges['access']> }),
  };
}

function criteriaOf(params: URLSearchParams): FileCriteria {
  const folderId = params.get('folderId');
  const text = params.get('text');

  return {
    ...(folderId === null ? {} : { folderId }),
    ...(text === null ? {} : { text }),
    kinds: params.getAll('kind').map((kind) => fileKinds.find((each) => each === kind) ?? invalid()),
    owners: params.getAll('owner'),
    ...(params.has('favorite') ? { favorite: true } : {}),
  };
}

/** `from` and `before`: moments, as the browser knows where the user's days begin. */
function modifiedRangeOf(params: URLSearchParams): ModifiedRange {
  const from = momentOf(params.get('from'));
  const before = momentOf(params.get('before'));

  return { ...(from === undefined ? {} : { from }), ...(before === undefined ? {} : { before }) };
}

/** `sort=name:asc`. */
function sortOf(params: URLSearchParams): Sort<FileSortKey> | undefined {
  const sort = params.get('sort');

  if (sort === null) {
    return undefined;
  }

  const [name, direction] = sort.split(':');
  const key = fileSortKeys.find((each) => each === name);

  return key !== undefined && (direction === 'asc' || direction === 'desc') ? { key, direction } : invalid();
}

function pagingOf(params: URLSearchParams): Paging {
  const offset = Number(params.get('offset') ?? 0);
  const limit = Number(params.get('limit') ?? Number.MAX_SAFE_INTEGER);

  return [offset, limit].every((value) => Number.isSafeInteger(value) && value >= 0) ? { offset, limit } : invalid();
}

const momentOf = (text: string | null): string | undefined =>
  text === null ? undefined : Number.isNaN(Date.parse(text)) ? invalid() : new Date(text).toISOString();

const isObject = (value: unknown): value is Body =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

function invalid(): never {
  throw new FileCenterError('invalid');
}
