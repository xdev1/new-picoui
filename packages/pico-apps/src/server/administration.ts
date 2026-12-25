import type { GroupChanges, UserChanges } from 'configuration/administration/api';

import { bodyOf, isAppId, statusOf } from './http.js';
import type { UserDirectory } from './user-directory.js';
import { DirectoryError } from './user-directory.js';

export type { AdministrationContext };
export { answerAdministration };

type AdministrationContext = {
  /** What follows `/api/administration`. */
  readonly path: string;
  readonly directory: UserDirectory;
  /** Removes what the apps have of a user. */
  readonly removeAppData: (userId: string) => void;
};

/** Answers a request of an administrator: `/users`, `/users/<id>`, `/groups`, `/groups/<id>`, `/apps`, `/apps/<id>`. */
async function answerAdministration(request: Request, context: AdministrationContext): Promise<Response> {
  const [, kind, id] = /^\/(users|groups|apps)(?:\/([\w-]+))?$/.exec(context.path) ?? [];

  if (kind === undefined) {
    return statusOf(404);
  }

  try {
    switch (kind) {
      case 'users':
        return await answerUsers(request, id, context);
      case 'groups':
        return await answerGroups(request, id, context);
      default:
        return await answerApps(request, id, context);
    }
  } catch (error) {
    if (error instanceof DirectoryError) {
      const isInvalid = error.failure === 'invalid' || error.failure === 'short-password';

      return Response.json({ error: error.failure }, { status: isInvalid ? 400 : 409 });
    }

    throw error;
  }
}

async function answerUsers(
  request: Request,
  id: string | undefined,
  { directory, removeAppData }: AdministrationContext,
): Promise<Response> {
  const { method } = request;

  if (id === undefined) {
    switch (method) {
      case 'GET':
        return Response.json(directory.listUsers());
      case 'POST':
        return Response.json({ id: await directory.createUser(userChangesOf(await bodyOf(request))) }, { status: 201 });
      default:
        return statusOf(405);
    }
  }

  if (!directory.hasUser(id)) {
    return statusOf(404);
  }

  switch (method) {
    case 'PATCH':
      await directory.updateUser(id, userChangesOf(await bodyOf(request)));
      return statusOf(204);
    case 'DELETE':
      directory.deleteUser(id, () => removeAppData(id));
      return statusOf(204);
    default:
      return statusOf(405);
  }
}

async function answerGroups(
  request: Request,
  id: string | undefined,
  { directory }: AdministrationContext,
): Promise<Response> {
  const { method } = request;

  if (id === undefined) {
    switch (method) {
      case 'GET':
        return Response.json(directory.listGroups());
      case 'POST':
        return Response.json({ id: directory.createGroup(groupChangesOf(await bodyOf(request))) }, { status: 201 });
      default:
        return statusOf(405);
    }
  }

  if (!directory.hasGroup(id)) {
    return statusOf(404);
  }

  switch (method) {
    case 'PATCH':
      directory.updateGroup(id, groupChangesOf(await bodyOf(request)));
      return statusOf(204);
    case 'DELETE':
      directory.deleteGroup(id);
      return statusOf(204);
    default:
      return statusOf(405);
  }
}

async function answerApps(
  request: Request,
  id: string | undefined,
  { directory }: AdministrationContext,
): Promise<Response> {
  if (id === undefined) {
    return request.method === 'GET' ? Response.json(directory.listAppAccess()) : statusOf(405);
  }

  if (!isAppId(id)) {
    return statusOf(404);
  }

  if (request.method !== 'PUT') {
    return statusOf(405);
  }

  directory.setAppGroups(id, idsOf((await bodyOf(request))['groups']));

  return statusOf(204);
}

type Body = Partial<Record<string, unknown>>;

function userChangesOf({ login, name, email, password, groups, isLocked }: Body): UserChanges {
  return {
    ...(login === undefined ? {} : { login: textOf(login).trim() }),
    ...(name === undefined ? {} : { name: textOf(name) }),
    ...(email === undefined ? {} : { email: textOf(email) }),
    ...(password === undefined ? {} : { password: textOf(password) }),
    ...(groups === undefined ? {} : { groups: idsOf(groups) }),
    ...(isLocked === undefined ? {} : { isLocked: isLocked === true }),
  };
}

function groupChangesOf({ name, description, members, permissions }: Body): GroupChanges {
  return {
    ...(name === undefined ? {} : { name: textOf(name) }),
    ...(description === undefined ? {} : { description: textOf(description) }),
    ...(members === undefined ? {} : { members: idsOf(members) }),
    ...(permissions === undefined ? {} : { permissions: idsOf(permissions) }),
  };
}

function textOf(value: unknown): string {
  if (typeof value !== 'string') {
    throw new DirectoryError('invalid');
  }

  return value;
}

function idsOf(value: unknown): readonly string[] {
  if (!Array.isArray(value)) {
    throw new DirectoryError('invalid');
  }

  return value.map(textOf);
}
