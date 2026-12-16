/** @jsxRuntime classic */
/** @jsx h */
/** @jsxFrag Fragment */
import { describe, expect, it, vi } from 'vitest';

import type { ReactiveController } from '../../../main/components/shared/component.js';
import { component, createHost, css, declarationOf, faceComponent } from '../../../main/components/shared/component.js';
import { constant } from '../../../main/components/shared/utils.js';
import { h } from '../../../main/components/shared/vdom/vdom.js';

type Orientation = 'horizontal' | 'vertical';

const orientations = constant<readonly string[]>(['horizontal', 'vertical']);

const renders = vi.fn();

class SampleElement extends component({
  props: {
    label: {
      type: String,
      default: '',
      attr: { reflected: true },
    },
    disabled: {
      type: Boolean,
      default: false,
      attr: { reflected: true },
    },
    size: {
      type: Number,
      default: 3,
      attr: { reflected: true },
    },
    readOnly: {
      type: Boolean,
      default: false,
      attr: { name: 'readonly', reflected: true },
    },
    maxRows: {
      type: Number,
      default: Infinity,
      check: (value) => value >= 1,
      attr: { reflected: true },
    },
    orientation: {
      type: String,
      default: 'horizontal' as Orientation,
      check: (value) => orientations.includes(value),
      attr: { reflected: true },
    },
    step: {
      type: Number,
      default: null as number | null,
      attr: { reflected: true },
    },
    code: {
      type: String,
      default: '',
      normalize: (value) => value.trim().toUpperCase(),
      check: (value) => value.length <= 3,
      attr: {},
    },
    value: {
      type: String,
      default: '',
      attr: {},
    },
    items: {
      type: Array,
      default: [] as readonly string[],
    },
    load: {
      type: Function,
      default: null as (() => void) | null,
    },
  },
}) {
  readonly host = createHost(this, () => {
    renders();

    return <p class={this.orientation}>{this.label}: {this.items.join(',')}</p>;
  });
}

customElements.define('test-sample', SampleElement);

class SampleFieldElement extends faceComponent({
  props: {
    name: {
      type: String,
      default: '',
      attr: { reflected: true },
    },
    value: {
      type: String,
      default: '',
      attr: {},
    },
    checked: {
      type: Boolean,
      default: false,
      attr: {},
    },
  },
}) {
  readonly host = createHost(
    this,
    () => <input value={this.value} disabled={this.host.formDisabled} />,
    () => (this.value === 'bad' ? { flags: { customError: true }, message: 'Bad value.' } : undefined),
  );
}

customElements.define('test-sample-field', SampleFieldElement);

function sample(): SampleElement {
  const element = new SampleElement();

  document.body.append(element);

  return element;
}

describe('props', () => {
  it('have their defaults', () => {
    const element = sample();

    expect(element.label).toBe('');
    expect(element.disabled).toBe(false);
    expect(element.size).toBe(3);
    expect(element.readOnly).toBe(false);
    expect(element.maxRows).toBe(Infinity);
    expect(element.orientation).toBe('horizontal');
    expect(element.step).toBeNull();
    expect(element.items).toEqual([]);
    expect(element.attributes).toHaveLength(0);
  });

  it('are set by their attributes, named in kebab-case or as given', () => {
    const element = sample();

    element.setAttribute('label', 'Name');
    element.setAttribute('disabled', '');
    element.setAttribute('size', '5');
    element.setAttribute('readonly', '');
    element.setAttribute('max-rows', '4');
    element.setAttribute('orientation', 'vertical');
    element.setAttribute('step', '0.5');

    expect(element.label).toBe('Name');
    expect(element.disabled).toBe(true);
    expect(element.size).toBe(5);
    expect(element.readOnly).toBe(true);
    expect(element.maxRows).toBe(4);
    expect(element.orientation).toBe('vertical');
    expect(element.step).toBe(0.5);
  });

  it('go back to their defaults when the attribute goes, or is no value of the kind', () => {
    const element = sample();

    element.setAttribute('label', 'Name');
    element.setAttribute('size', '5');
    element.removeAttribute('label');
    element.setAttribute('size', 'many');

    expect(element.label).toBe('');
    expect(element.size).toBe(3);
  });

  it('reflect to their attributes', () => {
    const element = sample();

    element.label = 'Name';
    element.disabled = true;
    element.size = 5;
    element.readOnly = true;
    element.orientation = 'vertical';
    element.step = 2;

    expect(element.getAttribute('label')).toBe('Name');
    expect(element.hasAttribute('disabled')).toBe(true);
    expect(element.getAttribute('size')).toBe('5');
    expect(element.hasAttribute('readonly')).toBe(true);
    expect(element.getAttribute('orientation')).toBe('vertical');
    expect(element.getAttribute('step')).toBe('2');
    expect(element.label).toBe('Name');
    expect(element.size).toBe(5);
  });

  it('remove the attribute for false, null and a number that is not finite', () => {
    const element = sample();

    element.disabled = true;
    element.maxRows = 4;
    element.step = 2;
    element.disabled = false;
    element.maxRows = Infinity;
    element.step = null;

    expect(element.hasAttribute('disabled')).toBe(false);
    expect(element.hasAttribute('max-rows')).toBe(false);
    expect(element.hasAttribute('step')).toBe(false);
    expect(element.maxRows).toBe(Infinity);
    expect(element.step).toBeNull();
  });

  it('do not reflect without reflect()', () => {
    const element = sample();

    element.setAttribute('value', 'start');

    expect(element.value).toBe('start');

    element.value = 'typed';

    expect(element.value).toBe('typed');
    expect(element.getAttribute('value')).toBe('start');
  });

  it('are properties only without an attribute', () => {
    const element = sample();

    element.items = ['a', 'b'];
    element.setAttribute('items', 'c');

    expect(element.items).toEqual(['a', 'b']);
  });

  it('take over a property set before the element was defined', () => {
    const element = document.createElement('test-late') as HTMLElement & { label: string; items: readonly string[] };

    element.label = 'Early';
    element.items = ['a'];
    document.body.append(element);

    customElements.define('test-late', class extends SampleElement {});

    expect(element.getAttribute('label')).toBe('Early');
    expect(element.items).toEqual(['a']);
  });

  it('throw a TypeError for a value that is not of their type', () => {
    const element = sample();
    const loose = element as unknown as Record<string, unknown>;

    expect(() => {
      loose.label = 5;
    }).toThrow(new TypeError('The property "label" must be a string.'));

    expect(() => {
      loose.items = 'a';
    }).toThrow(new TypeError('The property "items" must be an array.'));

    expect(() => {
      loose.size = null;
    }).toThrow(TypeError);

    expect(element.label).toBe('');
  });

  it('throw a RangeError for a value their check refuses, and take the default for such an attribute', () => {
    const element = sample();

    expect(() => {
      element.maxRows = 0;
    }).toThrow(new RangeError('The property "maxRows" has an invalid value: 0.'));

    expect(() => {
      element.orientation = 'diagonal' as Orientation;
    }).toThrow(RangeError);

    element.maxRows = 4;
    element.setAttribute('max-rows', '0');
    element.setAttribute('orientation', 'diagonal');

    expect(element.maxRows).toBe(Infinity);
    expect(element.orientation).toBe('horizontal');
  });

  it('normalize a value before their check, set or from the attribute', () => {
    const element = sample();

    element.code = ' ab ';
    expect(element.code).toBe('AB');

    expect(() => {
      element.code = 'abcd';
    }).toThrow(RangeError);

    element.code = '  abc  ';
    expect(element.code).toBe('ABC');

    element.setAttribute('code', ' x ');
    expect(element.code).toBe('X');

    element.setAttribute('code', 'wxyz');
    expect(element.code).toBe('');
  });

  it('take null where it is their default', () => {
    const element = sample();
    const load = (): void => {};

    element.load = load;
    element.step = 2;
    element.load = null;
    element.step = null;

    expect(element.load).toBeNull();
    expect(element.step).toBeNull();
  });

  it('need a type that fits their default, and an attribute only for a primitive', () => {
    component({
      props: {
        label: {
          // @ts-expect-error A text's type is `String`.
          type: Number,
          default: '',
        },
        items: {
          type: Array,
          default: [] as readonly string[],
          // @ts-expect-error An array has no attribute.
          attr: {},
        },
      },
    });
  });
});

describe('the host', () => {
  it('renders once for all changes of a tick', async () => {
    const element = sample();

    await element.host.updateComplete;
    renders.mockClear();

    element.label = 'Name';
    element.orientation = 'vertical';
    element.items = ['a', 'b'];

    expect(renders).not.toHaveBeenCalled();

    await element.host.updateComplete;

    expect(renders).toHaveBeenCalledTimes(1);
    expect(element.shadowRoot?.innerHTML).toBe('<p class="vertical">Name: a,b</p>');
  });

  it('renders a pending update when its shadow root is read, and not again later', async () => {
    const element = sample();

    await element.host.updateComplete;
    renders.mockClear();

    element.label = 'Name';
    element.items = ['a'];

    expect(element.shadowRoot?.innerHTML).toBe('<p class="horizontal">Name: a</p>');
    expect(renders).toHaveBeenCalledTimes(1);

    await element.host.updateComplete;
    await Promise.resolve();

    expect(renders).toHaveBeenCalledTimes(1);
  });

  it('renders at once, when read, an element that was just connected', () => {
    const element = sample();

    element.label = 'Name';

    expect(element.shadowRoot?.textContent).toBe('Name: ');
  });

  it('does not render while disconnected', async () => {
    const element = new SampleElement();

    renders.mockClear();
    element.label = 'Name';
    await element.host.updateComplete;

    expect(renders).not.toHaveBeenCalled();
  });

  it('calls its controllers', async () => {
    const element = new SampleElement();
    const calls: string[] = [];

    const controller: ReactiveController = {
      hostConnected: () => calls.push('connected'),
      hostDisconnected: () => calls.push('disconnected'),
      hostUpdate: () => calls.push('update'),
      hostUpdated: () => calls.push('updated'),
    };

    element.host.addController(controller);
    document.body.append(element);
    await element.host.updateComplete;
    element.remove();

    expect(calls).toEqual(['connected', 'update', 'updated', 'disconnected']);
  });

  it('reports an error of the render, keeps what it showed and renders again later', () => {
    const element = sample();
    const errors: unknown[] = [];

    const listener = (event: ErrorEvent): void => {
      errors.push(event.error);
      event.preventDefault();
    };

    element.label = 'Name';

    expect(element.shadowRoot?.textContent).toBe('Name: ');

    window.addEventListener('error', listener);
    renders.mockImplementationOnce(() => {
      throw new Error('Broken render.');
    });
    element.label = 'Other';

    expect(element.shadowRoot?.textContent).toBe('Name: ');
    expect(errors).toEqual([new Error('Broken render.')]);

    window.removeEventListener('error', listener);
    element.label = 'Again';

    expect(element.shadowRoot?.textContent).toBe('Again: ');
  });

  it('is made once per element', () => {
    expect(() => createHost(sample())).toThrow('The element has a host already.');
  });
});

describe('css', () => {
  it('puts another source in', () => {
    const base = css`a { color: var(--param-text-color); }`;
    const styles = css`${base} b { content: '\2014'; }`;

    expect(styles.source).toBe(`a { color: var(--param-text-color); } b { content: '\\2014'; }`);
  });
});

describe('a form-associated element', () => {
  function field(): SampleFieldElement {
    const element = new SampleFieldElement();

    document.body.append(element);

    return element;
  }

  // Its form members read the internals, which jsdom does not associate with a form: not tested here.
  it('is form-associated and has its internals', () => {
    expect(SampleFieldElement).toHaveProperty('formAssociated', true);
    expect(field().host.internals).toBeInstanceOf(ElementInternals);
  });

  it('takes its state from the attribute until the property was set, like a native control', () => {
    const element = field();

    element.setAttribute('value', 'Jane');

    expect(element.value).toBe('Jane');

    element.value = 'John';
    element.setAttribute('value', 'Mary');

    expect(element.value).toBe('John');
    expect(element.getAttribute('value')).toBe('Mary');
  });

  it('goes back to the attribute, else the default, on a reset', () => {
    const element = field();

    element.setAttribute('value', 'Jane');
    element.value = 'John';
    element.checked = true;
    element.name = 'user';
    element.formResetCallback();

    expect(element.value).toBe('Jane');
    expect(element.checked).toBe(false);
    expect(element.name).toBe('user');

    element.setAttribute('value', 'Mary');

    expect(element.value).toBe('Mary');
  });

  it('knows a disabled fieldset around it, and renders again', async () => {
    const element = field();

    await element.host.updateComplete;
    element.formDisabledCallback(true);

    expect(element.host.formDisabled).toBe(true);

    await element.host.updateComplete;

    expect(element.shadowRoot?.querySelector('input')?.disabled).toBe(true);
  });

  it('keeps the form value and the validity of its internals up to date, at every change', () => {
    const element = field();
    const setFormValue = vi.spyOn(element.host.internals, 'setFormValue');
    const setValidity = vi.spyOn(element.host.internals, 'setValidity');

    element.value = 'John';

    expect(setFormValue).toHaveBeenLastCalledWith(null);
    expect(setValidity).toHaveBeenLastCalledWith({}, undefined);

    element.checked = true;
    element.value = 'bad';

    expect(setFormValue).toHaveBeenLastCalledWith('bad');
    expect(setValidity).toHaveBeenLastCalledWith({ customError: true }, 'Bad value.');
  });

  it('leaves the state props of an element that is not form-associated alone', () => {
    const element = sample();

    element.value = 'typed';
    element.setAttribute('value', 'start');

    expect(element.value).toBe('start');
  });
});

describe('declarationOf', () => {
  class PanelElement extends component({
    description: 'A panel with a heading.',
    props: {
      heading: {
        type: String,
        default: '',
        attr: { reflected: true },
        description: 'The text of its heading.',
      },
      maxRows: {
        type: Number,
        default: 3,
        attr: {},
      },
      readOnly: {
        type: Boolean,
        default: false,
        attr: { name: 'readonly' },
      },
      items: {
        type: Array,
        default: [] as readonly string[],
        description: 'Its rows.',
      },
      load: {
        type: Function,
        default: null as (() => void) | null,
      },
    },
    slots: {
      '': 'The content.',
      actions: 'Buttons at the end of the header.',
    },
    parts: {
      header: 'The line with the heading.',
    },
    events: {
      toggle: {
        type: CustomEvent<{ open: boolean }>,
        description: 'Fired when the user opens or closes it.',
      },
      change: {
        type: Event,
      },
    },
  }) {}

  class FancyPanelElement extends PanelElement {}

  customElements.define('test-panel', PanelElement);

  it('gives the props with their type, default, attribute and description', () => {
    expect(declarationOf(PanelElement)?.props).toEqual([
      {
        name: 'heading',
        type: 'string',
        nullable: false,
        default: '',
        attribute: 'heading',
        reflected: true,
        description: 'The text of its heading.',
      },
      {
        name: 'maxRows',
        type: 'number',
        nullable: false,
        default: 3,
        attribute: 'max-rows',
        reflected: false,
        description: '',
      },
      {
        name: 'readOnly',
        type: 'boolean',
        nullable: false,
        default: false,
        attribute: 'readonly',
        reflected: false,
        description: '',
      },
      { name: 'items', type: 'array', nullable: false, default: [], reflected: false, description: 'Its rows.' },
      { name: 'load', type: 'function', nullable: true, default: null, reflected: false, description: '' },
    ]);
  });

  it('gives the description, the slots, the parts and the events', () => {
    expect(declarationOf(PanelElement)).toMatchObject({
      description: 'A panel with a heading.',
      formAssociated: false,
      slots: [
        { name: '', description: 'The content.' },
        { name: 'actions', description: 'Buttons at the end of the header.' },
      ],
      parts: [{ name: 'header', description: 'The line with the heading.' }],
      events: [
        { name: 'toggle', description: 'Fired when the user opens or closes it.' },
        { name: 'change', description: '' },
      ],
    });
  });

  it('types the listeners of its events', () => {
    const panel = new PanelElement();
    const opened: boolean[] = [];
    const listener = (event: CustomEvent<{ open: boolean }>): void => void opened.push(event.detail.open);

    panel.addEventListener('toggle', listener);
    panel.addEventListener('change', (event) => event.target);
    panel.addEventListener('click', (event) => event.clientX);
    panel.dispatchEvent(new CustomEvent('toggle', { detail: { open: true } }));
    panel.removeEventListener('toggle', listener);
    panel.dispatchEvent(new CustomEvent('toggle', { detail: { open: false } }));

    // @ts-expect-error The detail has no such member.
    panel.addEventListener('toggle', (event) => event.detail.closed);

    expect(opened).toEqual([true]);
  });

  it('gives a subclass what its base class declares', () => {
    expect(declarationOf(FancyPanelElement)).toEqual(declarationOf(PanelElement));
  });

  it('knows a form-associated class', () => {
    expect(declarationOf(faceComponent({}))?.formAssociated).toBe(true);
    expect(declarationOf(SampleFieldElement)?.props.map(({ name }) => name)).toEqual(['name', 'value', 'checked']);
  });

  it('gives nothing for a class that is no component', () => {
    expect(declarationOf(HTMLElement)).toBeUndefined();
    expect(declarationOf(class {})).toBeUndefined();
  });

  it('gives a class without a config empty lists', () => {
    expect(declarationOf(component({}))).toEqual({
      description: '',
      formAssociated: false,
      props: [],
      slots: [],
      parts: [],
      events: [],
    });
  });
});
