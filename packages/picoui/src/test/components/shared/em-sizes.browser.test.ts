import { afterEach, expect, it } from 'vitest';

import type { AppRootElement, NavTreeElement } from '../../../main/index.js';
import { createTheme } from '../../../main/themes/index.js';
import '../../../main/ui/index.js';

afterEach(() => {
  document.documentElement.style.fontSize = '';
  document.body.replaceChildren();
});

const markup = `
  <ui-app-root style="display: block">
    <ui-nav-tree></ui-nav-tree>
    <ui-number-field label="Count" step="1" value="3"></ui-number-field>
    <ui-checkbox label="Active"></ui-checkbox>
    <ui-page-header heading="Boards"></ui-page-header>
    <ui-status-view kind="empty"></ui-status-view>
  </ui-app-root>
`;

// The heights of the elements, with text sizes in px: nothing in them follows the page's root.
async function heights(fontSize: number): Promise<number[]> {
  document.body.innerHTML = markup;

  const root = document.querySelector<AppRootElement>('ui-app-root')!;

  // As much wider as the text, so it wraps the same.
  root.style.width = `${fontSize * 40}px`;
  root.theme = createTheme({
    fontSize: `${fontSize}px`,
    smallFontSize: `${fontSize * 0.75}px`,
    largeFontSize: `${fontSize * 1.25}px`,
  });
  root.querySelector<NavTreeElement>('ui-nav-tree')!.items = [{ id: 'home', label: 'Home', href: '#home' }, {
    id: 'users',
    label: 'Users',
    href: '#users',
  }];
  await new Promise((resolve) => setTimeout(resolve, 50));

  return [...root.children].map((element) => element.getBoundingClientRect().height);
}

it('the elements keep their sizes with another font size of the root (62.5%)', async () => {
  const before = await heights(16);

  document.documentElement.style.fontSize = '62.5%';

  expect(before.every((height) => height > 10)).toBe(true);
  expect(await heights(16)).toEqual(before);
});

it('the app\'s content has the element\'s font size (the theme\'s `largeFontSize`)', async () => {
  document.body.innerHTML = `
    <ui-app-root>
      <ui-cockpit><p>Text</p></ui-cockpit>
      <ui-app-frame><p>Text</p></ui-app-frame>
      <ui-form-layout><p>Text</p></ui-form-layout>
      <ui-form-section heading="Address"><p>Text</p></ui-form-section>
      <ui-form-actions><ui-button>Save</ui-button></ui-form-actions>
      <ui-login><p>Text</p></ui-login>
      <ui-status-view><p>Text</p></ui-status-view>
    </ui-app-root>
  `;
  document.querySelector<AppRootElement>('ui-app-root')!.theme = createTheme({
    fontSize: '14px',
    largeFontSize: '20px',
  });
  await new Promise((resolve) => setTimeout(resolve, 50));

  const sizes = [...document.querySelectorAll('p')].map((text) => getComputedStyle(text).fontSize);

  expect(sizes).toEqual(Array.from({ length: 6 }, () => '20px'));
});

it('the theme\'s font size scales a whole element', async () => {
  const normal = await heights(16);
  const double = await heights(32);

  // Borders stay as thin: a few pixels less than the double.
  double.forEach((height, index) => {
    expect(height).toBeGreaterThan(normal[index]! * 2 - 6);
    expect(height).toBeLessThanOrEqual(normal[index]! * 2 + 1);
  });
});
