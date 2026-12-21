import { renderToString } from 'react-dom/server';
import { describe, expect, it } from 'vitest';

import type { I18nAdapter } from '../../main/react/index.js';
import { AppRoot, Badge, Breadcrumb, BreadcrumbItem, Card } from '../../main/react/index.js';
import { createUiTheme } from '../../main/themes/index.js';
import { BreadcrumbFixture, BreadcrumbItemsFixture, CardFixture } from './ssr/fixtures.js';

// The React components on a server: plain Node, no DOM (the project `server`).

describe('the React entry on a server', () => {
  it('loads without a DOM', () => {
    expect(typeof HTMLElement).toBe('undefined');
    expect(typeof Card).toBe('function');
  });
});

describe('Card on a server', () => {
  it('renders the element with its shadow root as markup, its props as attributes', () => {
    const html = renderToString(<Card heading="Next <meetings>" className="wide">Content</Card>);

    expect(html.startsWith('<internal-card-1 ')).toBe(true);
    expect(html).toContain('heading="Next &lt;meetings&gt;"');
    // In capitals, as the component gives it to React (HTML does not tell them from small letters).
    expect(html).toContain('CLASS="wide"');
    expect(html).toContain('<template shadowrootmode="open"><style data-server-style>');
    expect(html).toContain('<span class="heading" part="heading">Next &lt;meetings&gt;</span>');
    expect(html).toContain('<div class="body" part="body"><slot></slot></div>');
    expect(html.endsWith('</template>Content</internal-card-1>')).toBe(true);
  });

  it('has the theme\'s values in its styles, no placeholder left', () => {
    const html = renderToString(<Card>Content</Card>);
    const styles = /<style data-server-style>([\s\S]*?)<\/style>/.exec(html)![1]!;

    expect(styles).toContain(createUiTheme().dividerColor);
    expect(styles).not.toMatch(/var\(--ui-[a-z0-9-]+\)/);
  });

  it('shows the header and the footer only with something in them', () => {
    const plain = renderToString(<Card>Content</Card>);
    const full = renderToString(<Card actions={<button type="button">Edit</button>} footer="3 entries">Content</Card>);

    expect(plain).toContain('<div class="header" part="header" hidden>');
    expect(plain).toContain('<div class="footer" part="footer" hidden>');
    expect(full).toContain('<div class="header" part="header">');
    expect(full).toContain('<div class="footer" part="footer">');
    expect(full).toContain('<span slot="footer">3 entries</span>');
  });

  it('has the theme of the AppRoot around it, the nearest one\'s', () => {
    const outer = createUiTheme({ dividerColor: 'rebeccapurple' });
    const inner = createUiTheme({ dividerColor: 'papayawhip' });

    const html = renderToString(
      <AppRoot theme={outer}>
        <Card>One</Card>
        <AppRoot theme={inner}>
          <Card>Two</Card>
        </AppRoot>
      </AppRoot>,
    );

    const [one, two] = html.split('One');

    expect(one).toContain('rebeccapurple');
    expect(one).not.toContain('papayawhip');
    expect(two).toContain('papayawhip');
  });

  it('gives the markup the browser test hydrates', async () => {
    // The file is the server's output, kept: `ssr.browser.test.tsx` reads it (a browser cannot render as a server).
    await expect(renderToString(<CardFixture />)).toMatchFileSnapshot('./ssr/card.html');
  });

  it('a component without a view renders as before', () => {
    expect(renderToString(<Badge>New</Badge>)).toBe('');
  });
});

describe('Breadcrumb on a server', () => {
  it('renders the entries of its item components, and the items themselves, hidden', () => {
    const html = renderToString(
      <Breadcrumb>
        <BreadcrumbItem href="/boards">Boards</BreadcrumbItem>
        <BreadcrumbItem>Supervisory {'Board'}</BreadcrumbItem>
      </Breadcrumb>,
    );
    const [template, light] = html.split('</template>');

    expect(template).toContain('Boards');
    expect(template).toContain('aria-current="page"');
    expect(template).toContain('Supervisory Board');
    expect(light).toContain('<internal-breadcrumb-item-1 href="/boards" hidden="">Boards</internal-breadcrumb-item-1>');
  });

  const items = [{ label: 'Home', href: '/' }, { label: 'Boards', href: '/boards' }, {
    label: <em>Supervisory Board</em>,
  }];

  it('renders its entries, which have no attribute, and waits for them in the browser', () => {
    const html = renderToString(<Breadcrumb items={items} compact />);

    expect(html.startsWith('<internal-breadcrumb-1 compact="" defer-hydration="">')).toBe(true);
    expect(html).toContain('<nav class="breadcrumb" part="breadcrumb" aria-label="Breadcrumb">');
    expect(html.match(/<li class="item" part="item">/g)).toHaveLength(3);
    expect(html).toContain('<button class="crumb" part="crumb" type="button">');
    expect(html).toContain('<slot name="item-1">Boards</slot>');
    // The current page is text; React's label is in the entry's slot.
    expect(html).toContain('<span class="crumb" part="crumb" aria-current="page">');
    expect(html).toContain('<span slot="item-2"><em>Supervisory Board</em></span>');
  });

  it('has the texts of the AppRoot around it', () => {
    const german: I18nAdapter = {
      currentLocale: () => 'de-DE',
      translate: (_namespace, key) => (key === 'breadcrumbLabel' ? 'Brotkrumen' : null),
    };

    const html = renderToString(
      <AppRoot i18n={german}>
        <Breadcrumb items={items} />
      </AppRoot>,
    );

    expect(html).toContain('aria-label="Brotkrumen"');
  });

  it('gives the markup the browser test hydrates', async () => {
    await expect(renderToString(<BreadcrumbFixture />)).toMatchFileSnapshot('./ssr/breadcrumb.html');
    await expect(renderToString(<BreadcrumbItemsFixture />)).toMatchFileSnapshot('./ssr/breadcrumb-items.html');
  });
});
