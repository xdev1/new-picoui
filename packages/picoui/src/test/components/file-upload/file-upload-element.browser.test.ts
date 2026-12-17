import { afterEach, describe, expect, it } from 'vitest';

import type { I18nAdapter } from '../../../main/index.js';
import { AppRootElement, FileUploadElement } from '../../../main/index.js';

// In the browser: jsdom still finds the provider an element was taken out of.
customElements.define('test-move-root', class extends AppRootElement {});
customElements.define('test-move-upload', class extends FileUploadElement {});

afterEach(() => document.body.replaceChildren());

function germanWhen(isGerman: () => boolean) {
  const listeners = new Set<() => void>();

  const i18n: I18nAdapter = {
    currentLocale: () => (isGerman() ? 'de' : 'en'),
    translate: (namespace, key) => namespace === 'fileUpload' && key === 'browse' && isGerman() ? 'Durchsuchen' : null,
    onChange: (listener) => {
      listeners.add(listener);

      return () => listeners.delete(listener);
    },
  };

  return { i18n, listeners };
}

const browse = (upload: FileUploadElement) => upload.shadowRoot!.querySelector('.browse')!.textContent;

describe('FileUploadElement', () => {
  it('follows the language while connected, also after a move, and ends every subscription', () => {
    let isGerman = false;
    const { i18n, listeners } = germanWhen(() => isGerman);
    const root = document.createElement('test-move-root') as AppRootElement;
    const upload = document.createElement('test-move-upload') as FileUploadElement;

    root.i18n = i18n;
    root.append(upload);
    document.body.append(root);

    const box = document.createElement('div');

    root.append(box);
    box.append(upload);
    isGerman = true;
    listeners.forEach((listener) => listener());
    expect(browse(upload)).toBe('Durchsuchen');

    root.remove();
    document.body.append(upload);
    expect(browse(upload)).toBe('Browse');
    upload.remove();
    expect(listeners.size).toBe(0);
  });
});
