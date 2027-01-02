import { expect, it, onTestFinished, vi } from 'vitest';
import { userEvent } from 'vitest/browser';

import type {
  AppFrameElement,
  ButtonElement,
  CheckboxGroupElement,
  CockpitElement,
  EventCalendarElement,
  FileUploadElement,
  NavTreeElement,
  SelectFieldElement,
  TextFieldElement,
} from '../../main/index.js';
import '../../main/ui/index.js';
import { click, closed, dialogHost, openDialog } from '../components/dialogs/helpers.js';

// Every page's playground, as the explorer finds them.
const playgrounds = import.meta.glob<CustomElementConstructor>('../../explorer/components/*/playground/playground.ts', {
  import: 'PagePlayground',
});

const pageOf = (file: string) => file.split('/').at(-3)!;

async function mount(page: string): Promise<HTMLElement> {
  const Playground = await playgrounds[`../../explorer/components/${page}/playground/playground.ts`]!();
  const tag = `test-${page}-playground`;

  if (customElements.get(tag) === undefined) {
    customElements.define(tag, class extends Playground {});
  }

  document.body.innerHTML = `<ui-app-root><${tag}></${tag}></ui-app-root>`;
  onTestFinished(() => document.body.replaceChildren());

  return document.querySelector<HTMLElement>(tag)!;
}

it.each(Object.keys(playgrounds).map(pageOf))(
  'shows the playground of the page "%s" without an error',
  async (page) => {
    const errors = vi.spyOn(globalThis, 'reportError');
    const playground = await mount(page);

    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(playground.childElementCount).toBeGreaterThan(0);
    expect(errors).not.toHaveBeenCalled();
  },
);

it('shows the toasts of the toasts\' playground with its settings, and takes them away with the page', async () => {
  const playground = await mount('toasts');
  const placement = playground.querySelector<SelectFieldElement>('ui-select-field')!;

  placement.value = 'top-start';
  placement.dispatchEvent(new Event('change'));
  playground.querySelector<HTMLElement>('[data-type="success"]')!.click();
  await new Promise((resolve) => setTimeout(resolve, 50));

  const stack = document.querySelector<HTMLElement>('.toasts-container')!;

  expect(stack.style.top).toBe('20px');
  expect(stack.textContent).toContain('Your changes were saved.');

  playground.remove();
  expect(document.querySelector('.toasts-container')).toBeNull();
});

it('opens the dialog of the dialogs\' playground with its settings, and gives its answer', async () => {
  const playground = await mount('dialogs');
  const [type, surface] = playground.querySelectorAll<SelectFieldElement>('ui-select-field');

  type!.value = 'decide';
  type!.dispatchEvent(new Event('change'));
  surface!.value = 'drawer';
  surface!.dispatchEvent(new Event('change'));
  playground.querySelector<HTMLElement>('[data-part="open"]')!.click();

  await openDialog();

  expect(dialogHost()!.textContent).toContain('Save the changes?');
  expect(dialogHost()!.getAttribute('data-surface')).toBe('drawer');

  await click('No');
  await closed();
  await new Promise((resolve) => setTimeout(resolve, 0));
  expect(playground.querySelector('output')!.value).toBe('decline');
});

it('drops the sample files on the file upload of its playground, within its limits', async () => {
  const playground = await mount('file-upload');
  const upload = playground.querySelector<FileUploadElement>('ui-file-upload')!;
  const options = playground.querySelector<CheckboxGroupElement>('ui-checkbox-group')!;

  options.values = [...options.values, 'limits'];
  options.dispatchEvent(new Event('change'));
  playground.querySelector<HTMLElement>('[data-part="samples"]')!.click();

  await vi.waitFor(() => expect(upload.items).toHaveLength(4));
  expect(upload.items.map((item) => item.rejection ?? item.status)).toEqual(['uploading', 'uploading', 'size', 'type']);
});

it('makes a choice in the nav tree of its playground the active item', async () => {
  const playground = await mount('nav-tree');
  const tree = playground.querySelector<NavTreeElement>('ui-nav-tree')!;
  const item = [...tree.shadowRoot!.querySelectorAll<HTMLElement>('.item')].find((each) =>
    each.textContent?.includes('Employees')
  )!;

  item.click();

  expect(tree.active).toBe('employees');
  expect(playground.querySelector('output')!.value).toBe('/employees');
});

it('opens a chosen item in the cockpit of its playground as a task, and switches to its narrow layout', async () => {
  const playground = await mount('cockpit');
  const cockpit = playground.querySelector<CockpitElement>('ui-cockpit')!;
  const [, width] = playground.querySelectorAll<SelectFieldElement>('ui-select-field');

  cockpit.dispatchEvent(
    new CustomEvent('navigate', { detail: { id: 'time', href: '/time' }, bubbles: true, cancelable: true }),
  );
  expect([cockpit.active, cockpit.open]).toEqual(['time', ['time']]);

  width!.value = 'narrow (drawer)';
  width!.dispatchEvent(new Event('change'));
  await vi.waitFor(() => expect(cockpit.getBoundingClientRect().width).toBeLessThan(720));
});

it('shows what the app gives the app frame of its playground, and tells a navigation', async () => {
  const playground = await mount('app-frame');
  const frame = playground.querySelector<AppFrameElement>('ui-app-frame')!;
  const flags = playground.querySelector<CheckboxGroupElement>('ui-checkbox-group')!;

  expect(frame.user?.name).toBe('Anna Schmidt');

  flags.values = ['end'];
  flags.dispatchEvent(new Event('change'));
  expect([frame.user, frame.subheading, frame.querySelector('[slot="end"]')?.textContent]).toEqual([
    null,
    '',
    'Feedback',
  ]);

  frame.dispatchEvent(new CustomEvent('navigate', { detail: { href: '/boards' }, bubbles: true, cancelable: true }));
  expect(frame.active).toBe('boards');
  expect(playground.querySelector('[data-part="log"]')!.textContent).toBe('navigate: /boards');
});

it('edits an event of the event calendar\'s playground after a double click, not after one beside it', async () => {
  const playground = await mount('event-calendar');
  const calendar = playground.querySelector<EventCalendarElement>('ui-event-calendar')!;
  const find = (selector: string) => calendar.shadowRoot!.querySelector<HTMLElement>(selector)!;
  const eventOf = (id: string) => calendar.events.find((event) => event.id === id);
  const field = <E extends HTMLElement>(part: string) => dialogHost()!.querySelector<E>(`[data-part="${part}"]`)!;
  const before = eventOf('call')!;

  // Of the calendar's time zone, back as the same moment.
  await userEvent.dblClick(find('[data-id="call"]'));
  await openDialog();
  expect(calendar.selected).toBe('');
  field<TextFieldElement>('title').value = 'Another call';
  await click('Save');
  await closed();
  await vi.waitFor(() => expect(eventOf('call')!.title).toBe('Another call'));
  expect(Temporal.Instant.from(eventOf('call')!.start).equals(before.start)).toBe(true);

  // Whole days, in place of the times.
  await userEvent.dblClick(find('[data-id="lunch"]'));
  await openDialog();
  field('all-day').shadowRoot!.querySelector('input')!.click();
  await click('Save');
  await closed();
  await vi.waitFor(() => expect(eventOf('lunch')!.start).toMatch(/^\d{4}-\d{2}-\d{2}$/));
  expect(eventOf('lunch')!.end).toBe(eventOf('lunch')!.start);

  await userEvent.dblClick(find('[data-id="planning"]'));
  await openDialog();
  await click('Delete');
  await closed();
  await vi.waitFor(() => expect(eventOf('planning')).toBeUndefined());

  await userEvent.dblClick(find('.toolbar .title'));
  expect(dialogHost()).toBeNull();
});

it('uses the features an app adds in the event calendar\'s playground, each with its control', async () => {
  const playground = await mount('event-calendar');
  const calendar = playground.querySelector<EventCalendarElement>('ui-event-calendar')!;
  const flags = playground.querySelector<CheckboxGroupElement>('ui-checkbox-group')!;
  const find = (selector: string) => calendar.shadowRoot!.querySelector<HTMLElement>(selector);
  const eventOf = (id: string) => calendar.events.find((event) => event.id === id)!;

  const toggle = (name: string) => {
    flags.values = flags.values.includes(name) ? flags.values.filter((each) => each !== name) : [...flags.values, name];
    flags.dispatchEvent(new Event('change'));
  };

  // The server's events: the app's own details say so, and offer no change.
  await vi.waitFor(() => expect(find('[data-id^="standup-"]')).not.toBeNull());
  await userEvent.click(find('[data-id^="standup-"]')!);
  expect(calendar.querySelector('[slot="details"]')!.textContent).toContain('Server');
  expect(calendar.querySelector<ButtonElement>('[data-part="delete"]')!.disabled).toBe(true);
  await userEvent.keyboard('{Escape}');

  // The built-in details.
  toggle('own-details');
  expect(calendar.querySelector('[slot="details"]')).toBeNull();

  // A new event by the toolbar's button.
  calendar.querySelector<HTMLElement>('[data-part="new"]')!.click();
  await openDialog();
  await click('Save');
  await closed();
  await vi.waitFor(() => expect(eventOf('new-1').title).toBe('New event 1'));

  // A move to the weekend is canceled, unless it is allowed.
  const previous = eventOf('retro');
  const event = { ...previous, start: previous.start.replace(/^[\d-]+/, '2026-12-26') };

  const change = () =>
    calendar.dispatchEvent(new CustomEvent('change', { detail: { event, previous }, cancelable: true }));

  expect(change()).toBe(false);
  toggle('weekend-free');
  expect(change()).toBe(true);

  // A click opens the dialog in place of the details.
  toggle('click-edits');
  await userEvent.click(find('[data-id="lunch"]')!);
  await openDialog();
  expect(calendar.selected).toBe('');
  await click('Cancel');
  await closed();
});
