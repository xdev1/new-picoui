import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { AppKit, DataProvider, FormContentProps, RecordTabProps } from '../../main/index.js';
import {
  appElement,
  belongsTo,
  bindField,
  defineApp,
  defineDomain,
  entity,
  entityModule,
  inMemoryProvider,
  page,
  related,
  seed,
  text,
} from '../../main/index.js';

const team = entity('team', { fields: { name: text({ required: true }), motto: text() }, title: 'name' });

const player = entity('player', {
  fields: { name: text({ required: true }), team: belongsTo(() => team, { required: true }) },
  title: 'name',
});

const domain = defineDomain({ entities: [team, player] });

const nodeWith = (className: string, content: string) => {
  const node = document.createElement('p');

  node.className = className;
  node.textContent = content;

  return node;
};

let kitOfHome: AppKit | undefined;

function HomePage({ kit }: { readonly kit: AppKit }) {
  kitOfHome = kit;

  const { records, total } = kit.list(team);

  return nodeWith('home', `${total ?? '…'} teams: ${records.map(({ name }) => name).join(', ')}`);
}

const NotesTab = ({ record }: RecordTabProps<typeof team>) => `Notes of ${record.name}`;

// A class that nobody registered: the kit does.
class MottoTab extends HTMLElement {
  record!: RecordTabProps<typeof team>['record'];

  connectedCallback(): void {
    this.className = 'motto';
    this.textContent = `Motto: ${this.record.motto}`;
  }
}

// The kit's list in a page of the app's own: the same node from call to call.
const RosterPage = ({ kit }: { readonly kit: AppKit }) =>
  kit.entityList({ entity: player, columns: ['name'], sort: 'name' });

// The kit's record in a page of the app's own.
const ProfilePage = ({ kit }: { readonly kit: AppKit }) =>
  kit.entityRecord({ entity: team, id: 't1', fields: ['name', 'motto'] });

function BrokenPage(): never {
  throw new Error('broken');
}

const PlayerForm = ({ form }: FormContentProps<typeof player['fields']>) => {
  const field = document.createElement('internal-test-field') as HTMLElement & { value: string };

  field.className = 'own-form';

  return bindField(field, form.field.name);
};

const app = defineApp({
  domain,
  title: 'Teams',
  home: HomePage,
  modules: {
    teams: entityModule(team, {
      list: { columns: ['name', { field: 'motto', render: ({ motto }) => nodeWith('shout', `${motto}!`) }] },
      page: { tabs: { notes: NotesTab, motto: MottoTab, players: related(player) } },
    }),
    players: entityModule(player, { form: PlayerForm }),
    broken: page(BrokenPage),
    roster: page(RosterPage),
    profile: page(ProfilePage),
  },
});

let data: DataProvider;

function open(hash: string): HTMLElement {
  window.location.hash = hash;
  data = inMemoryProvider(domain, {
    seed: [
      seed(team, [{ id: 't1', name: 'Reds', motto: 'Go' }]),
      seed(player, [{ id: 'p1', name: 'Ada', team: 't1' }]),
    ],
  });

  const element = document.createElement('test-teams');

  document.body.append(element);

  return element;
}

// The whole text, also in the shadow roots.
function textOf(root: ParentNode & Node): string {
  const inner = [...root.querySelectorAll('*')].flatMap((each) => (each.shadowRoot ? [textOf(each.shadowRoot)] : []));

  return [root.textContent, ...inner].join(' ');
}

const byTag = (root: ParentNode, tag: string) =>
  [...root.querySelectorAll('*')].filter((each) => each.localName.startsWith(`internal-app-kit-${tag}-`));

customElements.define('test-teams', appElement({ root: () => ({ app, data }) }));

describe('an app without a framework', () => {
  beforeEach(() => {
    kitOfHome = undefined;
  });

  afterEach(() => {
    document.body.replaceChildren();
    window.location.hash = '';
  });

  it('shows its start page, a function that is called again when its data changed', async () => {
    const element = open('#/');

    await vi.waitFor(() => expect(element.querySelector('.home')?.textContent).toBe('1 teams: Reds'));
    await kitOfHome?.changes.create(team, { name: 'Blues' });
    await vi.waitFor(() => expect(element.querySelector('.home')?.textContent).toBe('2 teams: Reds, Blues'));
  });

  it('leads to its pages by entities and components', async () => {
    const element = open('#/');

    await vi.waitFor(() => expect(kitOfHome).toBeDefined());
    expect(kitOfHome?.hrefOf(team, 't1', 'players')).toBe('#/teams/t1/players');
    expect(kitOfHome?.hrefOf(BrokenPage)).toBe('#/broken');
    kitOfHome?.navigateTo(team);

    await vi.waitFor(() => expect(textOf(element)).toContain('Go!'));
    expect(window.location.hash).toBe('#/teams');
    expect(element.querySelector('.shout')).not.toBeNull();
  });

  it('shows a record with its fields and exactly the tabs its page names', async () => {
    const element = open('#/teams/t1');

    await vi.waitFor(() => expect(element.querySelectorAll('[role="tab"]')).toHaveLength(4));

    const tabs = [...element.querySelectorAll('[role="tab"]')].map((each) => each.getAttribute('value'));

    expect(tabs).toEqual(['overview', 'notes', 'motto', 'players']);
    expect(textOf(element)).toContain('Reds');
  });

  it('shows a function and an element as a tab', async () => {
    const element = open('#/teams/t1/notes');

    await vi.waitFor(() => expect(textOf(element)).toContain('Notes of Reds'));
    window.location.hash = '#/teams/t1/motto';
    await vi.waitFor(() => expect(element.querySelector('.motto')?.textContent).toBe('Motto: Go'));
  });

  it('shows a record in a page of the app\'s own, and edits it in its place', async () => {
    const element = open('#/profile');

    await vi.waitFor(() => expect(element.querySelector('.app-kit__record')?.textContent).toContain('Go'));
    element.querySelector<HTMLElement>('[data-edit]')?.click();

    const form = element.querySelector<HTMLFormElement>('form.app-kit__record')!;
    const [, motto] = byTag(form, 'text-field') as HTMLInputElement[];

    motto!.value = 'Go on';
    motto!.dispatchEvent(new Event('input', { bubbles: true }));
    expect(element.querySelector('form')).toBe(form);
    form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));

    await vi.waitFor(() => expect(element.querySelector('form')).toBeNull());
    expect(element.querySelector('.app-kit__record')?.textContent).toContain('Go on');
    expect((await data.get(team, 't1')).motto).toBe('Go on');
  });

  it('shows the records that point to the page\'s as a tab', async () => {
    const element = open('#/teams/t1/players');

    await vi.waitFor(() => expect(textOf(element)).toContain('Ada'));
  });

  it('shows an entity\'s list in a page of the app\'s own', async () => {
    const element = open('#/roster');

    await vi.waitFor(() => expect(textOf(element)).toContain('Ada'));
  });

  it('shows a missing record and an unknown path as not found', async () => {
    const element = open('#/teams/t9');

    await vi.waitFor(() => expect(byTag(element, 'status-view')).toHaveLength(1));
    expect(byTag(element, 'status-view')[0]).toMatchObject({ kind: 'not-found' });
    window.location.hash = '#/nowhere';
    await vi.waitFor(() => expect(textOf(element)).toContain('Teams'));
    expect(byTag(element, 'status-view')[0]).toMatchObject({ kind: 'not-found' });
  });

  it('shows an error in the place of a page that throws, and the next page works', async () => {
    const report = vi.spyOn(globalThis, 'reportError').mockImplementation(() => {});
    const element = open('#/broken');

    await vi.waitFor(() => expect(byTag(element, 'status-view')[0]).toMatchObject({ kind: 'error' }));
    expect(report).toHaveBeenCalledOnce();
    window.location.hash = '#/teams';
    await vi.waitFor(() => expect(textOf(element)).toContain('Go!'));
    report.mockRestore();
  });

  it('opens a form of the app\'s own in the dialog of "New"', async () => {
    const element = open('#/');

    await vi.waitFor(() => expect(kitOfHome).toBeDefined());

    const done = kitOfHome?.flows.create(player);

    await vi.waitFor(() => expect(document.querySelector('.own-form')).not.toBeNull());
    expect(element.contains(document.querySelector('.own-form'))).toBe(true);

    // The app goes: nobody waits for its dialog.
    element.remove();
    expect(await done).toBeUndefined();
  });

  it('starts anew when it is put back', async () => {
    const element = open('#/teams');

    await vi.waitFor(() => expect(textOf(element)).toContain('Go!'));
    element.remove();
    expect(element.childNodes).toHaveLength(0);
    document.body.append(element);
    await vi.waitFor(() => expect(textOf(element)).toContain('Go!'));
  });
});
