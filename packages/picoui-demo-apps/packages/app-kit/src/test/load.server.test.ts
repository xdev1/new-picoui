import { expect, it } from 'vitest';

it('loads on a server, where no element is made', async () => {
  expect(globalThis.document).toBeUndefined();

  const { EntityForm } = await import('../main/index.js');

  expect(EntityForm).toBeTypeOf('function');
});
