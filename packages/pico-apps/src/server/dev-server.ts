import type { IncomingMessage, ServerResponse } from 'node:http';

import { ApiServer } from './api-server.js';
import { appServers } from './app-servers.js';
import { answerWith } from './node-http.js';

export type { DevServer };
export { startDevServer };

type DevServer = {
  readonly answer: (incoming: IncomingMessage, outgoing: ServerResponse) => Promise<void>;
  readonly close: () => void;
};

/** The API while developing (`vite.config.ts`), with an administrator from the start: `ada`, password `ada`. */
async function startDevServer(dataFolder: string): Promise<DevServer> {
  const api = new ApiServer({
    dataFolder,
    apps: appServers,
    isSecure: false,
  });

  if (!api.accounts.hasUser('ada')) {
    await api.accounts.saveUser('ada', 'Ada Lovelace', 'ada');
  }

  api.accounts.makeAdministrator('ada');

  return {
    answer: (incoming, outgoing) => answerWith((request) => api.fetch(request), incoming, outgoing),
    close: () => api.close(),
  };
}
