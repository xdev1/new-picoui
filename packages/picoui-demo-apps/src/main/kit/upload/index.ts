// The file upload of an app: the package's file upload with the texts of the app's i18next.
import { createFileUploadComponent } from 'picoui/file-upload/react';

import { useI18nAdapter } from '../core/micro-app/i18n-adapter.js';

export type { FileItem, UploadFunction } from 'picoui/file-upload/react';

export { FileUpload };

const FileUpload = /* @__PURE__ */ createFileUploadComponent({ useI18n: useI18nAdapter });
