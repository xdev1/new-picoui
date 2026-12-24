import { Button } from 'picoui/react';

import { Page } from '../frame/page.js';
import { textIn } from '../frame/text-in.js';
import type { SettingsHost, ShellApp } from '../host.js';
import { AppSettings } from './app-settings.js';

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
      <AppSettings appId={id} title={title} createSettings={host.createSettings} />
    </Page>
  );
}
