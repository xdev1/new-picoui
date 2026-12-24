import type { TemplateResult } from 'lit';
import { LitElement } from 'lit';
import { afterEach } from 'vitest';

import '../../main/ui/index.js';

export { mount, TestElement };

// A Lit element of an app: it renders what the test gives it, in its shadow root.
class TestElement extends LitElement {
  template: (host: TestElement) => TemplateResult | null = () => null;

  protected override render(): TemplateResult | null {
    return this.template(this);
  }

  find<E extends Element = HTMLElement>(selector: string): E {
    return this.renderRoot.querySelector<E>(selector)!;
  }
}

customElements.define('app-test', TestElement);

// Such an element in the document (in `parent`), rendered; `setup` gets it before.
async function mount(
  setup: (host: TestElement) => TestElement['template'],
  parent: Element = document.body,
): Promise<TestElement> {
  const host = document.createElement('app-test') as TestElement;

  host.template = setup(host);
  parent.append(host);
  await host.updateComplete;

  return host;
}

afterEach(() => {
  document.body.replaceChildren();
});
