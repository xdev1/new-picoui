import type {
  AnyEntity,
  Data,
  EntityMap,
  FileValue,
  FilterDefinition,
  NameOf,
  Page,
  UploadOptions,
  UserRecord,
  WriteError,
  WriteResult,
} from '../api/index.js';
import type { DocumentEntity, FileSystem, FolderEntity, ListOptions } from './api.js';
import type { DocumentRecord, FolderRecord, Found, FoundFile, FoundFolder } from './entries.js';
import { bestOf, fileEntry, folderEntry, parentPath } from './entries.js';
import { splitPath } from './paths.js';

export { fileSystem };

// The data without the app's types, which are only known where `fileSystem()` is called.
type PlainData = {
  find<R>(entity: AnyEntity, query: { readonly where: object; readonly sort: string }): Promise<Page<R>>;
  get<R>(entity: AnyEntity, id: string): Promise<R | undefined>;
  create<R>(entity: AnyEntity, values: object): Promise<WriteResult<R>>;
  update<R>(entity: AnyEntity, id: string, changes: object): Promise<WriteResult<R>>;
  remove(entity: AnyEntity, ids: readonly string[]): Promise<WriteResult<undefined>>;
  upload(file: File, options: UploadOptions): Promise<FileValue>;
  discard(files: readonly FileValue[]): Promise<void>;
  fileUrl(entity: AnyEntity, id: string, path: string): Promise<string | undefined>;
};

/** A folder that a path leads to: its id (none for the top), and the ids of all on the way. */
type Place = { readonly id: string | undefined; readonly path: string; readonly way: readonly string[] };

const top: Place = Object.freeze({ id: undefined, path: '/', way: [] });

const inside = ({ way }: Place, { path, record: { id } }: FoundFolder): Place => ({ id, path, way: [...way, id] });

const refused = (error: WriteError) => ({ ok: false, error }) as const;
const notFound = refused({ kind: 'notFound' });
const taken = (field: 'name' | 'file.name') => refused({ kind: 'invalid', problems: [{ field, code: 'unique' }] });

/** A written record as its entry. */
const entryOf = <R, E>(result: WriteResult<R>, entry: (parent: string, record: R) => E, parent: string) =>
  result.ok ? { ok: true, value: entry(parent, result.value) } as const : result;

/**
 * Two entities as folders and files: short forms of the data's own calls, by paths.
 *
 * ```ts
 * const folder = entity(FolderId, {
 *   fields: { name: text({ required: true }), parent: partOf(FolderId, { required: false }) },
 * });
 *
 * const document = entity(DocumentId, {
 *   fields: { folder: partOf(FolderId), file: file({ required: true }) },
 * });
 *
 * const fs = fileSystem(data, { folder, document });
 *
 * await fs.createFolder('/Contracts/2027');
 * await fs.write('/Contracts/2027/plan.pdf', file);
 * await fs.list('/Contracts', { recursive: true });
 * ```
 *
 * It adds no rule to the domain: who changes the records by the data itself may give two the same
 * name.
 */
function fileSystem<
  M extends EntityMap,
  X extends FilterDefinition,
  A extends string,
  F extends M[keyof M] & FolderEntity,
  D extends M[keyof M] & DocumentEntity,
>(
  data: Data<M, X, A>,
  { folder, document }: { readonly folder: F; readonly document: D },
): FileSystem<UserRecord<M, F, A>, UserRecord<M, D, A>> {
  checkRelation(folder, 'parent', folder, false);
  checkRelation(document, 'folder', folder);

  const plain = data as unknown as PlainData;

  const foldersAre = async (where: object) => (await plain.find<FolderRecord>(folder, { where, sort: 'name' })).records;

  const documentsAre = async (where: object) =>
    (await plain.find<DocumentRecord>(document, { where, sort: 'file.name' })).records;

  const folderNamed = async ({ id, path }: Place, name: string) => {
    const records = await foldersAre({ parent: id ?? { empty: true }, name });

    return bestOf(records.map((record) => folderEntry(path, record)), name);
  };

  const fileNamed = async ({ id, path }: Place, name: string) => {
    const records = await documentsAre({ folder: id ?? { empty: true }, 'file.name': name });

    return bestOf(records.map((record) => fileEntry(path, record)), name);
  };

  const childOf = async (place: Place, name: string): Promise<Found | undefined> => {
    const [asFolder, asFile] = await Promise.all([folderNamed(place, name), fileNamed(place, name)]);

    return asFolder ?? asFile;
  };

  const placeOf = async (names: readonly string[]): Promise<Place | undefined> => {
    let place = top;

    for (const name of names) {
      const next = await folderNamed(place, name);

      if (next === undefined) {
        return undefined;
      }

      place = inside(place, next);
    }

    return place;
  };

  /** The last name of a path and the folder it is in, if that is there. */
  const targetOf = async (path: string) => {
    const names = splitPath(path);
    const name = names.at(-1);

    if (name === undefined) {
      throw new RangeError('The top ("/") is no folder that is read or changed itself.');
    }

    return { name, place: await placeOf(names.slice(0, -1)) };
  };

  // Up from a folder to the top, as it is now. Where that is not to be seen, the path known before.
  const pathOf = async (id: string | undefined, before: string): Promise<string> => {
    const names: string[] = [];
    const seen = new Set<string>();
    let next = id;

    while (next !== undefined) {
      const record = seen.has(next) ? undefined : await plain.get<FolderRecord>(folder, next);

      if (record === undefined) {
        return before;
      }

      seen.add(next);
      names.unshift(record.name);
      next = record.parent;
    }

    return `/${names.join('/')}`;
  };

  const folderNow = async ({ path, record: { id } }: FoundFolder) => {
    const record = await plain.get<FolderRecord>(folder, id);

    return record && folderEntry(await pathOf(record.parent, parentPath(path)), record);
  };

  const fileNow = async ({ path, record: { id } }: FoundFile) => {
    const record = await plain.get<DocumentRecord>(document, id);

    return record && fileEntry(await pathOf(record.folder, parentPath(path)), record);
  };

  const stat = async (of: string | Found): Promise<Found | undefined> => {
    if (of === '/') {
      return undefined;
    }

    if (typeof of === 'string') {
      const { name, place } = await targetOf(of);

      return place && childOf(place, name);
    }

    return of.kind === 'folder' ? folderNow(of) : fileNow(of);
  };

  // An entry is taken as it is: what is asked with its id finds out whether it is still there.
  const given = async (of: string | Found) => (typeof of === 'string' ? stat(of) : of);

  const list = async (
    from: string | FoundFolder,
    options: ListOptions<FolderRecord, DocumentRecord> = {},
  ): Promise<readonly Found[]> => {
    const { recursive = false, kind, fileFilter = () => true, folderFilter = () => true } = options;
    const start = typeof from === 'string' ? await placeOf(splitPath(from)) : inside(top, from);

    if (start === undefined) {
      return [];
    }

    // What is in a folder, by its id.
    const folders = new Map<string | undefined, FoundFolder[]>();
    const files = new Map<string | undefined, FoundFile[]>();

    // Level by level: two queries for each, however many folders it has.
    let level = new Map([[start.id, start.path]]);

    while (level.size > 0) {
      const ids = [...level.keys()];
      const within = ids[0] === undefined ? { empty: true } : { in: ids };
      const next = new Map<string | undefined, string>();

      const [subfolders, documents] = await Promise.all([
        recursive || kind !== 'file' ? foldersAre({ parent: within }) : [],
        kind === 'folder' ? [] : documentsAre({ folder: within }),
      ]);

      for (const record of subfolders) {
        const entry = folderEntry(level.get(record.parent) ?? '/', record);

        // One that is within itself would be gone through for ever.
        if (record.id !== start.id && !folders.has(record.id) && folderFilter(entry)) {
          folders.getOrInsertComputed(record.parent, () => []).push(entry);
          next.set(record.id, entry.path);
        }
      }

      for (const record of documents) {
        const entry = fileEntry(level.get(record.folder) ?? '/', record);

        if (fileFilter(entry)) {
          files.getOrInsertComputed(record.folder, () => []).push(entry);
        }
      }

      level = recursive ? next : new Map();
    }

    const allIn = (id: string | undefined): readonly Found[] => [
      ...(folders.get(id) ?? []).flatMap((entry) => [...(kind === 'file' ? [] : [entry]), ...allIn(entry.record.id)]),
      ...(files.get(id) ?? []),
    ];

    return allIn(start.id);
  };

  const createFolder = async (path: string): Promise<WriteResult<FoundFolder>> => {
    let place = top;
    let last: FoundFolder | undefined;

    for (const name of splitPath(path)) {
      const found = await childOf(place, name);

      if (found?.kind === 'file') {
        return taken('name');
      }

      const made = found === undefined
        ? entryOf(await plain.create<FolderRecord>(folder, { name, parent: place.id }), folderEntry, place.path)
        : { ok: true, value: found } as const;

      if (!made.ok) {
        return made;
      }

      last = made.value;
      place = inside(place, last);
    }

    if (last === undefined) {
      throw new RangeError('The top ("/") is always there.');
    }

    return { ok: true, value: last };
  };

  /** Uploads a content for a record, and gives it up again where the record is not saved. */
  const saveWith = async (
    content: File,
    options: UploadOptions | undefined,
    save: (file: FileValue) => Promise<WriteResult<DocumentRecord>>,
  ) => {
    const file = await plain.upload(content, options ?? {});
    let isSaved = false;

    try {
      const result = await save(file);

      isSaved = result.ok;

      return result;
    } finally {
      if (!isSaved) {
        await plain.discard([file]);
      }
    }
  };

  const write = async (
    to: string | FoundFile,
    content: File,
    options?: UploadOptions,
  ): Promise<WriteResult<FoundFile>> => {
    const target = typeof to === 'string' ? await targetOf(to) : undefined;
    const found = typeof to === 'string'
      ? target?.place && await childOf(target.place, target.name)
      : await fileNow(to);

    if (found?.kind === 'folder') {
      return taken('file.name');
    }

    if (found !== undefined) {
      const { name, path, record } = found;
      const result = await saveWith(
        content,
        options,
        (file) => plain.update(document, record.id, { file: { ...file, name } }),
      );

      return entryOf(result, fileEntry, parentPath(path));
    }

    if (target?.place === undefined) {
      return notFound;
    }

    const { name, place } = target;
    const result = await saveWith(
      content,
      options,
      (file) => plain.create(document, { folder: place.id, file: { ...file, name } }),
    );

    return entryOf(result, fileEntry, place.path);
  };

  const move = async (from: string | Found, to: string): Promise<WriteResult<Found>> => {
    const moved = await given(from);
    const { name, place } = await targetOf(to);

    if (moved === undefined || place === undefined) {
      return notFound;
    }

    const { id } = moved.record;
    const there = await childOf(place, name);

    // Itself is no other one: another case of its name.
    if (there !== undefined && (there.kind !== moved.kind || there.record.id !== id)) {
      return taken(moved.kind === 'folder' ? 'name' : 'file.name');
    }

    if (moved.kind === 'file') {
      // As it is now: an entry's content may be another one meanwhile.
      const now = await plain.get<DocumentRecord>(document, id);

      return now === undefined
        ? notFound
        : entryOf(
          await plain.update<DocumentRecord>(document, id, { folder: place.id, file: { ...now.file, name } }),
          fileEntry,
          place.path,
        );
    }

    // Within itself it would be reached from nowhere.
    return place.way.includes(id)
      ? refused({ kind: 'notPossible', code: 'state' })
      : entryOf(await plain.update<FolderRecord>(folder, id, { name, parent: place.id }), folderEntry, place.path);
  };

  const remove = async (what: string | Found): Promise<WriteResult<undefined>> => {
    if (what === '/') {
      throw new RangeError('The top ("/") is no folder that is deleted.');
    }

    const found = await given(what);

    return found === undefined
      ? notFound
      : plain.remove(found.kind === 'folder' ? folder : document, [found.record.id]);
  };

  const url = async (of: string | FoundFile) => {
    const found = await given(of);

    return found?.kind === 'file' ? plain.fileUrl(document, found.record.id, 'file') : undefined;
  };

  return Object.freeze({ list, stat, url, createFolder, write, move, remove }) as unknown as FileSystem<
    UserRecord<M, F, A>,
    UserRecord<M, D, A>
  >;
}

// The compiler knows the field's value, not that it is a relation, to what and whether required.
function checkRelation(
  { name, fields }: FolderEntity | DocumentEntity,
  field: string,
  target: { readonly name: NameOf<FolderEntity> },
  isRequired?: boolean,
): void {
  const relation = (fields as FolderEntity['fields'] & DocumentEntity['fields'])[field as 'parent'];

  if (
    relation?.kind !== 'relation' || relation.multiple || relation.target !== target.name
    || (isRequired !== undefined && relation.required !== isRequired)
  ) {
    throw new Error(
      `"${name}.${field}" is the folder it is in: one relation to "${target.name}"${
        isRequired === false ? ' that is not required' : ''
      }.`,
    );
  }
}
