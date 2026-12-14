import { useState } from 'react';

import type { MenuEntry } from '../../main/react/index.js';
import { AppRoot, ContextMenu, MenuButton } from '../../main/react/index.js';
import { reactRootElement } from './react-root-element.js';
import '../menu/menu-demo.css';

export { MenusReactDemo };

// A Tabler icon as a CSS image (drawn as a mask in the menu's icon color).
const svgUrl = (shape: string) =>
  `url("data:image/svg+xml,${
    encodeURIComponent(
      `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='black' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'>${shape}</svg>`,
    )
  }")`;

const EDIT_ICON = svgUrl(`<path d='M4 20h4l10.5 -10.5a2.828 2.828 0 1 0 -4 -4l-10.5 10.5v4'/>`);

const COPY_ICON = svgUrl(
  `<path d='M7 9.667a2.667 2.667 0 0 1 2.667 -2.667h8.666a2.667 2.667 0 0 1 2.667 2.667v8.666a2.667 2.667 0 0 1 -2.667 2.667h-8.666a2.667 2.667 0 0 1 -2.667 -2.667z'/><path d='M4.012 16.737a2 2 0 0 1 -1.012 -1.737v-10c0 -1.1 .9 -2 2 -2h10c.75 0 1.158 .385 1.5 1'/>`,
);

const TRASH_ICON = svgUrl(
  `<path d='M4 7l16 0'/><path d='M10 11l0 6'/><path d='M14 11l0 6'/><path d='M5 7l1 12a2 2 0 0 0 2 2h8a2 2 0 0 0 2 -2l1 -12'/><path d='M9 7v-3a1 1 0 0 1 1 -1h4a1 1 0 0 1 1 1v3'/>`,
);

const DENSITIES = ['compact', 'normal', 'comfortable'];

const CHECKS = ['grid', 'totals'];

const APPS = ['Human Resources', 'Time Tracker', 'Board Manager'];

function Menus() {
  const [log, setLog] = useState('–');
  const [density, setDensity] = useState('normal');
  const [checks, setChecks] = useState<readonly string[]>(['grid']);

  const say = (text: string) => () => setLog(`Chosen: ${text}`);

  const actions: MenuEntry[] = [
    { label: 'Edit', icon: EDIT_ICON, shortcut: 'E', onSelect: say('Edit') },
    { label: 'Duplicate', icon: COPY_ICON, shortcut: 'D', onSelect: say('Duplicate') },
    { label: 'Rename', onSelect: say('Rename') },
    {
      label: 'Organize',
      items: [
        { label: 'Archive', disabled: true },
        { label: 'Move to…', onSelect: say('Move to…') },
      ],
    },
    { items: [{ label: 'Delete', icon: TRASH_ICON, danger: true, onSelect: say('Delete') }] },
  ];

  // The check and radio items' state is the component's: a new array of items on each render shows it.
  const view: MenuEntry[] = [
    {
      label: 'Density',
      items: DENSITIES.map((id) => ({
        label: id[0]!.toUpperCase() + id.slice(1),
        kind: 'radio' as const,
        checked: density === id,
        onSelect: () => setDensity(id),
      })),
    },
    {
      items: CHECKS.map((id) => ({
        label: `Show ${id}`,
        kind: 'checkbox' as const,
        checked: checks.includes(id),
        onSelect: () => setChecks(checks.includes(id) ? checks.filter((check) => check !== id) : [...checks, id]),
      })),
    },
  ];

  const share: MenuEntry[] = [
    { label: 'Copy link', icon: COPY_ICON, onSelect: say('Copy link') },
    { label: 'Send by email', onSelect: say('Send by email') },
    {
      items: [
        {
          label: 'Export as',
          detail: 'PDF',
          submenu: [
            { label: 'PDF', onSelect: say('PDF') },
            { label: 'CSV', onSelect: say('CSV') },
            {
              label: 'More formats',
              submenu: [
                { label: 'Excel', onSelect: say('Excel') },
                { label: 'XML', onSelect: say('XML') },
              ],
            },
          ],
        },
      ],
    },
  ];

  const apps: MenuEntry[] = APPS.map((app) => ({
    label: app,
    onSelect: say(`Open ${app}`),
    menu: [
      { label: 'Open in a new tab', onSelect: say(`${app}: Open in a new tab`) },
      { label: 'Pin', onSelect: say(`${app}: Pin`) },
      { items: [{ label: 'Close', danger: true, onSelect: say(`${app}: Close`) }] },
    ],
  }));

  const more: MenuEntry[] = [
    { label: 'Settings', onSelect: say('Settings') },
    { label: 'Help', onSelect: say('Help') },
    { label: 'About', onSelect: say('About') },
  ];

  const context: MenuEntry[] = [
    { label: 'Cut', shortcut: 'Ctrl X', onSelect: say('Cut') },
    { label: 'Copy', shortcut: 'Ctrl C', onSelect: say('Copy') },
    { label: 'Paste', shortcut: 'Ctrl V', disabled: true },
    { items: [{ label: 'Select all', shortcut: 'Ctrl A', onSelect: say('Select all') }] },
  ];

  return (
    <div className="menu-demo ui-stack">
      <p className="ui-note">
        <code>MenuButton</code> and{' '}
        <code>ContextMenu</code>: the menu's items as a prop. Sheets, a theme of a menu's own and own rendering (<code>
          createMenu()
        </code>) have no React component: see the Vanilla side.
      </p>
      <div className="menu-demo__examples">
        <section className="menu-demo__example">
          <h3 className="ui-label">A menu button</h3>
          <MenuButton items={actions}>Actions</MenuButton>
          <p className="ui-note">
            Icons, shortcuts, sections, a disabled and a danger item. ↓ or ↑ on the button, typing, Escape, Tab.
          </p>
        </section>
        <section className="menu-demo__example">
          <h3 className="ui-label">Check and radio items</h3>
          <MenuButton items={view}>View</MenuButton>
          <p className="ui-note">
            They keep the menu open; their state is the component's (new <code>items</code> on each render). Density:
            {' '}
            {density}; shown: {checks.join(', ') || 'nothing'}.
          </p>
        </section>
        <section className="menu-demo__example">
          <h3 className="ui-label">A submenu</h3>
          <MenuButton items={share}>Share</MenuButton>
          <p className="ui-note">
            A{' '}
            <code>SubmenuItem</code>, with a detail and one nested more. →, Enter or a click opens it, ← or Escape
            closes it.
          </p>
        </section>
        <section className="menu-demo__example">
          <h3 className="ui-label">Item menus</h3>
          <MenuButton items={apps}>Apps</MenuButton>
          <p className="ui-note">
            An item that opens an app and has a menu of its own (<code>menu</code>): its ⋯, → or Shift+F10 opens it; a
            click on the item still opens the app.
          </p>
        </section>
        <section className="menu-demo__example">
          <h3 className="ui-label">At the end</h3>
          <MenuButton items={more} placement="bottom-end" variant="subtle">More</MenuButton>
          <p className="ui-note">
            <code>placement="bottom-end"</code>.
          </p>
        </section>
      </div>
      <section className="menu-demo__example">
        <h3 className="ui-label">A context menu</h3>
        <ContextMenu items={context}>
          <div className="menu-demo__area" tabIndex={0}>
            Right click here, or focus it and press the context menu key or Shift+F10.
          </div>
        </ContextMenu>
        <p className="ui-note">
          <code>ContextMenu</code> around its area: at the pointer, from the keyboard at the area's corner.
        </p>
      </section>
      <output className="ui-result">{log}</output>
    </div>
  );
}

// The React side of the page "Menus": the Vanilla side's menus that have a React component.
const MenusReactDemo = reactRootElement(() => (
  <AppRoot>
    <Menus />
  </AppRoot>
));
