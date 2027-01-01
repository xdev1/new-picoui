import type { ReactElement, ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import { beforeAll, describe, expect, it, onTestFinished, vi } from 'vitest';
import { page } from 'vitest/browser';

import { AppFrame, Cockpit, FormSection, PageHeader, TopBar } from '../../main/react/index.js';

const buttons = (
  <>
    <button type="button">One</button>
    <button type="button">Two</button>
  </>
);

// Every slot that is a row of its element, with the row's gap (px).
const rows: readonly (readonly [name: string, gap: number, element: (content: ReactNode) => ReactElement])[] = [
  ['PageHeader badges', 8, (content) => <PageHeader heading="Board" badges={content} />],
  ['PageHeader actions', 8, (content) => <PageHeader heading="Board" actions={content} />],
  ['FormSection actions', 8, (content) => <FormSection heading="Address" actions={content} />],
  ['TopBar end', 4, (content) => <TopBar headline="App" items={[]} endContent={content} />],
  ['Cockpit end', 4, (content) => <Cockpit headline="App" nav="top" items={[]} endContent={content} />],
  ['AppFrame end', 4, (content) => <AppFrame heading="App" endContent={content} />],
];

describe('a slot that is a row', () => {
  // Wide enough for the cockpit's bar.
  beforeAll(() => page.viewport(1200, 800));

  it.each(rows)('%s: the gap is between the content\'s parts', async (_name, gap, element) => {
    const container = document.createElement('div');
    const root = createRoot(container);

    onTestFinished(() => {
      root.unmount();
      container.remove();
    });

    document.body.append(container);
    root.render(element(buttons));

    await vi.waitFor(() => {
      const [one, two] = [...container.querySelectorAll('button')].map((button) => button.getBoundingClientRect());

      expect(one!.width).toBeGreaterThan(0);
      expect(two!.left - one!.right).toBeCloseTo(gap, 0);
    });
  });
});
