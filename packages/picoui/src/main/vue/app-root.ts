import type { PropType, VNode } from 'vue';
import { defineComponent, Fragment, h, inject, onBeforeUnmount, provide, toRaw } from 'vue';

import { createRegistry } from '../components/shared/registry.js';
import type { DialogsControllerConfig, I18nAdapter, UiTheme } from '../index.js';
import { AppRootElement } from '../index.js';
import type { AppRootProps, UiComponent } from './api/index.js';
import { createVueOverlays, OverlayContents, overlaysKey } from './overlays.js';
import { plain } from './plain.js';

export { AppRoot };

const tagOf = createRegistry('app-root', () => class extends AppRootElement {});

/**
 * The i18n adapter and the theme of everything inside: an internal provider element (`AppRootElement`), which the
 * elements ask, and whose changes they follow in place. A prop left out is the outer provider's; without any
 * provider, English texts and the default theme.
 *
 * The outermost one also has the app's dialogs and toasts (`useDialogs()`, `useToasts()`), mounted in its element,
 * and renders their Vue content.
 */
const AppRoot = defineComponent({
  name: 'AppRoot',
  props: {
    i18n: Object as PropType<I18nAdapter>,
    theme: Object as PropType<UiTheme>,
    dialogs: Object as PropType<Omit<DialogsControllerConfig, 'mountTarget'>>,
  },
  setup(props, { slots }) {
    let element: AppRootElement | null = null;
    const outer = inject(overlaysKey, null);

    const own = outer === null
      ? createVueOverlays({ mountTarget: () => element, dialogsConfig: () => toRaw(props.dialogs) })
      : null;

    if (own !== null) {
      provide(overlaysKey, own);
      // Dialogs still open have nobody to answer them, and the toasts' stack is outside Vue's tree.
      onBeforeUnmount(() => own.dispose());
    }

    return () => {
      // The adapter itself, not a copy: it may have a state of its own.
      const i18n = toRaw(props.i18n) ?? null;
      const theme = (plain(props.theme) ?? null) as UiTheme | null;

      const sync = ({ el }: VNode) => {
        element = el as AppRootElement;
        element.i18n = i18n;
        element.theme = theme;
      };

      return h(tagOf(), { onVnodeBeforeMount: sync, onVnodeBeforeUpdate: sync }, [
        h(Fragment, { key: 'content' }, slots['default']?.()),
        own === null ? null : h(OverlayContents, { key: 'overlays', portals: own.portals }),
      ]);
    };
  },
}) as unknown as UiComponent<AppRootProps, 'default'>;
