// Inter, the font picoui's default theme names first.
import '@fontsource-variable/inter';
import './app-desk.css';

import 'picoui/app-root';

import './app-desk.js';
import { applySettings } from './settings.js';

// The settings this browser kept, before anything is shown.
applySettings();
