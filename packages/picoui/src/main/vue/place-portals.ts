import type { PropType, VNode } from 'vue';
import { cloneVNode, defineComponent, h, isVNode, onBeforeUnmount, render, shallowRef, Teleport } from 'vue';

import type { PlacePortals } from '../wrappers/place-portals.js';
import { createPlaceRenderer } from '../wrappers/place-portals.js';

export { PlacePortalsContent, vueRenderer };

declare module '../api/common/icon.js' {
  interface IconTypes {
    /** A node of Vue's, e.g. `h(IconUsers)`. */
    vue: VNode;
  }
}

declare module '../api/common/content.js' {
  interface ContentTypes {
    /** A node of Vue's, e.g. `h(UserLine, { user })`. */
    vue: VNode;
  }
}

/** What is in the places of an element: a component of its own, so it does not render the element's component again. */
const PlacePortalsContent = defineComponent({
  name: 'PlacePortalsContent',
  props: { portals: { type: Object as PropType<PlacePortals<VNode>>, required: true } },
  setup({ portals }) {
    const entries = shallowRef(portals.snapshot());

    onBeforeUnmount(portals.subscribe(() => (entries.value = portals.snapshot())));

    return () =>
      entries.value.length === 0
        ? null
        // In an element for no slot: what Vue leaves where a `<Teleport>` is would be content of the default slot.
        : h(
          'span',
          { slot: 'none' },
          // A copy each: a node of Vue's is at one place only, a content may be at several.
          entries.value.map(({ id, container, content }) =>
            h(Teleport, { key: id, to: container }, [cloneVNode(content)])
          ),
        );
  },
});

/** Renders Vue's content; what renders an element adds it (a bundler would drop an import for its effect only). */
const vueRenderer = createPlaceRenderer<VNode>({
  matches: (content) => isVNode(content),
  renderOutside: (portals) => render(h(PlacePortalsContent, { portals }), document.createElement('div')),
});
