// The views of an app without a framework: a part of the entry `app-kit`.

export type * from './api/index.js';
export type { AppElementOptions } from './app/app-element.js';
export { appElement } from './app/app-element.js';
export type { KitHost } from './app/kit-of.js';
export { kitOf } from './app/kit-of.js';
export { defineApp, entityModule, listOf, page, related } from './dsl/app.js';
export { bindField } from './form/bind-field.js';
