import { cleanup, render, waitFor } from '@testing-library/react';
import { inMemoryProvider, seed } from 'domain-spec';
import { afterEach, describe, expect, it } from 'vitest';

import { board, domain, meeting, membership, organization, person } from '../../../../../domain-spec/src/test/model.js';
import { AppRoot, AppRouter } from '../../../main/index.js';
import { app } from '../app-model.js';

function renderApp(hash: string) {
  window.location.hash = hash;

  const data = inMemoryProvider(domain, {
    seed: [
      seed(organization, [{ id: 'o1', name: 'Acme', address: { city: 'Berlin' } }]),
      seed(person, [{ id: 'p1', name: 'Ada', email: 'ada@example.com', organization: 'o1' }]),
      seed(board, [{ id: 'b1', name: 'Finance' }]),
      seed(membership, [{ id: 'm1', board: 'b1', person: 'p1', role: 'chair' }]),
      seed(meeting, [{
        id: 'e1',
        board: 'b1',
        title: 'Budget',
        start: Temporal.PlainDateTime.from('2026-03-01T10:00'),
      }]),
    ],
  });

  return render(
    <AppRoot app={app} data={data}>
      <AppRouter />
    </AppRoot>,
  );
}

// The whole text of the page, also in the shadow roots of the tables (their plain cells) and of the values' elements.
function textOf(container: HTMLElement): string {
  const roots = [...container.querySelectorAll('*')].flatMap((each) =>
    /^internal-(data-table|app-kit-value)-/.test(each.localName) ? [each.shadowRoot] : []
  );

  return [container, ...roots].map((root) => root?.textContent ?? '').join(' ');
}

describe('the app', () => {
  afterEach(() => {
    cleanup();
    window.location.hash = '';
  });

  it('opens the first module without a start page', async () => {
    const { container } = renderApp('');

    await waitFor(() => expect(window.location.hash).toBe('#/organizations'));
    await waitFor(() => expect(textOf(container)).toContain('Acme'));
  });

  it('shows a record page with its fields and tabs', async () => {
    const { container } = renderApp('#/people/p1');

    await waitFor(() => expect(textOf(container)).toContain('ada@example.com'));
    expect(textOf(container)).toContain('Acme');
  });

  it('shows a missing record as not found', async () => {
    const { container } = renderApp('#/people/p9');

    await waitFor(() => expect(container.querySelector('[kind="not-found"]')).not.toBeNull());
  });
});
