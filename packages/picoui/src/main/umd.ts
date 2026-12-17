import './ui/index.js';

export { createDatePicker, createDatePickerTheme } from './components/date-field/date-picker/index.js';
export { createFileUploadClass } from './components/file-upload/index.js';
export { createFileUploadTheme } from './components/file-upload/themes/index.js';
export * from './index.js';
export { createFluentTheme, createMantineTheme, createUiTheme } from './themes/index.js';

// The UMD file's entry (`dist/picoui.umd.js`, `vite.umd.config.ts`), for a page without a bundler: every element
// registered (`<ui-…>`), and everything the entries export as the global `picoui`. Without the React and the Vue
// components. No entry of `package.json`'s `exports`: a bundler takes those.
