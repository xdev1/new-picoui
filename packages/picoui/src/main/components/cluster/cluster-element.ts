import type { LayoutJustify } from '../../api/base.js';
import type * as api from '../../api/elements/cluster-element.js';
import { component } from '../shared/component.js';
import { alignCss, alignProp, gapCss, gapProp } from '../shared/layout.js';
import { themedStyles } from '../shared/stylesheet.js';
import { constant } from '../shared/utils.js';

export { ClusterElement };

const justifies = constant(['start', 'center', 'end', 'space-between'] as const satisfies readonly LayoutJustify[]);

const clusterElementCss = /* css */ `
  :host {
    display: flex;
    flex-wrap: wrap;
    justify-content: flex-start;
  }

  :host([hidden]) {
    display: none;
  }

  :host([justify='center']) {
    justify-content: center;
  }

  :host([justify='end']) {
    justify-content: flex-end;
  }

  :host([justify='space-between']) {
    justify-content: space-between;
  }

  ${gapCss}
  ${alignCss('center')}
`;

/**
 * A cluster: its children side by side in a row that wraps, like words, with an even gap (buttons, badges, tags).
 *
 * ```html
 * <app-cluster justify="end">…</app-cluster>
 * ```
 */
class ClusterElement extends component({
  props: {
    gap: gapProp,
    align: alignProp('center'),
    justify: {
      type: String,
      default: 'start' as LayoutJustify,
      check: (value) => (justifies as readonly string[]).includes(value),
      attr: { reflected: true },
    },
  },
  styles: themedStyles(clusterElementCss),
}) implements api.ClusterElement {
  constructor() {
    super();
    // The host made the shadow root for the stylesheet.
    this.shadowRoot!.append(document.createElement('slot'));
  }
}
