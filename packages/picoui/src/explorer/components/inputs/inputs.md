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
import { TextField } from 'picoui/react';

<form className="app-form">
  <TextField name="name" label="Name" placeholder="Jane Doe" />
  <TextField name="city" label="City" description="Where the invoices go" defaultValue="Berlin" />
</form>;
```

```vue example
<script setup lang="ts">
import { ref } from 'vue';

import { TextField } from 'picoui/vue';

const city = ref('Berlin');
</script>

<template>
  <form class="app-form">
    <TextField name="name" label="Name" placeholder="Jane Doe" />
    <TextField v-model="city" name="city" label="City" description="Where the invoices go" />
  </form>
</template>
```

## Value

`input` fires with every change of the `value`, `change` when the user is done. React has one `onChange` with the value,
called as the user types, Vue a `v-model`, as every field has.

```html example
<ui-text-field label="Name" style="max-width: 24rem"></ui-text-field>
<p>Hello <output></output></p>
```

```ts example
import 'picoui/text-field';

const field = document.querySelector('ui-text-field')!;
const output = document.querySelector('output')!;

field.addEventListener('input', () => {
  output.value = field.value;
});
```

```tsx example
import { useState } from 'react';

import { TextField } from 'picoui/react';

function Example() {
  const [name, setName] = useState('');

  return (
    <>
      <TextField
        label="Name"
        value={name}
        onChange={setName}
        style={{ maxWidth: '24rem' }}
      />
      <p>
        Hello <output>{name}</output>
      </p>
    </>
  );
}
```

```vue example
<script setup lang="ts">
import { ref } from 'vue';

import { TextField } from 'picoui/vue';

const name = ref('');
</script>

<template>
  <TextField v-model="name" label="Name" style="max-width: 24rem" />
  <p>Hello <output>{{ name }}</output></p>
</template>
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
import 'picoui/button';
import 'picoui/text-field';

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

import { Button, TextField } from 'picoui/react';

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

```vue example
<script setup lang="ts">
import { ref } from 'vue';

import { Button, TextField } from 'picoui/vue';

const submitted = ref('nothing yet');

function submit(event: Event) {
  submitted.value = JSON.stringify(Object.fromEntries(new FormData(event.target as HTMLFormElement)));
}
</script>

<template>
  <form class="app-form" @submit.prevent="submit">
    <TextField name="name" label="Name" required :minlength="2" />
    <TextField name="code" label="Short name" description="Up to 5 characters" :maxlength="5" />
    <div class="app-buttons">
      <Button variant="primary">Submit</Button>
      <Button type="reset">Reset</Button>
    </div>
  </form>
  <p>Submitted: <output>{{ submitted }}</output></p>
</template>
```

## Errors of the app

The `error` is a message of the app, e.g. its server's. It shows at once and keeps the form from being submitted until
it is empty. In React, `bind` connects a field to the form engine of the app in one prop, in Vue `v-bind` does with an object of
its props.

```html example
<ui-text-field label="User name" description="“admin” is taken" style="max-width: 24rem"></ui-text-field>
```

```ts example
import 'picoui/text-field';

const field = document.querySelector('ui-text-field')!;

field.addEventListener('input', () => {
  field.error = field.value === 'admin' ? 'This user name is taken.' : '';
});
```

```tsx example
import { useState } from 'react';

import type { FieldBinding } from 'picoui/react';
import { TextField } from 'picoui/react';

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

```vue example
<script setup lang="ts">
import { computed, ref } from 'vue';

import { TextField } from 'picoui/vue';

const userName = ref('');
const error = computed(() => (userName.value === 'admin' ? 'This user name is taken.' : ''));
</script>

<template>
  <TextField
    v-model="userName"
    name="username"
    label="User name"
    description="“admin” is taken"
    :error="error"
    style="max-width: 24rem"
  />
</template>
```

## Schema validation

In React, `useFormValidation` checks a form against a schema of any library with Standard Schema and its JSON Schema
(Zod, ArkType, Valibot): each field gets its value, its rules (`required`, the limits) and its message through `bind`.
A message shows once the field was left after a change, or on submit; the first invalid field takes the focus. Only in
React for now.

```tsx example only
import { useState } from 'react';
import { z } from 'zod';

import { Button, NumberField, TextField, useFormValidation } from 'picoui/react';

const schema = z.object({
  name: z.string().min(2, 'At least 2 characters, please.').max(30),
  email: z.email('Please enter an email address.'),
  age: z.number().min(18, 'You must be 18 or older.').nullable(),
});

function Example() {
  const [submitted, setSubmitted] = useState('nothing yet');

  const [form, field] = useFormValidation(schema, {
    onSubmit: (values) => setSubmitted(JSON.stringify(values)),
  });

  return (
    <>
      <form className="app-form" {...form.props}>
        <TextField bind={field.name} label="Name" />
        <TextField bind={field.email} label="Email" />
        <NumberField bind={field.age} label="Age" description="Optional" />
        <div className="app-buttons">
          <Button variant="primary">Submit</Button>
          <Button type="button" onClick={form.reset}>Reset</Button>
        </div>
      </form>
      <p>
        Submitted: <output>{submitted}</output>
      </p>
    </>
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
import { TextField } from 'picoui/react';

<form className="app-form">
  <TextField name="customer" label="Customer number" defaultValue="C-1042" readOnly />
  <TextField name="region" label="Region" defaultValue="North" disabled />
  <fieldset disabled>
    <legend>Later</legend>
    <TextField name="note" label="Note" defaultValue="Not yet" />
  </fieldset>
</form>;
```

```vue example
<script setup lang="ts">
import { ref } from 'vue';

import { TextField } from 'picoui/vue';

const customer = ref('C-1042');
const region = ref('North');
const note = ref('Not yet');
</script>

<template>
  <form class="app-form">
    <TextField v-model="customer" name="customer" label="Customer number" readonly />
    <TextField v-model="region" name="region" label="Region" disabled />
    <fieldset disabled>
      <legend>Later</legend>
      <TextField v-model="note" name="note" label="Note" />
    </fieldset>
  </form>
</template>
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

import { SelectField, TextField } from 'picoui/react';

const matches = [
  { value: 'contains', label: 'Contains' },
  { value: 'starts', label: 'Starts with' },
];

function Example() {
  const [match, setMatch] = useState('contains');

  return (
    <TextField
      label="Search"
      defaultValue="Smith"
      clearable
      style={{ maxWidth: '24rem' }}
      startContent={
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

```vue example
<script setup lang="ts">
import { ref } from 'vue';

import { SelectField, TextField } from 'picoui/vue';

const matches = [
  { value: 'contains', label: 'Contains' },
  { value: 'starts', label: 'Starts with' },
];
const search = ref('Smith');
const match = ref('contains');
</script>

<template>
  <TextField v-model="search" label="Search" clearable style="max-width: 24rem">
    <template #start>
      <SelectField v-model="match" variant="subtle" aria-label="Match" :options="matches" required />
    </template>
  </TextField>
</template>
```

## Textarea

It grows with its text: from `rows` lines to `max-rows`, then it scrolls. Without `max-rows`, it has no limit.

```html example
<form class="app-form">
  <ui-textarea-field name="message" label="Message" rows="3" max-rows="6"></ui-textarea-field>
</form>
```

```tsx example
import { TextareaField } from 'picoui/react';

<form className="app-form">
  <TextareaField name="message" label="Message" rows={3} maxRows={6} />
</form>;
```

```vue example
<script setup lang="ts">
import { TextareaField } from 'picoui/vue';
</script>

<template>
  <form class="app-form">
    <TextareaField name="message" label="Message" :rows="3" :max-rows="6" />
  </form>
</template>
```

## Email

An address that is none has its message. Spaces at the ends are dropped.

```html example
<form class="app-form">
  <ui-email-field name="email" label="Email" placeholder="jane@example.com" required></ui-email-field>
</form>
```

```tsx example
import { EmailField } from 'picoui/react';

<form className="app-form">
  <EmailField name="email" label="Email" placeholder="jane@example.com" required />
</form>;
```

```vue example
<script setup lang="ts">
import { EmailField } from 'picoui/vue';
</script>

<template>
  <form class="app-form">
    <EmailField name="email" label="Email" placeholder="jane@example.com" required />
  </form>
</template>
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
import { PasswordField } from 'picoui/react';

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

```vue example
<script setup lang="ts">
import { PasswordField } from 'picoui/vue';
</script>

<template>
  <form class="app-form">
    <PasswordField
      name="password"
      label="New password"
      description="At least 8 characters"
      autocomplete="new-password"
      :minlength="8"
      required
    />
  </form>
</template>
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
import type { NumberFieldElement } from 'picoui';
import 'picoui/number-field';

const amount = document.querySelector<NumberFieldElement>('[name="amount"]')!;
const output = document.querySelector('output')!;

amount.addEventListener('input', () => {
  output.value = String(amount.value ?? 'none');
});
```

```tsx example
import { useState } from 'react';

import { NumberField } from 'picoui/react';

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

```vue example
<script setup lang="ts">
import { ref } from 'vue';

import { NumberField } from 'picoui/vue';

const amount = ref<number | null>(1250);
const temperature = ref<number | null>(-3.5);
</script>

<template>
  <form class="app-form">
    <NumberField
      v-model="amount"
      name="amount"
      label="Amount"
      description="From 0 to 10,000"
      :min="0"
      :max="10000"
      :step="0.5"
    />
    <NumberField v-model="temperature" name="temperature" label="Temperature" />
  </form>
  <p>Amount: <output>{{ amount ?? 'none' }}</output></p>
</template>
```

## Selecting the text

A field has what an input has for its selection: `setSelectionRange()`, `select()`, `selectionStart`, `selectionEnd`
and `selectionDirection`. Here the focus selects the name of a file without its extension, so typing keeps it.

```html example
<ui-text-field label="File name" value="minutes.pdf" style="max-width: 24rem"></ui-text-field>
```

```ts example
import 'picoui/text-field';

const field = document.querySelector('ui-text-field')!;

field.addEventListener('focus', () => {
  field.setSelectionRange(0, field.value.lastIndexOf('.'));
});
```

```tsx example
import type { TextFieldElement } from 'picoui';
import { TextField } from 'picoui/react';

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

```vue example
<script setup lang="ts">
import { ref } from 'vue';

import type { TextFieldElement } from 'picoui';
import { TextField } from 'picoui/vue';

const fileName = ref('minutes.pdf');

function selectName(event: FocusEvent) {
  (event.currentTarget as TextFieldElement).setSelectionRange(0, fileName.value.lastIndexOf('.'));
}
</script>

<template>
  <TextField v-model="fileName" label="File name" style="max-width: 24rem" @focus="selectName" />
</template>
```

The number field has them too, for its shown text. Here the focus selects the whole amount, so typing replaces it.

```html example
<ui-number-field label="Amount" value="1250.5" style="max-width: 24rem"></ui-number-field>
```

```ts example
import 'picoui/number-field';

const field = document.querySelector('ui-number-field')!;

field.addEventListener('focus', () => field.select());
```

```tsx example
import type { NumberFieldElement } from 'picoui';
import { NumberField } from 'picoui/react';

// A ref callback: it returns what ends it.
function selectAllOnFocus(field: NumberFieldElement | null) {
  const select = () => field?.select();

  field?.addEventListener('focus', select);

  return () => field?.removeEventListener('focus', select);
}

function Example() {
  return (
    <NumberField
      ref={selectAllOnFocus}
      label="Amount"
      defaultValue={1250.5}
      style={{ maxWidth: '24rem' }}
    />
  );
}
```

```vue example
<script setup lang="ts">
import { ref } from 'vue';

import type { NumberFieldElement } from 'picoui';
import { NumberField } from 'picoui/vue';

const amount = ref<number | null>(1250.5);

function selectAll(event: FocusEvent) {
  (event.currentTarget as NumberFieldElement).select();
}
</script>

<template>
  <NumberField v-model="amount" label="Amount" style="max-width: 24rem" @focus="selectAll" />
</template>
```

## In another language

The messages of the fields and the form of a number are in the language of the app root. `germanI18n` is the app's
`I18nAdapter`, here with the messages of `picoui/locales/de.json`.

```html example
<ui-app-root>
  <form class="app-form">
    <ui-text-field name="name" label="Name" required minlength="3"></ui-text-field>
    <ui-email-field name="email" label="E-Mail" value="anna" required></ui-email-field>
    <ui-password-field name="password" label="Passwort" minlength="12"></ui-password-field>
    <ui-number-field name="amount" label="Betrag" value="1234.5" min="0" max="1000"></ui-number-field>
    <div><ui-button variant="primary">Absenden</ui-button></div>
  </form>
</ui-app-root>
```

```ts example
import 'picoui/app-root';
import 'picoui/button';
import 'picoui/email-field';
import 'picoui/number-field';
import 'picoui/password-field';
import 'picoui/text-field';

import { germanI18n } from '../../i18n.js';

document.querySelector('ui-app-root')!.i18n = germanI18n;

document.querySelector('form')!.addEventListener('submit', (event) => event.preventDefault());
```

```tsx example
import { AppRoot, Button, EmailField, NumberField, PasswordField, TextField } from 'picoui/react';

import { germanI18n } from '../../i18n.js';

<AppRoot i18n={germanI18n}>
  <form className="app-form" onSubmit={(event) => event.preventDefault()}>
    <TextField name="name" label="Name" required minLength={3} />
    <EmailField name="email" label="E-Mail" defaultValue="anna" required />
    <PasswordField name="password" label="Passwort" minLength={12} />
    <NumberField name="amount" label="Betrag" defaultValue={1234.5} min={0} max={1000} />
    <div>
      <Button variant="primary">Absenden</Button>
    </div>
  </form>
</AppRoot>;
```

```vue example
<script setup lang="ts">
import { AppRoot, Button, EmailField, NumberField, PasswordField, TextField } from 'picoui/vue';

import { germanI18n } from '../../i18n.js';
</script>

<template>
  <AppRoot :i18n="germanI18n">
    <form class="app-form" @submit.prevent>
      <TextField name="name" label="Name" required :minlength="3" />
      <EmailField name="email" label="E-Mail" default-value="anna" required />
      <PasswordField name="password" label="Passwort" :minlength="12" />
      <NumberField name="amount" label="Betrag" :default-value="1234.5" :min="0" :max="1000" />
      <div class="app-buttons">
        <Button variant="primary">Absenden</Button>
      </div>
    </form>
  </AppRoot>
</template>
```
