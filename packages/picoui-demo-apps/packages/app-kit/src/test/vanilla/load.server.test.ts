import { expect, it } from 'vitest';

it('loads on a server, where no element is made', async () => {
  expect(globalThis.document).toBeUndefined();

  const { defineDomain, inMemoryProvider } = await import('../../main/index.js');

  expect(inMemoryProvider(defineDomain({ entities: [] }), {})).toBeDefined();
});
