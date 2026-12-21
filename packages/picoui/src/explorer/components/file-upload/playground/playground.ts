import type { FileUploadElement } from '../../../../main/index.js';
import '../../../../main/ui/index.js';

import type { PlaygroundFlag, PlaygroundSetting, PlaygroundState } from '../../../playground/controls.js';
import { createControls, partOf } from '../../../playground/controls.js';
import { sendFile } from '../server.js';

export { FileUploadPlayground as PagePlayground };

// The element's settings with a set of values: the attribute, its values and the one the playground starts with.
const settings: readonly PlaygroundSetting[] = [
  { name: 'density', values: ['compact', 'normal', 'comfortable'], start: 'normal' },
  { name: 'dropzone-position', values: ['bottom', 'top'], start: 'bottom' },
];

// Its boolean attributes, the limits, and a server that refuses some files.
const flags: readonly PlaygroundFlag[] = [
  { name: 'multiple', on: true },
  { name: 'previews', on: true },
  { name: 'manual-upload' },
  { name: 'remove-done' },
  { name: 'disabled' },
  { name: 'limits', label: 'Limits (images and PDFs, 2 MB, 4 files)' },
  { name: 'failing', label: 'Every second upload fails' },
];

const markup = /* html */ `
  <ui-file-upload label="Attachments" data-part="upload"></ui-file-upload>
  <div class="app-buttons">
    <ui-button data-part="samples">Drop sample files</ui-button>
  </div>
`;

// The playground of the page "File upload": the element with a made-up server, a button that drops sample files on it
// (a picture, a PDF, a large PDF, a program), and above it a control per attribute.
// A light DOM element, exported and not registered: the explorer registers it.
class FileUploadPlayground extends HTMLElement {
  #rendered = false;

  connectedCallback(): void {
    if (!this.#rendered) {
      this.#rendered = true;
      this.#render();
    }
  }

  #render(): void {
    let state: PlaygroundState | null = null;
    let uploads = 0;

    this.innerHTML = markup;

    const upload = partOf<FileUploadElement>(this, 'upload');

    upload.before(createControls({
      settings,
      flags,
      onChange: (next) => {
        state = next;
        apply(upload, next);
      },
    }));

    upload.upload = async ({ file, signal, onProgress }) => {
      uploads++;

      if (state?.flag('failing') === true && uploads % 2 === 0) {
        await new Promise((resolve) => setTimeout(resolve, 800));
        throw new Error('The server refused the file.');
      }

      return sendFile(file, signal, onProgress);
    };

    partOf<HTMLElement>(this, 'samples').addEventListener('click', async () => {
      const files = await sampleFiles();
      const dataTransfer = new DataTransfer();

      for (const file of files) {
        dataTransfer.items.add(file);
      }

      // As the user's drop: on the drop zone, which a drop anywhere in the element reaches.
      upload.shadowRoot!.querySelector('[part~="dropzone"]')!.dispatchEvent(
        new DragEvent('drop', { dataTransfer, bubbles: true, composed: true, cancelable: true }),
      );
    });
  }
}

function apply(upload: FileUploadElement, state: PlaygroundState): void {
  for (const setting of settings) {
    upload.setAttribute(setting.name, state.setting(setting.name));
  }

  upload.multiple = state.flag('multiple');
  upload.previews = state.flag('previews');
  upload.manualUpload = state.flag('manual-upload');
  upload.removeDone = state.flag('remove-done');
  upload.disabled = state.flag('disabled');

  const limits = state.flag('limits');

  upload.accept = limits ? 'image/*,.pdf' : '';
  upload.maxFileSize = limits ? 2 * 1024 * 1024 : Infinity;
  upload.maxFiles = limits ? 4 : Infinity;
}

// The sample files: a picture (drawn), a PDF, a large PDF and a program.
async function sampleFiles(): Promise<File[]> {
  const canvas = new OffscreenCanvas(240, 160);
  const context = canvas.getContext('2d')!;

  context.fillStyle = '#7c3aed';
  context.fillRect(0, 0, 240, 160);
  context.fillStyle = '#fbbf24';
  context.beginPath();
  context.arc(170, 60, 30, 0, Math.PI * 2);
  context.fill();

  const picture = await canvas.convertToBlob({ type: 'image/png' });

  return [
    new File([picture], 'Board photo.png', { type: 'image/png' }),
    new File(['%PDF-1.7 Minutes'], 'Minutes March.pdf', { type: 'application/pdf' }),
    new File([new Uint8Array(3 * 1024 * 1024)], 'Contract scan.pdf', { type: 'application/pdf' }),
    new File(['MZ'], 'setup.exe', { type: 'application/x-msdownload' }),
  ];
}
