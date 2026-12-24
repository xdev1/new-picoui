import type { TemplateResult } from 'lit';
import { nothing, render } from 'lit';
import { isTemplateResult } from 'lit/directive-helpers.js';

import { addContentRenderer } from '../components/shared/app-content.js';

export type {};

// A template as an item's icon or content, wherever an element takes one (`IconContent`, `ItemContent`).

declare module '../api/common/icon.js' {
  interface IconTypes {
    /** A template of Lit's: `` html`<my-icon></my-icon>` ``. */
    lit: TemplateResult;
  }
}

declare module '../api/common/content.js' {
  interface ContentTypes {
    /** A template of Lit's. */
    lit: TemplateResult;
  }
}

addContentRenderer({
  matches: (content) => isTemplateResult(content),
  mount(container, content) {
    render(content, container);

    return {
      update: (next) => void render(next, container),
      // Its directives end their subscriptions.
      unmount: () => void render(nothing, container),
    };
  },
});
