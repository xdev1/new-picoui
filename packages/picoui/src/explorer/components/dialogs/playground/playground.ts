import type { DialogSurface, DialogWidth } from '../../../../main/index.js';
import { createDialogsController } from '../../../../main/index.js';
import '../../../../main/ui/index.js';

import type { PlaygroundFlag, PlaygroundSetting, PlaygroundState } from '../../../playground/controls.js';
import { createControls, partOf } from '../../../playground/controls.js';

export { DialogsPlayground as PagePlayground };

type DialogKind = 'info' | 'success' | 'warn' | 'error' | 'confirm' | 'decide' | 'prompt' | 'form' | 'progress';

// The dialog's settings with a set of values: its method (`type`) or its config's key, the values and the one the
// playground starts with.
const settings: readonly PlaygroundSetting[] = [
  {
    name: 'type',
    values: ['info', 'success', 'warn', 'error', 'confirm', 'decide', 'prompt', 'form', 'progress'],
    start: 'confirm',
  },
  { name: 'surface', values: ['dialog', 'drawer'], start: 'dialog' },
  { name: 'width', values: ['default', 'medium', 'wide', 'extraWide', 'full'], start: 'default' },
];

// Its switches; one that a type does not have does nothing there.
const flags: readonly PlaygroundFlag[] = [
  { name: 'icon', on: true },
  { name: 'subtitle' },
  { name: 'details' },
  { name: 'headerActions' },
  { name: 'maximizable' },
  { name: 'critical', label: 'critical (confirm)' },
  { name: 'dontAskAgain', label: 'dontAskAgain (messages, questions)' },
];

const markup = /* html */ `
  <div class="app-buttons">
    <ui-button variant="primary" data-part="open">Open the dialog</ui-button>
  </div>
  <p>Answer: <output data-part="answer">–</output></p>
`;

const titles: Record<DialogKind, string> = {
  info: 'Report ready',
  success: 'Saved',
  warn: 'Files skipped',
  error: 'Not saved',
  confirm: 'Delete the board?',
  decide: 'Save the changes?',
  prompt: 'Rename the board',
  form: 'New person',
  progress: 'Uploading',
};

const contents: Record<DialogKind, string> = {
  info: 'The quarterly report is ready to download.',
  success: 'Your changes to the board were saved.',
  warn: 'Three of the files were skipped: they are larger than 10 MB.',
  error: 'The board could not be saved: the server could not be reached.',
  confirm: 'The board and its meetings are deleted for everyone.',
  decide: 'The board has changes that are not saved yet.',
  prompt: '',
  form: '',
  progress: '',
};

// The playground of the page "Dialogs": a button that opens a dialog of the chosen type, and above it a control per
// setting of it, so one dialog shows every combination. The answer below.
// A light DOM element, exported and not registered: the explorer registers it.
class DialogsPlayground extends HTMLElement {
  #dialogs = createDialogsController();

  #rendered = false;

  connectedCallback(): void {
    if (!this.#rendered) {
      this.#rendered = true;
      this.#render();
    }
  }

  disconnectedCallback(): void {
    // The page is closed: its dialog goes with it.
    this.#dialogs.abortAll();
  }

  #render(): void {
    let state: PlaygroundState | null = null;

    this.innerHTML = markup;

    const open = partOf<HTMLElement>(this, 'open');
    const answer = partOf<HTMLOutputElement>(this, 'answer');

    open.parentElement!.before(createControls({
      settings,
      flags,
      onChange: (next) => {
        state = next;
      },
    }));

    open.addEventListener('click', async () => {
      answer.value = '…';
      answer.value = await this.#open(state!);
    });
  }

  // Opens the dialog the controls say, and gives its answer as a text.
  async #open(state: PlaygroundState): Promise<string> {
    const kind = state.setting('type') as DialogKind;
    const on = (flag: string) => state.flag(flag);
    const question = kind === 'confirm' || kind === 'decide';
    const message = kind === 'info' || kind === 'success' || kind === 'warn' || kind === 'error';

    const view = {
      title: titles[kind],
      surface: state.setting('surface') as DialogSurface,
      width: state.setting('width') as DialogWidth,
      ...(on('icon') ? {} : { icon: false }),
      ...(on('subtitle') ? { subtitle: 'Supervisory Board' } : {}),
      ...(on('headerActions') ? { headerActions: helpButton() } : {}),
    };
    const extras = {
      ...(contents[kind] === '' ? {} : { content: contents[kind] }),
      ...(on('details') ? { details: 'Request 4711 failed with the status 503 at 14:32.' } : {}),
      ...(on('maximizable') ? { maximizable: true } : {}),
    };
    const askAgain = (message || question) && on('dontAskAgain') && !(kind === 'confirm' && on('critical'))
      ? { dontAskAgain: true }
      : {};

    if (message) {
      const result = await this.#dialogs[kind]({ ...view, ...extras, ...askAgain });

      return result.canceled ? 'Closed' : `OK${result.dontAskAgain ? ', don\'t show again' : ''}`;
    }

    if (question) {
      const config = {
        ...view,
        ...extras,
        ...askAgain,
        ...(kind === 'confirm' && on('critical') ? { critical: true } : {}),
      };
      const result = kind === 'confirm' ? await this.#dialogs.confirm(config) : await this.#dialogs.decide(config);

      return result.canceled ? 'Canceled' : `${result.action}${result.dontAskAgain ? ', don\'t ask again' : ''}`;
    }

    if (kind === 'prompt') {
      const result = await this.#dialogs.prompt({ ...view, label: 'Name', value: 'Supervisory Board', required: true });

      return result.canceled ? 'Canceled' : result.value;
    }

    if (kind === 'form') {
      const result = await this.#dialogs.form({ ...view, content: personFields() });

      return result.canceled ? 'Canceled' : `${result.data.string('name', '')}, ${result.data.string('email', '')}`;
    }

    using progress = this.#dialogs.progress({ ...view, value: 0, cancelable: true });

    for (let part = 1; part <= 10 && !progress.signal.aborted; part++) {
      await new Promise((resolve) => setTimeout(resolve, 300));
      progress.update({ value: part / 10, status: `${part} of 10 parts` });
    }

    return progress.signal.aborted ? 'Canceled' : 'Uploaded';
  }
}

// The header's own action: a small subtle button.
function helpButton(): Node {
  const button = document.createElement('ui-button');

  button.setAttribute('variant', 'subtle');
  button.setAttribute('size', 'small');
  button.setAttribute('type', 'button');
  button.textContent = 'Help';

  return button;
}

function personFields(): Node {
  const layout = document.createElement('ui-form-layout');

  layout.innerHTML = /* html */ `
    <ui-text-field name="name" label="Name" required></ui-text-field>
    <ui-email-field name="email" label="Email"></ui-email-field>
  `;

  return layout;
}
