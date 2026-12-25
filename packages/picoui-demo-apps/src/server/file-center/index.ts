import { createReadStream, mkdirSync } from 'node:fs';
import { Readable } from 'node:stream';
import type { ReadableStream } from 'node:stream/web';
import type { AppAdministrationContext, AppRequestContext } from 'app-api/server';
import { defineAppServer } from 'app-api/server';

import type { FileCenterFailure } from '../../main/file-center/infra/http/api.js';
import { FileCenterError } from './file-center-error.js';
import { FileLibrary } from './file-library.js';
import { bodyOf, criteriaOf, idsOf, modifiedRangeOf, pagingOf, sortOf, storageChangesOf, textOf } from './requests.js';
import { setUpTables } from './schema.js';
import { StorageDirectory } from './storage-directory.js';
import { contentPathOf, removeContents, removeUploadsOf, Uploads } from './uploads.js';

export { server };

// The storages with their folders and files (see `AGENTS.md`, "The file center's server").
const server = defineAppServer({
  setUp: (database, folder) => {
    mkdirSync(folder, { recursive: true, mode: 0o700 });
    setUpTables(database);
  },

  fetch: (request, context) => orRefusal(() => answer(request, context)),
  administer: (request, context) => orRefusal(() => answerStorages(request, context)),

  // The files stay: they belong to their storage.
  removeUser: (userId, database) => {
    database.prepare('DELETE FROM folder_favorite WHERE user_id = ?').run(userId);
    database.prepare('DELETE FROM file_favorite WHERE user_id = ?').run(userId);
    removeUploadsOf(userId, database);
  },
});

const statuses = {
  'invalid': 400,
  'read-only': 403,
  'storage': 403,
  'not-found': 404,
  'name-taken': 409,
  'into-itself': 409,
  'parent-in-trash': 409,
  'incomplete': 409,
} as const satisfies Record<FileCenterFailure, number>;

async function orRefusal(answerRequest: () => Response | Promise<Response>): Promise<Response> {
  try {
    return await answerRequest();
  } catch (error) {
    if (error instanceof FileCenterError) {
      return Response.json({ error: error.failure }, { status: statuses[error.failure] });
    }

    throw error;
  }
}

function answer(request: Request, context: AppRequestContext): Response | Promise<Response> {
  const [, kind, name] = /^\/(folders|files|uploads)(?:\/([\w-]+))?$/.exec(context.path) ?? [];
  const { database, folder, user, groupIds } = context;
  const library = new FileLibrary(database, { ...user, groupIds });

  switch (kind) {
    case 'folders':
      return answerFolders(request, name, library, folder);
    case 'files':
      return answerFiles(request, name, library, folder);
    case 'uploads':
      return answerUploads(request, name, new Uploads({ database, folder, user, library }));
    default:
      return answerContent(request, context, library);
  }
}

// The administrators' part: `/storages`, `/storages/<id>`.
async function answerStorages(
  request: Request,
  { path, database, user }: AppAdministrationContext,
): Promise<Response> {
  const [match, id] = /^\/storages(?:\/([\w-]+))?$/.exec(path) ?? [];
  const directory = new StorageDirectory(database);

  if (match === undefined) {
    return statusOf(404);
  }

  switch (`${request.method} ${id === undefined ? '' : 'id'}`) {
    case 'GET ':
      return Response.json(directory.list());
    case 'POST ':
      return Response.json({ id: directory.create(storageChangesOf(await bodyOf(request)), user.name) }, {
        status: 201,
      });
    case 'PATCH id':
      directory.update(id!, storageChangesOf(await bodyOf(request)));
      return statusOf(204);
    default:
      return statusOf(405);
  }
}

// `/folders`, `/folders/<id>`, and what is done with several: `/folders/trash` (GET what is in it, POST into it), …
async function answerFolders(
  request: Request,
  name: string | undefined,
  library: FileLibrary,
  contents: string,
): Promise<Response> {
  switch (`${request.method} ${name ?? ''}`) {
    case 'GET ':
      return Response.json(library.listFolders());
    case 'GET trash':
      return Response.json(library.listTrashedFolders());
    case 'POST ': {
      const body = await bodyOf(request);

      return Response.json(library.createFolder(textOf(body['parentId']), textOf(body['name'])), { status: 201 });
    }
    case 'POST move': {
      const body = await bodyOf(request);

      library.moveFolders(idsOf(body), textOf(body['parentId']));
      return statusOf(204);
    }
    case 'POST trash':
      library.trashFolders(idsOf(await bodyOf(request)));
      return statusOf(204);
    case 'POST restore':
      library.restoreFolders(idsOf(await bodyOf(request)));
      return statusOf(204);
    case 'POST purge':
      await removeContents(contents, library.purgeFolders(idsOf(await bodyOf(request))));
      return statusOf(204);
    case 'POST favorite': {
      const body = await bodyOf(request);

      library.markFolders(idsOf(body), body['favorite'] === true);
      return statusOf(204);
    }
    default:
      return request.method === 'PATCH' && name !== undefined
        ? Response.json(library.renameFolder(name, textOf((await bodyOf(request))['name'])))
        : statusOf(405);
  }
}

async function answerFiles(
  request: Request,
  name: string | undefined,
  library: FileLibrary,
  contents: string,
): Promise<Response> {
  const { searchParams } = new URL(request.url);

  switch (`${request.method} ${name ?? ''}`) {
    case 'GET ':
      return Response.json(
        library.findFiles(
          criteriaOf(searchParams),
          modifiedRangeOf(searchParams),
          sortOf(searchParams),
          pagingOf(searchParams),
        ),
      );
    case 'GET counts':
      return Response.json(library.countFiles());
    case 'GET owners':
      return Response.json(library.listOwners());
    case 'GET trash':
      return Response.json(library.listTrashedFiles());
    case 'POST move': {
      const body = await bodyOf(request);

      library.moveFiles(idsOf(body), textOf(body['folderId']));
      return statusOf(204);
    }
    case 'POST trash':
      library.trashFiles(idsOf(await bodyOf(request)));
      return statusOf(204);
    case 'POST restore':
      library.restoreFiles(idsOf(await bodyOf(request)));
      return statusOf(204);
    case 'POST purge':
      await removeContents(contents, library.purgeFiles(idsOf(await bodyOf(request))));
      return statusOf(204);
    case 'POST favorite': {
      const body = await bodyOf(request);

      library.markFiles(idsOf(body), body['favorite'] === true);
      return statusOf(204);
    }
    default:
      return request.method === 'PATCH' && name !== undefined
        ? Response.json(library.renameFile(name, textOf((await bodyOf(request))['name'])))
        : statusOf(405);
  }
}

// `/uploads` starts one, PUT `/uploads/<id>?offset=…` is a piece of it, `/uploads/commit` ends some, DELETE gives one up.
async function answerUploads(request: Request, name: string | undefined, uploads: Uploads): Promise<Response> {
  switch (`${request.method} ${name ?? ''}`) {
    case 'POST ': {
      const { folderId, name: fileName, size } = await bodyOf(request);

      return Response.json({
        id: await uploads.start({ folderId: textOf(folderId), name: textOf(fileName), size: Number(size) }),
      }, { status: 201 });
    }
    case 'POST commit':
      return Response.json(await uploads.commit(idsOf(await bodyOf(request))));
  }

  if (name !== undefined && request.method === 'PUT') {
    const offset = Number(new URL(request.url).searchParams.get('offset') ?? 0);

    await uploads.write(name, offset, new Uint8Array(await request.arrayBuffer()));
    return statusOf(204);
  }

  if (name !== undefined && request.method === 'DELETE') {
    await uploads.discard(name);
    return statusOf(204);
  }

  return statusOf(405);
}

// `/files/<id>/content`: always a download, never shown by the browser itself: a page somebody uploaded would run with
// the rights of who opens it.
function answerContent(request: Request, { path, folder }: AppRequestContext, library: FileLibrary): Response {
  const id = /^\/files\/([\w-]+)\/content$/.exec(path)?.[1];

  if (id === undefined) {
    return statusOf(404);
  }

  if (request.method !== 'GET') {
    return statusOf(405);
  }

  const { name, size } = library.findFile(id);
  const content = Readable.toWeb(createReadStream(contentPathOf(folder, id))) as ReadableStream<Uint8Array>;

  return new Response(content as BodyInit, {
    headers: {
      'Content-Type': 'application/octet-stream',
      'Content-Length': String(size),
      'Content-Disposition': `attachment; filename*=UTF-8''${encodeRfc5987(name)}`,
      'Content-Security-Policy': 'sandbox',
      'X-Content-Type-Options': 'nosniff',
    },
  });
}

// `encodeURIComponent()` leaves these as they are, which the header does not allow.
const encodeRfc5987 = (text: string) =>
  encodeURIComponent(text.toWellFormed()).replaceAll(/['()*]/g, (sign) => `%${sign.charCodeAt(0).toString(16)}`);

const statusOf = (status: number) => new Response(null, { status });
