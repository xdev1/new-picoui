import type { ReactNode } from 'react';

import { createRegistry } from '../components/shared/registry.js';
import { FileUploadElement } from '../index.js';
import { resultsOf } from '../wrappers/file-upload.js';
import { createPropSync } from '../wrappers/prop-sync.js';
import type { FileUploadProps } from './api/index.js';
import { withBinding } from './bind.js';
import { useUiElement } from './use-ui-element.js';

export { FileUpload };

const SLOTS = ['icon', 'prompt', 'limits'] as const;

const tagOf = createRegistry('file-upload', () => class extends FileUploadElement {});

// Its props are those its class declares.
const syncProps = createPropSync(FileUploadElement, {});

/**
 * The React component of the file upload (`FileUploadElement`), with the adapter and the theme of the nearest
 * `AppRoot`. Its element class is registered on the first render on the client, under a tag of its own
 * (`internal-file-upload-1`, …); on the server it renders nothing.
 */
function FileUpload(given: FileUploadProps): ReactNode {
  // The binding's `onChange` gets the results, the prop's the items.
  const { onChange } = given;
  const { onChange: _, onBlur, ...others } = withBinding(given, 'value');

  const render = useUiElement<FileUploadElement>(tagOf, others, {
    sync: (element) => syncProps(element, others),
    events: {
      change: (element) => {
        given.bind?.onChange(resultsOf(element.items));
        onChange?.(element.items);
      },
      focusout: () => onBlur?.(),
    },
  });

  return render(
    ...SLOTS.map((slot) => given[slot] === undefined ? null : <span key={slot} slot={slot}>{given[slot]}</span>),
  );
}
