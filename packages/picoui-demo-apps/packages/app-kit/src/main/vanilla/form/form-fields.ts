import type { TextFieldElement } from 'picoui';

import type { DataProvider } from '../../api/index.js';
import type { FormModel } from '../../form/form.js';
import type { FieldKind, FieldSettings, FormField } from '../../form/form-fields.js';
import { formFieldsOf, selectNameOnFocus } from '../../form/form-fields.js';
import { isList } from '../../shared/utils.js';
import type { FormItemOf, FormLayoutOf } from '../../shared/views.js';
import type { KitTexts } from '../../texts/texts.js';
import type { Shown } from '../shared/content.js';
import { createContentPlace } from '../shared/content.js';
import { elementOf, tags } from '../shared/elements.js';
import { defineView } from '../shared/view.js';
import { bindField } from './bind-field.js';

export { formFieldsView };

type FormFieldsProps = {
  readonly form: FormModel;
  readonly layout: FormLayoutOf<Shown> | undefined;
  readonly texts: KitTexts;
  readonly data: DataProvider | undefined;
};

// picoui's fields by the kinds of the form's.
const fieldTags = {
  text: tags.textField,
  fileName: tags.textField,
  longText: tags.textareaField,
  email: tags.emailField,
  password: tags.passwordField,
  number: tags.numberField,
  boolean: tags.checkbox,
  choice: tags.selectField,
  longChoice: tags.comboField,
  date: tags.dateField,
  relation: tags.autocompleteField,
} as const satisfies Record<FieldKind, () => string>;

/**
 * A form's fields as picoui's, each by its type: a text field, a number field, a date field in its
 * mode, a select of a choice's values, an autocomplete of a relation's records, a group's fields in
 * a section of their own. They follow the form by themselves, and keep their elements.
 */
const formFieldsView = defineView<FormFieldsProps>('form-fields', (element) => {
  // By the path of the field in the layout.
  const nodes = new Map<string, HTMLElement>();
  // The app's own fields that are nodes: the first one stays, and follows the form (`bindField()`).
  const ownNodes = new Map<string, Node>();
  const stack = elementOf(tags.stack);
  let current: FormFieldsProps | undefined;
  let shownTexts: KitTexts | undefined;
  let ends: readonly (() => void)[] = [];

  const keep = (key: string, make: () => HTMLElement): HTMLElement => {
    const node = nodes.get(key) ?? make();

    nodes.set(key, node);

    return node;
  };

  const withKeptNodes = (item: FormItemOf<Shown>): FormItemOf<Shown> => {
    if (typeof item === 'string') {
      return item;
    }

    return {
      field: item.field,
      render: (bind) => {
        const content = ownNodes.get(item.field) ?? item.render(bind);

        if (content instanceof Node) {
          ownNodes.set(item.field, content);
        }

        return content;
      },
    };
  };

  const fieldNode = (field: FormField<Shown>, path: string): HTMLElement => {
    const key = `${path}/${field.kind}:${field.key}`;

    switch (field.kind) {
      case 'field': {
        const node = keep(key, () => newField(field.field, field.settings));

        if (current?.texts !== shownTexts) {
          // Its records are of its start; its texts are in the language.
          const { load, selectedOptions, ...settings } = field.settings;

          Object.assign(node, settings);
        }

        return bindField(node, field.bind);
      }

      case 'row':
        return withChildren(keep(key, () => boxOf('app-kit__form-row')), field.fields, key);

      case 'group': {
        const section = keep(key, () => elementOf(tags.formSection));

        return withChildren(Object.assign(section, { heading: field.heading }), field.fields, key);
      }

      case 'own': {
        const box = keep(key, () => {
          const made = boxOf('');

          made.style.display = 'contents';

          return made;
        });

        placeOf(box).show(field.content);

        return box;
      }
    }
  };

  const withChildren = (node: HTMLElement, fields: readonly FormField<Shown>[], path: string): HTMLElement => {
    const children = fields.map((field) => fieldNode(field, path));

    if (children.length !== node.children.length || children.some((child, index) => node.children[index] !== child)) {
      node.replaceChildren(...children);
    }

    return node;
  };

  const draw = () => {
    if (current === undefined) {
      return;
    }

    const { form, layout, texts, data } = current;

    form.setTexts(texts);
    withChildren(
      stack,
      formFieldsOf(
        form,
        layout?.map((item) => (isList(item) ? item.map(withKeptNodes) : withKeptNodes(item))),
        texts,
        data,
      ),
      '',
    );
    shownTexts = texts;
  };

  element.replaceChildren(stack);

  return {
    show: (props) => {
      current = props;

      if (ends.length === 0) {
        ends = [props.form.subscribe(draw), props.form.attach(element)];
      }

      draw();
    },
    end: () => {
      ends.forEach((end) => end());
      ends = [];
    },
  };
});

function newField(kind: FieldKind, settings: FieldSettings): HTMLElement {
  const field = elementOf(fieldTags[kind], settings as Partial<HTMLElement>);

  if (kind === 'fileName') {
    selectNameOnFocus(field as TextFieldElement);
  }

  return field;
}

function boxOf(className: string): HTMLElement {
  const box = document.createElement('div');

  box.className = className;

  return box;
}

const places = new WeakMap<HTMLElement, ReturnType<typeof createContentPlace>>();

// The place of an app's own field, by its box.
function placeOf(box: HTMLElement): ReturnType<typeof createContentPlace> {
  const place = places.get(box) ?? createContentPlace(box);

  places.set(box, place);

  return place;
}
