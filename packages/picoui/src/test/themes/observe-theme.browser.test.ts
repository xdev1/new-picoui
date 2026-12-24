import { afterEach, describe, expect, it, vi } from 'vitest';

import '../../main/ui/app-root.js';
import type { Theme } from '../../main/api/common/theme.js';
import {
  createFluentTheme,
  createMantineTheme,
  createTheme,
  observeTheme,
  resolveColor,
} from '../../main/themes/index.js';

const root = document.documentElement;
const ends: (() => void)[] = [];

const place = (html: string) => {
  document.body.innerHTML = html;

  return document.querySelector('canvas')!;
};

// Observes the theme; the themes told so far.
const observed = (element: Element) => {
  const themes: Theme[] = [];

  ends.push(observeTheme(element, (theme) => themes.push(theme)));

  return themes;
};

afterEach(() => {
  ends.splice(0).forEach((end) => end());
  root.removeAttribute('style');
  document.body.innerHTML = '';
});

describe('observeTheme()', () => {
  it('gives the default theme with real values at once', () => {
    root.style.colorScheme = 'light';

    const [theme] = observed(place('<canvas></canvas>'));

    expect(theme).toMatchObject({
      mutedTextColor: 'rgb(102, 102, 102)',
      accentColor: 'rgb(26, 26, 26)',
      fontSize: '14px',
      borderRadius: '2px',
      headingFontWeight: '600',
      focusRingOffset: '-1px',
      errorPlacement: 'overlay',
    });
    expect(theme?.fontFamily).toContain('Inter');
    expect(document.querySelector('canvas')!.childElementCount).toBe(0);
  });

  it.each([['default', createTheme], ['Fluent UI', createFluentTheme], ['Mantine', createMantineTheme]])(
    'leaves no CSS function in the theme: %s',
    async (_name, create) => {
      const canvas = place('<ui-app-root><canvas></canvas></ui-app-root>');

      document.querySelector('ui-app-root')!.theme = create();

      const theme = observed(canvas).at(-1)!;

      for (const [key, value] of Object.entries(theme)) {
        expect(value, key).not.toMatch(/var\(|light-dark|color-mix|rem\b/);

        if (key.endsWith('Color')) {
          expect(value, key).toMatch(/^rgba?\(/);
        }
      }
    },
  );

  it('tells another color scheme of an element around it, once', async () => {
    const canvas = place('<div style="color-scheme: light"><canvas></canvas></div>');
    const themes = observed(canvas);

    canvas.parentElement!.style.colorScheme = 'dark';
    await vi.waitFor(() => expect(themes).toHaveLength(2));
    expect(themes[1]!.mutedTextColor).toBe('rgb(187, 187, 187)');

    canvas.parentElement!.title = 'nothing of the look';
    await Promise.resolve();
    expect(themes).toHaveLength(2);
  });

  it('tells a custom property the theme reads', async () => {
    const themes = observed(place('<canvas></canvas>'));

    root.style.setProperty('--ui-color-accent', 'rebeccapurple');
    await vi.waitFor(() => expect(themes.at(-1)!.accentColor).toBe('rgb(102, 51, 153)'));
  });

  it('follows the provider, and stops at the end', async () => {
    const canvas = place('<ui-app-root><canvas></canvas></ui-app-root>');
    const provider = document.querySelector('ui-app-root')!;
    const themes: Theme[] = [];
    const end = observeTheme(canvas, (theme) => themes.push(theme));

    provider.theme = createTheme({ accentColor: 'red' });
    await vi.waitFor(() => expect(themes.at(-1)!.accentColor).toBe('rgb(255, 0, 0)'));

    const count = themes.length;

    end();
    provider.theme = createTheme({ accentColor: 'blue' });
    root.style.colorScheme = 'dark';
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(themes).toHaveLength(count);
  });

  it('waits for an element whose slot is not there yet', async () => {
    const canvas = place('<div style="color-scheme: dark"><canvas></canvas></div>');
    const shadow = canvas.parentElement!.attachShadow({ mode: 'open' });
    const themes = observed(canvas);

    expect(themes).toHaveLength(0);
    shadow.innerHTML = '<slot></slot>';
    await vi.waitFor(() => expect(themes).toHaveLength(1));
    expect(themes[0]).toMatchObject({ mutedTextColor: 'rgb(187, 187, 187)', smallFontSize: '12px' });
  });

  it('reads past a page that animates every element', () => {
    const canvas = place('<style>* { transition: all 1s }</style><canvas></canvas>');

    expect(observed(canvas)[0]!.dangerColor).toMatch(/^rgb\((179, 20, 31|255, 107, 99)\)$/);
  });
});

describe('resolveColor()', () => {
  it('gives the real color at the element', () => {
    const canvas = place('<div style="color-scheme: dark; --brand: teal"><canvas></canvas></div>');

    expect(resolveColor(canvas, 'light-dark(red, blue)')).toBe('rgb(0, 0, 255)');
    expect(resolveColor(canvas, 'var(--brand)')).toBe('rgb(0, 128, 128)');
    expect(resolveColor(canvas, 'rgb(0 0 0 / 50%)')).toBe('rgba(0, 0, 0, 0.5)');
    expect(resolveColor(canvas, 'oklch(1 0 0)')).toBe('rgb(255, 255, 255)');
    expect(resolveColor(canvas, 'no color')).toBe('no color');
  });

  it('works for an element with a shadow root', () => {
    const canvas = place('<div style="color-scheme: dark"></div><canvas></canvas>');
    const host = canvas.previousElementSibling!;

    host.attachShadow({ mode: 'open' });
    expect(resolveColor(host, 'light-dark(red, blue)')).toBe('rgb(0, 0, 255)');
  });
});
