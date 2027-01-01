import type { InjectionKey, PropType } from 'vue';
import { defineComponent, h, inject, onBeforeUnmount, onMounted, provide, shallowRef, Teleport } from 'vue';

import type { ContentPortals } from '../wrappers/content-portals.js';
import type { DialogFormBox, Overlays, OverlaysConfig } from '../wrappers/overlays.js';
import { createOverlays } from '../wrappers/overlays.js';
import type {
  DialogFormConfirm,
  DialogFormProps,
  DialogsController,
  ToastsController,
  UiComponent,
  VueContent,
} from './api/index.js';
import { RenderContent } from './content.js';

export type { VueOverlays };
export { createVueOverlays, DialogForm, OverlayContents, overlaysKey, useDialogs, useToasts };

// The dialogs and the toasts of an `AppRoot`, with Vue content.
type VueOverlays = Overlays<VueContent>;

const overlaysKey: InjectionKey<VueOverlays> = Symbol('overlays');

// Around the content of a form dialog only.
const dialogFormKey: InjectionKey<DialogFormBox> = Symbol('dialogForm');

function createVueOverlays(config: Omit<OverlaysConfig<VueContent>, 'withForm'>): VueOverlays {
  return createOverlays<VueContent>({ ...config, withForm: (content, box) => h(DialogFormContent, { box, content }) });
}

/**
 * The dialogs of the nearest `AppRoot`: the dialogs controller with Vue content (`content: CustomerForm`). Called in
 * the `setup` of a component inside the `AppRoot`.
 */
function useDialogs(): DialogsController {
  return useOverlays('useDialogs').dialogs;
}

/**
 * The toasts of the nearest `AppRoot`: the toasts controller with Vue content. Called in the `setup` of a component
 * inside the `AppRoot`.
 */
function useToasts(): ToastsController {
  return useOverlays('useToasts').toasts;
}

function useOverlays(name: string): VueOverlays {
  const overlays = inject(overlaysKey, null);

  if (overlays === null) {
    throw new Error(`${name}() must be used inside an <AppRoot>.`);
  }

  return overlays;
}

/**
 * The content of the dialogs and toasts on screen, each rendered into its container: a component of its own, so a
 * dialog does not render the app's content again.
 */
const OverlayContents = defineComponent({
  name: 'OverlayContents',
  props: { portals: { type: Object as PropType<ContentPortals<VueContent>>, required: true } },
  setup({ portals }) {
    const entries = shallowRef(portals.snapshot());

    onBeforeUnmount(portals.subscribe(() => (entries.value = portals.snapshot())));

    return () =>
      entries.value.map(({ id, container, content }) =>
        h(Teleport, { key: id, to: container }, [h(RenderContent, { content })])
      );
  },
});

const DialogFormContent = defineComponent({
  name: 'DialogFormContent',
  props: {
    box: { type: Object as PropType<DialogFormBox>, required: true },
    content: { type: null as unknown as PropType<VueContent>, default: null },
  },
  setup(props) {
    provide(dialogFormKey, props.box);

    return () => h(RenderContent, { content: props.content });
  },
});

/**
 * The form in the content of a form dialog (`dialogs.form()`) that confirms the dialog itself: for a form whose
 * state is in the content. It renders only its content (the dialog has the `<form>`). Outside the content of a form
 * dialog it throws, and in a dialog with `process`: one of the two does the work.
 */
const DialogForm = defineComponent({
  name: 'DialogForm',
  props: {
    confirm: { type: Function as PropType<DialogFormConfirm>, required: true },
    dirty: { type: Function as PropType<() => boolean>, default: undefined },
  },
  setup(props, { slots }) {
    const box = inject(dialogFormKey, null);

    if (box === null) {
      throw new Error('<DialogForm> is only for the content of a form dialog (dialogs.form()).');
    }

    onMounted(() => {
      // Those the form has when they are asked.
      box.confirm = () => props.confirm();
      box.dirty = () => props.dirty?.() === true;
      box.registered();
    });

    onBeforeUnmount(() => {
      box.confirm = undefined;
      box.dirty = undefined;
    });

    return () => slots['default']?.();
  },
}) as unknown as UiComponent<DialogFormProps, 'default'>;
