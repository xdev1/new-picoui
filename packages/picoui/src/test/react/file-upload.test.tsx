import { act, render } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import type { FileUploadElement } from '../../main/index.js';
import { AppRoot, FileUpload } from '../../main/react/index.js';
import { createUiTheme } from '../../main/themes/index.js';

const settle = () => new Promise((resolve) => setTimeout(resolve));

async function choose(upload: FileUploadElement, name: string) {
  const input = upload.shadowRoot!.querySelector('input')!;

  Object.defineProperty(input, 'files', { configurable: true, value: [new File(['x'], name)] });
  await act(async () => {
    input.dispatchEvent(new Event('change'));
    await settle();
  });
}

describe('FileUpload', () => {
  it('sets the props, and their defaults again, and renders its slots', async () => {
    const { container, rerender } = render(
      <FileUpload label="Files" multiple maxFiles={3} maxParallel={1} density="compact" prompt={<b>Drop</b>} />,
    );

    await act(settle);

    const upload = container.firstElementChild as FileUploadElement;

    expect(upload.localName).toMatch(/^internal-file-upload-\d+$/);
    expect([upload.label, upload.multiple, upload.maxFiles, upload.maxParallel, upload.density])
      .toEqual(['Files', true, 3, 1, 'compact']);
    expect(upload.querySelector('[slot="prompt"]')!.innerHTML).toBe('<b>Drop</b>');

    rerender(<FileUpload />);
    expect([upload.label, upload.multiple, upload.maxFiles, upload.maxParallel, upload.density])
      .toEqual(['', false, Infinity, 3, 'normal']);
    expect(upload.childElementCount).toBe(0);
  });

  it('gives the items to `onChange`, and the results to its binding, whose props are beneath the given ones', async () => {
    const onChange = vi.fn();
    const bound = vi.fn();
    const { container } = render(
      <AppRoot theme={createUiTheme({ accentColor: 'teal' })}>
        <FileUpload
          label="Own"
          upload={async () => 'id-1'}
          onChange={onChange}
          bind={{ value: [], onChange: bound, name: 'files', label: 'Bound', required: true, error: 'Missing' }}
        />
      </AppRoot>,
    );

    await act(settle);

    const upload = container.firstElementChild!.firstElementChild as FileUploadElement;

    expect([upload.name, upload.label, upload.required, upload.error]).toEqual(['files', 'Own', true, 'Missing']);
    await choose(upload, 'a.txt');
    expect(bound).toHaveBeenLastCalledWith(['id-1']);
    expect(onChange.mock.lastCall![0]).toEqual([expect.objectContaining({ status: 'done', result: 'id-1' })]);
  });
});
