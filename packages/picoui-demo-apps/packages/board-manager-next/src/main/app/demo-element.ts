import { appElement } from 'app-kit/react';

import './board-manager-next.css';
import { createPorts } from '../infra/in-memory/ports.js';
import { app } from './app.js';

export { BoardManagerNextDemo };

/**
 * The whole app as a custom element for picoui's explorer (not registered), its routes in the hash after its id
 * (`#board-manager-next/meetings/m2`), its data in memory, made anew with each connection.
 */
const BoardManagerNextDemo = appElement({
  root: () => ({ app, ...createPorts() }),
  hashPrefix: 'board-manager-next',
});
