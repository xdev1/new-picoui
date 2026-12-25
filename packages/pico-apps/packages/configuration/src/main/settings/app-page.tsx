import { Button, StatusView } from 'picoui/react';

import { AppPart } from '../frame/app-part.js';
import { Page } from '../frame/page.js';
import { textIn } from '../frame/text-in.js';
import type { SettingsHost, ShellApp } from '../host.js';

export { AppPage };

type AppPageProps = {
  app: ShellApp;
  host: SettingsHost;
};

function AppPage({ app, host }: AppPageProps) {
  const { id } = app;
  const title = textIn(host.locale, app.title);

  return (
    <Page
      heading={title}
      subheading={textIn(host.locale, app.description)}
      actions={<Button size="small" onClick={() => host.open(`/${id}`)}>Open app</Button>}
    >
      <AppPart
        appId={id}
        create={host.createSettings}
        fallback={<StatusView heading="No settings" message={`${title} has nothing to configure.`} />}
        failedHeading="The settings could not be loaded"
      />
    </Page>
  );
}
