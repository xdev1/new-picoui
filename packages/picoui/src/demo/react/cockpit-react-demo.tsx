import { useRef, useState } from 'react';

import type { CockpitElement } from '../../main/index.js';
import type { CockpitNav, MenuEntry, TopBarAction } from '../../main/react/index.js';
import { AppRoot, Button, Cockpit, SelectField, Switch } from '../../main/react/index.js';
import { signOut } from '../sign-out.js';
import { FOLDERS, GROUPS, ICONS, ITEMS } from '../top-bar/data.js';
import { reactRootElement } from './react-root-element.js';

export { CockpitReactDemo };

const optionsOf = (values: readonly string[]) => values.map((value) => ({ value, label: value }));

const NAVS = optionsOf(['top', 'side']);

const WIDTHS = optionsOf(['100%', '40rem', '24rem']);

const ACTIONS: readonly TopBarAction[] = [
  { id: 'notifications', label: 'Notifications', icon: ICONS.bell },
  {
    id: 'settings',
    label: 'Settings',
    icon: ICONS.settings,
    menu: [{ label: 'Preferences' }, { label: 'About' }],
    pinned: true,
  },
];

function Demo() {
  const cockpit = useRef<CockpitElement>(null);
  const [nav, setNav] = useState<CockpitNav>('top');
  const [width, setWidth] = useState('100%');
  const [startPage, setStartPage] = useState(true);
  const [end, setEnd] = useState(false);
  const [chosen, setChosen] = useState('');
  const [result, setResult] = useState('Nothing happened yet');

  // The made-up router: the page of the active item; without a start page, an item's.
  const active = ITEMS.some((item) => item.id === chosen) ? chosen : (startPage ? '' : 'hr');
  const shown = ITEMS.find((item) => item.id === active);

  const leave = (): void => {
    setResult('Signed out');
    signOut(cockpit.current!, {
      headline: 'Back Office',
      subheadline: 'Acme Corporate',
      loginClass: 'cockpit-demo__login',
      onSignIn: () => setResult('Signed in'),
    });
  };

  const userMenu: readonly MenuEntry[] = [
    { label: 'Profile', icon: ICONS.user, onSelect: () => setResult('Profile') },
    { items: [{ label: 'Sign out', icon: ICONS.logout, onSelect: leave }] },
  ];

  const actions = ACTIONS.map((action) =>
    action.menu === undefined ? { ...action, onSelect: () => setResult(action.label) } : action
  );

  return (
    <>
      <p className="ui-note">
        <code>Cockpit</code>: the frame of an app: its navigation (a top bar, or a sidebar with the nav tree; a drawer
        in a narrow cockpit), the app's content as its children, and a start page of the items as cards while none is
        active (the brand leads back to it). A click calls <code>onNavigate</code> (here a made-up router).
      </p>
      <form className="ui-toolbar ui-demo__settings">
        <SelectField
          className="ui-demo__setting"
          label="nav"
          required
          options={NAVS}
          value={nav}
          onChange={([value]) => setNav(value === 'side' ? 'side' : 'top')}
        />
        <SelectField
          className="ui-demo__setting"
          label="width"
          required
          options={WIDTHS}
          value={width}
          onChange={([value]) => setWidth(value ?? '100%')}
        />
        <Switch label="startPage" checked={startPage} onChange={setStartPage} />
        <Switch label="end" checked={end} onChange={setEnd} />
      </form>
      <div className="cockpit-demo__frame" style={{ width }}>
        <Cockpit
          ref={cockpit}
          headline="Back Office"
          subheadline="Acme Corporate"
          nav={nav}
          startPage={startPage}
          items={ITEMS}
          folders={FOLDERS}
          groups={GROUPS}
          active={active}
          actions={actions}
          user={{ name: 'Anna Schmidt', detail: 'Administrator', pinned: true }}
          userMenu={userMenu}
          end={end ? <Button type="button" size="small">Feedback</Button> : undefined}
          onNavigate={(id, href) => {
            setChosen(id);
            setResult(`navigate: ${id === '' ? '(start page)' : id} (${href})`);
          }}
        >
          <div className="cockpit-demo__page">
            <h2>{shown?.label ?? ''}</h2>
            <p>{shown?.description ?? 'The page of this item.'}</p>
          </div>
        </Cockpit>
      </div>
      <output className="ui-result">{result}</output>
    </>
  );
}

// The React side of the page "Cockpit": the Vanilla side's cockpit as `Cockpit`.
const CockpitReactDemo = reactRootElement(() => (
  <AppRoot>
    <Demo />
  </AppRoot>
));
