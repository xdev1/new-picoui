import { describe, expect, it, vi } from 'vitest';
import { h, nextTick, reactive, ref } from 'vue';

import type { FileUploadElement } from '../../main/index.js';
import { FileUpload } from '../../main/vue/index.js';
import { mount } from './helpers.js';

const settle = () => new Promise((resolve) => setTimeout(resolve));

describe('the Vue file upload', () => {
  it('sets the props, as in markup, and their defaults again, and renders its slots', async () => {
    const warn = vi.spyOn(console, 'warn');
    const full = ref(true);
    // As Vue's compiler gives them.
    const props = { label: 'Files', multiple: '', 'max-files': 3, 'max-parallel': 1, 'dropzone-position': 'top' };

    const upload = mount<FileUploadElement>(() =>
      h(FileUpload, (full.value ? props : {}) as object, { prompt: () => [h('b', 'Drop')] })
    );
    const values = () => [upload.label, upload.multiple, upload.maxFiles, upload.maxParallel, upload.dropzonePosition];

    expect(values()).toEqual(['Files', true, 3, 1, 'top']);
    expect(upload.querySelector('[slot="prompt"]')!.innerHTML).toBe('<b>Drop</b>');

    full.value = false;
    await nextTick();
    expect(values()).toEqual(['', false, Infinity, 3, 'bottom']);
    expect(warn).not.toHaveBeenCalled();
  });

  it('uploads, and gives the items with every change, once each', async () => {
    const onChange = vi.fn();
    const native = vi.fn();
    const onBlur = vi.fn();
    const state = reactive({ upload: async () => 'id-1' });
    const upload = mount<FileUploadElement>(() => h(FileUpload, { upload: state.upload, onChange, onBlur }));
    const input = upload.shadowRoot!.querySelector('input')!;

    upload.addEventListener('change', native);
    Object.defineProperty(input, 'files', { configurable: true, value: [new File(['x'], 'a.txt')] });
    input.dispatchEvent(new Event('change'));
    await settle();

    expect(onChange.mock.lastCall![0]).toEqual([expect.objectContaining({ status: 'done', result: 'id-1' })]);
    expect(onChange).toHaveBeenCalledTimes(native.mock.calls.length);

    upload.dispatchEvent(new FocusEvent('focusout'));
    expect(onBlur).toHaveBeenCalledOnce();
  });
});
