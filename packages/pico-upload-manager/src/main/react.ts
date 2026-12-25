import type { ReactNode } from 'react';

import { constant, createRegistry } from 'picoui/internal';
import type { ElementProps } from 'picoui/react/internal';
import { useUiElement } from 'picoui/react/internal';

import type { UploadMode, UploadPosition, UploadService } from './api.js';
import { UploadManagerElement } from './upload-manager-element.js';
import { defaultFileTypes } from './uploaded-files.js';

export type * from './api.js';
export type { UploadManagerProps };
export { UploadManager };

/**
 * The props of the upload manager; a prop without a note of its own sets the element's property of
 * the same name.
 */
type UploadManagerProps = ElementProps<
  UploadManagerElement,
  {
    heading?: string;
    /** Where the files are; the same object on every render: another one is another place. */
    service?: UploadService | null;
    uploadPosition?: UploadPosition;
    uploadMode?: UploadMode;
    fileTypes?: readonly string[];
  }
>;

const propertyDefaults = constant({
  heading: '',
  uploadPosition: 'inline',
  uploadMode: 'direct',
  fileTypes: defaultFileTypes,
  service: null,
});

const tagOf = createRegistry('upload-manager', () => class extends UploadManagerElement {});

/** The React component of the upload manager (`UploadManagerElement`). */
function UploadManager(props: UploadManagerProps): ReactNode {
  return useUiElement<UploadManagerElement>(tagOf, props, { properties: propertyDefaults })();
}
