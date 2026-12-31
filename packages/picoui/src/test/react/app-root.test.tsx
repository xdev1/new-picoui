import { act, render } from '@testing-library/react';
import type { ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { afterEach, describe, expect, it } from 'vitest';

import type { I18nAdapter, NumberFieldElement } from '../../main/index.js';
import { AppRootElement, TextFieldElement } from '../../main/index.js';
import { AppRoot, DataTable, NumberField, useDataTableController } from '../../main/react/index.js';
import { useI18n } from '../../main/react/internal.js';
import { createTheme } from '../../main/themes/index.js';
import type { Person } from '../components/data-table/fixture.js';
import { find, peopleSource, settle } from '../components/data-table/fixture.js';

// Whose adapter and theme a component's element has: those of the `AppRoot` around it in React's tree.

customElements.define('test-react-plain-app-root', class extends AppRootElement {});
customElements.define('test-react-plain-text-field', class extends TextFieldElement {});

const german: I18nAdapter = { currentLocale: () => 'de-DE', translate: () => null };
const french: I18nAdapter = { currentLocale: () => 'fr-FR', translate: () => null };

const source = peopleSource().source;
const round = createTheme({ borderRadius: '7px' });

const shown = (field: Element | null | undefined) =>
  (field as NumberFieldElement).shadowRoot!.querySelector('input')!.value;

// A field appended to the body, as a dialog or a popover of another library does.
const inPortal = (content: ReactNode) => createPortal(content, document.body);

afterEach(() => {
  document.body.replaceChildren();
});

describe('AppRoot and React\'s tree', () => {
  it('a component in a portal has the AppRoot around it in React\'s tree, not the outermost one', () => {
    const view = (inner: I18nAdapter) => (
      <AppRoot i18n={german}>
        <AppRoot i18n={inner}>
          {inPortal(<NumberField id="portal" value={1234.5} />)}
          <NumberField id="inner" value={1234.5} />
        </AppRoot>
        {inPortal(<NumberField id="outer" value={1234.5} />)}
      </AppRoot>
    );
    const { rerender } = render(view(french));
    const field = (id: string) => document.getElementById(id);

    expect(field('portal')!.parentElement).toBe(document.body);
    expect(shown(field('portal'))).toBe('1\u202f234,5');
    expect(shown(field('inner'))).toBe('1\u202f234,5');
    expect(shown(field('outer'))).toBe('1.234,5');

    // It follows its provider.
    rerender(view(german));
    expect(shown(field('portal'))).toBe('1.234,5');
  });

  it('a component mounted later into a portal has its AppRoot too, and an inner AppRoot in a portal its outer one', () => {
    const view = (open: boolean) => (
      <AppRoot i18n={german}>
        {open
          ? inPortal(
            <AppRoot>
              <NumberField id="late" value={1234.5} />
            </AppRoot>,
          )
          : null}
      </AppRoot>
    );
    const { rerender } = render(view(false));

    rerender(view(true));
    expect(shown(document.getElementById('late'))).toBe('1.234,5');
  });

  it('the elements inside a component in a portal have its AppRoot: a data table\'s controls', async () => {
    function Table(): ReactNode {
      const controller = useDataTableController<Person>({ source: source, columns: [{ key: 'name' }] });

      return <DataTable id="table" controller={controller} searchable />;
    }

    const i18n: I18nAdapter = {
      currentLocale: () => 'de-DE',
      translate: (_namespace, key) => (key === 'tableSearchPlaceholder' ? 'Suchen' : null),
    };
    const plain = document.createElement('test-react-plain-text-field');

    document.body.append(plain);
    render(<AppRoot i18n={i18n} theme={round}>{inPortal(<Table />)}</AppRoot>);
    await act(settle);

    const table = document.getElementById('table')!;
    const search = find<HTMLInputElement>(table, '.data-table__search');

    expect(table.parentElement).toBe(document.body);
    // The table's own text, and the theme of a field in its shadow root.
    expect(search.placeholder).toBe('Suchen');
    expect(search.shadowRoot!.adoptedStyleSheets[0]).not.toBe(plain.shadowRoot!.adoptedStyleSheets[0]);
  });

  it('without an AppRoot in React\'s tree the document decides: a provider element around, else none', () => {
    const plain = document.createElement('test-react-plain-app-root') as AppRootElement;
    const container = document.createElement('div');

    plain.i18n = german;
    plain.append(container);
    document.body.append(plain);

    render(
      <>
        <NumberField id="inside" value={1234.5} />
        {inPortal(<NumberField id="outside" value={1234.5} />)}
      </>,
      { container },
    );

    expect(shown(document.getElementById('inside'))).toBe('1.234,5');
    expect(shown(document.getElementById('outside'))).toBe('1,234.5');
  });
});

describe('useI18n', () => {
  const Locale = () => <output>{useI18n()?.currentLocale() ?? 'none'}</output>;
  const shownLocale = () => document.querySelector('output')!.textContent;

  it('is the adapter of the nearest AppRoot that has one', () => {
    const view = (inner?: I18nAdapter) => (
      <AppRoot i18n={german}>
        <AppRoot {...(inner && { i18n: inner })}>
          <Locale />
        </AppRoot>
      </AppRoot>
    );

    const { rerender } = render(view());
    expect(shownLocale()).toBe('de-DE');

    rerender(view(french));
    expect(shownLocale()).toBe('fr-FR');
  });

  it('is none without an AppRoot', () => {
    render(<Locale />);
    expect(shownLocale()).toBe('none');
  });
});
