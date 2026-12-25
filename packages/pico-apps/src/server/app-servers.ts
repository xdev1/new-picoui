import type { AppServer } from 'app-api/server';
import { server as notes } from 'notes/server';
import { server as fileCenter } from 'picoui-demo-apps/file-center/server';

export { appServers };

/** The apps' parts of the server, by the app's id: only of apps built together with the shell. */
const appServers: Readonly<Record<string, AppServer>> = { notes, 'file-center': fileCenter };
