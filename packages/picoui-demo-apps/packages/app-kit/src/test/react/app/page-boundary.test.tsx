import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { expect, test, vi } from 'vitest';

import { PageBoundary } from '../../../main/react/app/page-boundary.js';

test('a page that throws shows an error; another path tries again', async () => {
  const container = document.createElement('div');
  const root = createRoot(container, { onCaughtError: vi.fn() });

  const Page = ({ broken }: { broken: boolean }) => {
    if (broken) {
      throw new Error('broken');
    }

    return <p>Fine</p>;
  };

  await act(async () =>
    root.render(
      <PageBoundary path="/a">
        <Page broken />
      </PageBoundary>,
    )
  );

  expect(container.textContent).not.toContain('Fine');
  expect(container.firstElementChild).not.toBeNull();

  await act(async () =>
    root.render(
      <PageBoundary path="/b">
        <Page broken={false} />
      </PageBoundary>,
    )
  );

  expect(container.textContent).toBe('Fine');
  await act(async () => root.unmount());
});
