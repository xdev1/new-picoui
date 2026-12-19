import { appElement } from 'app-kit';

import { createData } from './data.js';
import { app } from './definition.js';

export { BoardManagerNextDemo };

/**
 * The whole app as a custom element for picoui's explorer (not registered), its routes in the hash after its id
 * (`#board-manager-next/meetings/m2`), its data in memory, made anew with each connection.
 */
const BoardManagerNextDemo = appElement({
  root: () => ({ app, data: createData() }),
  hashPrefix: 'board-manager-next',
});
