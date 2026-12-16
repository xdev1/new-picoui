# Checkbox group

A checkbox per option, under one label: for several values out of a short list.

## Options

The `options` are data; one may have a `description`, a `disabled` one cannot be checked. The `values` are the checked
ones.

```html example
<ui-checkbox-group label="Toppings" description="As many as you like"></ui-checkbox-group>
<p>Chosen: <output>cheese</output></p>
```

```ts example
import '@local/picoui/checkbox-group';

const group = document.querySelector('ui-checkbox-group')!;
const output = document.querySelector('output')!;

group.options = [
  { value: 'cheese', label: 'Cheese' },
  { value: 'olives', label: 'Olives' },
  { value: 'truffle', label: 'Truffle', description: 'Sold out', disabled: true },
];

group.values = ['cheese'];

group.addEventListener('change', () => {
  output.value = group.values.join(', ') || 'nothing';
});
```

```tsx example
import { useState } from 'react';

import type { FieldOption } from '@local/picoui/react';
import { CheckboxGroup } from '@local/picoui/react';

const toppings: FieldOption[] = [
  { value: 'cheese', label: 'Cheese' },
  { value: 'olives', label: 'Olives' },
  { value: 'truffle', label: 'Truffle', description: 'Sold out', disabled: true },
];

function Example() {
  const [values, setValues] = useState<readonly string[]>(['cheese']);

  return (
    <>
      <CheckboxGroup
        label="Toppings"
        description="As many as you like"
        options={toppings}
        values={values}
        onChange={setValues}
      />
      <p>
        Chosen: <output>{values.join(', ') || 'nothing'}</output>
      </p>
    </>
  );
}
```

## In a row

With `orientation="horizontal"` the options are in a row, which wraps.

```html example
<ui-checkbox-group label="Days" orientation="horizontal"></ui-checkbox-group>
```

```ts example
import '@local/picoui/checkbox-group';

document.querySelector('ui-checkbox-group')!.options = ['Monday', 'Wednesday', 'Friday']
  .map((day) => ({ value: day.toLowerCase(), label: day }));
```

```tsx example
import { CheckboxGroup } from '@local/picoui/react';

const days = ['Monday', 'Wednesday', 'Friday'].map((day) => ({ value: day.toLowerCase(), label: day }));

function Example() {
  return <CheckboxGroup label="Days" orientation="horizontal" options={days} />;
}
```

## In a form

The form has an entry per value under the `name`. `required` asks for at least one.

```html example
<form class="app-form">
  <ui-checkbox-group name="days" label="Days" required></ui-checkbox-group>
  <div>
    <ui-button variant="primary">Submit</ui-button>
    <ui-button type="reset">Reset</ui-button>
  </div>
</form>
<p>Submitted: <output>nothing yet</output></p>
```

```ts example
import '@local/picoui/button';
import '@local/picoui/checkbox-group';

const form = document.querySelector('form')!;
const output = document.querySelector('output')!;

document.querySelector('ui-checkbox-group')!.options = ['Monday', 'Wednesday', 'Friday']
  .map((day) => ({ value: day.toLowerCase(), label: day }));

form.addEventListener('submit', (event) => {
  event.preventDefault();
  output.value = new FormData(form).getAll('days').join(', ');
});
```

```tsx example
import type { FormEvent } from 'react';
import { useState } from 'react';

import { Button, CheckboxGroup } from '@local/picoui/react';

const days = ['Monday', 'Wednesday', 'Friday'].map((day) => ({ value: day.toLowerCase(), label: day }));

function Example() {
  const [submitted, setSubmitted] = useState('nothing yet');

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitted(new FormData(event.currentTarget).getAll('days').join(', '));
  };

  return (
    <>
      <form className="app-form" onSubmit={submit}>
        <CheckboxGroup name="days" label="Days" options={days} required />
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
