import type { AppRootElement, UploadManagerElement } from '../../main/index.js';
import { demoI18nAdapter } from '../i18n.js';
import type { ServerBehavior } from './fake-service.js';
import { createFakeService, isServerBehavior } from './fake-service.js';

export { UploadManagerDemo };

const HTML = /* html */ `
  <p class="ui-note">
    <code>&lt;ui-upload-manager&gt;</code>: the attachments of a made-up place (120 files): search, filters, sorting
    and paging in the table; drop files on the dropzone below it, or in the drawer of the "Upload" action (Upload:
    drawer; a file of the same name replaces it); rename and delete ask in a dialog. Mode staged: the uploaded files
    are added only by "Add files" (inline) or Apply (drawer), or discarded.
  </p>
  <form class="ui-toolbar ui-demo__settings" data-switches>
    <ui-select-field class="ui-demo__setting" name="server" label="Server" value="works" required>
      <ui-option>works</ui-option><ui-option>slow</ui-option><ui-option>fails</ui-option>
    </ui-select-field>
    <ui-select-field class="ui-demo__setting" name="uploadPosition" label="Upload" value="inline" required>
      <ui-option>inline</ui-option><ui-option>drawer</ui-option>
    </ui-select-field>
    <ui-select-field class="ui-demo__setting" name="uploadMode" label="Mode" value="direct" required>
      <ui-option>direct</ui-option><ui-option>staged</ui-option>
    </ui-select-field>
  </form>
  <ui-app-root>
    <ui-upload-manager class="upload-manager-demo__manager" heading="Attachments"></ui-upload-manager>
  </app-root>
`;

// The demo of the upload manager, as a light DOM custom element without attributes, so a page can show it alone or
// together with the demos of other components. Exported and not registered: the page registers it under a tag name
// of its choice. The manager with a made-up service (`fake-service.ts`).
class UploadManagerDemo extends HTMLElement {
  #rendered = false;

  connectedCallback(): void {
    if (this.#rendered) {
      return;
    }

    this.#rendered = true;
    this.classList.add('ui-stack');
    this.innerHTML = HTML;

    const provider = this.querySelector<AppRootElement>('ui-app-root')!;
    const switches = this.querySelector<HTMLFormElement>('[data-switches]')!;
    const manager = this.querySelector<UploadManagerElement>('ui-upload-manager')!;
    let behavior: ServerBehavior = 'works';

    provider.i18n = demoI18nAdapter;

    switches.addEventListener('change', () => {
      const data = new FormData(switches);
      const value = String(data.get('server') ?? '');

      behavior = isServerBehavior(value) ? value : 'works';
      manager.uploadPosition = data.get('uploadPosition') === 'drawer' ? 'drawer' : 'inline';
      manager.uploadMode = data.get('uploadMode') === 'staged' ? 'staged' : 'direct';
      manager.reload();
    });
    manager.service = createFakeService(() => behavior, () => manager.uploadMode === 'staged');
  }
}
