import { FilePickerElement } from '../components/file-picker/file-picker-element.js';
import { createRegistry } from '../components/shared/registry.js';
import type { ProviderHandle } from '../components/shared/ui-context.js';
import { assignProvider } from '../components/shared/ui-context.js';
import type { FilePickerSelectDetail } from '../index.js';
import type { FilePickerAnswer, FilePickerHandle, FilePickerOptions } from './api/index.js';
import { createPropSync } from './prop-sync.js';

export type { FilePickerHost };
export { createFilePickerHost };

// The file picker of a framework's hook: its handle for the app, and what the hook does with it.
type FilePickerHost = FilePickerHandle & {
  // The hook's options, as they are now.
  set: (options: FilePickerOptions) => void;
  // The component is gone: the picker too, and who waits for it gets no choice.
  dispose: () => void;
};

const tagOf = createRegistry('file-picker', () => class extends FilePickerElement {});

// `open` is the host's own: never a prop to sync.
const syncProps = createPropSync(FilePickerElement, { onlyGiven: ['open'] });

const noOptions: FilePickerOptions = {};

/**
 * A file picker that a framework's hook opens, with its answer as a promise: the element, made with the first
 * `pick()` in the provider's element (so no component renders it), with that provider's theme and texts.
 */
function createFilePickerHost(provider: ProviderHandle): FilePickerHost {
  let element: FilePickerElement | undefined;
  let endAssignment: (() => void) | undefined;
  let options = noOptions;
  // Of the opening that runs, on top of the hook's.
  let overrides = noOptions;
  let pending: { promise: Promise<FilePickerAnswer>; resolve: (answer: FilePickerAnswer) => void } | undefined;

  const sync = () => {
    if (element !== undefined) {
      syncProps(element, { ...options, ...overrides });
    }
  };

  const settle = (answer: FilePickerAnswer) => {
    const waiting = pending;

    if (waiting !== undefined) {
      pending = undefined;
      overrides = noOptions;
      sync();
      waiting.resolve(answer);
    }
  };

  const mount = (): FilePickerElement => {
    const picker = document.createElement(tagOf()) as FilePickerElement;

    endAssignment = assignProvider(picker, provider);

    picker.addEventListener('select', (event) => {
      settle({ canceled: false, ...(event as CustomEvent<FilePickerSelectDetail>).detail });
    });

    // Closed without a choice. A choice was told before; the close of an opening before this one says nothing.
    picker.addEventListener('toggle', () => {
      if (!picker.open) {
        settle({ canceled: true });
      }
    });

    (provider.element ?? document.body).append(picker);

    return picker;
  };

  return {
    set: (given) => {
      options = given;

      // An open picker keeps what it opened with: a service made in a render would start it anew.
      if (pending === undefined) {
        sync();
      }
    },
    pick: (given = noOptions) => {
      if (pending !== undefined) {
        return pending.promise;
      }

      const { promise, resolve } = Promise.withResolvers<FilePickerAnswer>();

      pending = { promise, resolve };
      overrides = given;
      element ??= mount();
      sync();
      element.open = true;

      return promise;
    },
    dispose: () => {
      settle({ canceled: true });
      endAssignment?.();
      element?.remove();
      element = undefined;
    },
  };
}
