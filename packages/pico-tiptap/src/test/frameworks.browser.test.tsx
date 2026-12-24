import { act, StrictMode, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, expect, it, vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import { createApp, h, nextTick, ref } from 'vue';

import { AppRoot } from 'picoui/react';

import type { BlockEditorElement, RichTextEditorElement } from '../main/index.js';
import { BlockEditor, RichTextEditor } from '../main/react.js';
import { BlockEditor as VueBlockEditor, RichTextEditor as VueRichTextEditor } from '../main/vue.js';

const cleanups: (() => void)[] = [];

const place = () => {
  const element = document.createElement('div');

  document.body.append(element);
  cleanups.push(() => element.remove());

  return element;
};

const fieldIn = (element: Element) => element.querySelector<RichTextEditorElement>('[data-testid=field], [id=field]')!;
const textOf = (field: RichTextEditorElement) => field.shadowRoot!.querySelector<HTMLElement>('.ProseMirror')!;

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

afterEach(() => {
  cleanups.splice(0).reverse().forEach((cleanup) => cleanup());
});

it('is a controlled field in React', async () => {
  const element = place();
  const root = createRoot(element);
  const onBlur = vi.fn();
  let seen = '';

  function App() {
    const [value, setValue] = useState('<p>a</p>');

    seen = value;

    // It takes no text with a `b`.
    return (
      <AppRoot>
        <RichTextEditor
          data-testid="field"
          label="Text"
          value={value}
          onChange={(next) => !next.includes('b') && setValue(next)}
          onBlur={onBlur}
        />
      </AppRoot>
    );
  }

  await act(async () =>
    root.render(
      <StrictMode>
        <App />
      </StrictMode>,
    )
  );
  cleanups.push(() => act(() => root.unmount()));

  const field = fieldIn(element);

  await act(() => userEvent.click(textOf(field)));
  await act(() => userEvent.keyboard('{End}c'));
  expect(seen).toBe('<p>ac</p>');

  await act(() => userEvent.keyboard('b'));
  expect(seen).toBe('<p>ac</p>');
  expect(textOf(field).textContent).toBe('ac');

  await act(async () => field.blur());
  expect(onBlur).toHaveBeenCalled();
});

it('has v-model in Vue', async () => {
  const element = place();
  const value = ref('<p>a</p>');

  const app = createApp({
    render: () =>
      h(VueRichTextEditor, {
        id: 'field',
        label: 'Text',
        modelValue: value.value,
        'onUpdate:modelValue': (next: string) => value.value = next,
      }),
  });

  app.mount(element);
  cleanups.push(() => app.unmount());

  const field = fieldIn(element);

  await userEvent.click(textOf(field));
  await userEvent.keyboard('{End}b');
  expect(value.value).toBe('<p>ab</p>');

  value.value = '<p>c</p>';
  await nextTick();
  expect(textOf(field).textContent).toBe('c');
});

it('has the block editor as a component of both', async () => {
  const inReact = place();
  const root = createRoot(inReact);
  const onChange = vi.fn();

  await act(async () =>
    root.render(
      <BlockEditor
        id="field"
        label="Page"
        blocks={['paragraph']}
        toolbar={['bold']}
        format="json"
        onChange={onChange}
      />,
    )
  );
  cleanups.push(() => act(() => root.unmount()));

  const inVue = place();
  const value = ref('<p>a</p>');

  const app = createApp({
    render: () =>
      h(VueBlockEditor, {
        id: 'field',
        blocks: ['paragraph'],
        modelValue: value.value,
        'onUpdate:modelValue': (next: string) => value.value = next,
      }),
  });

  app.mount(inVue);
  cleanups.push(() => app.unmount());
  await nextTick();

  const [first, second] = [inReact, inVue].map((element) => element.querySelector<BlockEditorElement>('[id=field]')!);

  expect([first!.blocks, first!.toolbar, second!.blocks]).toEqual([['paragraph'], ['bold'], ['paragraph']]);

  first!.editor!.commands.insertContent('x');
  second!.editor!.commands.insertContent('x');

  expect(onChange).toHaveBeenLastCalledWith(
    '{"type":"doc","content":[{"type":"paragraph","content":[{"type":"text","text":"x"}]}]}',
  );
  expect(value.value).toContain('x');
});
