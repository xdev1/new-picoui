import {
  Badge,
  Button,
  DescriptionList,
  DescriptionListItem,
  EmailField,
  FormActions,
  FormLayout,
  PasswordField,
  TextField,
} from 'picoui/react';

import { Page } from '../frame/page.js';
import { devices } from './example-data.js';

export { DevicesPage, PasswordPage, ProfilePage };

type ProfilePageProps = {
  userName: string;
};

function ProfilePage({ userName }: ProfilePageProps) {
  return (
    <Page heading="Profile" subheading="Who you are">
      <FormLayout labels="aside">
        <TextField label="Name" defaultValue={userName} />
        <EmailField label="Email" placeholder="name@example.com" />
      </FormLayout>
    </Page>
  );
}

function PasswordPage() {
  return (
    <Page heading="Password" subheading="A new one signs you out everywhere else">
      <FormLayout labels="aside">
        <PasswordField label="Current password" autoComplete="current-password" />
        <PasswordField label="New password" description="At least 8 characters" autoComplete="new-password" />
        <FormActions>
          <Button type="button">Change password</Button>
        </FormActions>
      </FormLayout>
    </Page>
  );
}

function DevicesPage() {
  return (
    <Page
      heading="Devices"
      subheading="Where you are signed in"
      actions={<Button size="small">Sign out all others</Button>}
    >
      <DescriptionList>
        {devices.map(({ id, name, lastUsed }) => (
          <DescriptionListItem key={id} label={name}>
            {id === 'd1' ? <Badge tone="success" appearance="tinted">{lastUsed}</Badge> : lastUsed}
          </DescriptionListItem>
        ))}
      </DescriptionList>
    </Page>
  );
}
