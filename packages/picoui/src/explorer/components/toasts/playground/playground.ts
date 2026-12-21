import type {
  ToastAppearance,
  ToastOptions,
  ToastOverflow,
  ToastPlacement,
  ToastSize,
  ToastsController,
  ToastsControllerConfig,
} from '../../../../main/index.js';
import { createToastsController } from '../../../../main/index.js';
import '../../../../main/ui/index.js';

import type { PlaygroundFlag, PlaygroundSetting, PlaygroundState } from '../../../playground/controls.js';
import { createControls, partOf } from '../../../playground/controls.js';

export { ToastsPlayground as PagePlayground };

// The controller's settings with a set of values: its config's key, its values and the one the playground starts
// with. `maxVisible`: "Infinity" is no limit.
const settings: readonly PlaygroundSetting[] = [
  {
    name: 'placement',
    values: ['top-start', 'top-center', 'top-end', 'bottom-start', 'bottom-center', 'bottom-end'],
    start: 'bottom-end',
  },
  { name: 'size', values: ['small', 'medium', 'large'], start: 'medium' },
  { name: 'appearance', values: ['light', 'dark', 'solid'], start: 'light' },
  { name: 'maxVisible', values: ['1', '3', '5', 'Infinity'], start: 'Infinity' },
  { name: 'overflow', values: ['evict', 'queue'], start: 'evict' },
];

// The controller's switches, and what the toasts the buttons show have.
const flags: readonly PlaygroundFlag[] = [
  { name: 'stacked' },
  { name: 'autoTitles', on: true },
  { name: 'autoIcons', on: true },
  { name: 'action', label: 'With an action' },
  { name: 'staying', label: 'Staying' },
];

const markup = /* html */ `
  <div class="app-buttons" data-part="buttons">
    <ui-button data-type="info">Info</ui-button>
    <ui-button data-type="success">Success</ui-button>
    <ui-button data-type="warn">Warning</ui-button>
    <ui-button data-type="error">Error</ui-button>
    <ui-button data-type="loading">Loading, then done</ui-button>
    <ui-button variant="subtle" data-part="dismiss">Dismiss all</ui-button>
  </div>
`;

const messages = {
  info: 'The report is ready.',
  success: 'Your changes were saved.',
  warn: 'Three files were skipped.',
  error: 'The server could not be reached.',
} as const;

// The playground of the page "Toasts": buttons that show a toast of each type, and above them a control per setting of
// the toasts' controller (`configure()`: the toasts on screen follow) and of the toasts the buttons show.
// A light DOM element, exported and not registered: the explorer registers it.
class ToastsPlayground extends HTMLElement {
  #toasts: ToastsController | null = null;

  connectedCallback(): void {
    if (this.#toasts === null) {
      this.#render();
    }
  }

  disconnectedCallback(): void {
    // The page is closed: its toasts go with it.
    this.#toasts?.destroy();
    this.#toasts = null;
    this.replaceChildren();
  }

  #render(): void {
    const toasts = createToastsController();
    let state: PlaygroundState | null = null;

    this.#toasts = toasts;
    this.innerHTML = markup;

    const buttons = partOf<HTMLElement>(this, 'buttons');

    buttons.before(createControls({
      settings,
      flags,
      onChange: (next) => {
        state = next;
        toasts.configure(configOf(next));
      },
    }));

    buttons.addEventListener('click', (event) => {
      const type = (event.target as Element).closest<HTMLElement>('[data-type]')?.dataset.type;

      if (state === null || type === undefined) {
        return;
      }

      const options = (message: string): ToastOptions => ({
        message,
        ...(state!.flag('action') ? { actions: [{ label: 'Undo' }] } : {}),
        ...(state!.flag('staying') ? { duration: Infinity } : {}),
      });

      if (type === 'loading') {
        const handle = toasts.loading(options('Uploading the report…'));

        setTimeout(() => handle.set({ type: 'success', ...options('The report was uploaded.') }), 2000);
      } else {
        toasts[type as keyof typeof messages](options(messages[type as keyof typeof messages]));
      }
    });

    partOf<HTMLElement>(this, 'dismiss').addEventListener('click', () => toasts.dismissAll());
  }
}

function configOf(state: PlaygroundState): ToastsControllerConfig {
  return {
    placement: state.setting('placement') as ToastPlacement,
    size: state.setting('size') as ToastSize,
    appearance: state.setting('appearance') as ToastAppearance,
    maxVisible: Number(state.setting('maxVisible')),
    overflow: state.setting('overflow') as ToastOverflow,
    stacked: state.flag('stacked'),
    autoTitles: state.flag('autoTitles'),
    autoIcons: state.flag('autoIcons'),
  };
}
