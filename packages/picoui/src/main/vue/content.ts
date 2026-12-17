import type { PropType, VNodeChild } from 'vue';
import { defineComponent, h, isVNode } from 'vue';

import type { VueContent } from './api/index.js';

export { RenderContent };

/**
 * Renders the app's content at a place of an element (a dialog's, a toast's, a table's): its own component, so a
 * function's reactive state renders only this place again, and another content of the same kind keeps its state.
 */
const RenderContent = defineComponent({
  name: 'RenderContent',
  props: { content: { type: null as unknown as PropType<VueContent>, default: null } },
  setup(props) {
    return () => childOf(props.content);
  },
});

function childOf(content: unknown): VNodeChild {
  if (typeof content === 'function') {
    return childOf((content as () => unknown)());
  }

  return typeof content === 'object' && content !== null && !isVNode(content) && !Array.isArray(content)
    ? h(content)
    : (content as VNodeChild);
}
