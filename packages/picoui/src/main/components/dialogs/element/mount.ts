// The mount layer: one container with the dialog element of a scope in it, its renderer, and the event wiring, for
// the spinner placeholder and every real dialog alike (they are the same element).

import { watchFormChanges } from '../form-changes.js';
import { createDialogRenderer } from '../renderer.js';
import type { DialogSpec } from '../spec.js';
import type { DialogMount } from '../view.js';
import { type Dialog, dialogElementTag } from './element.js';

export { mountDialog };

function mountDialog(id: string, requestRender: () => void, target: ParentNode): DialogMount {
  const container = document.createElement('div');
  container.id = id;
  // The host is `display: contents` and the <dialog> lives in the top layer, so the
  // container must not introduce a box of its own either.
  container.style.display = 'contents';

  // In the container before the container is in the page: connected, the element asks its provider, whose answer
  // must find the listener below.
  const host = document.createElement(dialogElementTag()) as Dialog;
  const renderer = createDialogRenderer(host);
  let shown = false;

  container.append(host);
  // Another theme or other texts (the provider's, the adapter's language): the dialog on screen is rendered again.
  container.addEventListener('dialog-config-change', () => requestRender());
  target.append(container);

  // `latest` is what the renderer renders — always the newest spec, so a spec that arrives
  // while a swap is mid-fade replaces the one waiting rather than queueing behind it.
  let latest: DialogSpec | null = null;
  let swapping = false;
  let closed = false;

  const commit = (): void => {
    if (latest && !closed) {
      shown = true;
      renderer.render(latest);
    }
  };

  // The element emits; the handlers come from the spec actually on screen. Delegated on
  // the container (the events bubble and are composed), so both the spinner and every
  // real dialog are wired by construction — there is no second place to forget.
  container.addEventListener('dialog-cancel', () => latest?.props.onCancel());
  container.addEventListener('dialog-toggle-maximize', () => latest?.props.onToggleMaximize());
  container.addEventListener('dialog-note-dismiss', () => latest?.props.onNoteDismiss());
  // The footer's checkbox: the opt-out or "Create another", whichever the dialog has.
  container.addEventListener('dialog-check-change', (event) => {
    const checked = (event as CustomEvent<boolean>).detail;
    if (latest?.props.optOut) latest.props.onOptOutChange(checked);
    else latest?.props.onCreateAnotherChange(checked);
  });
  container.addEventListener(
    'dialog-validity-change',
    (event) => latest?.props.onValidityChange((event as CustomEvent<boolean>).detail),
  );

  return {
    show(spec) {
      latest = spec;
      if (closed) return;
      if (!shown) {
        commit(); // the first one: nothing to swap out
        return;
      }
      if (swapping) return; // the in-flight swap will pick `latest` up
      swapping = true;
      void host.beginSwap().then(() => {
        swapping = false;
        commit();
      });
    },

    update(spec) {
      latest = spec;
      // Committing mid-swap would put the arriving content on screen while the outgoing
      // box is still fading it out. The swap renders `latest` when it lands.
      if (!swapping) {
        commit();
      }
    },

    async close() {
      closed = true;
      await host.closeDialog();
      container.remove();
    },

    getForm: () => host.getForm(),

    i18n: () => host.i18n,

    focusFirstInvalid: () => host.focusFirstInvalid(),
    focusStart: () => host.focusStart(),

    // Not while the dialog before is still on screen (a swap): its form is not this dialog's.
    watchFormChanges: (signal) => watchFormChanges(container, () => host.getForm(), signal, () => !swapping),
  };
}
