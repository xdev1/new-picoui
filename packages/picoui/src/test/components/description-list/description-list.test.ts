import { afterEach, describe, expect, it } from 'vitest';

import { DescriptionListElement, DescriptionListItemElement } from '../../../main/index.js';

// Their internals, read back: what assistive tech gets (jsdom has no accessibility tree).
const internalsOf = new WeakMap<HTMLElement, ElementInternals>();

class TestListElement extends DescriptionListElement {
  override attachInternals(): ElementInternals {
    const internals = super.attachInternals();

    internalsOf.set(this, internals);

    return internals;
  }
}

class TestItemElement extends DescriptionListItemElement {
  override attachInternals(): ElementInternals {
    const internals = super.attachInternals();

    internalsOf.set(this, internals);

    return internals;
  }
}

customElements.define('plain-description-list', TestListElement);
customElements.define('plain-description-list-item', TestItemElement);

afterEach(() => {
  document.body.replaceChildren();
});

function mount(html: string): DescriptionListElement {
  document.body.innerHTML = html;

  return document.body.firstElementChild as DescriptionListElement;
}

const partOf = (element: HTMLElement, part: string) =>
  element.shadowRoot!.querySelector<HTMLElement>(`[part="${part}"]`);

describe('DescriptionListElement', () => {
  it('shows its item elements in its list', () => {
    const list = mount(`
      <plain-description-list>
        <plain-description-list-item label="Status">Planned</plain-description-list-item>
        <plain-description-list-item label="Room">Berlin</plain-description-list-item>
      </plain-description-list>
    `);

    const entries = partOf(list, 'list')!.querySelector('slot')!.assignedElements();

    expect(entries.map((entry) => entry.textContent)).toEqual(['Planned', 'Berlin']);
  });

  it('is a list of list items for assistive tech', () => {
    const list = mount(`
      <plain-description-list>
        <plain-description-list-item label="Status">Planned</plain-description-list-item>
      </plain-description-list>
    `);

    expect(internalsOf.get(list)!.role).toBe('list');
    expect(internalsOf.get(list.firstElementChild as HTMLElement)!.role).toBe('listitem');
  });
});

describe('DescriptionListItemElement', () => {
  it('shows its label before its value, and reflects it', () => {
    const list = mount(`
      <plain-description-list>
        <plain-description-list-item label="Status"><b>Planned</b></plain-description-list-item>
      </plain-description-list>
    `);

    const item = list.firstElementChild as DescriptionListItemElement;

    expect(item.label).toBe('Status');
    expect(partOf(item, 'label')!.textContent).toBe('Status');
    expect(partOf(item, 'value')!.querySelector('slot')!.assignedElements()[0]!.textContent).toBe('Planned');
    expect(partOf(item, 'label')!.compareDocumentPosition(partOf(item, 'value')!)).toBe(
      Node.DOCUMENT_POSITION_FOLLOWING,
    );

    item.label = 'State';

    expect(item.getAttribute('label')).toBe('State');
    expect(partOf(item, 'label')!.textContent).toBe('State');
  });
});
