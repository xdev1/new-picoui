import { defineApp } from 'app-api';

import { createFrameElement } from '../frame/create-frame-element.js';
import { subjectsOf } from './subjects.js';

export { app };

const app = defineApp({ element: createFrameElement('Administration', subjectsOf) });
