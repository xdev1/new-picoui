import type { UploadManagerElement, UploadService } from 'pico-upload-manager';
import { defaultFileTypes } from 'pico-upload-manager';

// The controls every playground of the explorer has: they are the explorer's, no entry of picoui exports them.
import type {
  PlaygroundFlag,
  PlaygroundSetting,
  PlaygroundState,
} from '../../../../../picoui/src/explorer/playground/controls.js';
import { createControls, partOf } from '../../../../../picoui/src/explorer/playground/controls.js';
import '../../register.js';
import { createStagedFileService } from '../server.js';

export { UploadManagerPlayground as PagePlayground };

// The element's settings with a set of values: the attribute, its values and the one the playground starts with.
const settings: readonly PlaygroundSetting[] = [
  { name: 'upload-position', values: ['inline', 'drawer'], start: 'inline' },
  { name: 'upload-mode', values: ['direct', 'staged'], start: 'direct' },
];

// What the service can do, how the made-up server answers, and the table's height.
const flags: readonly PlaygroundFlag[] = [
  { name: 'rename', label: 'Rename', on: true },
  { name: 'types', label: 'Filter by type', on: true },
  { name: 'height', label: 'Limited height', on: true },
  { name: 'empty', label: 'Without the sample files' },
  { name: 'failing-uploads', label: 'Every second upload fails' },
  { name: 'failing-list', label: 'Loading fails' },
  { name: 'refusing', label: 'Refuses to rename and delete' },
];

const markup = /* html */ `
  <ui-stack>
    <ui-upload-manager heading="Attachments" data-part="manager"></ui-upload-manager>
    <ui-cluster>
      <ui-button data-part="samples">Drop sample files</ui-button>
      <ui-text data-part="call"></ui-text>
    </ui-cluster>
  </ui-stack>
`;

// The playground of the page "Upload manager": the element with a made-up server, a button that drops sample files on
// it, the last call of its service, and above it a control per attribute and per behavior of the server. The files
// stay when a control changes.
// A light DOM element, exported and not registered: the explorer registers it.
class UploadManagerPlayground extends HTMLElement {
  #rendered = false;

  connectedCallback(): void {
    if (!this.#rendered) {
      this.#rendered = true;
      this.#render();
    }
  }

  #render(): void {
    this.innerHTML = markup;

    const manager = partOf<UploadManagerElement>(this, 'manager');
    const call = partOf(this, 'call');
    const samples = partOf<HTMLElement & { disabled: boolean }>(this, 'samples');
    const server = createServer((text) => {
      call.textContent = `Last call of the service: ${text}`;
    });
    let before = '';

    this.prepend(createControls({
      settings,
      flags,
      onChange: (state) => {
        const isStaged = state.setting('upload-mode') === 'staged';
        const used = `${isStaged} ${state.flag('rename')}`;

        for (const { name } of settings) {
          manager.setAttribute(name, state.setting(name));
        }

        server.state = state;
        manager.fileTypes = state.flag('types') ? defaultFileTypes : [];
        manager.classList.toggle('app-files', state.flag('height'));
        // In the drawer the dropzone is out of sight until the drawer is open.
        samples.disabled = state.setting('upload-position') === 'drawer';

        // Another service starts the table anew, so only where it can do something else.
        if (used !== before) {
          before = used;
          manager.service = server.serviceOf(isStaged, state.flag('rename'));
        } else {
          manager.reload();
        }
      },
    }));

    samples.addEventListener('click', () => dropSamples(manager));
  }
}

type Server = {
  /** How it answers now. */
  state: PlaygroundState | null;
  serviceOf: (isStaged: boolean, canRename: boolean) => UploadService;
};

// The made-up server: one set of files for every service made of it; `onCall` gets each call as a text.
function createServer(onCall: (text: string) => void): Server {
  const files = createStagedFileService();
  const sampleNames = files.list(new AbortController().signal).then((all) => new Set(all.map(({ name }) => name)));
  let uploads = 0;

  const refuse = () => {
    if (server.state?.flag('refusing') === true) {
      throw new Error('The server refused it.');
    }
  };

  const store: UploadService['upload'] = async (params) => {
    uploads++;
    onCall(`upload("${params.file.name}")`);

    const isFailing = server.state?.flag('failing-uploads') === true && uploads % 2 === 0;
    const id = await files.upload(params);

    if (isFailing) {
      throw new Error('The server refused the file.');
    }

    return id;
  };

  const commit = async (ids: readonly string[]) => files.commit!(ids);

  const server: Server = {
    state: null,
    serviceOf: (isStaged, canRename) => ({
      list: async (signal) => {
        const [all, samples] = await Promise.all([files.list(signal), sampleNames]);

        if (server.state?.flag('failing-list') === true) {
          throw new Error('The server did not answer.');
        }

        return server.state?.flag('empty') === true ? all.filter(({ name }) => !samples.has(name)) : all;
      },
      delete: async (name) => {
        onCall(`delete("${name}")`);
        refuse();
        await files.delete(name);
      },
      ...(canRename && {
        rename: async (name, newName) => {
          onCall(`rename("${name}", "${newName}")`);
          refuse();
          await files.rename!(name, newName);
        },
      }),
      ...(isStaged
        ? {
          upload: store,
          commit: async (ids) => {
            onCall(`commit(${ids.length} ${ids.length === 1 ? 'id' : 'ids'})`);
            await commit(ids);
          },
          discard: async (ids) => {
            onCall(`discard(${ids.length} ${ids.length === 1 ? 'id' : 'ids'})`);
            await files.discard!(ids);
          },
        }
        : {
          upload: async (params) => {
            await commit([(await store(params))!]);
          },
        }),
    }),
  };

  return server;
}

// As the user's drop: on the drop zone of the element's file upload.
function dropSamples(manager: UploadManagerElement): void {
  const dataTransfer = new DataTransfer();

  for (const [name, size, type] of sampleFiles) {
    dataTransfer.items.add(new File([new Uint8Array(size)], name, { type }));
  }

  manager.shadowRoot!.querySelector('.upload')!.shadowRoot!.querySelector('[part~="dropzone"]')!.dispatchEvent(
    new DragEvent('drop', { dataTransfer, bubbles: true, composed: true, cancelable: true }),
  );
}

const sampleFiles = [
  ['A new report.pdf', 900_000, 'application/pdf'],
  ['A new list.txt', 2_000, 'text/plain'],
  ['A new recording.mp4', 1_800_000, 'video/mp4'],
] as const;
