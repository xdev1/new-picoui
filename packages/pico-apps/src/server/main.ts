// pico:apps as one server: the built shell, the separate apps, the API (`npm start`, after `npm run build`).
import { createServer } from 'node:http';
import { join } from 'node:path';

import { ApiServer } from './api-server.js';
import { appServers } from './app-servers.js';
import { readDataFolder } from './config.js';
import { answerWith } from './node-http.js';
import { fileResponse } from './static-files.js';

const port = Number(process.env['PORT'] ?? 3000);
// Only this computer: others reach it through a proxy, which has the certificate.
const host = process.env['HOST'] ?? '127.0.0.1';
// The address the users see.
const url = process.env['PICO_APPS_URL'] ?? `http://localhost:${port}`;

// This file is `dist/server/main.js`.
const files = join(import.meta.dirname, '../client');

const api = new ApiServer({
  dataFolder: readDataFolder(),
  apps: appServers,
  isSecure: url.startsWith('https:'),
});

const server = createServer((incoming, outgoing) => {
  void answerWith(
    (request) => new URL(request.url).pathname.startsWith('/api/') ? api.fetch(request) : fileResponse(files, request),
    incoming,
    outgoing,
  );
});

server.listen(port, host, () => console.log(`pico:apps: ${url}`));

for (const signal of ['SIGINT', 'SIGTERM'] as const) {
  process.once(signal, () => {
    server.close(() => api.close());
    server.closeAllConnections();
  });
}
