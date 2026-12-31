import { act, render } from '@testing-library/react';
import type { ReactNode } from 'react';

import type { ButtonElement, DataTableElement } from 'picoui';
import { AppRoot } from 'picoui/react';

import type { User } from '../../../../../domain-spec/src/test/engine/board-manager-engine.js';
import { admin, backendOf } from '../../../../../domain-spec/src/test/engine/board-manager-engine.js';
import { DataRoot } from '../main/index.js';

export { buttonOf, choose, click, fieldOf, inDialogs, labelsOf, renderView, submit, tableOf, type, valuesOf };

/** A view of the board manager, as the user sees it. */
function renderView(content: ReactNode, user: User = admin) {
  const backend = backendOf();
  const data = backend.dataFor(user);

  const rooted = (shown: ReactNode) => (
    <DataRoot data={data}>
      <AppRoot>{shown}</AppRoot>
    </DataRoot>
  );
  const { container, unmount, rerender } = render(rooted(content));
  const show = (next: ReactNode) => rerender(rooted(next));

  return { container, data, backend, unmount, show };
}

const all = (root: ParentNode) => [...root.querySelectorAll<HTMLElement>('*')];

// The components' own elements, in the light DOM.
const buttonOf = (container: ParentNode, label: string) =>
  all(container).find((each): each is ButtonElement =>
    each.localName.startsWith('internal-button-') && each.textContent === label
  );

const labelsOf = (container: ParentNode) =>
  [...container.querySelectorAll('.app-kit__record-value-label')].map((each) => each.textContent);

/** The shown values by their labels. */
const valuesOf = (container: ParentNode) =>
  Object.fromEntries(
    [...container.querySelectorAll('.app-kit__record-value')].map((each) => {
      const body = each.querySelector('.app-kit__record-value-body');
      const parts = (body?.firstElementChild as { parts?: readonly { text: string }[] } | null | undefined)?.parts;

      return [
        each.querySelector('.app-kit__record-value-label')?.textContent ?? '',
        parts?.map(({ text }) => text).join('') ?? body?.textContent,
      ];
    }),
  );

type AnyField = HTMLElement & {
  label: string;
  value: unknown;
  error: string;
  options: readonly { readonly value: string; readonly label: string }[];
  selectedOptions: readonly { readonly value: string; readonly label: string }[];
  load: (query: string, signal: AbortSignal) => Promise<readonly { readonly value: string; readonly label: string }[]>;
};

const fieldOf = (container: ParentNode, label: string) =>
  all(container).find((each): each is AnyField =>
    /^internal-.*(field|checkbox|upload)-\d+$/.test(each.localName) && (each as AnyField).label === label
  );

const click = (element: HTMLElement | undefined) => act(async () => element?.click());

const type = (element: AnyField | undefined, value: unknown) =>
  act(async () => {
    if (element === undefined) {
      throw new Error('no such field');
    }

    element.value = value;
    element.dispatchEvent(new InputEvent('input', { bubbles: true, composed: true }));
  });

const choose = (element: AnyField | undefined, value: string) =>
  act(async () => {
    if (element === undefined) {
      throw new Error('no such field');
    }

    element.value = value;
    element.dispatchEvent(new Event('change', { bubbles: true, composed: true }));
  });

const submit = (container: ParentNode) =>
  act(async () => {
    container.querySelector('form')?.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
  });

/** Everything of the open dialogs, their shadow roots too. */
function inDialogs(): readonly HTMLElement[] {
  const within = (root: ParentNode): readonly HTMLElement[] =>
    all(root).flatMap((each) => [each, ...(each.shadowRoot === null ? [] : within(each.shadowRoot))]);

  return all(document).filter((each) => each.localName.startsWith('internal-dialogs-dialog-'))
    .flatMap((each) => [each, ...within(each), ...(each.shadowRoot === null ? [] : within(each.shadowRoot))]);
}

const tableOf = (container: ParentNode) =>
  all(container).find((each): each is DataTableElement => each.localName.startsWith('internal-data-table-'));
