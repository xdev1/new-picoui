import type { NavTreeItem } from 'picoui';

import type { AppRecord } from './apps.js';
import { client, rowsOf } from './apps.js';
import { settingsIcons } from './settings-icons.js';

export type { AppPlacement };
export { appIdOf, loadPins, navigationItems, placementsOf, saveNavigation, savePins };

/** Where an app is in a tenant's top bar. */
type AppPlacement = {
  /** The app's id. */
  app: string;
  /** The name of the bar's menu it is in; `''`: directly in the bar. */
  group: string;
  /** The name of its folder in that menu; `''`: none. */
  folder: string;
};

/** Before the id of an item that is a pinned app's second one, at its place in a menu. */
const MENU_COPY = 'menu:';

/**
 * A tenant's navigation as the administrators saved it, made whole for these apps: every app once, in the bar's
 * order; one that was not placed comes last, directly in the bar, by its name.
 */
function placementsOf(navigation: unknown, apps: readonly AppRecord[]): AppPlacement[] {
  const placed = new Map<string, AppPlacement>();

  for (const entry of Array.isArray(navigation) ? navigation : []) {
    const { app, group, folder } = (typeof entry === 'object' && entry !== null ? entry : {}) as Record<
      string,
      unknown
    >;

    if (typeof app === 'string' && !placed.has(app) && apps.some(({ id }) => id === app)) {
      placed.set(app, {
        app,
        group: typeof group === 'string' ? group.trim() : '',
        folder: typeof folder === 'string' ? folder.trim() : '',
      });
    }
  }

  const rest = apps
    .filter(({ id }) => !placed.has(id))
    .sort((first, second) => first.name.localeCompare(second.name))
    .map(({ id }) => ({ app: id, group: '', folder: '' }));

  return [...placed.values(), ...rest];
}

/**
 * The items of a user's navigation in a tenant: the apps they pinned first, directly in the bar, then the
 * tenant's structure. A pinned app stays in its menu too, as a second item (see `appIdOf`): the menus are the
 * same for everybody. An app of a menu has a button that pins it or takes the pin away (`togglePin`).
 */
function navigationItems(
  slug: string,
  apps: readonly AppRecord[],
  navigation: unknown,
  pinned: readonly string[],
  togglePin: (appId: string) => void,
): NavTreeItem[] {
  const appOf = (id: string) => apps.find((app) => app.id === id);
  const placements = placementsOf(navigation, apps);

  // Only an app in a menu is pinned: one directly in the bar is there already, and a pin of it counts for nothing.
  const inMenu = new Set(placements.filter(({ group }) => group !== '').map(({ app }) => app));
  const pins = [...new Set(pinned)].filter((id) => inMenu.has(id)).flatMap((id) => appOf(id) ?? []);

  // An app of a menu has the pin, also at its entry in front: the bar's menus show it, and the navigation of a
  // narrow window.
  const itemOf = (app: AppRecord, id: string, group: string, folder: string): NavTreeItem => ({
    id,
    label: app.name,
    description: app.description,
    href: `/${slug}/${app.id}`,
    ...(app.icon ? { icon: app.icon } : {}),
    ...(group ? { group } : {}),
    ...(folder ? { folder } : {}),
    ...(inMenu.has(app.id)
      ? {
        action: {
          icon: settingsIcons.pin,
          label: pins.includes(app) ? 'Unpin from the bar' : 'Pin to the bar',
          pressed: pins.includes(app),
          onSelect: () => togglePin(app.id),
        },
      }
      : {}),
  });

  const structure = placements.map(({ app: id, group, folder }) => {
    const app = appOf(id)!;

    return itemOf(app, pins.includes(app) ? MENU_COPY + id : id, group, folder);
  });

  return [...pins.map((app) => itemOf(app, app.id, '', '')), ...structure];
}

/** The app of an item of `navigationItems()`, by the item's id. */
function appIdOf(itemId: string): string {
  return itemId.startsWith(MENU_COPY) ? itemId.slice(MENU_COPY.length) : itemId;
}

async function saveNavigation(tenantId: string, placements: readonly AppPlacement[]): Promise<void> {
  rowsOf(await client().from('tenants').update({ navigation: placements }).eq('id', tenantId).select('id'));
}

/** The apps a user pinned in a tenant. */
async function loadPins(tenantId: string, userId: string): Promise<string[]> {
  const rows = rowsOf(
    await client().from('navigation_pins').select('apps').eq('tenant_id', tenantId).eq('user_id', userId),
  ) as readonly { apps: string[] }[];

  return rows[0]?.apps ?? [];
}

async function savePins(tenantId: string, userId: string, apps: readonly string[]): Promise<void> {
  rowsOf(
    await client().from('navigation_pins').upsert({ tenant_id: tenantId, user_id: userId, apps }).select('user_id'),
  );
}
