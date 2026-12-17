import { afterEach, expect, it } from 'vitest';

import { createFluentTheme, createMantineTheme } from '../../main/themes/index.js';

afterEach(() => {
  document.body.replaceChildren();
});

// The color the browser gives a value of a theme, inside a page with the given styles.
function colorOf(value: string, pageStyle: string, ownStyle = ''): string {
  document.body.innerHTML = `<div style="${pageStyle}"><p style="${ownStyle}"></p></div>`;

  const element = document.querySelector('p')!;

  element.style.color = value;

  return getComputedStyle(element).color;
}

it.each([
  {
    name: 'Fluent UI',
    theme: createFluentTheme(),
    property: '--colorNeutralForeground1',
    light: 'rgb(36, 36, 36)',
    dark: 'rgb(255, 255, 255)',
  },
  {
    name: 'Mantine',
    theme: createMantineTheme(),
    property: '--mantine-color-text',
    light: 'rgb(0, 0, 0)',
    dark: 'rgb(201, 201, 201)',
  },
])(
  '$name: its property, its own value without it, and a light text on a dark bar',
  ({ theme, property, light, dark }) => {
    const { textColor } = theme;

    expect(colorOf(textColor, 'color-scheme: light')).toBe(light);
    expect(colorOf(textColor, 'color-scheme: dark')).toBe(dark);
    expect(colorOf(textColor, `color-scheme: light; ${property}: rgb(1, 2, 3)`)).toBe('rgb(1, 2, 3)');
    expect(colorOf(textColor, `color-scheme: light; ${property}: rgb(1, 2, 3)`, 'color-scheme: dark')).toBe(dark);
  },
);

it('every value is valid CSS without the other library', () => {
  for (const theme of [createFluentTheme(), createMantineTheme()]) {
    for (const [key, value] of Object.entries(theme)) {
      if (key.endsWith('Color')) {
        expect(colorOf(value, 'color: rgb(9, 8, 7)'), key).not.toBe('rgb(9, 8, 7)');
      }
    }

    const element = document.createElement('p');

    document.body.append(element);
    element.style.boxShadow = theme.popupBoxShadow;
    element.style.borderRadius = theme.borderRadius;
    expect(getComputedStyle(element).boxShadow).not.toBe('none');
    expect(getComputedStyle(element).borderRadius).not.toBe('0px');
  }
});
