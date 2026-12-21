import type * as api from '../../api/elements/stack/stack-element.js';
import { component } from '../shared/component.js';
import { alignCss, alignProp, gapCss, gapProp } from '../shared/layout.js';
import { themedStyles } from '../shared/stylesheet.js';

export { StackElement };

const stackElementCss = /* css */ `
  :host {
    display: flex;
    flex-direction: column;
  }

  :host([hidden]) {
    display: none;
  }

  ${gapCss}
  ${alignCss('stretch')}
`;

/**
 * A stack: its children one below the other, with an even gap.
 *
 * ```html
 * <app-stack gap="large">…</app-stack>
 * ```
 */
class StackElement extends component({
  props: {
    gap: gapProp,
    align: alignProp('stretch'),
  },
  styles: themedStyles(stackElementCss),
}) implements api.StackElement {
  constructor() {
    super();
    // The host made the shadow root for the stylesheet.
    this.shadowRoot!.append(document.createElement('slot'));
  }
}
