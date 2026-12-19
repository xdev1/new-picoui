import type { DialogContent } from '../../api/dialogs/content.js';
import { constant } from '../shared/utils.js';
import type { DialogSlots, DialogSpec } from './spec.js';

export type { DialogRenderer };
export { createDialogRenderer };

// Puts a dialog's spec on screen: the props on the dialog element, the content of each place into a wrapper of its
// slot, in the element's light DOM. The wrappers are built once and their children replaced only when the value
// changed (by identity): unchanged content is left strictly alone, so an input the user has typed into survives.
type DialogRenderer = {
  render: (spec: DialogSpec) => void;
};

// The wrapper element per place, as the dialog element's shadow chrome expects them.
const SLOT_TAGS: Record<keyof DialogSlots, string> = constant({
  icon: 'span',
  title: 'span',
  subtitle: 'span',
  headerActions: 'div',
  intro: 'div',
  content: 'div', // a <form> in a form dialog, see below
  outro: 'div',
  details: 'div',
});

const SLOT_KEYS = Object.keys(SLOT_TAGS) as (keyof DialogSlots)[];

function createDialogRenderer(host: HTMLElement): DialogRenderer {
  let hasForm: boolean | null = null;
  const wrappers = new Map<string, HTMLElement>();
  const rendered = new Map<string, DialogContent>();

  // The content's wrapper changes its element type: a <form> when the dialog takes input, a <div> otherwise. It
  // stays in the light DOM: form association does not cross a shadow boundary, so a <form> in the shadow root would
  // leave FormData and reportValidity() unable to see the app's fields.
  const contentWrapper = (form: boolean): HTMLElement => {
    const el = document.createElement(form ? 'form' : 'div');
    el.setAttribute('slot', 'content');
    el.className = 'content';
    if (form) {
      el.addEventListener('submit', (event) => event.preventDefault());
    }
    return el;
  };

  return {
    render({ props, slots }) {
      // One property, applied by the element.
      (host as unknown as { props: unknown }).props = props;

      if (hasForm !== props.hasForm) {
        hasForm = props.hasForm;
        wrappers.get('content')?.remove();
        wrappers.set('content', contentWrapper(props.hasForm));
        rendered.delete('content');
      }

      // On every render: the wrapper outlives an update(), which may change this.
      if (props.hasForm) {
        (wrappers.get('content') as HTMLFormElement).noValidate = !props.nativeValidation;
      }

      for (const key of SLOT_KEYS) {
        let wrapper = wrappers.get(key);
        if (!wrapper) {
          wrapper = document.createElement(SLOT_TAGS[key]);
          wrapper.setAttribute('slot', key);
          wrappers.set(key, wrapper);
        }
        if (wrapper.parentNode !== host) {
          host.append(wrapper);
        }

        const value = slots[key];

        if (rendered.has(key) && rendered.get(key) === value) {
          continue;
        }
        rendered.set(key, value);
        wrapper.replaceChildren(...toNodes(value));
      }
    },
  };
}

// The one place a dialog's content becomes DOM. An object that is no Node can only get here past the types, and
// would show as "[object Object]": it fails loudly instead.
function toNodes(value: DialogContent): Node[] {
  if (value == null) return [];
  if (value instanceof Node) return [value];
  if (typeof value === 'object') {
    throw new TypeError('Dialog content is an object that is no Node: a dialog shows only Nodes and strings.');
  }
  return [document.createTextNode(String(value))];
}
