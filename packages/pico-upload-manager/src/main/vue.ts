import type { UiComponent } from 'picoui/vue';
import { createComponent } from 'picoui/vue/internal';

import type { UploadMode, UploadPosition, UploadService } from './api.js';
import { UploadManagerElement } from './upload-manager-element.js';

export type * from './api.js';
export type { UploadManagerProps };
export { UploadManager };

/** The props of the upload manager. */
type UploadManagerProps = {
  heading?: string | undefined;
  /** Where the files are; the same object on every render: another one is another place. */
  service?: UploadService | null | undefined;
  uploadPosition?: UploadPosition | undefined;
  uploadMode?: UploadMode | undefined;
  fileTypes?: readonly string[] | undefined;
};

/** The Vue component of the upload manager (`UploadManagerElement`). */
const UploadManager: UiComponent<UploadManagerProps> = createComponent('upload-manager', UploadManagerElement);
