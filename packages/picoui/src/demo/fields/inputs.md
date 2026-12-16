# Inputs

The fields for typed values: text, several lines of text, email, password and number. Each one has its label, its
description and its messages, and is a field of the `<form>` around it.

## Text field

The `label` is above the field, the `description` below the label, the `placeholder` in the empty field.

```html example
<form class="app-form">
  <ui-text-field name="name" label="Name" placeholder="Jane Doe"></ui-text-field>
  <ui-text-field name="city" label="City" description="Where the invoices go" value="Berlin"></ui-text-field>
</form>
```

```tsx example
import { TextField } from '@local/picoui/react';

<form className="app-form">
  <TextField name="name" label="Name" placeholder="Jane Doe" />
  <TextField name="city" label="City" description="Where the invoices go" defaultValue="Berlin" />
</form>;
```

## Value

`input` fires with every change of the `value`, `change` when the user is done. React has one `onChange` with the value,
called as the user types.

```html example
<ui-text-field label="Name" style="max-width: 24rem"></ui-text-field>
<p>Hello <output></output></p>
```

```ts example
import '@local/picoui/text-field';

const field = document.querySelector('ui-text-field')!;
const output = document.querySelector('output')!;

field.addEventListener('input', () => {
  output.value = field.value;
});
```

```tsx example
import { useState } from 'react';

import { TextField } from '@local/picoui/react';

function Example() {
  const [name, setName] = useState('');

  return (
    <>
      <TextField label="Name" value={name} onChange={setName} style={{ maxWidth: '24rem' }} />
      <p>
        Hello <output>{name}</output>
      </p>
    </>
  );
}
```

## Validation

`required`, `minlength` and `maxlength` work as for an input. Submitting the form shows what is missing, each message
below its field, and focuses the first of them.

```html example
<form class="app-form">
  <ui-text-field name="name" label="Name" required minlength="2"></ui-text-field>
  <ui-text-field name="code" label="Short name" description="Up to 5 characters" maxlength="5"></ui-text-field>
  <div>
    <ui-button variant="primary">Submit</ui-button>
    <ui-button type="reset">Reset</ui-button>
  </div>
</form>
<p>Submitted: <output>nothing yet</output></p>
```

```ts example
import '@local/picoui/button';
import '@local/picoui/text-field';

const form = document.querySelector('form')!;
const output = document.querySelector('output')!;

form.addEventListener('submit', (event) => {
  event.preventDefault();
  output.value = JSON.stringify(Object.fromEntries(new FormData(form)));
});
```

```tsx example
import type { FormEvent } from 'react';
import { useState } from 'react';

import { Button, TextField } from '@local/picoui/react';

function Example() {
  const [submitted, setSubmitted] = useState('nothing yet');

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitted(JSON.stringify(Object.fromEntries(new FormData(event.currentTarget))));
  };

  return (
    <>
      <form className="app-form" onSubmit={submit}>
        <TextField name="name" label="Name" required minLength={2} />
        <TextField name="code" label="Short name" description="Up to 5 characters" maxLength={5} />
        <div>
          <Button variant="primary">Submit</Button> <Button type="reset">Reset</Button>
        </div>
      </form>
      <p>
        Submitted: <output>{submitted}</output>
      </p>
    </>
  );
}
```

## Errors of the app

The `error` is a message of the app, e.g. its server's. It shows at once and keeps the form from being submitted until
it is empty. In React, `bind` connects a field to the form engine of the app in one prop.

```html example
<ui-text-field label="User name" description="“admin” is taken" style="max-width: 24rem"></ui-text-field>
```

```ts example
import '@local/picoui/text-field';

const field = document.querySelector('ui-text-field')!;

field.addEventListener('input', () => {
  field.error = field.value === 'admin' ? 'This user name is taken.' : '';
});
```

```tsx example
import { useState } from 'react';

import type { FieldBinding } from '@local/picoui/react';
import { TextField } from '@local/picoui/react';

// What a form engine gives for a field.
function useUserName(): FieldBinding<string> {
  const [value, setValue] = useState('');

  return {
    name: 'username',
    value,
    onChange: setValue,
    error: value === 'admin' ? 'This user name is taken.' : '',
  };
}

function Example() {
  const userName = useUserName();

  return (
    <TextField
      label="User name"
      description="“admin” is taken"
      bind={userName}
      style={{ maxWidth: '24rem' }}
    />
  );
}
```

## Read-only and disabled

A `readonly` value is submitted, a `disabled` one is not. A disabled `<fieldset>` disables the fields inside it.

```html example
<form class="app-form">
  <ui-text-field name="customer" label="Customer number" value="C-1042" readonly></ui-text-field>
  <ui-text-field name="region" label="Region" value="North" disabled></ui-text-field>
  <fieldset disabled>
    <legend>Later</legend>
    <ui-text-field name="note" label="Note" value="Not yet"></ui-text-field>
  </fieldset>
</form>
```

```tsx example
import { TextField } from '@local/picoui/react';

<form className="app-form">
  <TextField name="customer" label="Customer number" defaultValue="C-1042" readOnly />
  <TextField name="region" label="Region" defaultValue="North" disabled />
  <fieldset disabled>
    <legend>Later</legend>
    <TextField name="note" label="Note" defaultValue="Not yet" />
  </fieldset>
</form>;
```

## Clear button and start

With `clearable`, the field has a button that empties it. The slot `start` is inside the frame, before the text: here a
quiet select for how the search matches.

```html example
<ui-text-field label="Search" value="Smith" clearable style="max-width: 24rem">
  <ui-select-field slot="start" variant="subtle" aria-label="Match" value="contains" required>
    <ui-option value="contains">Contains</ui-option>
    <ui-option value="starts">Starts with</ui-option>
  </ui-select-field>
</ui-text-field>
```

```tsx example
import { useState } from 'react';

import { SelectField, TextField } from '@local/picoui/react';

const matches = [{ value: 'contains', label: 'Contains' }, { value: 'starts', label: 'Starts with' }];

function Example() {
  const [match, setMatch] = useState('contains');

  return (
    <TextField
      label="Search"
      defaultValue="Smith"
      clearable
      style={{ maxWidth: '24rem' }}
      start={
        <SelectField
          variant="subtle"
          options={matches}
          value={match}
          onChange={([value]) => setMatch(value ?? 'contains')}
          required
        />
      }
    />
  );
}
```

## Textarea

It grows with its text: from `rows` lines to `max-rows`, then it scrolls. Without `max-rows`, it has no limit.

```html example
<form class="app-form">
  <ui-textarea-field name="message" label="Message" rows="3" max-rows="6"></ui-textarea-field>
</form>
```

```tsx example
import { TextareaField } from '@local/picoui/react';

<form className="app-form">
  <TextareaField name="message" label="Message" rows={3} maxRows={6} />
</form>;
```

## Email

An address that is none has its message. Spaces at the ends are dropped.

```html example
<form class="app-form">
  <ui-email-field name="email" label="Email" placeholder="jane@example.com" required></ui-email-field>
</form>
```

```tsx example
import { EmailField } from '@local/picoui/react';

<form className="app-form">
  <EmailField name="email" label="Email" placeholder="jane@example.com" required />
</form>;
```

## Password

The eye shows the password. As for every field, the browser suggests nothing unless `autocomplete` says what it is.

```html example
<form class="app-form">
  <ui-password-field
    name="password"
    label="New password"
    description="At least 8 characters"
    autocomplete="new-password"
    minlength="8"
    required
  ></ui-password-field>
</form>
```

```tsx example
import { PasswordField } from '@local/picoui/react';

<form className="app-form">
  <PasswordField
    name="password"
    label="New password"
    description="At least 8 characters"
    autoComplete="new-password"
    minLength={8}
    required
  />
</form>;
```

## Number

The number is shown in the language of the app root, the form gets a plain one, and `value` is a number or `null`. With a
`step`, the field has − and +.

```html example
<form class="app-form">
  <ui-number-field name="amount" label="Amount" description="From 0 to 10,000" min="0" max="10000" step="0.5" value="1250"></ui-number-field>
  <ui-number-field name="temperature" label="Temperature" value="-3.5"></ui-number-field>
</form>
<p>Amount: <output>1250</output></p>
```

```ts example
import type { NumberFieldElement } from '@local/picoui';
import '@local/picoui/number-field';

const amount = document.querySelector<NumberFieldElement>('[name="amount"]')!;
const output = document.querySelector('output')!;

amount.addEventListener('input', () => {
  output.value = String(amount.value ?? 'none');
});
```

```tsx example
import { useState } from 'react';

import { NumberField } from '@local/picoui/react';

function Example() {
  const [amount, setAmount] = useState<number | null>(1250);

  return (
    <>
      <form className="app-form">
        <NumberField
          name="amount"
          label="Amount"
          description="From 0 to 10,000"
          min={0}
          max={10000}
          step={0.5}
          value={amount}
          onChange={setAmount}
        />
        <NumberField name="temperature" label="Temperature" defaultValue={-3.5} />
      </form>
      <p>
        Amount: <output>{amount ?? 'none'}</output>
      </p>
    </>
  );
}
```

## Selecting the text

A field has the methods of an input for its selection. Here the focus selects the name of a file without its extension,
so typing keeps it.

```html example
<ui-text-field label="File name" value="minutes.pdf" style="max-width: 24rem"></ui-text-field>
```

```ts example
import '@local/picoui/text-field';

const field = document.querySelector('ui-text-field')!;

field.addEventListener('focus', () => {
  field.setSelectionRange(0, field.value.lastIndexOf('.'));
});
```

```tsx example
import type { TextFieldElement } from '@local/picoui';
import { TextField } from '@local/picoui/react';

// A ref callback: it returns what ends it.
function selectNameOnFocus(field: TextFieldElement | null) {
  const select = () => field?.setSelectionRange(0, field.value.lastIndexOf('.'));

  field?.addEventListener('focus', select);

  return () => field?.removeEventListener('focus', select);
}

function Example() {
  return (
    <TextField
      ref={selectNameOnFocus}
      label="File name"
      defaultValue="minutes.pdf"
      style={{ maxWidth: '24rem' }}
    />
  );
}
```
