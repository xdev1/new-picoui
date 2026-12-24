import type { AppServer } from 'app-api/server';
import { server as notes } from 'notes/server';

export { appServers };

/** The apps' parts of the server, by the app's id: only of apps built together with the shell. */
const appServers: Readonly<Record<string, AppServer>> = { notes };
