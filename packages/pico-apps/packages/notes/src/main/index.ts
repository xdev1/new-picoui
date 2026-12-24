import { defineApp } from 'app-api';

import { NotesElement } from './notes-element.js';

export { app };

const app = defineApp({ element: NotesElement });
