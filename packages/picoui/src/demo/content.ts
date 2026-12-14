export type { DemoNote, DemoPage, DemoTabId };
export { DEMO_TABS, noteHtml };

// What the two sides of a field page (Vanilla, React) show alike: the pages and the notes. The fields are each side's
// markup, the same on both: a change of one side's fields is made on the other in the same step.

type DemoPage = 'vanilla' | 'react';

// The field pages, in their order: the same on both sides. The description is the text of the page's card on the
// start page.
const DEMO_TABS = [
  { id: 'inputs', title: 'Inputs', description: 'The text, textarea, email, password and number fields' },
  { id: 'choices', title: 'Choices', description: 'The select, combo and autocomplete fields' },
  { id: 'date-field', title: 'Date field', description: 'A field for every mode of the date picker' },
  { id: 'checkbox', title: 'Checkbox', description: 'One box with its label' },
  { id: 'switch', title: 'Switch', description: 'The checkbox as a switch' },
  { id: 'checkbox-group', title: 'Checkbox group', description: 'A checkbox per option' },
  { id: 'radio-group', title: 'Radio group', description: 'A radio button per option, also segmented' },
  { id: 'buttons', title: 'Buttons', description: 'The button, the menu button and the context menu' },
  { id: 'tabs', title: 'Tabs', description: 'A row or a column of tabs with their panels' },
  { id: 'form-layout', title: 'Form layout', description: 'Labels above or aside, and form sections' },
] as const;

type DemoTabId = (typeof DEMO_TABS)[number]['id'];

// The notes as HTML; `%text-field%` is the element on the Vanilla side (`<ui-text-field>`), the component on the
// React side (`TextField`).
const NOTES = {
  inputs: 'The fields of text and the number field, each kind with its note.',
  textField:
    '%text-field%: required with a minimum, a description and a maximum, read-only, in a disabled fieldset. The username has an error of the app\'s form: "admin" is taken, shown once the field is left (React: <code>bind</code> to a made-up form engine\'s field). The search is <code>clearable</code>, with a select in its slot <code>start</code>.',
  textarea:
    '%textarea-field%: several lines; it grows with its text from <code>rows</code> to <code>maxRows</code>, then scrolls. Enter starts a new line.',
  email:
    '%email-field%: an email input with an envelope; an address that is none shows its message, spaces at its ends are dropped.',
  password:
    '%password-field%: the eye shows the password. Like every field of text, <code>autocomplete</code> is <code>off</code> unless given: here <code>new-password</code>.',
  number:
    '%number-field%: a number in the locale (switch the page to German); only what may become a number can be typed. With a <code>step</code>, − and + at its end (held: repeated); ArrowUp and ArrowDown step it. The form gets a plain number.',
  choices:
    'The three choice fields, by where their options come from (<code>options</code>, <code>load</code>: properties, not markup); one value, or several with <code>multiple</code>.',
  select:
    '%select-field%: a fixed list; typing jumps to an option. "Spoken" shows its values as text (<code>maxChips</code> 0). "Page size" is <code>subtle</code>: a quiet control without a frame, as wide as its value.',
  combo:
    '%combo-field%: a fixed list, narrowed by typing. "Strengths": at most two chips, then +N (<code>maxChips</code>).',
  autocomplete:
    '%autocomplete-field%: options loaded while typing (<code>load</code>), here after 400 ms ("fail" fails); the team starts with a person.',
  date: '%date-field%: every mode of the date picker (<code>selectionMode</code>); the value is its text.',
  checkbox:
    '%checkbox%: like a checkbox input (<code>checked</code>, <code>value</code>); required: it must be checked.',
  switch: '%switch%: the checkbox as a switch (<code>role="switch"</code>); required: it must be on.',
  checkboxGroup: '%checkbox-group%: a checkbox per option (<code>options</code>); its <code>values</code>.',
  radioGroup:
    '%radio-group%: a radio button per option; its <code>value</code>, the delivery\'s set by the app. One tab stop, the arrow keys choose. "Paid" is <code>segmented</code> (<code>appearance</code>).',
  buttons:
    '%button%: the variants in the three sizes, then disabled. Every form of this page submits and resets with it.',
  contextMenu:
    '%context-menu%: the menu of the area it wraps (its <code>items</code>, the menu button\'s entries): a right click opens it at the pointer, the context menu key or Shift+F10 at the focused element\'s corner.',
  tabs:
    '%tabs%: %tab% and %tab-panel% paired by <code>value</code>; a click or the arrow keys choose (one tab stop, Home and End), disabled tabs skipped. A row (also at the end, <code>tabAlign</code>), and a column (<code>orientation</code>); the panels keep their content while hidden.',
  formLayout:
    '%form-layout%: its fields one below the other, with <code>labels</code> <code>aside</code> their labels beside them, right-aligned (<code>aside-start</code>: left-aligned), in a column as wide as the longest; narrower than 20em, the labels go above. A checkbox keeps its label after its box. %form-section%: a heading with its actions (the slot <code>actions</code>), its fields lined up with the others; a native <code>&lt;fieldset disabled&gt;</code> around one disables it.',
  menuButtons:
    '%menu-button%: its menu\'s <code>items</code>: icons, shortcuts, a disabled and a danger item; checkbox and radio items in sections (the demo keeps their state); a submenu; disabled.',
};

type DemoNote = keyof typeof NOTES;

// A note for a side: its element or component names put in.
function noteHtml(note: DemoNote, page: DemoPage): string {
  return NOTES[note].replace(/%([a-z-]+)%/g, (_match, name: string) =>
    page === 'vanilla'
      ? `<code>&lt;ui-${name}&gt;</code>`
      : `<code>${name.replace(/(^|-)([a-z])/g, (_part, _dash, letter: string) => letter.toUpperCase())}</code>`);
}
