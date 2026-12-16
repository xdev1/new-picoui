import { useState } from 'react';

import type { MenuEntry, NavTreeDensity, NavTreeFolder } from '../../main/react/index.js';
import { AppRoot, NavTree, SelectField, Switch } from '../../main/react/index.js';
import { HEADLINE_ICON, ICONS, ITEMS } from '../nav-tree/data.js';
import { reactRootElement } from './react-root-element.js';

export { NavTreeReactDemo };

const optionsOf = (values: readonly string[]) => values.map((value) => ({ value, label: value }));

const GROUP_DISPLAYS = optionsOf(['sections', 'select']);

const DENSITIES = optionsOf(['normal', 'compact', 'comfortable']);

function Demo() {
  const [groupDisplay, setGroupDisplay] = useState<'sections' | 'select'>('sections');
  const [density, setDensity] = useState<NavTreeDensity>('normal');
  const [collapsible, setCollapsible] = useState(false);
  const [marked, setMarked] = useState(false);
  const [menus, setMenus] = useState(true);
  const [headline, setHeadline] = useState(true);
  const [slots, setSlots] = useState(true);
  const [dark, setDark] = useState(false);
  const [active, setActive] = useState('employees');
  const [result, setResult] = useState('Nothing happened yet');

  const menuOf = (label: string): readonly MenuEntry[] => [
    { label: 'Open in new tab', onSelect: () => setResult(`Open in new tab: ${label}`) },
    { label: 'Add to favorites', onSelect: () => setResult(`Add to favorites: ${label}`) },
    { items: [{ label: 'Copy link', shortcut: 'Ctrl+L', onSelect: () => setResult(`Copy link: ${label}`) }] },
  ];

  const folders: readonly NavTreeFolder[] = [
    { name: 'Recruiting', group: 'People', icon: ICONS.folder, ...(menus ? { menu: menuOf('Recruiting') } : {}) },
    { name: 'Access', group: 'Administration', ...(menus ? { menu: menuOf('Access') } : {}) },
  ];

  return (
    <>
      <p className="ui-note">
        <code>NavTree</code>: groups, folders and their items. A click calls{' '}
        <code>onNavigate</code>, the app's router (here a made-up one: the item becomes the active one). The arrow keys
        move through it.
      </p>
      <form className="ui-toolbar ui-demo__settings">
        <SelectField
          className="ui-demo__setting"
          label="groupDisplay"
          required
          options={GROUP_DISPLAYS}
          value={groupDisplay}
          onChange={([value]) => setGroupDisplay(value === 'select' ? 'select' : 'sections')}
        />
        <SelectField
          className="ui-demo__setting"
          label="density"
          required
          options={DENSITIES}
          value={density}
          onChange={([value]) => setDensity((value ?? 'normal') as NavTreeDensity)}
        />
        <Switch label="collapsibleGroups" checked={collapsible} onChange={setCollapsible} />
        <Switch label="marked" checked={marked} onChange={setMarked} />
        <Switch label="menus" checked={menus} onChange={setMenus} />
        <Switch label="headline" checked={headline} onChange={setHeadline} />
        <Switch label="top and bottom" checked={slots} onChange={setSlots} />
        <Switch label="dark" checked={dark} onChange={setDark} />
      </form>
      <nav className="nav-tree-demo__sidebar" aria-label="Demo" data-dark={dark ? '' : undefined}>
        <NavTree
          items={menus ? ITEMS.map((item) => ({ ...item, menu: menuOf(item.label) })) : ITEMS}
          folders={folders}
          active={active}
          groupDisplay={groupDisplay}
          density={density}
          collapsibleGroups={collapsible}
          marked={marked ? ['time', 'files'] : []}
          headline={headline ? 'Back Office' : ''}
          headlineIcon={headline ? HEADLINE_ICON : ''}
          top={slots ? <em>Human resources</em> : undefined}
          bottom={slots ? <a href="#nav-tree">Help</a> : undefined}
          onNavigate={(id, href) => {
            setActive(id);
            setResult(`navigate: ${id} (${href})`);
          }}
        />
      </nav>
      <output className="ui-result">{result}</output>
    </>
  );
}

// The React side of the page "Nav tree": the Vanilla side's tree as `NavTree`.
const NavTreeReactDemo = reactRootElement(() => (
  <AppRoot>
    <Demo />
  </AppRoot>
));
