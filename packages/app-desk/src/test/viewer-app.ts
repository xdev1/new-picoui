import type { AppHost, AppManifest } from '../main/apps.js';

// A made-up app that opens text files of Files, for the test of the file handlers: registered there by its URL.
export { manifest, ViewerApp as element };

const manifest: AppManifest = {
  id: 'viewer',
  name: 'Viewer',
  description: 'Shows which file it was opened with.',
  dependencies: ['files'],
  fileHandlers: [{ extensions: ['TXT', '.md'], label: 'Open in Viewer' }],
};

class ViewerApp extends HTMLElement {
  host: AppHost | null = null;

  connectedCallback() {
    this.textContent = `Viewer at ${this.host?.route.path ?? ''}`;
  }
}
