import type {
  AppRootElement,
  ToastAppearance,
  ToastPlacement,
  ToastsControllerConfig,
  ToastType,
} from '../../main/index.js';
import { createToastsController } from '../../main/index.js';
import { demoI18nAdapter } from '../i18n.js';

export { ToastsDemo };

const HTML = /* html */ `
  <p class="ui-note">
    <code>createToastsController()</code>: <code>toasts.success('Saved')</code>. The stack's theme and texts are the
    provider's it is mounted in (here this page's <code>&lt;ui-app-root&gt;</code>), a toast's actions the
    package's buttons.
  </p>
  <ui-app-root>
  <div class="ui-stack">
    <form class="ui-toolbar ui-demo__settings" data-toasts-settings>
      <ui-select-field class="ui-demo__setting" name="placement" label="placement" value="bottom-end" required>
        <ui-option>bottom-end</ui-option><ui-option>bottom-center</ui-option><ui-option>bottom-start</ui-option>
        <ui-option>top-end</ui-option><ui-option>top-center</ui-option><ui-option>top-start</ui-option>
      </ui-select-field>
      <ui-select-field class="ui-demo__setting" name="appearance" label="appearance" value="light" required>
        <ui-option>light</ui-option><ui-option>dark</ui-option><ui-option>solid</ui-option>
      </ui-select-field>
      <ui-switch name="stacked" label="stacked"></ui-switch>
      <ui-switch name="autoTitles" label="autoTitles"></ui-switch>
    </form>
    <h3 class="ui-demo__heading">Messages</h3>
    <div class="ui-toolbar">
      <ui-button type="button" data-toast="info">Info</ui-button>
      <ui-button type="button" data-toast="success">Success</ui-button>
      <ui-button type="button" data-toast="warn">Warning</ui-button>
      <ui-button type="button" data-toast="error">Error</ui-button>
      <ui-button type="button" data-toast="titled">With a title</ui-button>
    </div>
    <h3 class="ui-demo__heading">Actions and tasks</h3>
    <div class="ui-toolbar">
      <ui-button type="button" data-toast="undo">With an action</ui-button>
      <ui-button type="button" data-toast="loading">Loading, then done</ui-button>
      <ui-button type="button" data-toast="promise">A promise</ui-button>
      <ui-button type="button" data-toast="sticky">Stays</ui-button>
      <ui-button type="button" variant="subtle" data-toast="dismissAll">Dismiss all</ui-button>
    </div>
  </div>
  </app-root>
  <output class="ui-result" data-toast-result>Nothing happened yet</output>
`;

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

const MESSAGES: Record<Exclude<ToastType, 'loading'>, string> = {
  info: 'The report is ready.',
  success: 'Your changes were saved.',
  warn: 'Three files were skipped.',
  error: 'The server could not be reached.',
};

// The demo of the toasts, as a light DOM custom element without attributes, so a page can show it alone or together
// with the demos of other components. Exported and not registered: the page registers it under a tag name of its
// choice.
class ToastsDemo extends HTMLElement {
  #rendered = false;

  connectedCallback(): void {
    if (this.#rendered) {
      return;
    }

    this.#rendered = true;
    this.classList.add('ui-stack');
    this.innerHTML = HTML;

    const provider = this.querySelector<AppRootElement>('ui-app-root')!;
    const settings = this.querySelector<HTMLFormElement>('[data-toasts-settings]')!;
    const result = this.querySelector<HTMLOutputElement>('[data-toast-result]')!;

    const show = (text: string): void => {
      result.textContent = text;
    };

    provider.i18n = demoI18nAdapter;

    // The settings form is the controller's config: `configure()` replaces it, also for the toasts on screen.
    const config = (): ToastsControllerConfig => {
      const data = new FormData(settings);

      return {
        mountTarget: () => provider,
        placement: data.get('placement') as ToastPlacement,
        appearance: data.get('appearance') as ToastAppearance,
        stacked: data.has('stacked'),
        autoTitles: data.has('autoTitles'),
      };
    };

    const toasts = createToastsController(config());

    settings.addEventListener('change', () => toasts.configure(config()));

    let made = 0;

    const actions: Record<string, () => void> = {
      info: () => toasts.info(MESSAGES.info),
      success: () => toasts.success(MESSAGES.success),
      warn: () => toasts.warn(MESSAGES.warn),
      error: () => toasts.error(MESSAGES.error),
      titled: () => toasts.success({ title: 'Saved', message: `Draft ${++made} is on the server.` }),
      undo: () =>
        toasts.info({
          message: 'The message was archived.',
          duration: 8000,
          actions: [{ label: 'Undo', onClick: () => show('Undone') }],
        }),
      loading: async () => {
        const toast = toasts.loading('Exporting…');

        await wait(1500);
        toast.set({ type: 'success', message: 'Exported.' });
      },
      promise: () =>
        void toasts.promise(wait(1500).then(() => 248), {
          loading: 'Importing…',
          success: (rows) => `${rows} rows were imported.`,
          error: 'The import failed.',
        }),
      sticky: () => toasts.warn({ message: 'This one stays until it is closed.', duration: Infinity }),
      dismissAll: () => toasts.dismissAll(),
    };

    this.addEventListener('click', (event) => {
      const button = (event.target as Element).closest<HTMLElement>('[data-toast]');

      if (button !== null) {
        actions[button.dataset.toast ?? '']?.();
      }
    });
  }
}
