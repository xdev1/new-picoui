import type { FileCenterFailure } from './api.js';

export type { Client, Fetch };
export { createClient };

/** The host's: a request to the app's part of the server. */
type Fetch = (path: string, init?: RequestInit) => Promise<Response>;

/** The requests as the repositories make them; each rejects with what to tell the user. */
type Client = {
  readonly get: <T>(path: string, signal?: AbortSignal) => Promise<T>;
  /** The answer's body; `undefined` without one. */
  readonly send: <T = void>(method: 'POST' | 'PATCH' | 'DELETE', path: string, body?: object) => Promise<T>;
  /** For bodies and answers that are no JSON. */
  readonly request: (path: string, init?: RequestInit) => Promise<Response>;
};

const failureTexts: Readonly<Record<FileCenterFailure, string>> = {
  'invalid': 'Please enter a name of at most 200 characters, without a slash.',
  'not-found': 'It is not there anymore.',
  'read-only': 'You may only view what is in this storage.',
  'name-taken': 'This name is already taken here.',
  'storage': 'The storages themselves are set up in the administration.',
  'into-itself': 'A folder cannot be moved into itself or one of its subfolders.',
  'parent-in-trash': 'The folder it was in is in the trash too, or deleted. Restore that first.',
  'incomplete': 'Not every file has arrived completely. Please upload them again.',
};

function createClient(fetch: Fetch): Client {
  const request = async (path: string, init: RequestInit = {}): Promise<Response> => {
    const response = await fetch(path, init).catch((error: unknown) => {
      if (init.signal?.aborted) {
        throw error;
      }

      throw new Error('The server cannot be reached. Please try again.', { cause: error });
    });

    if (!response.ok) {
      throw await errorOf(response);
    }

    return response;
  };

  return {
    request,
    get: async (path, signal) => (await request(path, signal === undefined ? {} : { signal })).json(),
    send: async (method, path, body) => {
      const response = await request(path, { method, ...(body === undefined ? {} : { body: JSON.stringify(body) }) });

      return response.status === 204 ? undefined : await response.json();
    },
  };
}

async function errorOf(response: Response): Promise<Error> {
  const { error } = await response.json().catch(() => ({})) as { error?: string };

  return error !== undefined && Object.hasOwn(failureTexts, error)
    ? new Error(failureTexts[error as FileCenterFailure])
    : new Error('That did not work. Please try again.', { cause: `The server answered ${response.status}.` });
}
