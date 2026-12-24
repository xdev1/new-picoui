import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, expect, it, vi } from 'vitest';
import { createApp, h } from 'vue';

import type { UploadManagerElement, UploadService } from '../main/index.js';
import { UploadManager } from '../main/react.js';
import { UploadManager as VueUploadManager } from '../main/vue.js';

const service: UploadService = {
  list: () => Promise.resolve([{ name: 'a.pdf', size: 1, date: new Date(), url: '/a.pdf' }]),
  upload: () => Promise.resolve(),
  delete: () => Promise.resolve(),
};

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

afterEach(() => {
  document.body.replaceChildren();
});

const shows = (manager: UploadManagerElement) =>
  vi.waitFor(() => expect(manager.shadowRoot!.querySelector('.table a')?.textContent).toBe('a.pdf'));

it('is a component of React, whose render again keeps the table', async () => {
  const root = createRoot(document.body.appendChild(document.createElement('div')));
  const list = vi.spyOn(service, 'list');
  let manager: UploadManagerElement | null = null;

  const render = (heading: string) =>
    act(async () =>
      root.render(
        <UploadManager
          ref={(element) => {
            manager = element;
          }}
          heading={heading}
          service={service}
          fileTypes={['pdf']}
        />,
      )
    );

  await render('One');
  await shows(manager!);
  await render('Two');
  await vi.waitFor(() =>
    expect(manager!.shadowRoot!.querySelector('.table')!.shadowRoot!.textContent).toContain('Two')
  );
  expect(list).toHaveBeenCalledTimes(1);
  await act(() => root.unmount());
});

it('is a component of Vue', async () => {
  const app = createApp({ render: () => h(VueUploadManager, { heading: 'Files', service, uploadPosition: 'drawer' }) });

  app.mount(document.body.appendChild(document.createElement('div')));

  const manager = document.body.firstElementChild!.firstElementChild as UploadManagerElement;

  expect([manager.heading, manager.uploadPosition]).toEqual(['Files', 'drawer']);
  await shows(manager);
  app.unmount();
});
