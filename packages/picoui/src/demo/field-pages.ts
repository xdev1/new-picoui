import { constant } from '../main/components/shared/utils.js';
import type {
  AutocompleteFieldElement,
  CheckboxGroupElement,
  ComboFieldElement,
  ContextMenuElement,
  MenuButtonElement,
  RadioGroupElement,
  SelectFieldElement,
  TextFieldElement,
} from '../main/index.js';
import { TabsElement } from '../main/index.js';
import {
  ANSWERS,
  COUNTRIES,
  DELIVERIES,
  LANGUAGES,
  loadPeople,
  PAGE_SIZES,
  PIZZA_SIZES,
  SKILLS,
  START_TEAM,
  TOPPINGS,
  USERNAME_TAKEN,
} from './choices.js';
import type { DemoNote, DemoTabId } from './content.js';
import { noteHtml } from './content.js';
import { selectNameOnFocus } from './file-name.js';
import type { DemoView } from './menus.js';
import { actionItems, exportItems, viewItems } from './menus.js';

export { fieldPageHtml, setupFieldPage };

// The Vanilla side of the field pages: the markup of each page (the elements of `@local/picoui/all`), and what a
// script gives it (the options, the menus' items, the forms' results).

const BUTTON_TAG = 'ui-button';

const VARIANTS = constant(['secondary', 'primary', 'danger', 'subtle', 'link']);

const SIZES = constant(['small', 'medium', 'large']);

// Every variant in every size, and disabled.
const BUTTONS =
  SIZES.map((size) =>
    `<div class="ui-toolbar">${
      VARIANTS.map((variant) =>
        `<${BUTTON_TAG} type="button" variant="${variant}" size="${size}">${variant}</${BUTTON_TAG}>`
      )
        .join('')
    }</div>`
  ).join('') + `<div class="ui-toolbar">${
    VARIANTS.map((variant) => `<${BUTTON_TAG} type="button" variant="${variant}" disabled>${variant}</${BUTTON_TAG}>`)
      .join('')
  }</div>`;

// The same tabs three times: a row, a row at the end, a column.
const TABS = `
  <ui-tab value="account">Account</ui-tab>
  <ui-tab value="security">Security</ui-tab>
  <ui-tab value="billing" disabled>Billing</ui-tab>
  <ui-tab value="team">Team</ui-tab>
  <ui-tab-panel value="account"><ui-text-field label="Display name" value="Ada"></ui-text-field></ui-tab-panel>
  <ui-tab-panel value="security"><p>Two-factor authentication is on.</p></ui-tab-panel>
  <ui-tab-panel value="billing"><p>Invoices.</p></ui-tab-panel>
  <ui-tab-panel value="team"><p>Five members.</p></ui-tab-panel>
`;

// A page of a component: a note, then its fields in a form of their own, with Submit, Reset and the submitted data.
function form(note: DemoNote, fields: string): string {
  return `
    <p class="ui-note">${noteHtml(note, 'vanilla')}</p>
    <form class="ui-demo__form">
      ${fields}
      <div class="ui-toolbar">
        <${BUTTON_TAG} variant="primary">Submit</${BUTTON_TAG}>
        <${BUTTON_TAG} type="reset">Reset</${BUTTON_TAG}>
      </div>
    </form>
    <output class="ui-result ui-demo__result"></output>
  `;
}

// A kind of field inside a page's form: its heading and its note.
function heading(title: string, note: DemoNote): string {
  return `<h3 class="ui-demo__heading">${title}</h3><p class="ui-note">${noteHtml(note, 'vanilla')}</p>`;
}

const FIELD_PAGES: Readonly<Record<DemoTabId, string>> = constant({
  'inputs': form(
    'inputs',
    `
      <ui-form-layout labels="aside">
        ${heading('Text field', 'textField')}
        <ui-text-field name="name" label="Name" placeholder="Jane Doe" required minlength="2"></ui-text-field>
        <ui-text-field name="city" label="City" description="Where the invoices go" value="Berlin" maxlength="30"></ui-text-field>
        <ui-text-field name="customer" label="Customer number" value="C-1042" readonly></ui-text-field>
        <ui-text-field name="username" label="Username" required data-username></ui-text-field>
        <ui-text-field name="file" label="File name" description="On focus, the name without its extension is selected" value="minutes.pdf" data-file-name></ui-text-field>
        <ui-text-field name="search" label="Search" placeholder="Part of a name" value="Smith" clearable>
          <ui-select-field slot="start" class="ui-demo__match" variant="subtle" label="Match" value="Contains" required>
            <ui-option>Contains</ui-option><ui-option>Starts with</ui-option><ui-option>Ends with</ui-option>
          </ui-select-field>
        </ui-text-field>
        <fieldset class="ui-demo__fieldset" disabled>
          <legend>A disabled fieldset</legend>
          <ui-text-field name="note" label="Note" value="Not submitted"></ui-text-field>
        </fieldset>
        ${heading('Textarea', 'textarea')}
        <ui-textarea-field name="message" label="Message" description="Grows up to 6 lines" rows="3" max-rows="6" required minlength="10"></ui-textarea-field>
        <ui-textarea-field name="remarks" label="Remarks" value="Grows without a limit."></ui-textarea-field>
        ${heading('Email', 'email')}
        <ui-email-field name="email" label="Email" placeholder="jane@example.com" required></ui-email-field>
        <ui-email-field name="cc" label="Copy to" description="Optional"></ui-email-field>
        ${heading('Password', 'password')}
        <ui-password-field name="password" label="Password" required minlength="8" autocomplete="new-password"></ui-password-field>
        <ui-password-field name="old" label="Current password" value="secret" disabled></ui-password-field>
        ${heading('Number field', 'number')}
        <ui-number-field name="amount" label="Amount" description="From 0 to 10,000, steps of 0.5" min="0" max="10000" step="0.5" required></ui-number-field>
        <ui-number-field name="temperature" label="Temperature" value="-3.5"></ui-number-field>
        <ui-number-field name="population" label="Population" value="83200000" readonly></ui-number-field>
      </ui-form-layout>
    `,
  ),
  'choices': form(
    'choices',
    `
      <ui-form-layout labels="aside">
        ${heading('Select', 'select')}
        <ui-select-field name="language" label="Language" placeholder="Pick one" required></ui-select-field>
        <ui-select-field name="languages" label="Other languages" multiple></ui-select-field>
        <ui-select-field name="spoken" label="Spoken" description="As text (maxChips 0)" multiple max-chips="0"></ui-select-field>
        <ui-select-field name="pageSize" label="Page size" variant="subtle" required></ui-select-field>
        ${heading('Combo', 'combo')}
        <ui-combo-field name="country" label="Country" placeholder="Type to search"></ui-combo-field>
        <ui-combo-field name="skills" label="Skills" description="As many as fit" multiple></ui-combo-field>
        <ui-combo-field name="strengths" label="Strengths" description="At most two chips, then +N" multiple max-chips="2"></ui-combo-field>
        ${heading('Autocomplete', 'autocomplete')}
        <ui-autocomplete-field name="mentor" label="Mentor" placeholder="Type a name"></ui-autocomplete-field>
        <ui-autocomplete-field name="team" label="Team" multiple></ui-autocomplete-field>
      </ui-form-layout>
    `,
  ),
  'date-field': form(
    'date',
    `
      <ui-form-layout labels="aside">
        <ui-date-field name="start" label="Start" placeholder="Pick a day" required></ui-date-field>
        <ui-date-field name="period" label="Period" selection-mode="dateTimeRange" min-date="2026-01-01" max-sheet-count="2"></ui-date-field>
        <ui-date-field name="days" label="Days off" selection-mode="dates"></ui-date-field>
        <ui-date-field name="week" label="Week" selection-mode="week"></ui-date-field>
        <ui-date-field name="quarter" label="Quarter" selection-mode="quarter"></ui-date-field>
        <ui-date-field name="meeting" label="Meeting" selection-mode="dateTime"></ui-date-field>
        <ui-date-field name="time" label="Time" selection-mode="time"></ui-date-field>
        <ui-date-field name="hours" label="Office hours" selection-mode="timeRange"></ui-date-field>
      </ui-form-layout>
    `,
  ),
  'checkbox': form(
    'checkbox',
    `
      <ui-checkbox name="terms" label="I accept the terms" required></ui-checkbox>
      <ui-checkbox name="newsletter" label="Newsletter" description="Once a month, no more" checked></ui-checkbox>
      <ui-checkbox name="locked" label="Not available" disabled></ui-checkbox>
    `,
  ),
  'switch': form(
    'switch',
    `
      <ui-switch name="notifications" label="Notifications" description="By email" checked></ui-switch>
      <ui-switch name="consent" label="I agree to be contacted" required></ui-switch>
      <ui-switch name="beta" label="Beta features" disabled></ui-switch>
    `,
  ),
  'checkbox-group': form(
    'checkboxGroup',
    `
      <ui-checkbox-group name="toppings" label="Toppings" description="As many as you like" required></ui-checkbox-group>
    `,
  ),
  'radio-group': form(
    'radioGroup',
    `
      <ui-radio-group name="size" label="Size" orientation="horizontal" required></ui-radio-group>
      <ui-radio-group name="delivery" label="Delivery"></ui-radio-group>
      <ui-radio-group name="paid" label="Paid" appearance="segmented"></ui-radio-group>
    `,
  ),
  'buttons': `
    <p class="ui-note">${noteHtml('buttons', 'vanilla')}</p>
    <div class="ui-stack">${BUTTONS}</div>
    <p class="ui-note">${noteHtml('menuButtons', 'vanilla')}</p>
    <div class="ui-toolbar">
      <ui-menu-button variant="primary" data-menu="actions">Actions</ui-menu-button>
      <ui-menu-button data-menu="view">View</ui-menu-button>
      <ui-menu-button data-menu="export" placement="bottom-end">Export</ui-menu-button>
      <ui-menu-button disabled>Disabled</ui-menu-button>
    </div>
    <p class="ui-note">${noteHtml('contextMenu', 'vanilla')}</p>
    <ui-context-menu data-context-menu>
      <div class="ui-demo__area" tabindex="0">Right click here, or focus it and press the context menu key or Shift+F10.</div>
    </ui-context-menu>
    <output class="ui-result" data-menu-chosen>Nothing chosen yet</output>
  `,
  'tabs': `
    <p class="ui-note">${noteHtml('tabs', 'vanilla')}</p>
    <ui-tabs label="Settings">${TABS}</ui-tabs>
    <ui-tabs label="Settings" tab-align="end" value="team">${TABS}</ui-tabs>
    <ui-tabs label="Settings" orientation="vertical" value="security">${TABS}</ui-tabs>
    <output class="ui-result" data-tabs-chosen>Nothing chosen yet</output>
  `,
  'form-layout': form(
    'formLayout',
    `
      <ui-form-layout labels="aside">
        <ui-form-section heading="Person">
          <ui-text-field name="full-name" label="Full name" description="As on the passport" required></ui-text-field>
          <ui-email-field name="contact" label="Email"></ui-email-field>
          <ui-date-field name="birthday" label="Date of birth"></ui-date-field>
        </ui-form-section>
        <ui-form-section heading="Address">
          <ui-button slot="actions" type="button" variant="subtle" size="small" data-use-office>Use the office</ui-button>
          <ui-combo-field name="home-country" label="Country"></ui-combo-field>
          <ui-text-field name="home-city" label="City"></ui-text-field>
        </ui-form-section>
        <fieldset class="ui-demo__fieldset" disabled>
          <ui-form-section heading="Account (a disabled fieldset)">
            <ui-text-field name="account" label="Account" value="jane.doe"></ui-text-field>
          </ui-form-section>
        </fieldset>
        <ui-form-section heading="More">
          <ui-textarea-field name="bio" label="About you"></ui-textarea-field>
          <ui-checkbox name="updates" label="Send me updates"></ui-checkbox>
        </ui-form-section>
      </ui-form-layout>
    `,
  ),
});

// What a script gives a page's fields; a page without an entry needs nothing.
const setups: Partial<Record<DemoTabId, (page: HTMLElement) => void>> = {
  'inputs': setupInputs,
  'choices': setupChoices,
  'checkbox-group': (page) => {
    field<CheckboxGroupElement>(page, 'toppings').options = TOPPINGS;
  },
  'radio-group': setupRadioGroups,
  'buttons': setupMenus,
  'tabs': setupTabs,
  'form-layout': setupFormLayout,
};

// The markup of a field page's Vanilla side.
function fieldPageHtml(id: DemoTabId): string {
  return FIELD_PAGES[id];
}

// Sets up a field page's Vanilla side, once its markup is in `page`.
function setupFieldPage(id: DemoTabId, page: HTMLElement): void {
  setups[id]?.(page);

  // Each form shows its data in the output after it.
  for (const each of page.querySelectorAll('form')) {
    const result = each.nextElementSibling as HTMLOutputElement;

    each.addEventListener('submit', (event) => {
      event.preventDefault();
      result.value = JSON.stringify(formEntries(new FormData(each)));
    });

    each.addEventListener('reset', () => {
      result.value = '';
    });
  }
}

function field<E extends Element>(page: HTMLElement, name: string): E {
  return page.querySelector<E>(`[name="${name}"]`)!;
}

function setupInputs(page: HTMLElement): void {
  selectNameOnFocus(page.querySelector<TextFieldElement>('[data-file-name]')!);

  // An error of the app's form, like a form engine's: "admin" is taken, shown once the field was left.
  const username = page.querySelector<TextFieldElement>('[data-username]')!;
  let usernameLeft = false;

  const checkUsername = () => {
    username.error = usernameLeft && username.value === 'admin' ? USERNAME_TAKEN : '';
  };

  username.addEventListener('input', checkUsername);

  username.addEventListener('focusout', () => {
    usernameLeft = true;
    checkUsername();
  });
}

// The options are a property (JS), not markup.
function setupChoices(page: HTMLElement): void {
  field<SelectFieldElement>(page, 'language').options = LANGUAGES;
  field<SelectFieldElement>(page, 'languages').options = LANGUAGES;
  field<SelectFieldElement>(page, 'spoken').options = LANGUAGES;
  field<SelectFieldElement>(page, 'spoken').values = ['de', 'en', 'fr'];
  field<SelectFieldElement>(page, 'pageSize').options = PAGE_SIZES;
  field<SelectFieldElement>(page, 'pageSize').value = '25';
  field<ComboFieldElement>(page, 'country').options = COUNTRIES;
  field<ComboFieldElement>(page, 'skills').options = SKILLS;
  field<ComboFieldElement>(page, 'strengths').options = SKILLS;
  field<AutocompleteFieldElement>(page, 'mentor').load = loadPeople;

  const team = field<AutocompleteFieldElement>(page, 'team');

  team.load = loadPeople;
  team.selectedOptions = START_TEAM;
}

function setupRadioGroups(page: HTMLElement): void {
  field<RadioGroupElement>(page, 'size').options = PIZZA_SIZES;

  const paid = field<RadioGroupElement>(page, 'paid');

  paid.options = ANSWERS;
  paid.value = 'all';

  const delivery = field<RadioGroupElement>(page, 'delivery');

  delivery.options = DELIVERIES;
  delivery.value = 'standard';
}

// The menu buttons' items, and what was chosen.
function setupMenus(page: HTMLElement): void {
  const chosenOutput = page.querySelector<HTMLOutputElement>('[data-menu-chosen]')!;
  const menuButton = (menu: string) => page.querySelector<MenuButtonElement>(`[data-menu="${menu}"]`)!;
  const chosen = (text: string) => {
    chosenOutput.value = `Chosen: ${text}`;
  };

  const changeView = (view: DemoView) => {
    menuButton('view').items = viewItems(view, changeView);
    chosen(`View: ${JSON.stringify(view)}`);
  };

  menuButton('actions').items = actionItems(chosen);
  menuButton('view').items = viewItems({ grid: true, details: false, sort: 'name' }, changeView);
  menuButton('export').items = exportItems(chosen);
  page.querySelector<ContextMenuElement>('[data-context-menu]')!.items = actionItems(chosen);
}

// The last choice of the three tabs below them.
function setupTabs(page: HTMLElement): void {
  const tabsChosen = page.querySelector('[data-tabs-chosen]')!;

  page.addEventListener('change', (event) => {
    if (event.target instanceof TabsElement) {
      tabsChosen.textContent = `Chosen: ${event.target.value}`;
    }
  });
}

function setupFormLayout(page: HTMLElement): void {
  field<ComboFieldElement>(page, 'home-country').options = COUNTRIES;

  // The address section's action: fills its fields like a pick of the user's would.
  page.querySelector('[data-use-office]')!.addEventListener('click', () => {
    field<ComboFieldElement>(page, 'home-country').value = 'germany';
    field<TextFieldElement>(page, 'home-city').value = 'Berlin';
  });
}

// The form's data as an object, a name with several values as an array.
function formEntries(data: FormData): Record<string, unknown> {
  const result: Record<string, unknown> = {};

  for (const key of new Set(data.keys())) {
    const values = data.getAll(key);

    result[key] = values.length === 1 ? values[0] : values;
  }

  return result;
}
