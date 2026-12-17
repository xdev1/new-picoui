import { describe, expect, it, vi } from 'vitest';

import type { I18nAdapter } from '../../../main/index.js';
import { AppRootElement, FileUploadElement } from '../../../main/index.js';
import { createUiTheme } from '../../../main/themes/index.js';

customElements.define('test-root', class extends AppRootElement {});
customElements.define('test-linked-upload', class extends FileUploadElement {});

function germanWhen(isGerman: () => boolean): I18nAdapter {
  return {
    currentLocale: () => (isGerman() ? 'de' : 'en'),
    translate: (namespace, key) => namespace === 'fileUpload' && key === 'browse' && isGerman() ? 'Durchsuchen' : null,
  };
}

const create = () => document.createElement('test-linked-upload') as FileUploadElement;
const browse = (upload: FileUploadElement) => upload.shadowRoot!.querySelector('.browse')!.textContent;

// In jsdom a stylesheet's rules are read, in place of the computed style.
const cssOf = (upload: FileUploadElement) =>
  upload.shadowRoot!.querySelector('style')?.textContent
    ?? [...upload.shadowRoot!.adoptedStyleSheets].flatMap((sheet) => [...sheet.cssRules].map((rule) => rule.cssText))
      .join('');

function choose(upload: FileUploadElement, name: string): void {
  const input = upload.shadowRoot!.querySelector('input')!;

  Object.defineProperty(input, 'files', { configurable: true, value: [new File(['x'], name)] });
  input.dispatchEvent(new Event('change'));
}

describe('FileUploadElement', () => {
  it('has English texts and the default theme without a provider', () => {
    const upload = create();

    document.body.append(upload);
    expect(browse(upload)).toBe('Browse');
    expect(cssOf(upload)).toContain('--ui-color-border');
  });

  it('follows its provider\'s theme, adapter and language in place: the uploads go on', () => {
    let isGerman = false;
    const i18n = germanWhen(() => isGerman);
    const listener = vi.fn();
    const root = document.createElement('test-root') as AppRootElement;
    const upload = create();
    let aborted = false;

    upload.upload = ({ signal }) => {
      signal.addEventListener('abort', () => (aborted = true));

      return new Promise(() => {});
    };
    root.theme = createUiTheme({ accentColor: 'teal' });
    root.append(upload);
    document.body.append(root);
    expect(cssOf(upload)).toContain('teal');

    choose(upload, 'a.txt');
    upload.addEventListener('change', listener);
    root.theme = createUiTheme({ accentColor: 'tomato' });
    expect(cssOf(upload)).toContain('tomato');
    expect(cssOf(upload)).not.toContain('teal');

    isGerman = true;
    root.i18n = i18n;
    expect(browse(upload)).toBe('Durchsuchen');

    expect(upload.items.map((item) => item.status)).toEqual(['uploading']);
    expect(aborted).toBe(false);
    expect(listener).not.toHaveBeenCalled();
  });
});
