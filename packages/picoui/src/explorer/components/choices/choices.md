# Choices

The fields for values out of a list: a select for a short one, a combo whose list typing narrows, and an autocomplete
whose options are loaded while typing. Each takes one value, or several with `multiple`.

## Select

The options are written in the field's content, or given as data (`options`); each may have a `description`, a
`disabled` one cannot be picked. Typing jumps to an option.

```html example
<form class="app-form">
  <ui-select-field name="size" label="Size" placeholder="Pick one">
    <ui-option value="s">Small</ui-option>
    <ui-option value="m">Medium</ui-option>
    <ui-option value="l">Large</ui-option>
  </ui-select-field>
  <ui-select-field name="language" label="Language" data-language></ui-select-field>
</form>
```

```ts example
import type { SelectFieldElement } from 'picoui';
import 'picoui/select-field';

const language = document.querySelector<SelectFieldElement>('[data-language]')!;

language.options = [
  { value: 'en', label: 'English' },
  {
    value: 'de',
    label: 'German',
    description: 'Also for Austria and Switzerland',
  },
  {
    value: 'it',
    label: 'Italian',
    description: 'Not offered this year',
    disabled: true,
  },
];

language.value = 'en';
```

```tsx example
import { useState } from 'react';

import type { FieldOption } from 'picoui/react';
import { Option, SelectField } from 'picoui/react';

const languages: FieldOption[] = [
  { value: 'en', label: 'English' },
  {
    value: 'de',
    label: 'German',
    description: 'Also for Austria and Switzerland',
  },
  {
    value: 'it',
    label: 'Italian',
    description: 'Not offered this year',
    disabled: true,
  },
];

function Example() {
  const [language, setLanguage] = useState('en');

  return (
    <form className="app-form">
      <SelectField name="size" label="Size" placeholder="Pick one">
        <Option value="s">Small</Option>
        <Option value="m">Medium</Option>
        <Option value="l">Large</Option>
      </SelectField>
      <SelectField
        name="language"
        label="Language"
        options={languages}
        value={language}
        onChange={([value]) => setLanguage(value ?? '')}
      />
    </form>
  );
}
```

```vue example
<script setup lang="ts">
import { ref } from 'vue';

import type { FieldOption } from 'picoui/vue';
import { Option, SelectField } from 'picoui/vue';

const language = ref('en');

const languages: FieldOption[] = [
  { value: 'en', label: 'English' },
  {
    value: 'de',
    label: 'German',
    description: 'Also for Austria and Switzerland',
  },
  {
    value: 'it',
    label: 'Italian',
    description: 'Not offered this year',
    disabled: true,
  },
];
</script>

<template>
  <form class="app-form">
    <SelectField name="size" label="Size" placeholder="Pick one">
      <Option value="s">Small</Option>
      <Option value="m">Medium</Option>
      <Option value="l">Large</Option>
    </SelectField>
    <SelectField v-model="language" name="language" label="Language" :options="languages" />
  </form>
</template>
```

## Several values

With `multiple`, the values are chips and the list stays open. `max-chips` limits them, the rest is one chip "+N"; with
`0`, the values are a text.

```html example
<form class="app-form">
  <ui-select-field name="all" label="Every value a chip" multiple></ui-select-field>
  <ui-select-field name="two" label="At most two chips" multiple max-chips="2"></ui-select-field>
  <ui-select-field name="text" label="As text" multiple max-chips="0"></ui-select-field>
</form>
```

```ts example
import 'picoui/select-field';

import { languages } from './data.js';

for (const field of document.querySelectorAll('ui-select-field')) {
  field.options = languages;
  field.values = ['de', 'en', 'fr'];
}
```

```tsx example
import { useState } from 'react';

import { SelectField } from 'picoui/react';

import { languages } from './data.js';

function Example() {
  const [values, setValues] = useState<readonly string[]>(['de', 'en', 'fr']);

  const props = {
    options: languages,
    values,
    onChange: setValues,
    multiple: true,
  };

  return (
    <form className="app-form">
      <SelectField {...props} name="all" label="Every value a chip" />
      <SelectField {...props} name="two" label="At most two chips" maxChips={2} />
      <SelectField {...props} name="text" label="As text" maxChips={0} />
    </form>
  );
}
```

```vue example
<script setup lang="ts">
import { ref } from 'vue';

import { SelectField } from 'picoui/vue';

import { languages } from './data.js';

const values = ref(['de', 'en', 'fr']);
</script>

<template>
  <form class="app-form">
    <SelectField v-model="values" name="all" label="Every value a chip" :options="languages" multiple />
    <SelectField
      v-model="values"
      name="two"
      label="At most two chips"
      :options="languages"
      multiple
      :max-chips="2"
    />
    <SelectField v-model="values" name="text" label="As text" :options="languages" multiple :max-chips="0" />
  </form>
</template>
```

## Subtle

A `subtle` select is a quiet control outside a form, e.g. a page size: no frame, as wide as its value.

```html example
<ui-select-field variant="subtle" aria-label="Page size" value="25" required>
  <ui-option value="10">10 per page</ui-option>
  <ui-option value="25">25 per page</ui-option>
  <ui-option value="100">100 per page</ui-option>
</ui-select-field>
```

```tsx example
import { useState } from 'react';

import { SelectField } from 'picoui/react';

const pageSizes = ['10', '25', '100'].map((size) => ({
  value: size,
  label: `${size} per page`,
}));

function Example() {
  const [pageSize, setPageSize] = useState('25');

  return (
    <SelectField
      variant="subtle"
      options={pageSizes}
      value={pageSize}
      onChange={([value]) => setPageSize(value ?? '25')}
      required
    />
  );
}
```

```vue example
<script setup lang="ts">
import { ref } from 'vue';

import { SelectField } from 'picoui/vue';

const pageSizes = ['10', '25', '100'].map((size) => ({
  value: size,
  label: `${size} per page`,
}));
const pageSize = ref('25');
</script>

<template>
  <SelectField v-model="pageSize" variant="subtle" aria-label="Rows per page" :options="pageSizes" required />
</template>
```

## Combo

The combo has an input, which narrows the list: for more options than fit a glance.

```html example
<form class="app-form">
  <ui-combo-field name="country" label="Country" placeholder="Type to search"></ui-combo-field>
  <ui-combo-field name="visited" label="Visited countries" multiple></ui-combo-field>
</form>
```

```ts example
import 'picoui/combo-field';

import { countries } from './data.js';

for (const field of document.querySelectorAll('ui-combo-field')) {
  field.options = countries;
}
```

```tsx example
import { ComboField } from 'picoui/react';

import { countries } from './data.js';

<form className="app-form">
  <ComboField name="country" label="Country" placeholder="Type to search" options={countries} />
  <ComboField name="visited" label="Visited countries" options={countries} multiple />
</form>;
```

```vue example
<script setup lang="ts">
import { ComboField } from 'picoui/vue';

import { countries } from './data.js';
</script>

<template>
  <form class="app-form">
    <ComboField name="country" label="Country" placeholder="Type to search" :options="countries" />
    <ComboField name="visited" label="Visited countries" :options="countries" multiple />
  </form>
</template>
```

## Autocomplete

`load` gets the typed text and returns the options; its `signal` aborts when the next text comes. A value set by the app
needs its label: `selectedOptions`. Here "fail" fails.

```html example
<form class="app-form">
  <ui-autocomplete-field name="mentor" label="Mentor" placeholder="Type a name"></ui-autocomplete-field>
  <ui-autocomplete-field name="team" label="Team" multiple data-team></ui-autocomplete-field>
</form>
```

```ts example
import type { AutocompleteFieldElement } from 'picoui';
import 'picoui/autocomplete-field';

import { loadPeople } from './data.js';

for (const field of document.querySelectorAll('ui-autocomplete-field')) {
  field.load = loadPeople;
}

document.querySelector<AutocompleteFieldElement>('[data-team]')!.selectedOptions = [
  { value: 'u10', label: 'Jane Doe' },
];
```

```tsx example
import { AutocompleteField } from 'picoui/react';

import { loadPeople } from './data.js';

const team = [{ value: 'u10', label: 'Jane Doe' }];

function Example() {
  return (
    <form className="app-form">
      <AutocompleteField name="mentor" label="Mentor" placeholder="Type a name" load={loadPeople} />
      <AutocompleteField name="team" label="Team" load={loadPeople} selectedOptions={team} multiple />
    </form>
  );
}
```

```vue example
<script setup lang="ts">
import { ref } from 'vue';

import { AutocompleteField } from 'picoui/vue';

import { loadPeople } from './data.js';

const jane = [{ value: 'u10', label: 'Jane Doe' }];
const team = ref(['u10']);
</script>

<template>
  <form class="app-form">
    <AutocompleteField name="mentor" label="Mentor" placeholder="Type a name" :load="loadPeople" />
    <AutocompleteField
      v-model="team"
      name="team"
      label="Team"
      :load="loadPeople"
      :selected-options="jane"
      multiple
    />
  </form>
</template>
```

## In a form

A field with several values has an entry per value under its `name`. `required` asks for at least one.

```html example
<form class="app-form">
  <ui-combo-field name="country" label="Countries" multiple required></ui-combo-field>
  <div>
    <ui-button variant="primary">Submit</ui-button>
    <ui-button type="reset">Reset</ui-button>
  </div>
</form>
<p>Submitted: <output>nothing yet</output></p>
```

```ts example
import 'picoui/button';
import 'picoui/combo-field';

import { countries } from './data.js';

const form = document.querySelector('form')!;
const output = document.querySelector('output')!;

document.querySelector('ui-combo-field')!.options = countries;

form.addEventListener('submit', (event) => {
  event.preventDefault();
  output.value = new FormData(form).getAll('country').join(', ');
});
```

```tsx example
import type { FormEvent } from 'react';
import { useState } from 'react';

import { Button, ComboField } from 'picoui/react';

import { countries } from './data.js';

function Example() {
  const [submitted, setSubmitted] = useState('nothing yet');

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitted(new FormData(event.currentTarget).getAll('country').join(', '));
  };

  return (
    <>
      <form className="app-form" onSubmit={submit}>
        <ComboField name="country" label="Countries" options={countries} multiple required />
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

import { Button, ComboField } from 'picoui/vue';

import { countries } from './data.js';

const submitted = ref('nothing yet');

function submit(event: Event) {
  submitted.value = new FormData(event.target as HTMLFormElement).getAll('country').join(', ');
}
</script>

<template>
  <form class="app-form" @submit.prevent="submit">
    <ComboField name="country" label="Countries" :options="countries" multiple required />
    <div class="app-buttons">
      <Button variant="primary">Submit</Button>
      <Button type="reset">Reset</Button>
    </div>
  </form>
  <p>Submitted: <output>{{ submitted }}</output></p>
</template>
```

## In another language

The messages and the texts of the list are in the language of the app root: submit without a choice, or type a city that
is not there. `germanI18n` is the app's `I18nAdapter`, here with the messages of `picoui/locales/de.json`.

```html example
<ui-app-root>
  <form class="app-form">
    <ui-combo-field name="city" label="Stadt" required></ui-combo-field>
    <div><ui-button variant="primary">Absenden</ui-button></div>
  </form>
</ui-app-root>
```

```ts example
import 'picoui/app-root';
import 'picoui/button';
import 'picoui/combo-field';

import { germanI18n } from '../../i18n.js';

document.querySelector('ui-app-root')!.i18n = germanI18n;

document.querySelector('ui-combo-field')!.options = ['Berlin', 'Hamburg', 'München', 'Köln']
  .map((city) => ({ value: city, label: city }));

document.querySelector('form')!.addEventListener('submit', (event) => event.preventDefault());
```

```tsx example
import { AppRoot, Button, ComboField } from 'picoui/react';

import { germanI18n } from '../../i18n.js';

const cities = ['Berlin', 'Hamburg', 'München', 'Köln'].map((city) => ({
  value: city,
  label: city,
}));

function Example() {
  return (
    <AppRoot i18n={germanI18n}>
      <form className="app-form" onSubmit={(event) => event.preventDefault()}>
        <ComboField name="city" label="Stadt" options={cities} required />
        <div>
          <Button variant="primary">Absenden</Button>
        </div>
      </form>
    </AppRoot>
  );
}
```

```vue example
<script setup lang="ts">
import { AppRoot, Button, ComboField } from 'picoui/vue';

import { germanI18n } from '../../i18n.js';

const cities = ['Berlin', 'Hamburg', 'München', 'Köln'].map((city) => ({
  value: city,
  label: city,
}));
</script>

<template>
  <AppRoot :i18n="germanI18n">
    <form class="app-form" @submit.prevent>
      <ComboField name="city" label="Stadt" :options="cities" required />
      <div class="app-buttons">
        <Button variant="primary">Absenden</Button>
      </div>
    </form>
  </AppRoot>
</template>
```
