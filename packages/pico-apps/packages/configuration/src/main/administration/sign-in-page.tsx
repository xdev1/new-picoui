import { FormLayout, NumberField, Switch } from 'picoui/react';

import { Page } from '../frame/page.js';

export { SignInPage };

function SignInPage() {
  return (
    <Page heading="Sign-in" subheading="The rules for every user">
      <FormLayout labels="aside">
        <NumberField label="Session length (days)" defaultValue={30} min={1} max={365} step={1} />
        <NumberField label="Shortest password" defaultValue={8} min={8} max={64} step={1} />
        <Switch label="Users may change their name" defaultChecked />
      </FormLayout>
    </Page>
  );
}
