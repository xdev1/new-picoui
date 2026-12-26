import { describe, expect, it, vi } from 'vitest';
import { createApp, defineComponent, h, ref } from 'vue';

import type { FilePickerHandle, FilePickerOptions } from '../../main/vue/index.js';
import { AppRoot, useFilePicker } from '../../main/vue/index.js';
import { hookPicker, inside, row, shown, storage } from '../components/file-picker/helpers.js';
import { mount, unmount } from './helpers.js';

// An app in an `AppRoot` with a file picker of the given options, which the test may change.
function mountApp(start: FilePickerOptions) {
  const options = ref(start);
  let picker: FilePickerHandle | undefined;

  const Grab = defineComponent(() => {
    picker = useFilePicker(options);

    return () => null;
  });

  const root = mount(() => h(AppRoot, null, { default: () => h(Grab) }));

  return { picker: picker!, options, root };
}

describe('useFilePicker', () => {
  it('throws outside an AppRoot', () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});

    const app = createApp(defineComponent(() => {
      useFilePicker();

      return () => null;
    }));

    expect(() => app.mount(document.createElement('div'))).toThrow(/must be used inside an <AppRoot>/);
    vi.restoreAllMocks();
  });

  it('opens a picker in the AppRoot with the options, and resolves with what the user chose', async () => {
    const { picker, root } = mountApp({ service: storage(), heading: 'Attach' });
    const answer = picker.pick();
    const element = await shown();

    expect(root.contains(element)).toBe(true);
    expect(element.heading).toBe('Attach');

    row(element, 'Budget.xlsx').click();
    inside(element, '.choose').click();

    expect(await answer).toEqual({
      canceled: false,
      entries: [{ id: 'b', kind: 'file', name: 'Budget.xlsx' }],
      location: { place: '', folder: null, path: [] },
    });
  });

  it('follows its options, and takes those of a call for that opening only', async () => {
    const { picker, options } = mountApp({ service: storage() });

    options.value = { service: storage(), multiple: true };

    const first = picker.pick({ heading: 'Once' });
    const element = await shown();

    expect(picker.pick()).toBe(first);
    expect([element.multiple, element.heading]).toEqual([true, 'Once']);

    inside(element, '.cancel').click();

    expect(await first).toEqual({ canceled: true });
    expect([element.multiple, element.heading]).toEqual([true, '']);
  });

  it('goes with its component: who still waits gets no choice', async () => {
    const { picker } = mountApp({ service: storage() });
    const answer = picker.pick();

    await shown();
    unmount();

    expect(await answer).toEqual({ canceled: true });
    expect(hookPicker()).toBeUndefined();
  });
});
