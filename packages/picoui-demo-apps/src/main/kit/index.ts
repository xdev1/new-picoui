// The demo's app kit: the root of an app (`AppRoot`), the building blocks of a micro-app (the frame on the router, the
// hash history, the texts, the formatting) and the parts of its pages (a record's page, the status view, the link).
// The other areas have entries of their own: `form/`, `table/`, `dialogs/`, `upload/`.
export { AnchorLink } from './app/anchor-link.js';
export type * from './app/api/frame.js';
export type * from './app/api/root.js';
export { AppFrame } from './app/app-frame.js';
export { AppRoot } from './app/app-root.js';
export type { FrameNavMenuProps, FrameNavTexts } from './app/frame-nav-menu.js';
export { FrameNavMenu } from './app/frame-nav-menu.js';
export { mirrorInHash, pathFromHash } from './app/hash-history.js';
export { useFrameNav } from './app/use-frame-nav.js';
export type * from './core/micro-app/api/format.js';
export type { MicroAppTableDefaults } from './core/micro-app/api/provider.js';
export { i18nAdapterOf, useI18nAdapter } from './core/micro-app/i18n-adapter.js';
export { appKitResources } from './core/micro-app/texts.js';
export { useFormat } from './core/micro-app/use-format.js';
export type * from './page/api/page.js';
export { RecordPage } from './page/record-page.js';
export type { StatusViewProps } from './page/status-view.js';
export { StatusView } from './page/status-view.js';
