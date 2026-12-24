import { createTheme } from './default.js';
import { createFluentTheme } from './fluent.js';
import { createMantineTheme } from './mantine.js';
import { observeTheme, resolveColor } from './observe-theme.js';

export type * from '../api/common/theme.js';
export { createFluentTheme, createMantineTheme, createTheme, observeTheme, resolveColor };
