import type { ReactNode } from 'react';
import { useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';

import { constant } from '../../main/components/shared/utils.js';
import type { ComboFieldElement, TextFieldElement } from '../../main/index.js';
import type { FieldBinding, UiTheme } from '../../main/react/index.js';
import {
  AppRoot,
  AutocompleteField,
  Button,
  Checkbox,
  CheckboxGroup,
  ComboField,
  ContextMenu,
  DateField,
  EmailField,
  FormLayout,
  FormSection,
  MenuButton,
  NumberField,
  PasswordField,
  RadioGroup,
  SelectField,
  Switch,
  Tab,
  TabPanel,
  Tabs,
  TextareaField,
  TextField,
} from '../../main/react/index.js';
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
} from '../choices.js';
import type { DemoNote, DemoTabId } from '../content.js';
import { noteHtml } from '../content.js';
import { selectNameOnFocus } from '../file-name.js';
import { demoI18nAdapter } from '../i18n.js';
import type { DemoView } from '../menus.js';
import { actionItems, exportItems, viewItems } from '../menus.js';

export type { ReactDemo };
export { mountReactDemo };

// The values of the field that shows them as text.
const SPOKEN = constant(['de', 'en', 'fr']);

// How the search matches: the options of the select in the text field's slot `start`.
const MATCHES = constant(['Contains', 'Starts with', 'Ends with'].map((label) => ({ value: label, label })));

const VARIANTS = ['secondary', 'primary', 'danger', 'subtle', 'link'] as const;

const SIZES = ['small', 'medium', 'large'] as const;

// The content of each field page (the pages and the notes: `content.ts`, the same as on the Vanilla side).
const TAB_CONTENT: Record<DemoTabId, () => ReactNode> = {
  'inputs': () => <InputsDemo />,
  'choices': () => <ChoicesDemo />,
  'date-field': () => <DateFieldDemo />,
  'checkbox': () => <CheckboxDemo />,
  'switch': () => <SwitchDemo />,
  'checkbox-group': () => <CheckboxGroupDemo />,
  'radio-group': () => <RadioGroupDemo />,
  'form-layout': () => <FormLayoutDemo />,
  'buttons': () => <ButtonsDemo />,
  'tabs': () => <TabsDemo />,
};

type NoteProps = {
  note: DemoNote;
};

// A note of `content.ts`: constant HTML of the demo.
function Note({ note }: NoteProps) {
  return <p className="ui-note" dangerouslySetInnerHTML={{ __html: noteHtml(note, 'react') }} />;
}

type HeadingProps = {
  title: string;
  note: DemoNote;
};

// A kind of field inside a tab's form: its heading and its note.
function Heading({ title, note }: HeadingProps) {
  return (
    <>
      <h3 className="ui-demo__heading">{title}</h3>
      <Note note={note} />
    </>
  );
}

type DemoFormProps = {
  note: DemoNote;
  children: ReactNode;
};

// A tab's form: its note, its fields, Submit and Reset, and the submitted data.
function DemoForm({ note, children }: DemoFormProps) {
  const [submitted, setSubmitted] = useState('');

  return (
    <div className="ui-stack">
      <Note note={note} />
      <form
        className="ui-demo__form"
        onSubmit={(event) => {
          event.preventDefault();
          setSubmitted(JSON.stringify(formEntries(new FormData(event.currentTarget))));
        }}
        onReset={() => setSubmitted('')}
      >
        {children}
        <div className="ui-toolbar">
          <Button variant="primary">Submit</Button>
          <Button type="reset">Reset</Button>
        </div>
      </form>
      <output className="ui-result ui-demo__result">{submitted}</output>
    </div>
  );
}

function InputsDemo() {
  const username = useDemoBinding('username');
  const [match, setMatch] = useState('Contains');

  return (
    <DemoForm note="inputs">
      <FormLayout labels="aside">
        <Heading title="Text field" note="textField" />
        <TextField name="name" label="Name" placeholder="Jane Doe" required minLength={2} />
        <TextField name="city" label="City" description="Where the invoices go" defaultValue="Berlin" maxLength={30} />
        <TextField name="customer" label="Customer number" defaultValue="C-1042" readOnly />
        <TextField label="Username" bind={username} />
        <TextField
          name="file"
          label="File name"
          description="On focus, the name without its extension is selected"
          defaultValue="minutes.pdf"
          ref={(field) => (field === null ? undefined : selectNameOnFocus(field))}
        />
        <TextField
          name="search"
          label="Search"
          placeholder="Part of a name"
          defaultValue="Smith"
          clearable
          start={
            <SelectField
              className="ui-demo__match"
              variant="subtle"
              label="Match"
              options={MATCHES}
              value={match}
              onChange={([value]) => setMatch(value ?? 'Contains')}
              required
            />
          }
        />
        <fieldset className="ui-demo__fieldset" disabled>
          <legend>A disabled fieldset</legend>
          <TextField name="note" label="Note" defaultValue="Not submitted" />
        </fieldset>
        <Heading title="Textarea" note="textarea" />
        <TextareaField
          name="message"
          label="Message"
          description="Grows up to 6 lines"
          rows={3}
          maxRows={6}
          required
          minLength={10}
        />
        <TextareaField name="remarks" label="Remarks" defaultValue="Grows without a limit." />
        <Heading title="Email" note="email" />
        <EmailField name="email" label="Email" placeholder="jane@example.com" required />
        <EmailField name="cc" label="Copy to" description="Optional" />
        <Heading title="Password" note="password" />
        <PasswordField name="password" label="Password" required minLength={8} autoComplete="new-password" />
        <PasswordField name="old" label="Current password" defaultValue="secret" disabled />
        <Heading title="Number field" note="number" />
        <NumberField
          name="amount"
          label="Amount"
          description="From 0 to 10,000, steps of 0.5"
          min={0}
          max={10000}
          step={0.5}
          required
        />
        <NumberField name="temperature" label="Temperature" defaultValue={-3.5} />
        <NumberField name="population" label="Population" defaultValue={83200000} readOnly />
      </FormLayout>
    </DemoForm>
  );
}

// A made-up form engine's field: its value, required, and its error once the field was left ("admin" is taken).
function useDemoBinding(name: string): FieldBinding<string> {
  const [value, setValue] = useState('');
  const [left, setLeft] = useState(false);

  return {
    value,
    onChange: setValue,
    onBlur: () => setLeft(true),
    name,
    required: true,
    error: left && value === 'admin' ? USERNAME_TAKEN : '',
  };
}

function ChoicesDemo() {
  return (
    <DemoForm note="choices">
      <FormLayout labels="aside">
        <Heading title="Select" note="select" />
        <SelectField name="language" label="Language" placeholder="Pick one" options={LANGUAGES} required />
        <SelectField name="languages" label="Other languages" options={LANGUAGES} multiple />
        <SelectField
          name="spoken"
          label="Spoken"
          description="As text (maxChips 0)"
          options={LANGUAGES}
          values={SPOKEN}
          multiple
          maxChips={0}
        />
        <SelectField
          name="pageSize"
          label="Page size"
          variant="subtle"
          options={PAGE_SIZES}
          value="25"
          required
        />
        <Heading title="Combo" note="combo" />
        <ComboField name="country" label="Country" placeholder="Type to search" options={COUNTRIES} />
        <ComboField name="skills" label="Skills" description="As many as fit" options={SKILLS} multiple />
        <ComboField
          name="strengths"
          label="Strengths"
          description="At most two chips, then +N"
          options={SKILLS}
          multiple
          maxChips={2}
        />
        <Heading title="Autocomplete" note="autocomplete" />
        <AutocompleteField name="mentor" label="Mentor" placeholder="Type a name" load={loadPeople} />
        <AutocompleteField name="team" label="Team" load={loadPeople} selectedOptions={START_TEAM} multiple />
      </FormLayout>
    </DemoForm>
  );
}

function DateFieldDemo() {
  return (
    <DemoForm note="date">
      <FormLayout labels="aside">
        <DateField name="start" label="Start" placeholder="Pick a day" required />
        <DateField name="period" label="Period" selectionMode="dateTimeRange" minDate="2026-01-01" maxSheetCount={2} />
        <DateField name="days" label="Days off" selectionMode="dates" />
        <DateField name="week" label="Week" selectionMode="week" />
        <DateField name="quarter" label="Quarter" selectionMode="quarter" />
        <DateField name="meeting" label="Meeting" selectionMode="dateTime" />
        <DateField name="time" label="Time" selectionMode="time" />
        <DateField name="hours" label="Office hours" selectionMode="timeRange" />
      </FormLayout>
    </DemoForm>
  );
}

function CheckboxDemo() {
  return (
    <DemoForm note="checkbox">
      <Checkbox name="terms" label="I accept the terms" required />
      <Checkbox name="newsletter" label="Newsletter" description="Once a month, no more" defaultChecked />
      <Checkbox name="locked" label="Not available" disabled />
    </DemoForm>
  );
}

type SettingsTabsProps = {
  orientation?: 'horizontal' | 'vertical';
  tabAlign?: 'start' | 'end';
  value?: string;
  onChange: (value: string) => void;
};

// The same tabs three times, as on the Vanilla side.
function SettingsTabs({ orientation, tabAlign, value, onChange }: SettingsTabsProps) {
  return (
    <Tabs label="Settings" orientation={orientation} tabAlign={tabAlign} value={value} onChange={onChange}>
      <Tab value="account">Account</Tab>
      <Tab value="security">Security</Tab>
      <Tab value="billing" disabled>Billing</Tab>
      <Tab value="team">Team</Tab>
      <TabPanel value="account">
        <TextField label="Display name" defaultValue="Ada" />
      </TabPanel>
      <TabPanel value="security">
        <p>Two-factor authentication is on.</p>
      </TabPanel>
      <TabPanel value="billing">
        <p>Invoices.</p>
      </TabPanel>
      <TabPanel value="team">
        <p>Five members.</p>
      </TabPanel>
    </Tabs>
  );
}

function FormLayoutDemo() {
  // The address section's action fills its fields like a pick of the user's would.
  const country = useRef<ComboFieldElement>(null);
  const city = useRef<TextFieldElement>(null);

  return (
    <DemoForm note="formLayout">
      <FormLayout labels="aside">
        <FormSection heading="Person">
          <TextField name="full-name" label="Full name" description="As on the passport" required />
          <EmailField name="contact" label="Email" />
          <DateField name="birthday" label="Date of birth" />
        </FormSection>
        <FormSection
          heading="Address"
          actions={
            <Button
              type="button"
              variant="subtle"
              size="small"
              onClick={() => {
                country.current!.value = 'germany';
                city.current!.value = 'Berlin';
              }}
            >
              Use the office
            </Button>
          }
        >
          <ComboField ref={country} name="home-country" label="Country" options={COUNTRIES} />
          <TextField ref={city} name="home-city" label="City" />
        </FormSection>
        <fieldset className="ui-demo__fieldset" disabled>
          <FormSection heading="Account (a disabled fieldset)">
            <TextField name="account" label="Account" defaultValue="jane.doe" />
          </FormSection>
        </fieldset>
        <FormSection heading="More">
          <TextareaField name="bio" label="About you" />
          <Checkbox name="updates" label="Send me updates" />
        </FormSection>
      </FormLayout>
    </DemoForm>
  );
}

function TabsDemo() {
  const [chosen, setChosen] = useState<string | undefined>();
  const [end, setEnd] = useState('team');
  const [vertical, setVertical] = useState('security');

  return (
    <div className="ui-stack">
      <Note note="tabs" />
      <SettingsTabs onChange={setChosen} />
      <SettingsTabs
        tabAlign="end"
        value={end}
        onChange={(value) => {
          setEnd(value);
          setChosen(value);
        }}
      />
      <SettingsTabs
        orientation="vertical"
        value={vertical}
        onChange={(value) => {
          setVertical(value);
          setChosen(value);
        }}
      />
      <output className="ui-result">{chosen === undefined ? 'Nothing chosen yet' : `Chosen: ${chosen}`}</output>
    </div>
  );
}

function SwitchDemo() {
  return (
    <DemoForm note="switch">
      <Switch name="notifications" label="Notifications" description="By email" defaultChecked />
      <Switch name="consent" label="I agree to be contacted" required />
      <Switch name="beta" label="Beta features" disabled />
    </DemoForm>
  );
}

function CheckboxGroupDemo() {
  return (
    <DemoForm note="checkboxGroup">
      <CheckboxGroup name="toppings" label="Toppings" description="As many as you like" options={TOPPINGS} required />
    </DemoForm>
  );
}

function RadioGroupDemo() {
  const [delivery, setDelivery] = useState('standard');
  const [paid, setPaid] = useState('all');

  return (
    <DemoForm note="radioGroup">
      <RadioGroup name="size" label="Size" options={PIZZA_SIZES} orientation="horizontal" required />
      <RadioGroup name="delivery" label="Delivery" options={DELIVERIES} value={delivery} onChange={setDelivery} />
      <RadioGroup name="paid" label="Paid" options={ANSWERS} appearance="segmented" value={paid} onChange={setPaid} />
    </DemoForm>
  );
}

function ButtonsDemo() {
  const [chosen, setChosen] = useState('Nothing chosen yet');
  const [view, setView] = useState<DemoView>({ grid: true, details: false, sort: 'name' });

  const choose = (text: string) => setChosen(`Chosen: ${text}`);

  const changeView = (next: DemoView) => {
    setView(next);
    choose(`View: ${JSON.stringify(next)}`);
  };

  return (
    <div className="ui-stack">
      <Note note="buttons" />
      <div className="ui-stack">
        {SIZES.map((size) => (
          <div key={size} className="ui-toolbar">
            {VARIANTS.map((variant) => (
              <Button key={variant} type="button" variant={variant} size={size}>{variant}</Button>
            ))}
          </div>
        ))}
        <div className="ui-toolbar">
          {VARIANTS.map((variant) => <Button key={variant} type="button" variant={variant} disabled>{variant}</Button>)}
        </div>
      </div>
      <Note note="menuButtons" />
      <div className="ui-toolbar">
        <MenuButton variant="primary" items={actionItems(choose)}>Actions</MenuButton>
        <MenuButton items={viewItems(view, changeView)}>View</MenuButton>
        <MenuButton items={exportItems(choose)} placement="bottom-end">Export</MenuButton>
        <MenuButton disabled>Disabled</MenuButton>
      </div>
      <Note note="contextMenu" />
      <ContextMenu items={actionItems(choose)}>
        <div className="ui-demo__area" tabIndex={0}>
          Right click here, or focus it and press the context menu key or Shift+F10.
        </div>
      </ContextMenu>
      <output className="ui-result">{chosen}</output>
    </div>
  );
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

// A field page's React side, in a root of its own.
type ReactDemo = {
  /** The root's theme (the page's theme switch); `undefined`: the default. */
  setTheme: (theme: UiTheme | undefined) => void;
  unmount: () => void;
};

// A field page's React side inside an `AppRoot` with the demo's adapter and the page's theme: a React `AppRoot` does
// not take the theme of a provider element around its root.
function mountReactDemo(container: HTMLElement, tab: DemoTabId, theme: UiTheme | undefined): ReactDemo {
  const root = createRoot(container);

  const render = (look: UiTheme | undefined) => {
    root.render(<AppRoot i18n={demoI18nAdapter} theme={look}>{TAB_CONTENT[tab]()}</AppRoot>);
  };

  render(theme);

  return { setTheme: render, unmount: () => root.unmount() };
}
