import type {
  ButtonElement,
  FileUploadElement,
  LinkElement,
  TabElement,
  TabPanelElement,
  TextFieldElement,
} from 'picoui';
import { formSection } from 'picoui/internal';

import type { DataProvider } from '../../api/index.js';
import type { FormModel } from '../../form/form.js';
import type { FieldKind, FieldSettings, FormField } from '../../form/form-fields.js';
import { formFieldsOf, selectNameOnFocus } from '../../form/form-fields.js';
import { iconImages } from '../../shared/icon-images.js';
import type { FormItemOf, FormLayoutOf } from '../../shared/views.js';
import { mapLayout } from '../../shared/views.js';
import type { KitTexts } from '../../texts/texts.js';
import type { Shown } from '../shared/content.js';
import { createContentPlace } from '../shared/content.js';
import { elementOf, tags } from '../shared/elements.js';
import { iconNode } from '../shared/icon.js';
import { defineView } from '../shared/view.js';
import { bindField } from './bind-field.js';

export { formFieldsView };

type FormFieldsProps = {
  readonly form: FormModel;
  readonly layout: FormLayoutOf<Shown> | undefined;
  readonly texts: KitTexts;
  readonly data: DataProvider | undefined;
  /** In a form layout: the fields are its own, with their labels where it puts them. */
  readonly inLayout?: boolean;
  /** An item of a list: the fields alone, for the item's own layout. */
  readonly isItem?: boolean;
};

type FilesField = Extract<FormField<Shown>, { readonly kind: 'files' }>;

type TabsField = Extract<FormField<Shown>, { readonly kind: 'tabs' }>;

type ListField = Extract<FormField<Shown>, { readonly kind: 'list' }>;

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
  let root: HTMLElement | undefined;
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

      case 'beside': {
        const boxes = field.sections.map((section) =>
          withChildren(keep(`${key}/${section.key}`, () => elementOf(tags.stack)), [section], key)
        );

        return withNodes(keep(key, () => boxOf('app-kit__beside')), boxes);
      }

      case 'tabs':
        return tabsNode(field, key);

      case 'files':
        return filesNode(field, key);

      case 'list':
        return listNode(field, key);

      case 'own': {
        // The layout knows its own children only.
        if (current?.inLayout && field.content instanceof HTMLElement) {
          return field.content;
        }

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

  const withChildren = (node: HTMLElement, fields: readonly FormField<Shown>[], path: string): HTMLElement =>
    withNodes(node, fields.map((field) => fieldNode(field, path)));

  const tabsNode = ({ tabs }: TabsField, key: string): HTMLElement => {
    const labels = tabs.map((tab) => {
      const node = keep(`${key}/tab/${tab.key}`, () => elementOf<TabElement>(tags.tab, { value: tab.key }));

      node.textContent = tab.label;

      return node;
    });

    const panels = tabs.map((tab) => {
      const box = keep(`${key}/fields/${tab.key}`, () => {
        const made = elementOf(tags.stack);

        made.className = 'app-kit__tab';

        return made;
      });
      const panel = keep(
        `${key}/panel/${tab.key}`,
        () => elementOf<TabPanelElement>(tags.tabPanel, { value: tab.key }),
      );

      return withNodes(panel, [withChildren(box, tab.fields, `${key}/${tab.key}`)]);
    });

    return withNodes(keep(key, () => elementOf(tags.tabs)), [...labels, ...panels]);
  };

  const filesNode = (field: FilesField, key: string): HTMLElement => {
    const { label, required, description, kept, settings, round, onChange } = field;
    const upload = keep(`${key}/${round}`, () => {
      const made = elementOf<FileUploadElement>(tags.fileUpload, { previews: true });

      made.addEventListener('change', () => onChange(made.items));

      return made;
    }) as FileUploadElement;

    upload.setAttribute('aria-label', label);
    assignChanged(upload, settings);

    const name = keep(`${key}/label`, () => textOf('app-kit__form-files-label'));
    const help = keep(`${key}/help`, () => textOf('app-kit__form-files-help'));
    const list = keep(`${key}/kept`, () => elementWith('ul', 'app-kit__form-files-kept'));

    name.ariaHidden = 'true';
    name.textContent = required ? `${label} *` : label;
    help.textContent = description ?? '';

    withNodes(
      list,
      kept.map(({ id, name, href, removeLabel, remove }) =>
        keep(`${key}/kept/${id}`, () => {
          const entry = document.createElement('li');
          const link = href === undefined
            ? document.createElement('span')
            : elementOf<LinkElement>(tags.link, { href, target: '_blank', rel: 'noreferrer' });

          link.textContent = name;
          entry.append(link, removeButton(removeLabel, remove));

          return entry;
        })
      ),
    );

    const body = keep(`${key}/body`, () => boxOf('app-kit__form-files-body'));

    withNodes(body, [...(description === undefined ? [] : [help]), ...(kept.length > 0 ? [list] : []), upload]);

    return withNodes(keep(key, () => boxOf('app-kit__form-files')), [name, body]);
  };

  const listNode = (field: ListField, key: string): HTMLElement => {
    const { heading, items, line, error, name, addLabel, full, add } = field;
    const button = keep(`${key}/add`, () => {
      const made = elementOf<ButtonElement>(tags.button, { type: 'button', size: 'small', variant: 'subtle' });

      made.slot = 'actions';
      made.append(iconNode(iconImages.add), '');
      made.addEventListener('click', add);

      return made;
    }) as ButtonElement;

    assignChanged(button, { name, disabled: full });
    button.lastChild!.textContent = addLabel;

    const nodes = items.map((item) => {
      const itemKey = `${key}/item/${item.key}`;
      const box = keep(itemKey, () => {
        const made = boxOf('app-kit__form-item');
        const inner = boxOf('app-kit__form-item-fields');

        made.toggleAttribute('data-line', line);
        inner.append(formFieldsView.node(itemProps(item.form)));
        made.append(inner, removeButton(item.removeLabel, item.remove));

        return made;
      });

      box.lastElementChild!.ariaLabel = item.removeLabel;

      if (current?.texts !== shownTexts) {
        (box.firstElementChild!.firstElementChild as ReturnType<typeof formFieldsView.node>).props = itemProps(
          item.form,
        );
      }

      return box;
    });

    const message = keep(`${key}/message`, () => {
      const made = textOf('app-kit__form-message');

      made.role = 'alert';

      return made;
    });

    message.textContent = error;

    const box = keep(`${key}/items`, () => boxOf('app-kit__form-items'));
    const section = keep(key, () => elementOf(tags.formSection));

    withNodes(box, [...nodes, ...(error === '' ? [] : [message])]);

    return withNodes(Object.assign(section, { heading }), [button, box]);
  };

  const itemProps = (form: FormModel): FormFieldsProps => ({
    form,
    layout: undefined,
    texts: current!.texts,
    data: current!.data,
    isItem: true,
  });

  const draw = () => {
    if (current === undefined) {
      return;
    }

    const { form, layout, texts, data } = current;

    form.setTexts(texts);
    withChildren(
      root ??= rootOf(current),
      formFieldsOf(
        form,
        layout && mapLayout(layout, (item) => [withKeptNodes(item)]),
        texts,
        data,
      ),
      '',
    );
    shownTexts = texts;
  };

  const rootOf = ({ inLayout, isItem }: FormFieldsProps): HTMLElement => {
    if (isItem) {
      return element;
    }

    if (inLayout) {
      // A section of the layout, like a `<fieldset>`: without a box, its children the layout's.
      return Object.assign(element, { [formSection]: true });
    }

    const stack = elementOf(tags.stack);

    stack.className = 'app-kit__form';

    element.replaceChildren(stack);

    return stack;
  };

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

// Its children, where they are others: the same ones stay, with their focus.
function withNodes(node: HTMLElement, children: readonly HTMLElement[]): HTMLElement {
  if (children.length !== node.children.length || children.some((child, index) => node.children[index] !== child)) {
    node.replaceChildren(...children);
  }

  return node;
}

function assignChanged<E extends HTMLElement>(element: E, props: Partial<E>): void {
  for (const [key, value] of Object.entries(props)) {
    if (Reflect.get(element, key) !== value) {
      Reflect.set(element, key, value);
    }
  }
}

function removeButton(label: string, remove: () => void): HTMLElement {
  const button = elementOf<ButtonElement>(tags.button, { type: 'button', variant: 'subtle' });

  button.ariaLabel = label;
  button.append(iconNode(iconImages.remove));
  button.addEventListener('click', remove);

  return button;
}

function elementWith(tag: string, className: string): HTMLElement {
  const element = document.createElement(tag);

  element.className = className;

  return element;
}

const boxOf = (className: string): HTMLElement => elementWith('div', className);

const textOf = (className: string): HTMLElement => elementWith('span', className);

const places = new WeakMap<HTMLElement, ReturnType<typeof createContentPlace>>();

// The place of an app's own field, by its box.
function placeOf(box: HTMLElement): ReturnType<typeof createContentPlace> {
  const place = places.get(box) ?? createContentPlace(box);

  places.set(box, place);

  return place;
}
