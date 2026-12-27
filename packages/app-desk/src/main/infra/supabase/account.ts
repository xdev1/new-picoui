import type { SupabaseClient } from '@supabase/supabase-js';

import type { DashboardPort, NavigationPort, ProfilesPort, SettingsPort } from '../../ports.js';
import { rowsOf, voidOf } from './client.js';

export { dashboardOf, navigationOf, profilesOf, settingsOf };

/** The bucket of the profiles' pictures, public; a user's are in the folder of their id. */
const AVATARS = 'avatars';

/** The table `profiles`, and the pictures in Supabase Storage. */
function profilesOf(client: SupabaseClient): ProfilesPort {
  return {
    async load(userId) {
      const rows = rowsOf(await client.from('profiles').select('name, picture').eq('user_id', userId));

      return {
        name: (rows[0]?.name as string | undefined) ?? '',
        picture: (rows[0]?.picture as string | undefined) ?? '',
      };
    },

    async saveName(userId, name) {
      rowsOf(await client.from('profiles').update({ name }).eq('user_id', userId).select('user_id'));
    },

    async savePicture(userId, file) {
      const bucket = client.storage.from(AVATARS);
      const before = await bucket.list(userId);
      let picture = '';

      if (file) {
        // A new name each time: the URL changes, so no browser shows the picture before.
        const path = `${userId}/${crypto.randomUUID()}`;

        voidOf(await bucket.upload(path, file, { contentType: file.type }));
        picture = bucket.getPublicUrl(path).data.publicUrl;
      }

      rowsOf(await client.from('profiles').update({ picture }).eq('user_id', userId).select('user_id'));

      if (before.data && before.data.length > 0) {
        await bucket.remove(before.data.map(({ name }) => `${userId}/${name}`));
      }
    },
  };
}

/** The table `user_settings`: a row per user, which only that user reads. */
function settingsOf(client: SupabaseClient): SettingsPort {
  return {
    async load() {
      const { data, error } = await client.from('user_settings').select('*').maybeSingle();

      voidOf({ error });

      return data;
    },

    async save(userId, settings) {
      voidOf(
        await client
          .from('user_settings')
          .upsert({ user_id: userId, ...settings, default_tenant: settings.default_tenant || null }),
      );
    },

    async saveLastPath(userId, path) {
      await client.from('user_settings').upsert({ user_id: userId, last_path: path });
    },
  };
}

/** The users' own dashboards (`dashboard_layouts`). */
function dashboardOf(client: SupabaseClient): DashboardPort {
  return {
    async layout(tenantId, userId) {
      const rows = rowsOf(
        await client.from('dashboard_layouts').select('cards, hidden').eq('tenant_id', tenantId).eq('user_id', userId),
      ) as readonly { cards: string[]; hidden: string[] }[];

      return { cards: rows[0]?.cards ?? [], hidden: rows[0]?.hidden ?? [] };
    },

    async saveLayout(tenantId, userId, { cards, hidden }) {
      rowsOf(
        await client
          .from('dashboard_layouts')
          .upsert({ tenant_id: tenantId, user_id: userId, cards, hidden })
          .select('user_id'),
      );
    },
  };
}

/** A tenant's structure (`tenants.navigation`) and the users' pins (`navigation_pins`). */
function navigationOf(client: SupabaseClient): NavigationPort {
  return {
    async save(tenantId, placements) {
      rowsOf(await client.from('tenants').update({ navigation: placements }).eq('id', tenantId).select('id'));
    },

    async pins(tenantId, userId) {
      const rows = rowsOf(
        await client.from('navigation_pins').select('apps').eq('tenant_id', tenantId).eq('user_id', userId),
      ) as readonly { apps: string[] }[];

      return rows[0]?.apps ?? [];
    },

    async savePins(tenantId, userId, appIds) {
      rowsOf(
        await client
          .from('navigation_pins')
          .upsert({ tenant_id: tenantId, user_id: userId, apps: appIds })
          .select('user_id'),
      );
    },
  };
}
