import { useRef, useState } from 'react';

import type { MenuEntry, TopBarAction } from '../../main/react/index.js';
import { AppRoot, Button, SelectField, Switch, TopBar } from '../../main/react/index.js';
import { signOut } from '../sign-out.js';
import { FOLDERS, GROUPS, ICONS, ITEMS } from '../top-bar/data.js';
import { reactRootElement } from './react-root-element.js';

export { TopBarReactDemo };

const WIDTHS = ['100%', '46rem', '30rem'].map((width) => ({ value: width, label: width }));

const LANGUAGES = ['English', 'Deutsch'];

// A made-up logo of the app's own, in place of the package's default one.
function OwnLogo() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.25"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <circle cx="12" cy="12" r="9" />
      <path d="M8 15.5l4-7.5l4 7.5" />
    </svg>
  );
}

function Demo() {
  const app = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState('100%');
  const [brand, setBrand] = useState(true);
  const [logo, setLogo] = useState(false);
  const [actions, setActions] = useState(true);
  const [user, setUser] = useState(true);
  const [end, setEnd] = useState(false);
  const [active, setActive] = useState('roles');
  const [language, setLanguage] = useState('English');
  const [result, setResult] = useState('Nothing happened yet');

  const settings: readonly MenuEntry[] = [
    {
      label: 'Language',
      items: LANGUAGES.map((each) => ({
        label: each,
        kind: 'radio' as const,
        checked: each === language,
        onSelect: () => {
          setLanguage(each);
          setResult(`Language: ${each}`);
        },
      })),
    },
  ];

  const barActions: readonly TopBarAction[] = actions
    ? [
      { id: 'notifications', label: 'Notifications', icon: ICONS.bell, onSelect: () => setResult('Notifications') },
      { id: 'settings', label: 'Settings', icon: ICONS.settings, menu: settings },
    ]
    : [];

  const leave = (): void => {
    setResult('Signed out');
    signOut(app.current!, {
      headline: 'Back Office',
      subheadline: 'Acme Corporate',
      loginClass: 'top-bar-demo__login',
      onSignIn: () => setResult('Signed in'),
    });
  };

  const userMenu: readonly MenuEntry[] = [
    { label: 'Profile', icon: ICONS.user, onSelect: () => setResult('Profile') },
    { items: [{ label: 'Sign out', icon: ICONS.logout, onSelect: leave }] },
  ];

  return (
    <>
      <p className="ui-note">
        <code>TopBar</code>: a dark line with the brand, the navigation (the nav tree's data: the items without a group
        as entries, each group a two-pane menu, "More" for what does not fit), the app's{' '}
        <code>end</code>, the actions and the user ("Sign out" in its menu: a made-up login). A click calls{' '}
        <code>onNavigate</code> (here a made-up router).
      </p>
      <form className="ui-toolbar ui-demo__settings">
        <SelectField
          className="ui-demo__setting"
          label="width"
          required
          options={WIDTHS}
          value={width}
          onChange={([value]) => setWidth(value ?? '100%')}
        />
        <Switch label="brand" checked={brand} onChange={setBrand} />
        <Switch label="own logo" checked={logo} onChange={setLogo} />
        <Switch label="actions" checked={actions} onChange={setActions} />
        <Switch label="user" checked={user} onChange={setUser} />
        <Switch label="end" checked={end} onChange={setEnd} />
      </form>
      <div className="top-bar-demo__frame" style={{ width }}>
        <div ref={app}>
          <TopBar
            items={ITEMS}
            folders={FOLDERS}
            groups={GROUPS}
            active={active}
            headline={brand ? 'Back Office' : ''}
            subheadline={brand ? 'Acme Corporate' : ''}
            actions={barActions}
            user={user ? { name: 'Anna Schmidt', detail: 'Administrator' } : null}
            userMenu={userMenu}
            logo={logo ? <OwnLogo /> : undefined}
            end={end ? <Button type="button" size="small">Feedback</Button> : undefined}
            onNavigate={(id, href) => {
              setActive(id);
              setResult(`navigate: ${id} (${href})`);
            }}
          />
          <div className="top-bar-demo__page">{ITEMS.find((item) => item.id === active)?.label ?? ''}</div>
        </div>
      </div>
      <output className="ui-result">{result}</output>
    </>
  );
}

// The React side of the page "Top bar": the Vanilla side's bar as `TopBar`.
const TopBarReactDemo = reactRootElement(() => (
  <AppRoot>
    <Demo />
  </AppRoot>
));
