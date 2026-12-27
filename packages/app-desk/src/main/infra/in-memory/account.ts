import type { DashboardPort, NavigationPort, ProfilesPort, SettingsPort } from '../../ports.js';
import type { Store } from './store.js';
import { adminOf, later, signedIn } from './store.js';

export { dashboardOf, navigationOf, profilesOf, settingsOf };

/** The profiles of the accounts in memory; a picture is a URL of the page's own (an object URL). */
function profilesOf(store: Store): ProfilesPort {
  const own = (userId: string) => {
    const account = store.accounts.find(({ id }) => id === userId);

    if (!account || signedIn(store) !== userId) {
      throw new Error('A profile is changed only by its account.');
    }

    return account;
  };

  return {
    load: (userId) =>
      later(() => {
        const account = store.accounts.find(({ id }) => id === userId);

        return { name: account?.name ?? '', picture: account?.picture ?? '' };
      }),

    saveName: (userId, name) =>
      later(() => {
        own(userId).name = name;
      }),

    savePicture: (userId, file) =>
      later(() => {
        const account = own(userId);

        if (account.picture) {
          URL.revokeObjectURL(account.picture);
        }

        account.picture = file ? URL.createObjectURL(file) : '';
      }),
  };
}

/** The users' settings in memory, each read and written only by its user. */
function settingsOf(store: Store): SettingsPort {
  return {
    load: () => later(() => store.settings.get(signedIn(store)) ?? null),

    save: (userId, settings) =>
      later(() => {
        store.settings.set(userId, { ...store.settings.get(userId), ...settings });
      }),

    saveLastPath: (userId, path) =>
      later(() => {
        store.settings.set(userId, { ...store.settings.get(userId), last_path: path });
      }),
  };
}

/** The users' own dashboards in memory. */
function dashboardOf(store: Store): DashboardPort {
  return {
    layout: (tenantId, userId) =>
      later(() => {
        const layout = store.layouts.get(`${tenantId}/${userId}`);

        return { cards: [...(layout?.cards ?? [])], hidden: [...(layout?.hidden ?? [])] };
      }),

    saveLayout: (tenantId, userId, { cards, hidden }) =>
      later(() => {
        store.layouts.set(`${tenantId}/${userId}`, { cards: [...cards], hidden: [...hidden] });
      }),
  };
}

/** The tenants' structures and the users' pins in memory. */
function navigationOf(store: Store): NavigationPort {
  return {
    save: (tenantId, placements) =>
      later(() => {
        adminOf(store, tenantId, 'Only administrators change the navigation.');
        store.tenants.find(({ id }) => id === tenantId)!.navigation = placements.map((placement) => ({ ...placement }));
      }),

    pins: (tenantId, userId) => later(() => [...(store.pins.get(`${tenantId}/${userId}`) ?? [])]),

    savePins: (tenantId, userId, appIds) =>
      later(() => {
        store.pins.set(`${tenantId}/${userId}`, [...appIds]);
      }),
  };
}
