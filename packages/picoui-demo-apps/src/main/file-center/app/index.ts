// The File Center as an app of pico:apps (`packages/pico-apps`).
import { defineApp } from 'app-api';

import { FileCenterElement } from './file-center-element.js';

export { app };

const app = defineApp({ element: FileCenterElement });
