import type { PropType, VNode } from 'vue';
import { defineComponent, Fragment, h, inject, onBeforeUnmount, provide, toRaw } from 'vue';

import { createRegistry } from '../components/shared/registry.js';
import { createProviderHandle, setProviderElement } from '../components/shared/ui-context.js';
import type { I18nAdapter, UiTheme } from '../index.js';
import { AppRootElement } from '../index.js';
import type { AppRootProps, UiComponent } from './api/index.js';
import { createVueOverlays, OverlayContents, overlaysKey } from './overlays.js';
import { plain } from './plain.js';
import { providerKey, useProviderAssignment } from './provider.js';

export { AppRoot };

const tagOf = createRegistry('app-root', () => class extends AppRootElement {});

/**
 * The i18n adapter and the theme of the components inside, also of one in a `<Teleport>`: an internal provider
 * element (`AppRootElement`), which their elements ask, and whose changes they follow in place. A prop left out is the outer provider's; without any
 * provider, English texts and the default theme.
 *
 * Its dialogs and toasts (`useDialogs()`, `useToasts()`) have its theme and texts, and it renders their Vue
 * content: the dialogs are mounted in its element, the toasts of every `AppRoot` in one stack, in the outermost one.
 */
const AppRoot = defineComponent({
  name: 'AppRoot',
  props: {
    i18n: Object as PropType<I18nAdapter>,
    theme: Object as PropType<UiTheme>,
  },
  setup(props, { slots }) {
    let element: AppRootElement | null = null;
    const outer = inject(overlaysKey, null);
    // Itself a consumer of the `AppRoot` around it; then what the components inside know of this provider: they
    // belong to it wherever the document has them.
    const assignOuter = useProviderAssignment();
    const handle = createProviderHandle();

    provide(providerKey, handle);
    onBeforeUnmount(() => setProviderElement(handle, null));

    const own = createVueOverlays({
      mountTarget: () => element,
      provider: handle,
      sharedToasts: outer?.sharedToasts ?? null,
    });

    provide(overlaysKey, own);
    // Dialogs still open have nobody to answer them, and the toasts' stack is outside Vue's tree.
    onBeforeUnmount(() => own.dispose());

    return () => {
      // The adapter itself, not a copy: it may have a state of its own.
      const i18n = toRaw(props.i18n) ?? null;
      const theme = (plain(props.theme) ?? null) as UiTheme | null;

      const sync = ({ el }: VNode) => {
        element = el as AppRootElement;
        assignOuter(element);
        setProviderElement(handle, element);
        element.i18n = i18n;
        element.theme = theme;
      };

      return h(tagOf(), { onVnodeBeforeMount: sync, onVnodeBeforeUpdate: sync }, [
        h(Fragment, { key: 'content' }, slots['default']?.()),
        h(OverlayContents, { key: 'overlays', portals: own.portals }),
      ]);
    };
  },
}) as unknown as UiComponent<AppRootProps, 'default'>;
