import themeSource from '../../main/api/common/theme.ts?raw';
import type { AppRootElement, Theme } from '../../main/index.js';
import { createTheme, observeTheme, resolveColor } from '../../main/themes/index.js';

export { createDesignTokens };

// The home's module "Design tokens": every key of the theme the explorer has now (the settings' "Theme" and "Accent
// color"), drawn and with its real value, the colors in both color schemes. The keys and their descriptions are
// read from the declaration of `Theme` itself, so a new key shows by itself.

type ThemeKey = keyof Theme;
type Token = { readonly key: ThemeKey; readonly description: string };

// The declaration's keys in their order, each with its TSDoc.
const tokens: readonly Token[] = [
  ...themeSource
    .slice(themeSource.indexOf('type Theme = {'))
    .matchAll(/(?:\/\*\*((?:(?!\*\/)[\s\S])*)\*\/\s*)?\n? {2}(\w+): \w+;/g),
].map(([, comment = '', key]) => ({
  key: key as ThemeKey,
  description: comment.replaceAll(/\s*\n\s*\* ?/g, ' ').trim(),
}));

const isColor = ({ key }: Token) => key.endsWith('Color');
const isText = ({ key }: Token) => /font(Size|Family|Weight)$/i.test(key);
const isShape = ({ key }: Token) => /border(Radius)$|BoxShadow$/i.test(key);
const isOther = (token: Token) => !isColor(token) && !isText(token) && !isShape(token);

const escaped = (text: string) =>
  text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');

// `rgb(26, 26, 26)` as `#1a1a1a`; one with an alpha stays as it is.
function hexOf(color: string): string {
  const channels = /^rgb\((\d+), (\d+), (\d+)\)$/.exec(color)?.slice(1);

  return channels === undefined
    ? color
    : `#${channels.map((channel) => Number(channel).toString(16).padStart(2, '0')).join('')}`;
}

const nameCell = ({ key, description }: Token) => `
  <th scope="row">
    <code>${key}</code>
    <span class="explorer__token-description">${escaped(description).replaceAll(/`([^`]+)`/g, '<code>$1</code>')}</span>
  </th>
`;

// The custom property a value reads (the design language's, Fluent UI's, Mantine's), if any.
function propertyCell(value: string): string {
  const property = /var\((--[\w-]+)/.exec(value)?.[1];

  return `<td>${property === undefined ? '–' : `<code>${property}</code>`}</td>`;
}

const table = (columns: readonly string[], rows: readonly string[]) => `
  <table class="explorer__tokens">
    <thead><tr>${columns.map((column) => `<th scope="col">${column}</th>`).join('')}</tr></thead>
    <tbody>${rows.map((row) => `<tr>${row}</tr>`).join('')}</tbody>
  </table>
`;

const heading = (text: string) => `<ui-heading level="2" class="example-page__heading">${text}</ui-heading>`;

const swatchCell = (value: string, scheme: 'light' | 'dark') => `
  <td>
    <span class="explorer__token-value">
      <span class="explorer__token-swatch" data-token-scheme="${scheme}">
        <span style="background: ${escaped(value)}"></span>
      </span>
      <code data-color="${escaped(value)}"></code>
    </span>
  </td>
`;

// A text in the token: its size, its font or its weight (the headings' sizes in the headings' weight).
function textSample({ key }: Token, theme: Theme): string {
  const style = key === 'fontFamily'
    ? `font-family: ${theme.fontFamily}`
    : key === 'headingFontWeight'
    ? `font-weight: ${theme.headingFontWeight}`
    : `font-size: ${theme[key]}${key.startsWith('heading') ? `; font-weight: ${theme.headingFontWeight}` : ''}`;

  return `<span class="explorer__token-text" style="${escaped(style)}">${
    key.startsWith('heading') ? 'Heading' : 'Sample text'
  }</span>`;
}

const shapeSample = ({ key }: Token, theme: Theme) =>
  `<span class="explorer__token-shape" style="${
    escaped(
      key === 'popupBoxShadow'
        ? `box-shadow: ${theme.popupBoxShadow}; border-radius: ${theme.popupBorderRadius}`
        : `border-radius: ${theme[key]}`,
    )
  }"></span>`;

// `theme`: as its provider has it (with `var(…)`, `light-dark(…)`); `real`: its values here.
function tokensHtml(theme: Theme, real: Theme): string {
  const samples = (matches: (token: Token) => boolean, sample: (token: Token, theme: Theme) => string) =>
    table(
      ['Token', 'Sample', 'Value', 'Reads'],
      tokens.filter(matches).map((token) =>
        `${nameCell(token)}<td>${sample(token, theme)}</td><td><code>${escaped(real[token.key])}</code></td>${
          propertyCell(theme[token.key])
        }`
      ),
    );

  return `
    ${heading('Colors')}
    ${
    table(
      ['Token', 'Light', 'Dark', 'Reads'],
      tokens.filter(isColor).map((token) => {
        const value = theme[token.key];

        return `${nameCell(token)}${swatchCell(value, 'light')}${swatchCell(value, 'dark')}${propertyCell(value)}`;
      }),
    )
  }
    ${heading('Text')}
    ${samples(isText, textSample)}
    ${heading('Shape')}
    ${samples(isShape, shapeSample)}
    ${heading('Focus and messages')}
    ${
    table(
      ['Token', 'Value'],
      tokens.filter(isOther).map((token) => `${nameCell(token)}<td><code>${escaped(theme[token.key])}</code></td>`),
    )
  }
  `;
}

const introduction = `
  <ui-heading level="1" class="example-page__title">Design tokens</ui-heading>
  <p>
    The look of every element comes from one theme, an object with the tokens below. Here they are as the explorer has
    them now: the settings at the end of the top bar choose another theme or accent color.
  </p>
  <ui-code-block><pre class="example-page__snippet"><code>import { createTheme } from 'picoui/themes';

appRoot.theme = createTheme({ accentColor: 'rebeccapurple', borderRadius: '4px' });</code></pre></ui-code-block>
  <p>
    A token may read a custom property of the page (the column "Reads"): the default theme those of the design language
    (<code>--ui-…</code>), the others those of Fluent UI and Mantine. Where the page sets it, the elements follow.
  </p>
  <div data-tokens></div>
`;

/** The module's content, in `place`; it follows the theme and the color scheme there. */
function createDesignTokens(place: HTMLElement): void {
  const page = document.createElement('div');

  page.className = 'example-page explorer__tokens-page';
  page.innerHTML = introduction;
  place.append(page);

  const list = page.querySelector<HTMLElement>('[data-tokens]')!;

  // The home lives as long as the page.
  observeTheme(place, (real) => {
    const provider = place.closest<AppRootElement>('ui-app-root');

    list.innerHTML = tokensHtml(provider?.theme ?? createTheme(), real);

    for (const text of list.querySelectorAll<HTMLElement>('[data-color]')) {
      text.textContent = hexOf(resolveColor(text.previousElementSibling!, text.dataset['color']!));
    }
  });
}
