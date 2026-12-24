// Inter, the font picoui's default theme names first.
import '@fontsource-variable/inter';
import './shell.css';

import 'picoui/app-root';
import 'picoui/status-view';

import { builtInApps, loadInstalledApps } from './app-list.js';
import { Connection } from './connection.js';
import { i18nAdapterOf, translateIn } from './i18n.js';
import { Session } from './session.js';
import { startShell } from './shell.js';
import { createSignIn } from './sign-in.js';

const session = new Session();
const container = document.createElement('ui-app-root');
const signIn = createSignIn(session);
const connection = new Connection(session, signIn.ask);

const applyTheme = () => {
  container.theme = session.theme;
};

applyTheme();
session.onChange(applyTheme);
container.i18n = i18nAdapterOf(session);

container.append(signIn.element);
document.body.append(container);

try {
  const [installedApps] = await Promise.all([
    loadInstalledApps(builtInApps.map(({ id }) => id)),
    connection.start(),
  ]);

  startShell({
    container,
    session,
    connection,
    allApps: [...builtInApps, ...installedApps],
  });
} catch (error) {
  console.error('The shell could not be started.', error);

  const t = translateIn(session.locale);
  const status = Object.assign(
    document.createElement('ui-status-view'),
    {
      layout: 'screen',
      kind: 'error',
      heading: t('noServer'),
      message: t('noServerMessage'),
      actionLabel: t('retry'),
    } as const,
  );

  status.className = 'shell';
  status.addEventListener('action', () => location.reload());
  container.append(status);
}
