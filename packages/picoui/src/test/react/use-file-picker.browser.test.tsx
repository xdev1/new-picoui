import { flushSync } from 'react-dom';
import type { Root } from 'react-dom/client';
import { createRoot } from 'react-dom/client';
import { afterEach, describe, expect, it, vi } from 'vitest';

import type { FilePickerHandle, FilePickerOptions } from '../../main/react/index.js';
import { AppRoot, useFilePicker } from '../../main/react/index.js';
import { hookPicker, inside, row, shown, storage } from '../components/file-picker/helpers.js';

let root: Root | null = null;

afterEach(() => {
  root?.unmount();
  root = null;
  document.body.replaceChildren();
});

type GrabProps = {
  options: FilePickerOptions;
  into: { picker?: FilePickerHandle };
};

function Grab({ options, into }: GrabProps) {
  into.picker = useFilePicker(options);

  return null;
}

// An app in an `AppRoot` with a file picker of the given options; `render` gives it other ones.
async function mount(options: FilePickerOptions) {
  const into: GrabProps['into'] = {};
  const host = document.createElement('div');

  document.body.append(host);
  root = createRoot(host);

  const render = (given: FilePickerOptions) =>
    root!.render(
      <AppRoot>
        <Grab options={given} into={into} />
      </AppRoot>,
    );

  render(options);
  await vi.waitFor(() => expect(into.picker).toBeDefined());

  return { picker: into.picker!, host, render };
}

describe('useFilePicker', () => {
  it('throws outside an AppRoot', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});

    const host = document.createElement('div');
    const errors: unknown[] = [];

    root = createRoot(host, { onUncaughtError: (error) => errors.push(error) });
    root.render(<Grab options={{}} into={{}} />);

    return vi.waitFor(() => expect(String(errors[0])).toMatch(/must be used inside an <AppRoot>/))
      .finally(() => vi.restoreAllMocks());
  });

  it('opens a picker in the AppRoot with the options, and resolves with what the user chose', async () => {
    const { picker, host } = await mount({ service: storage(), heading: 'Attach' });

    expect(hookPicker()).toBeUndefined();

    const answer = picker.pick();
    const element = await shown();

    expect(host.contains(element)).toBe(true);
    expect(element.heading).toBe('Attach');

    row(element, 'Budget.xlsx').click();
    inside(element, '.choose').click();

    expect(await answer).toEqual({
      canceled: false,
      entries: [{ id: 'b', kind: 'file', name: 'Budget.xlsx' }],
      location: { place: '', folder: null, path: [] },
    });
    expect(element.open).toBe(false);
  });

  it('resolves as canceled when the user leaves without a choice', async () => {
    const { picker } = await mount({ service: storage() });
    const answer = picker.pick();

    inside(await shown(), '.cancel').click();

    expect(await answer).toEqual({ canceled: true });
  });

  it('takes the options of every render, and those of a call for that opening only', async () => {
    const { picker, render } = await mount({ service: storage() });

    // Rendered before the picker opens: an open one keeps what it opened with.
    flushSync(() => render({ service: storage(), multiple: true }));

    const first = picker.pick({ heading: 'Once', mode: 'both' });
    const element = await shown();

    expect(picker.pick()).toBe(first);
    expect([element.multiple, element.heading, element.mode]).toEqual([true, 'Once', 'both']);

    inside(element, '.cancel').click();
    await first;

    expect([element.multiple, element.heading, element.mode]).toEqual([true, '', 'files']);
  });

  it('keeps what it opened with while it is open: a later render counts from the next opening on', async () => {
    const { picker, render } = await mount({ service: storage(), heading: 'First' });
    const answer = picker.pick();
    const element = await shown();

    flushSync(() => render({ service: storage(), heading: 'Second' }));

    expect(element.heading).toBe('First');
    expect(row(element, 'Budget.xlsx')).toBeDefined();

    inside(element, '.cancel').click();
    await answer;

    expect(element.heading).toBe('Second');
  });

  it('goes with its component: who still waits gets no choice', async () => {
    const { picker } = await mount({ service: storage() });
    const answer = picker.pick();

    await shown();
    root!.unmount();
    root = null;

    expect(await answer).toEqual({ canceled: true });
    expect(hookPicker()).toBeUndefined();
  });
});
