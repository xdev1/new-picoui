import { defineApp } from 'app-api';

import { SettingsElement } from './settings-element.js';
import { WorldClockElement } from './world-clock-element.js';

export { app };

const app = defineApp({ element: WorldClockElement, settings: SettingsElement });
