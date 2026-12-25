import type { AppSettings } from 'app-api';
import type { Appearance } from 'configuration/host';

import type { Account, Session } from './session.js';

export { Connection };

const SESSION_URL = '/api/session';

// How long signing out waits for what the apps still save.
const SIGN_OUT_TIMEOUT = 5000;

/** The shell's and the apps' way to the server, as the signed-in user. */
class Connection {
  readonly #session: Session;
  readonly #askToSignIn: (isAgain: boolean) => Promise<Account>;
  readonly #loadAnew: () => void;
  readonly #running = new Set<Promise<Response>>();
  #signIn: Promise<void> | undefined;
  // The last request about each app's settings, and the shell's own (`''`).
  readonly #queues = new Map<string, Promise<unknown>>();
  #isEnding = false;

  /** `loadAnew`: the page, whatever is not saved on it. */
  constructor(session: Session, askToSignIn: (isAgain: boolean) => Promise<Account>, loadAnew: () => void) {
    this.#session = session;
    this.#askToSignIn = askToSignIn;
    this.#loadAnew = loadAnew;
  }

  /** Starts the session: the one the browser still has, else after the sign-in. Rejects without a server. */
  async start(): Promise<void> {
    const response = await fetch(SESSION_URL);

    if (!response.ok) {
      throw new Error(`${SESSION_URL}: ${response.status}`);
    }

    this.#session.start(await response.json() as Account | null ?? await this.#askToSignIn(false));
  }

  /**
   * A request below `/api/`. When the session has ended meanwhile, the user signs in over what is
   * shown, which stays, and the request is sent again.
   */
  readonly fetch = async (path: string, init?: RequestInit): Promise<Response> => {
    const headers = new Headers(init?.headers);

    // Another tab may have signed in somebody else since: the server then takes it as an ended session.
    headers.set('Pico-Apps-User', this.#session.user.id);

    const request = fetch(`/api/${path}`, { ...init, headers });
    const forget = () => this.#running.delete(request);

    this.#running.add(request);
    request.then(forget, forget);

    const response = await request;

    if (response.status !== 401 || this.#isEnding) {
      return response;
    }

    // One sign-in for all that wait.
    await (this.#signIn ??= this.#signInAgain().finally(() => {
      this.#signIn = undefined;
    }));

    return this.fetch(path, init);
  };

  /** Changes settings of the user, at once; saved one after the other, so the last choice is the one that stays. */
  readonly updateSettings = (settings: Partial<Appearance>): void => {
    this.#session.update(settings);

    const body = JSON.stringify(this.#session.settings);

    this.#fetchInOrder('', 'settings', { method: 'PUT', body })
      .catch((error: unknown) => console.error('The settings could not be saved.', error));
  };

  /** What an app keeps for the user, for its host. */
  settingsOf(appId: string): AppSettings {
    const path = `settings/${appId}`;

    return {
      load: async () => await (await this.#fetchInOrder(appId, path)).json(),
      save: async (changes) => {
        await this.#fetchInOrder(appId, path, { method: 'PATCH', body: JSON.stringify(changes) });
      },
    };
  }

  /** Ends the session, after what is still being saved. The caller then leaves the page. */
  async signOut(): Promise<void> {
    const timeout = AbortSignal.timeout(SIGN_OUT_TIMEOUT);

    this.#isEnding = true;

    while (this.#running.size > 0 && !timeout.aborted) {
      await Promise.race([
        Promise.allSettled(this.#running),
        new Promise((resolve) => timeout.addEventListener('abort', resolve, { once: true })),
      ]);

      // Who saves several things one after the other sends the next one now.
      await new Promise((resolve) => setTimeout(resolve));
    }

    await fetch(SESSION_URL, { method: 'DELETE' })
      .catch((error: unknown) => console.error('The session could not be ended.', error));
  }

  // After the last request of the same queue, whether that one failed or not. Rejects for an answer that is an error.
  #fetchInOrder(queue: string, path: string, init?: RequestInit): Promise<Response> {
    const send = async () => {
      const response = await this.fetch(path, init);

      if (!response.ok) {
        throw new Error(`/api/${path}: ${response.status}`);
      }

      return response;
    };

    const request = (this.#queues.get(queue) ?? Promise.resolve()).then(send, send);

    this.#queues.set(queue, request);

    return request;
  }

  async #signInAgain(): Promise<void> {
    const { user } = await this.#askToSignIn(true);

    if (user.id !== this.#session.user.id) {
      // Everything shown is the other user's.
      this.#loadAnew();
      await new Promise(() => {});
    }
  }
}
