import { Badge, DescriptionList, DescriptionListItem } from 'picoui/react';

import { AppPart } from '../frame/app-part.js';
import { Page } from '../frame/page.js';
import { textIn } from '../frame/text-in.js';
import type { AdministrationHost, ShellApp } from '../host.js';
import { AppAccessForm } from './app-access.js';

export { AppPage };

type AppPageProps = {
  app: ShellApp;
  host: AdministrationHost;
};

function AppPage({ app, host }: AppPageProps) {
  const { id, isBuiltIn } = app;

  return (
    <Page
      heading={textIn(host.locale, app.title)}
      subheading={textIn(host.locale, app.description)}
      badges={!isBuiltIn && <Badge tone="info" appearance="tinted">Installed</Badge>}
    >
      <DescriptionList>
        <DescriptionListItem label="Origin">
          {isBuiltIn ? 'Built together with pico:apps' : 'Installed separately'}
        </DescriptionListItem>
        <DescriptionListItem label="Address">{`/${id}`}</DescriptionListItem>
      </DescriptionList>

      <AppAccessForm key={id} appId={id} host={host} />
      <AppPart
        appId={id}
        create={host.createAdministration}
        failedHeading="What this app has to administer could not be loaded"
      />
    </Page>
  );
}
