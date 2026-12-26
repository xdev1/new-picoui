import type { MaybeRefOrGetter } from 'vue';
import { inject, onScopeDispose, toValue, watchEffect } from 'vue';

import { addContentRenderer } from '../components/shared/app-content.js';
import { createFilePickerHost } from '../wrappers/file-picker.js';
import type { FilePickerHandle, FilePickerOptions } from './api/index.js';
import { vueRenderer } from './place-portals.js';
import { plain } from './plain.js';
import { providerKey } from './provider.js';

export { useFilePicker };

// A place's icon may be Vue's.
addContentRenderer(vueRenderer);

/**
 * A file picker (`FilePickerElement`) to open from code, with its answer as a promise: a dialog like a desktop's
 * file picker, for the files the app has stored. Nothing to render: the picker is mounted in the nearest `AppRoot`,
 * with its theme and texts.
 *
 * ```ts
 * const picker = useFilePicker({ service, places, multiple: true });
 *
 * const answer = await picker.pick();
 *
 * if (!answer.canceled) attach(answer.entries);
 * ```
 *
 * The options are the element's properties: an object, or a function or a ref of one, which is followed.
 * `pick(options)` puts more on top for one opening. Outside an `AppRoot` it throws.
 */
function useFilePicker(options: MaybeRefOrGetter<FilePickerOptions> = {}): FilePickerHandle {
  const provider = inject(providerKey, null);

  if (provider === null) {
    throw new Error('useFilePicker() must be used inside an <AppRoot>.');
  }

  const host = createFilePickerHost(provider);

  watchEffect(() => host.set(plain(toValue(options)) as FilePickerOptions), { flush: 'sync' });
  onScopeDispose(host.dispose);

  return { pick: host.pick };
}
