import type { AppRootElement, DialogOptOutStore } from '../../main/index.js';
import { createDialogsController } from '../../main/index.js';
import { demoI18nAdapter } from '../i18n.js';

export { DialogsDemo };

const HTML = /* html */ `
  <p class="ui-note">
    <code>createDialogsController()</code>: every dialog is a promise of its answer. Its theme and texts are the
    provider's it is mounted in (here this page's <code>&lt;ui-app-root&gt;</code>), its buttons and its
    checkbox the package's elements.
  </p>
  <ui-app-root>
  <div class="ui-stack">
    <h3 class="ui-demo__heading">Messages</h3>
    <div class="ui-toolbar">
      <ui-button type="button" data-dialog="info">Info</ui-button>
      <ui-button type="button" data-dialog="success">Success</ui-button>
      <ui-button type="button" data-dialog="warn">Warning</ui-button>
      <ui-button type="button" data-dialog="error">Error with details</ui-button>
    </div>
    <h3 class="ui-demo__heading">Questions</h3>
    <div class="ui-toolbar">
      <ui-button type="button" data-dialog="confirm">Confirm</ui-button>
      <ui-button type="button" data-dialog="delete">Critical confirm</ui-button>
      <ui-button type="button" data-dialog="decide">Decide</ui-button>
      <ui-button type="button" data-dialog="optOut">Don't ask again</ui-button>
      <ui-button type="button" variant="subtle" data-dialog="optIn">Ask again</ui-button>
    </div>
    <h3 class="ui-demo__heading">Forms</h3>
    <div class="ui-toolbar">
      <ui-button type="button" data-dialog="prompt">Prompt</ui-button>
      <ui-button type="button" data-dialog="form">Form</ui-button>
      <ui-button type="button" data-dialog="save">Form with a save that may fail</ui-button>
      <ui-button type="button" data-dialog="another">Create another</ui-button>
      <ui-button type="button" data-dialog="drawer">Form in a drawer</ui-button>
    </div>
    <h3 class="ui-demo__heading">Progress and scopes</h3>
    <div class="ui-toolbar">
      <ui-button type="button" data-dialog="progress">Progress</ui-button>
      <ui-button type="button" data-dialog="scope">Confirm, work, done</ui-button>
      <ui-button type="button" data-dialog="scopeWait">Work, then ask</ui-button>
    </div>
  </div>
  </app-root>
  <output class="ui-result" data-dialog-result>Nothing answered yet</output>
`;

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

// An element of this package (the tags of `@local/picoui/all`) with its properties.
function field<K extends keyof HTMLElementTagNameMap>(tag: K, props: Partial<HTMLElementTagNameMap[K]>) {
  return Object.assign(document.createElement(tag), props);
}

// The fields of the demo's forms: this package's, in a form layout. A new one per dialog.
function personFields(): HTMLElement {
  const layout = document.createElement('ui-form-layout');

  layout.append(
    field('ui-text-field', { name: 'name', label: 'Name', required: true, autofocus: true }),
    field('ui-email-field', { name: 'email', label: 'Email', required: true }),
    field('ui-checkbox', { name: 'newsletter', label: 'Newsletter' }),
  );

  return layout;
}

// The demo of the dialogs, as a light DOM custom element without attributes, so a page can show it alone or together
// with the demos of other components. Exported and not registered: the page registers it under a tag name of its
// choice.
class DialogsDemo extends HTMLElement {
  #rendered = false;

  connectedCallback(): void {
    if (this.#rendered) {
      return;
    }

    this.#rendered = true;
    this.classList.add('ui-stack');
    this.innerHTML = HTML;

    const provider = this.querySelector<AppRootElement>('ui-app-root')!;
    const result = this.querySelector<HTMLOutputElement>('[data-dialog-result]')!;
    const show = (value: unknown): void => {
      result.textContent = JSON.stringify(value);
    };

    provider.i18n = demoI18nAdapter;

    // The opted-out answers: an app keeps them with the user's settings.
    const kept = new Map<string, string>();

    const optOutStore: DialogOptOutStore = {
      get: (key) => kept.get(key),
      set: (key, action) => void kept.set(key, action),
      remove: (key) => void kept.delete(key),
    };

    const dialogs = createDialogsController({ mountTarget: () => provider, optOutStore });

    const actions: Record<string, () => Promise<void>> = {
      info: async () => show(await dialogs.info({ content: 'The report is ready.' })),
      success: async () => show(await dialogs.success({ title: 'Saved', content: 'Your changes were saved.' })),
      warn: async () => show(await dialogs.warn({ content: 'Three files were skipped.' })),
      error: async () =>
        show(
          await dialogs.error({
            content: 'The server could not be reached.',
            details: 'GET /api/report 503\nService Unavailable\nRetry-After: 30',
          }),
        ),
      confirm: async () => show(await dialogs.confirm({ content: 'Send the invitation now?' })),
      delete: async () =>
        show(
          await dialogs.confirm({
            critical: true,
            title: 'Delete project',
            content: 'The project and its 12 files are deleted for good.',
            buttons: { confirm: 'Delete' },
          }),
        ),
      decide: async () =>
        show(
          await dialogs.decide({
            content: 'Save your changes before closing?',
            buttons: { later: { text: 'Ask later', variant: 'link' } },
          }),
        ),
      optOut: async () => show(await dialogs.confirm({ content: 'Archive this message?', optOutKey: 'demo-archive' })),
      optIn: async () => {
        await dialogs.optIn('demo-archive');
        show('The question is asked again.');
      },
      prompt: async () =>
        show(
          await dialogs.prompt({
            title: 'Rename file',
            label: 'Name',
            value: 'report.pdf',
            required: true,
            buttons: { confirm: 'Rename' },
          }),
        ),
      form: async () => {
        const answer = await dialogs.form({ title: 'New person', content: personFields(), maximizable: true });

        show(answer.canceled ? answer : { ...answer, data: answer.data.toRecord() });
      },
      save: async () => {
        const handle = dialogs.form({ title: 'New person', content: personFields(), buttons: { confirm: 'Save' } });

        // Each submit comes here: a made-up server refuses "taken".
        for await (const attempt of handle) {
          await wait(700);

          if (attempt.data.string('name', '').toLowerCase() === 'taken') {
            attempt.reject('This name is taken. (Any name but "taken" is saved.)');
          } else {
            attempt.accept();
          }
        }

        show(await handle);
      },
      another: async () => {
        const saved: string[] = [];
        const handle = dialogs.form({ title: 'New person', content: personFields(), createAnother: true });

        for await (const attempt of handle) {
          saved.push(attempt.data.string('name', ''));
          attempt.accept();
        }

        await handle;
        show({ saved });
      },
      drawer: async () => {
        const answer = await dialogs.form({ title: 'Edit person', content: personFields(), surface: 'drawer' });

        show(answer.canceled ? answer : { ...answer, data: answer.data.toRecord() });
      },
      progress: async () => {
        using progress = dialogs.progress({ title: 'Exporting', content: 'Please wait…', value: 0, cancelable: true });

        for (let step = 1; step <= 10 && !progress.signal.aborted; step++) {
          await wait(300);
          progress.update({ value: step / 10, status: `${step * 10} %` });
        }

        show(progress.signal.aborted ? 'Canceled' : 'Exported');
      },
      scope: async () => {
        // One modal surface from the question to the result: the backdrop stays.
        using scope = dialogs.scope();
        const answer = await scope.confirm({ content: 'Start the import?', buttons: { confirm: 'Import' } });

        if (answer.canceled) {
          show(answer);
          return;
        }

        await wait(1200);
        show(await scope.success({ content: '248 rows were imported.' }));
      },
      scopeWait: async () => {
        // A scope before its first dialog: the page is blocked at once, a spinner shows while the work takes long.
        using scope = dialogs.scope();

        await wait(1500);

        const answer = await scope.confirm({ content: '3 of the 248 rows have no email. Import them anyway?' });

        // The work after the answer, still in the scope: the spinner again.
        if (!answer.canceled) {
          await wait(1000);
        }

        show(answer);
      },
    };

    this.addEventListener('click', (event) => {
      const button = (event.target as Element).closest<HTMLElement>('[data-dialog]');
      const action = button === null ? undefined : actions[button.dataset.dialog ?? ''];

      void action?.();
    });
  }
}
