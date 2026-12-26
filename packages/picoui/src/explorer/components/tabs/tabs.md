# Tabs

A row or a column of tabs, and the panel of the selected one. The arrow keys move between the tabs.

## Tabs and panels

A tab and its panel have the same `value`. The first tab is selected, unless `value` names another; a `disabled` one is
skipped. A hidden panel keeps its content, e.g. what was typed.

```html example
<ui-tabs label="Settings">
  <ui-tab value="account">Account</ui-tab>
  <ui-tab value="security">Security</ui-tab>
  <ui-tab value="billing" disabled>Billing</ui-tab>
  <ui-tab-panel value="account">
    <ui-text-field label="Display name" value="Ada"></ui-text-field>
  </ui-tab-panel>
  <ui-tab-panel value="security">Two-factor authentication is on.</ui-tab-panel>
  <ui-tab-panel value="billing">Invoices</ui-tab-panel>
</ui-tabs>
```

```tsx example
import { Tab, TabPanel, Tabs, TextField } from 'picoui/react';

<Tabs label="Settings">
  <Tab value="account">Account</Tab>
  <Tab value="security">Security</Tab>
  <Tab value="billing" disabled>Billing</Tab>
  <TabPanel value="account">
    <TextField label="Display name" defaultValue="Ada" />
  </TabPanel>
  <TabPanel value="security">Two-factor authentication is on.</TabPanel>
  <TabPanel value="billing">Invoices</TabPanel>
</Tabs>;
```

```vue example
<script setup lang="ts">
import { ref } from 'vue';

import { Tab, TabPanel, Tabs, TextField } from 'picoui/vue';

const displayName = ref('Ada');
</script>

<template>
  <Tabs label="Settings">
    <Tab value="account">Account</Tab>
    <Tab value="security">Security</Tab>
    <Tab value="billing" disabled>Billing</Tab>
    <TabPanel value="account">
      <TextField v-model="displayName" label="Display name" />
    </TabPanel>
    <TabPanel value="security">Two-factor authentication is on.</TabPanel>
    <TabPanel value="billing">Invoices</TabPanel>
  </Tabs>
</template>
```

## Selected tab

`change` fires when the user selects a tab; the `value` is the selected one's, also set by the app.

```html example
<ui-tabs label="Report" value="chart">
  <ui-tab value="table">Table</ui-tab>
  <ui-tab value="chart">Chart</ui-tab>
  <ui-tab-panel value="table">A table</ui-tab-panel>
  <ui-tab-panel value="chart">A chart</ui-tab-panel>
</ui-tabs>
<p>Selected: <output>chart</output></p>
```

```ts example
import 'picoui/tabs';

const tabs = document.querySelector('ui-tabs')!;
const output = document.querySelector('output')!;

tabs.addEventListener('change', () => {
  output.value = tabs.value;
});
```

```tsx example
import { useState } from 'react';

import { Tab, TabPanel, Tabs } from 'picoui/react';

function Example() {
  const [view, setView] = useState('chart');

  return (
    <>
      <Tabs label="Report" value={view} onChange={setView}>
        <Tab value="table">Table</Tab>
        <Tab value="chart">Chart</Tab>
        <TabPanel value="table">A table</TabPanel>
        <TabPanel value="chart">A chart</TabPanel>
      </Tabs>
      <p>
        Selected: <output>{view}</output>
      </p>
    </>
  );
}
```

```vue example
<script setup lang="ts">
import { ref } from 'vue';

import { Tab, TabPanel, Tabs } from 'picoui/vue';

const view = ref('chart');
</script>

<template>
  <Tabs v-model="view" label="Report">
    <Tab value="table">Table</Tab>
    <Tab value="chart">Chart</Tab>
    <TabPanel value="table">A table</TabPanel>
    <TabPanel value="chart">A chart</TabPanel>
  </Tabs>
  <p>Selected: <output>{{ view }}</output></p>
</template>
```

## At the end

With `tab-align="end"`, the tabs are at the end of their row.

```html example
<ui-tabs label="Report" tab-align="end">
  <ui-tab value="table">Table</ui-tab>
  <ui-tab value="chart">Chart</ui-tab>
  <ui-tab-panel value="table">A table</ui-tab-panel>
  <ui-tab-panel value="chart">A chart</ui-tab-panel>
</ui-tabs>
```

```tsx example
import { Tab, TabPanel, Tabs } from 'picoui/react';

<Tabs label="Report" tabAlign="end">
  <Tab value="table">Table</Tab>
  <Tab value="chart">Chart</Tab>
  <TabPanel value="table">A table</TabPanel>
  <TabPanel value="chart">A chart</TabPanel>
</Tabs>;
```

```vue example
<script setup lang="ts">
import { Tab, TabPanel, Tabs } from 'picoui/vue';
</script>

<template>
  <Tabs label="Report" tab-align="end">
    <Tab value="table">Table</Tab>
    <Tab value="chart">Chart</Tab>
    <TabPanel value="table">A table</TabPanel>
    <TabPanel value="chart">A chart</TabPanel>
  </Tabs>
</template>
```

## Vertical

With `orientation="vertical"`, the tabs are a column beside the panel. Their labels are next to it; `tab-align="start"`
puts them at the start of the column.

```html example
<ui-tabs label="Settings" orientation="vertical">
  <ui-tab value="account">Account</ui-tab>
  <ui-tab value="security">Security</ui-tab>
  <ui-tab value="team">Team</ui-tab>
  <ui-tab-panel value="account">The account of Ada</ui-tab-panel>
  <ui-tab-panel value="security">Two-factor authentication is on.</ui-tab-panel>
  <ui-tab-panel value="team">Five members</ui-tab-panel>
</ui-tabs>
```

```tsx example
import { Tab, TabPanel, Tabs } from 'picoui/react';

<Tabs label="Settings" orientation="vertical">
  <Tab value="account">Account</Tab>
  <Tab value="security">Security</Tab>
  <Tab value="team">Team</Tab>
  <TabPanel value="account">The account of Ada</TabPanel>
  <TabPanel value="security">Two-factor authentication is on.</TabPanel>
  <TabPanel value="team">Five members</TabPanel>
</Tabs>;
```

```vue example
<script setup lang="ts">
import { Tab, TabPanel, Tabs } from 'picoui/vue';
</script>

<template>
  <Tabs label="Settings" orientation="vertical">
    <Tab value="account">Account</Tab>
    <Tab value="security">Security</Tab>
    <Tab value="team">Team</Tab>
    <TabPanel value="account">The account of Ada</TabPanel>
    <TabPanel value="security">Two-factor authentication is on.</TabPanel>
    <TabPanel value="team">Five members</TabPanel>
  </Tabs>
</template>
```

## In a form

A form may spread its fields over tabs. A submit that fails shows the tab of the first invalid field, which takes the
focus: "Save" here leads to the required city of the second tab.

```html example
<form>
  <ui-stack>
    <ui-tabs label="Person">
      <ui-tab value="name">Name</ui-tab>
      <ui-tab value="address">Address</ui-tab>
      <ui-tab-panel value="name">
        <ui-text-field name="name" label="Name" required value="Ada Lovelace"></ui-text-field>
      </ui-tab-panel>
      <ui-tab-panel value="address">
        <ui-text-field name="city" label="City" required></ui-text-field>
      </ui-tab-panel>
    </ui-tabs>
    <ui-form-actions>
      <ui-button variant="primary">Save</ui-button>
    </ui-form-actions>
  </ui-stack>
</form>
```

```ts example
document.querySelector('form')!.addEventListener('submit', (event) => event.preventDefault());
```

```tsx example
import { Button, FormActions, Stack, Tab, TabPanel, Tabs, TextField } from 'picoui/react';

<form onSubmit={(event) => event.preventDefault()}>
  <Stack>
    <Tabs label="Person">
      <Tab value="name">Name</Tab>
      <Tab value="address">Address</Tab>
      <TabPanel value="name">
        <TextField name="name" label="Name" required defaultValue="Ada Lovelace" />
      </TabPanel>
      <TabPanel value="address">
        <TextField name="city" label="City" required />
      </TabPanel>
    </Tabs>
    <FormActions>
      <Button variant="primary">Save</Button>
    </FormActions>
  </Stack>
</form>;
```

```vue example
<script setup lang="ts">
import { Button, FormActions, Stack, Tab, TabPanel, Tabs, TextField } from 'picoui/vue';
</script>

<template>
  <form @submit.prevent>
    <Stack>
      <Tabs label="Person">
        <Tab value="name">Name</Tab>
        <Tab value="address">Address</Tab>
        <TabPanel value="name">
          <TextField name="name" label="Name" required model-value="Ada Lovelace" />
        </TabPanel>
        <TabPanel value="address">
          <TextField name="city" label="City" required />
        </TabPanel>
      </Tabs>
      <FormActions>
        <Button variant="primary">Save</Button>
      </FormActions>
    </Stack>
  </form>
</template>
```
