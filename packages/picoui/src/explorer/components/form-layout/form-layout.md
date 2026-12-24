# Form layout

The layout of a form: its fields one below the other, their labels above or beside them, in sections with a heading.

## Labels above

By default, each label is above its field.

```html example
<ui-form-layout style="max-width: 32rem">
  <ui-text-field label="Full name" description="As on the passport"></ui-text-field>
  <ui-email-field label="Email"></ui-email-field>
  <ui-checkbox label="Send me updates"></ui-checkbox>
</ui-form-layout>
```

```tsx example
import { Checkbox, EmailField, FormLayout, TextField } from 'picoui/react';

<FormLayout style={{ maxWidth: '32rem' }}>
  <TextField label="Full name" description="As on the passport" />
  <EmailField label="Email" />
  <Checkbox label="Send me updates" />
</FormLayout>;
```

```vue example
<script setup lang="ts">
import { Checkbox, EmailField, FormLayout, TextField } from 'picoui/vue';
</script>

<template>
  <FormLayout style="max-width: 32rem">
    <TextField label="Full name" description="As on the passport" />
    <EmailField label="Email" />
    <Checkbox label="Send me updates" />
  </FormLayout>
</template>
```

## Labels aside

With `labels="aside"` they are in a column as wide as the longest one, aligned to the fields; `aside-start` aligns them
to the start. In a narrow place they go above the fields again.

```html example
<ui-form-layout labels="aside" style="max-width: 32rem">
  <ui-text-field label="Full name" description="As on the passport"></ui-text-field>
  <ui-email-field label="Email"></ui-email-field>
  <ui-checkbox label="Send me updates"></ui-checkbox>
</ui-form-layout>
```

```tsx example
import { Checkbox, EmailField, FormLayout, TextField } from 'picoui/react';

<FormLayout labels="aside" style={{ maxWidth: '32rem' }}>
  <TextField label="Full name" description="As on the passport" />
  <EmailField label="Email" />
  <Checkbox label="Send me updates" />
</FormLayout>;
```

```vue example
<script setup lang="ts">
import { Checkbox, EmailField, FormLayout, TextField } from 'picoui/vue';
</script>

<template>
  <FormLayout labels="aside" style="max-width: 32rem">
    <TextField label="Full name" description="As on the passport" />
    <EmailField label="Email" />
    <Checkbox label="Send me updates" />
  </FormLayout>
</template>
```

## Sections

A form section has a `heading`, and at its end the `actions`. Its fields line up with those of the other sections.

```html example
<ui-form-layout labels="aside" style="max-width: 32rem">
  <ui-form-section heading="Person">
    <ui-text-field label="Full name"></ui-text-field>
    <ui-date-field label="Date of birth"></ui-date-field>
  </ui-form-section>
  <ui-form-section heading="Address">
    <ui-button slot="actions" type="button" variant="subtle" size="small">Use the office</ui-button>
    <ui-text-field label="City" name="city"></ui-text-field>
  </ui-form-section>
</ui-form-layout>
```

```ts example
import type { TextFieldElement } from 'picoui';
import 'picoui/button';
import 'picoui/date-field';
import 'picoui/form-layout';
import 'picoui/form-section';
import 'picoui/text-field';

document.querySelector('ui-button')!.addEventListener('click', () => {
  document.querySelector<TextFieldElement>('[name="city"]')!.value = 'Berlin';
});
```

```tsx example
import { useState } from 'react';

import { Button, DateField, FormLayout, FormSection, TextField } from 'picoui/react';

function Example() {
  const [city, setCity] = useState('');

  return (
    <FormLayout labels="aside" style={{ maxWidth: '32rem' }}>
      <FormSection heading="Person">
        <TextField label="Full name" />
        <DateField label="Date of birth" />
      </FormSection>
      <FormSection
        heading="Address"
        actions={
          <Button type="button" variant="subtle" size="small" onClick={() => setCity('Berlin')}>
            Use the office
          </Button>
        }
      >
        <TextField label="City" value={city} onChange={setCity} />
      </FormSection>
    </FormLayout>
  );
}
```

```vue example
<script setup lang="ts">
import { ref } from 'vue';

import { Button, DateField, FormLayout, FormSection, TextField } from 'picoui/vue';

const city = ref('');
</script>

<template>
  <FormLayout labels="aside" style="max-width: 32rem">
    <FormSection heading="Person">
      <TextField label="Full name" />
      <DateField label="Date of birth" />
    </FormSection>
    <FormSection heading="Address">
      <template #actions>
        <Button type="button" variant="subtle" size="small" @click="city = 'Berlin'">Use the office</Button>
      </template>
      <TextField v-model="city" label="City" />
    </FormSection>
  </FormLayout>
</template>
```

## Buttons

The form actions are the form's buttons, side by side. With the labels aside they are below the fields, not below the
labels.

```html example
<ui-form-layout labels="aside" style="max-width: 32rem">
  <ui-password-field label="Current password"></ui-password-field>
  <ui-password-field label="New password"></ui-password-field>
  <ui-form-actions>
    <ui-button type="button" variant="primary">Change password</ui-button>
    <ui-button type="button">Cancel</ui-button>
  </ui-form-actions>
</ui-form-layout>
```

```tsx example
import { Button, FormActions, FormLayout, PasswordField } from 'picoui/react';

<FormLayout labels="aside" style={{ maxWidth: '32rem' }}>
  <PasswordField label="Current password" />
  <PasswordField label="New password" />
  <FormActions>
    <Button type="button" variant="primary">Change password</Button>
    <Button type="button">Cancel</Button>
  </FormActions>
</FormLayout>;
```

```vue example
<script setup lang="ts">
import { Button, FormActions, FormLayout, PasswordField } from 'picoui/vue';
</script>

<template>
  <FormLayout labels="aside" style="max-width: 32rem">
    <PasswordField label="Current password" />
    <PasswordField label="New password" />
    <FormActions>
      <Button type="button" variant="primary">Change password</Button>
      <Button type="button">Cancel</Button>
    </FormActions>
  </FormLayout>
</template>
```

## Disabled section

A native `<fieldset disabled>` around a section disables its fields.

```html example
<ui-form-layout labels="aside" style="max-width: 32rem">
  <ui-form-section heading="Person">
    <ui-text-field label="Full name"></ui-text-field>
  </ui-form-section>
  <fieldset class="app-fieldset" disabled>
    <ui-form-section heading="Account">
      <ui-text-field label="User name" value="jane.doe"></ui-text-field>
    </ui-form-section>
  </fieldset>
</ui-form-layout>
```

```tsx example
import { FormLayout, FormSection, TextField } from 'picoui/react';

<FormLayout labels="aside" style={{ maxWidth: '32rem' }}>
  <FormSection heading="Person">
    <TextField label="Full name" />
  </FormSection>
  <fieldset className="app-fieldset" disabled>
    <FormSection heading="Account">
      <TextField label="User name" defaultValue="jane.doe" />
    </FormSection>
  </fieldset>
</FormLayout>;
```

```vue example
<script setup lang="ts">
import { ref } from 'vue';

import { FormLayout, FormSection, TextField } from 'picoui/vue';

const userName = ref('jane.doe');
</script>

<template>
  <FormLayout labels="aside" style="max-width: 32rem">
    <FormSection heading="Person">
      <TextField label="Full name" />
    </FormSection>
    <fieldset class="app-fieldset" disabled>
      <FormSection heading="Account">
        <TextField v-model="userName" label="User name" />
      </FormSection>
    </fieldset>
  </FormLayout>
</template>
```
