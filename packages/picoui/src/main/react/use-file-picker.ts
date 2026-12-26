import { useContext, useEffect, useLayoutEffect, useState } from 'react';

import { addContentRenderer } from '../components/shared/app-content.js';
import { createFilePickerHost } from '../wrappers/file-picker.js';
import type { FilePickerHandle, FilePickerOptions } from './api/index.js';
import { reactRenderer } from './place-portals.js';
import { ProviderContext } from './ui-config-context.js';

export { useFilePicker };

// A place's icon may be React's.
addContentRenderer(reactRenderer);

/**
 * A file picker (`FilePickerElement`) to open from code, with its answer as a promise: a dialog like a desktop's
 * file picker, for the files the app has stored. Nothing to render: the picker is mounted in the nearest `AppRoot`,
 * with its theme and texts.
 *
 * ```tsx
 * const picker = useFilePicker({ service, places, multiple: true });
 *
 * const answer = await picker.pick();
 *
 * if (!answer.canceled) attach(answer.entries);
 * ```
 *
 * The options are the element's properties, taken on every render; `pick(options)` puts more on top for one
 * opening. The same handle for the component's life. Outside an `AppRoot` it throws.
 */
function useFilePicker(options: FilePickerOptions = {}): FilePickerHandle {
  const provider = useContext(ProviderContext);

  if (provider === null) {
    throw new Error('useFilePicker() must be used inside an <AppRoot>.');
  }

  const [host] = useState(() => createFilePickerHost(provider));
  const [handle] = useState((): FilePickerHandle => ({ pick: host.pick }));

  useLayoutEffect(() => host.set(options));
  useEffect(() => host.dispose, [host]);

  return handle;
}
