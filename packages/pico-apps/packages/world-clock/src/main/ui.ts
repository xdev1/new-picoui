import {
  AppFrameElement,
  AppRootElement,
  ButtonElement,
  CardElement,
  CheckboxGroupElement,
  FormLayoutElement,
  FormSectionElement,
  GridElement,
  HeadingElement,
  RadioGroupElement,
  StackElement,
  SwitchElement,
  TextElement,
} from 'picoui';

export { create };

// picoui's elements under tags of this app: `ui-…` are the shell's, from its own copy of picoui, whose provider does
// not answer the elements of this one.
const elements = {
  'world-clock-app-frame': AppFrameElement,
  'world-clock-app-root': AppRootElement,
  'world-clock-button': ButtonElement,
  'world-clock-card': CardElement,
  'world-clock-checkbox-group': CheckboxGroupElement,
  'world-clock-form-layout': FormLayoutElement,
  'world-clock-form-section': FormSectionElement,
  'world-clock-grid': GridElement,
  'world-clock-heading': HeadingElement,
  'world-clock-radio-group': RadioGroupElement,
  'world-clock-stack': StackElement,
  'world-clock-switch': SwitchElement,
  'world-clock-text': TextElement,
} as const;

for (const [tag, element] of Object.entries(elements)) {
  customElements.define(tag, element);
}

type Elements = typeof elements;

/** An element of the app with its properties set and its content in it. */
function create<Tag extends keyof Elements>(
  tag: Tag,
  properties: Partial<InstanceType<Elements[Tag]>> = {},
  ...content: readonly (Node | string)[]
): InstanceType<Elements[Tag]> {
  const element = Object.assign(document.createElement(tag), properties);

  element.append(...content);

  return element as InstanceType<Elements[Tag]>;
}
