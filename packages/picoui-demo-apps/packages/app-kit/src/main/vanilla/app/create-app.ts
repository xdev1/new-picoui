import type { FileUploadElement } from 'picoui';
import { DialogsController, ToastsController } from 'picoui';

import { moduleOf } from '../../app/modules.js';
import type { Watch } from '../../data/data-cache.js';
import { createDataCache } from '../../data/data-cache.js';
import { changesOf } from '../../data/data-changes.js';
import type { FormModel } from '../../form/form.js';
import type { FormContent } from '../../form/open-form.js';
import { createOpenForm } from '../../form/open-form.js';
import type { UploadView } from '../../record/flows.js';
import { createRecordFlows } from '../../record/flows.js';
import { gridOf } from '../../record/placed-fields.js';
import type { HashRouter } from '../../router/hash-router.js';
import { relationsTo } from '../../shared/model.js';
import type { ViewDialogs } from '../../shared/overlays.js';
import type { ViewKit } from '../../shared/view-kit.js';
import type { KitTexts } from '../../texts/texts.js';
import { createTexts } from '../../texts/texts.js';
import type { AppIcon, AppPorts } from '../api/index.js';
import { formFieldsView } from '../form/form-fields.js';
import { createFormHandle } from '../form/form-handle.js';
import { listView } from '../list/entity-list.js';
import { showFields, showValue } from '../record/value-view.js';
import { componentView } from '../shared/component.js';
import type { Shown } from '../shared/content.js';
import { nodeOf } from '../shared/content.js';
import { elementOf, tags } from '../shared/elements.js';
import { iconOf } from '../shared/icon.js';
import type { AppParts } from './app-parts.js';

export { createApp };

/**
 * A running app: what its views share, made anew in another language, until the signal ends it. Its
 * dialogs and toasts are in `root`, picoui's provider.
 */
function createApp(
  { app, data, files, savedFilters, i18n }: AppPorts,
  root: HTMLElement,
  router: HashRouter,
  signal: AbortSignal,
): Watch<AppParts> {
  const { domain } = app;
  const cache = createDataCache(domain);
  const changes = changesOf(data, cache);
  const dialogs = new DialogsController(root);
  const toasts = new ToastsController(root);
  const listeners = new Set<() => void>();

  const partsOf = (texts: KitTexts): AppParts => {
    const openForm = createOpenForm<Shown>({
      texts,
      dialogs: dialogsOf(dialogs),
      files,
      showForm: (form, content) => formNode(form, content, texts, data),
    });

    const flows = createRecordFlows<Shown>({
      texts,
      changes,
      files,
      dialogs: dialogsOf(dialogs),
      toasts,
      openForm,
      formOf: (entity) => moduleOf(app, entity)?.[1].form,
      showUpload: uploadNode,
      showList: (options) => {
        const drawer = document.createElement('div');

        drawer.className = 'app-kit__drawer';
        drawer.append(listView.node({ kit, options }));

        return drawer;
      },
    });

    const kit: ViewKit<Shown> = {
      data,
      cache,
      texts,
      router,
      flows,
      savedFilters,
      moduleOf: (entity) => {
        const [key, module] = moduleOf(app, entity) ?? [];

        return key === undefined || module === undefined ? undefined : {
          key,
          icon: module.icon === undefined ? undefined : iconOf(module.icon as AppIcon),
          list: module.list,
          page: module.page,
        };
      },
      relationsTo: (entity) => relationsTo(domain, entity),
      show: showValue,
      showFields: (fields) => showFields(gridOf(fields)),
      showForm: (form, content) => formNode(form, content, texts, data),
      urlOf: (file) => files?.url(file),
      showRecord: (component, record) => componentView({ component, values: { record } }),
    };

    return { app, kit, changes, files, openForm };
  };

  const textsOf = () => createTexts(i18n, app.texts);
  let parts = partsOf(textsOf());

  const ends = [
    cache.connect(),
    i18n?.onChange?.(() => {
      parts = partsOf(textsOf());
      listeners.forEach((listener) => listener());
    }),
    () => dialogs.abortAll(),
    () => toasts.destroy(),
  ];

  signal.addEventListener('abort', () => ends.forEach((end) => end?.()), { once: true });

  return {
    state: () => parts,
    subscribe: (listener) => {
      listeners.add(listener);

      return () => listeners.delete(listener);
    },
  };
}

// The dialogs as the flows use them: their contents are texts and nodes.
const dialogsOf = (dialogs: DialogsController): ViewDialogs<Shown> => ({
  form: (config) => dialogs.form({ ...config, content: nodeOf(config.content) }),
  info: (config) => dialogs.info({ ...config, content: nodeOf(config.content) }),
  scope: () => dialogs.scope(),
});

// A form as content, of a dialog or in place of a record's fields: its fields, or the app's own
// content, which gets the form anew with each change.
function formNode(
  form: FormModel,
  { layout, component, fixed }: FormContent<Shown>,
  texts: KitTexts,
  data: AppPorts['data'],
): Node {
  if (component === undefined) {
    return formFieldsView.node({ form, layout, texts, data });
  }

  const propsOf = () => ({ component, values: { form: createFormHandle(form, () => ({ texts, data })), fixed } });
  const node = componentView.node(propsOf());

  form.attach(node);
  form.subscribe(() => {
    node.props = propsOf();
  });

  return node;
}

function uploadNode({ label, upload, onChange }: UploadView): Node {
  const element = elementOf<FileUploadElement>(tags.fileUpload, {
    multiple: true,
    previews: true,
    required: true,
    label,
    upload,
  });

  element.addEventListener('change', () => onChange(element.items));

  return element;
}
