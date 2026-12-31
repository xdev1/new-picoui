import { act, render } from '@testing-library/react';
import { afterEach, expect, it } from 'vitest';

import type { Router } from '../main/index.js';
import { PathLink, RouterRoot, useRouter } from '../main/index.js';

afterEach(() => history.replaceState(null, '', '#'));

let router: Router;

function Path() {
  router = useRouter();

  return <output>{router.parts.join(' | ')}</output>;
}

it('has the parts of the path in the hash, and leads to others', () => {
  history.replaceState(null, '', '#app/boards/a%20b');

  const { container } = render(
    <RouterRoot prefix="app">
      <Path />
    </RouterRoot>,
  );

  expect(container.textContent).toBe('boards | a b');
  expect(router.canBack).toBe(false);

  act(() => router.navigate('/meetings'));

  expect(container.textContent).toBe('meetings');
  expect(location.hash).toBe('#app/meetings');
  expect(router.canBack).toBe(true);
});

it('throws without a RouterRoot', () => {
  expect(() => render(<Path />)).toThrow('RouterRoot');
});

it('a link leads to a path, with its address in the hash', () => {
  const { container } = render(
    <RouterRoot prefix="app">
      <Path />
      <PathLink to="/boards/b1">Board</PathLink>
    </RouterRoot>,
  );
  const link = [...container.querySelectorAll('*')].find((each) => each.shadowRoot?.querySelector('a'));
  const anchor = link?.shadowRoot?.querySelector('a');

  expect(anchor?.getAttribute('href')).toBe('#app/boards/b1');

  act(() => anchor?.click());

  expect(router.path).toBe('/boards/b1');
});
