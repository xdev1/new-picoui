import type { DataProvider, FieldMap, ValuesOf } from '../../api/index.js';
import { keyText } from '../../data/data-cache.js';
import type { FormModel } from '../../form/form.js';
import { nested } from '../../form/form.js';
import type { FormBindings } from '../../form/typed-form.js';
import { isList } from '../../shared/utils.js';
import { pathOfView } from '../../shared/views.js';
import type { KitTexts } from '../../texts/texts.js';
import type { FormHandle, FormLayoutSpec } from '../api/index.js';
import { formFieldsView } from './form-fields.js';

export { createFormHandle };

type Place = { readonly texts: KitTexts; readonly data: DataProvider | undefined };

// The nodes of a form's fields by their names: the same for each handle of the form.
const fieldNodes = new WeakMap<FormModel, Map<string, ReturnType<typeof formFieldsView.node>>>();

const namesOf = (layout: FormLayoutSpec) =>
  layout.map((item) => (isList(item) ? item.map(pathOfView) : pathOfView(item)));

/**
 * A form as an app uses it; what it gives is of the moment. `placeOf`: the texts and the data of
 * its app.
 */
function createFormHandle(model: FormModel, placeOf: () => Place): FormHandle<FieldMap> {
  const { attach, core, requestSubmit } = model;
  const nodes = fieldNodes.get(model) ?? new Map<string, ReturnType<typeof formFieldsView.node>>();

  fieldNodes.set(model, nodes);

  const state = () => {
    model.setTexts(placeOf().texts);

    return model.state();
  };

  return {
    get field() {
      return nested(state().bindings) as FormBindings<FieldMap>;
    },
    get submitting() {
      return state().submitting;
    },
    get valid() {
      return state().valid;
    },
    get formError() {
      return state().formError;
    },
    reset: core.reset,
    requestSubmit,
    isDirty: core.changed,
    values: () => (core.valid() ? (core.typed() as ValuesOf<FieldMap>) : undefined),
    submit: (event) => {
      event.preventDefault();
      attach(event.currentTarget as Element);
      void requestSubmit();
    },
    fields: (layout) => {
      state();

      const key = layout === undefined ? '' : keyText(namesOf(layout));
      const props = { form: model, layout, ...placeOf() };
      const node = nodes.get(key) ?? formFieldsView.node(props);

      nodes.set(key, node);
      node.props = props;

      return node;
    },
  };
}
