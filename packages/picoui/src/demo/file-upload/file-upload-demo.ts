import { constant } from '../../main/components/file-upload/core/utils.js';
import { createFileUploadClass } from '../../main/components/file-upload/index.js';
import { createFileUploadTheme } from '../../main/components/file-upload/themes/index.js';
import '../../main/ui/button.js';
import '../../main/ui/select-field.js';
import '../../main/ui/switch.js';
import './demo.css';

import { submitted, summarize } from './format.js';
import { createDemoI18n } from './i18n.js';
import { createUpload, isUploadBehavior } from './upload.js';

export { FileUploadDemo };

const ACCEPT: Readonly<Record<string, string>> = constant({
  images: 'image/*',
  documents: '.pdf,.doc,.docx,.txt',
});

const MAX_FILE_SIZE: Readonly<Record<string, number>> = constant({
  '100 KB': 100 * 1024,
  '5 MB': 5 * 1024 * 1024,
});

const MAX_FILES: Readonly<Record<string, number>> = constant({ '3': 3, '5': 5 });

let counter = 0;

// The demo of the file upload's custom element (the React component's: `file-upload-react-demo.ts`), as a light DOM custom element without attributes, so a page can show it alone
// (index.html) or together with the demos of other components. Like our components, it is exported and not registered:
// the page registers it under a tag name of its choice. The global switches (language, color scheme) belong to the page,
// not to the demo: the elements follow `<html lang>` through the demo's i18n adapter (`i18n.ts`).
class FileUploadDemo extends HTMLElement {
  #rendered = false;

  connectedCallback(): void {
    if (!this.#rendered) {
      this.#rendered = true;
      this.#render();
    }
  }

  #render(): void {
    defineComponents();

    // The id of the element that a label of the page names (unique, even with the demo twice on one page).
    const id = `file-upload-demo-${++counter}`;

    this.innerHTML = `
    <div class="ui-stack">
      <form class="ui-toolbar ui-demo__settings" data-switches>
        <ui-select-field class="ui-demo__setting" name="server" label="Server" value="works" required>
          <ui-option>works</ui-option><ui-option>slow</ui-option><ui-option>flaky</ui-option><ui-option>fails</ui-option>
        </ui-select-field>
        <ui-select-field class="ui-demo__setting" name="accept" label="Accept" value="any" required>
          <ui-option>any</ui-option><ui-option>images</ui-option><ui-option>documents</ui-option>
        </ui-select-field>
        <ui-select-field class="ui-demo__setting" name="maxFileSize" label="Max. file size" value="none" required>
          <ui-option>none</ui-option><ui-option>100 KB</ui-option><ui-option>5 MB</ui-option>
        </ui-select-field>
        <ui-select-field class="ui-demo__setting" name="maxFiles" label="Max. files" value="none" required>
          <ui-option>none</ui-option><ui-option>3</ui-option><ui-option>5</ui-option>
        </ui-select-field>
        <ui-select-field class="ui-demo__setting" name="maxParallel" label="Parallel uploads" value="3" required>
          <ui-option>1</ui-option><ui-option>3</ui-option>
        </ui-select-field>
        <ui-select-field class="ui-demo__setting" name="density" label="Density" value="normal" required>
          <ui-option>compact</ui-option><ui-option>normal</ui-option><ui-option>comfortable</ui-option>
        </ui-select-field>
        <ui-select-field class="ui-demo__setting" name="dropzonePosition" label="Dropzone" value="bottom" required>
          <ui-option>bottom</ui-option><ui-option>top</ui-option>
        </ui-select-field>
        <ui-switch name="multiple" label="Multiple" checked></ui-switch>
        <ui-switch name="manualUpload" label="Manual upload"></ui-switch>
        <ui-switch name="previews" label="Previews" checked></ui-switch>
        <ui-switch name="removeDone" label="Remove done"></ui-switch>
        <ui-switch name="required" label="Required"></ui-switch>
        <ui-switch name="error" label="Error (set by the app)"></ui-switch>
        <ui-switch name="disabled" label="Disabled"></ui-switch>
      </form>
      <div class="ui-columns">
        <section class="ui-stack">
          <h2 class="ui-heading">Default look</h2>
          <form class="upload-form ui-stack ui-stack--tight">
            <label class="ui-label" for="${id}">Attachments (a label of the page)</label>
            <file-upload id="${id}" name="attachments"></file-upload>
            <p class="ui-note" data-state></p>
            <div class="ui-toolbar">
              <ui-button variant="primary">Submit</ui-button>
              <output class="ui-result"></output>
            </div>
          </form>
        </section>
        <section class="ui-stack">
          <h2 class="ui-heading">Own theme, styles, part and slot</h2>
          <form class="upload-form ui-stack ui-stack--tight">
            <acme-upload name="attachments" label="Invoices (its own label)">
              <span slot="prompt">Drop your invoices here or</span>
            </acme-upload>
            <p class="ui-note" data-state></p>
            <div class="ui-toolbar">
              <ui-button variant="primary">Submit</ui-button>
              <output class="ui-result"></output>
            </div>
          </form>
        </section>
      </div>
    </div>
    `;

    const switches = this.querySelector<HTMLFormElement>('[data-switches]');
    const elements = [...this.querySelectorAll<DefaultUpload | AcmeUpload>('file-upload, acme-upload')];

    for (const element of elements) {
      const state = element.parentElement?.querySelector('[data-state]');

      if (state !== null && state !== undefined) {
        state.textContent = summarize(element.items);
        element.addEventListener('change', () => {
          state.textContent = summarize(element.items);
        });
      }
    }

    // Each element sits in a form. A submit shows what the form sends: the ids of the uploaded files. While the element
    // is invalid (unfinished or failed uploads, `required`), the browser blocks the submit and the element shows its
    // message itself (no browser bubble).
    for (const form of this.querySelectorAll<HTMLFormElement>('.upload-form')) {
      const output = form.querySelector('output');

      form.addEventListener('submit', (event) => {
        event.preventDefault();

        if (output !== null) {
          output.value = submitted(new FormData(form));
        }
      });
    }

    if (switches !== null) {
      switches.addEventListener('change', () => apply(switches, elements));
      apply(switches, elements);
    }
  }
}

const DENSITIES = constant(['compact', 'normal', 'comfortable']);

// The switches set the attributes and properties of both elements.
function apply(switches: HTMLFormElement, elements: readonly (DefaultUpload | AcmeUpload)[]): void {
  const data = new FormData(switches);
  const value = (name: string) => String(data.get(name) ?? '');
  const server = value('server');
  const upload = createUpload(isUploadBehavior(server) ? server : 'works');

  for (const element of elements) {
    element.upload = upload;
    element.accept = ACCEPT[value('accept')] ?? '';
    element.maxFileSize = MAX_FILE_SIZE[value('maxFileSize')] ?? Infinity;
    element.maxFiles = MAX_FILES[value('maxFiles')] ?? Infinity;
    element.maxParallel = Number(value('maxParallel'));
    element.multiple = value('multiple') === 'on';
    element.manualUpload = value('manualUpload') === 'on';
    element.previews = value('previews') === 'on';
    element.removeDone = value('removeDone') === 'on';
    element.density = DENSITIES.find((density) => density === value('density')) ?? 'normal';
    element.dropzonePosition = value('dropzonePosition') === 'top' ? 'top' : 'bottom';
    element.required = value('required') === 'on';
    element.error = value('error') === 'on' ? 'Please check your attachments.' : '';
    element.disabled = value('disabled') === 'on';
  }
}

const i18n = createDemoI18n();

const ACME_ACCENT = 'light-dark(#0ca678, #20c997)';
const ACME_SURFACE = 'light-dark(#e6fcf5, #0b3b2e)';

class DefaultUpload extends createFileUploadClass({ i18n }) {}

class AcmeUpload extends createFileUploadClass({
  i18n,
  theme: createFileUploadTheme({
    focusRingColor: ACME_ACCENT,
    focusRingOffset: '1px',
    dragOverBorderColor: ACME_ACCENT,
    progressColor: ACME_ACCENT,
    buttonHoverBackgroundColor: ACME_SURFACE,
    thumbnailBackgroundColor: ACME_SURFACE,
    progressTrackColor: ACME_SURFACE,
    previewBackgroundColor: ACME_SURFACE,
    borderRadius: '2px',
    buttonBorderRadius: '2px',
    previewBorderRadius: '2px',
    fontFamily: 'Georgia, serif',
    fontSize: '0.9375rem',
  }),
  styles: '.root { border-style: dashed; }',
}) {}

// The components under test, registered once (the demo may be on a page twice).
function defineComponents(): void {
  if (customElements.get('file-upload') === undefined) {
    customElements.define('file-upload', DefaultUpload);
    customElements.define('acme-upload', AcmeUpload);
  }
}
