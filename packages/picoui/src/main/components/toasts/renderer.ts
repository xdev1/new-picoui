import type { ToastContent } from '../../api/toasts/toast.js';
import { assignProvider } from '../shared/ui-context.js';
import { actionButtonTag } from './element.js';
import type { ToastView } from './spec.js';

export type { ToastRenderer };
export { createToastRenderer };

// Puts the controller's list of toasts into its stack: one toast element per view, kept by its id (so its shadow
// chrome and its running countdown ring stay), its content in the light DOM. The controller owns all state and
// behavior.
type ToastRenderer = {
  render: (views: ToastView[]) => void;
  destroy: () => void;
};

// An element with a slot and its content (a text or a node of the app).
function slotted(tag: string, slot: string, content: ToastContent): HTMLElement {
  const element = document.createElement(tag);

  element.slot = slot;
  element.append(content);

  return element;
}

function setAttrIfChanged(el: Element, name: string, value: string) {
  // Avoid re-triggering attributeChangedCallback (e.g. re-injecting the icon)
  // when nothing actually changed.
  if (el.getAttribute(name) !== value) {
    el.setAttribute(name, value);
  }
}

function toggleAttr(el: Element, name: string, on: boolean) {
  if (on) {
    if (!el.hasAttribute(name)) {
      el.setAttribute(name, '');
    }
  } else if (el.hasAttribute(name)) {
    el.removeAttribute(name);
  }
}

function buildSlot(slot: string, content: ToastContent | null): HTMLElement[] {
  return content === null ? [] : [slotted('span', slot, content)];
}

// The actions: the package's button as a link; the controller finds a click's action by its index.
function buildActions(actions: { label: ToastContent }[]): HTMLElement[] {
  return actions.map((action, index) => {
    const button = slotted(actionButtonTag(), 'action', action.label);

    button.setAttribute('type', 'button');
    button.setAttribute('variant', 'link');
    button.dataset.actionIndex = String(index);

    return button;
  });
}

function createToastRenderer(container: HTMLElement, tag: string): ToastRenderer {
  return {
    render(views) {
      const existing = new Map<number, HTMLElement>();
      container
        .querySelectorAll<HTMLElement>('[data-id]')
        .forEach((el) => existing.set(Number(el.dataset.id), el));

      const desired = new Set(views.map((view) => view.id));
      existing.forEach((el, id) => {
        if (!desired.has(id)) {
          el.remove();
        }
      });

      views.forEach((view, index) => {
        let host = existing.get(view.id);
        if (!host) {
          host = document.createElement(tag);
          host.dataset.id = String(view.id);
          host.dataset.look = view.look;

          // Its buttons and the app's content ask the toast's provider, not the stack's.
          if (view.provider !== undefined) {
            assignProvider(host, view.provider);
          }
        }

        setAttrIfChanged(host, 'type', view.type);
        setAttrIfChanged(host, 'duration', String(view.duration));
        setAttrIfChanged(host, 'dismiss-label', view.dismissLabel);
        setAttrIfChanged(host, 'icon-mode', view.iconMode);
        setAttrIfChanged(host, 'dismissible', String(view.dismissible));
        toggleAttr(host, 'has-actions', view.actions.length > 0);
        setAttrIfChanged(host, 'appearance', view.appearance);

        // Rebuild light-DOM slotted content. The host itself is reused (keyed
        // by id), so the shadow chrome and its running ring animation persist.
        host.replaceChildren(
          ...buildSlot('icon', view.icon),
          ...buildSlot('severity', view.severityLabel),
          ...buildSlot('title', view.title),
          ...buildSlot('content', view.message),
          ...buildActions(view.actions),
        );

        if (container.children[index] !== host) {
          container.insertBefore(host, container.children[index] ?? null);
        }
      });
    },
    destroy() {
      container
        .querySelectorAll<HTMLElement>('[data-id]')
        .forEach((el) => el.remove());
    },
  };
}
