import type { SupabaseClient } from '@supabase/supabase-js';

import type { CatalogPort } from '../../ports.js';
import { rowsOf, voidOf } from './client.js';

export { catalogOf };

/** The tables `apps` and `app_dependencies`. */
function catalogOf(client: SupabaseClient): CatalogPort {
  return {
    async list() {
      const [apps, dependencies] = await Promise.all([
        client.from('apps').select('id, name, description, icon, module, admin, fileHandlers:file_handlers').order(
          'name',
        ),
        client.from('app_dependencies').select('app_id, depends_on'),
      ]);

      const needed = Map.groupBy(rowsOf(dependencies), (row) => row.app_id as string);

      return rowsOf(apps).map((app) => ({
        ...app,
        dependencies: (needed.get(app.id) ?? []).map((row) => row.depends_on as string),
      }));
    },

    async register(app) {
      // 23505: Postgres' unique violation.
      const { fileHandlers, ...row } = app;

      voidOf(await client.rpc('register_app', { ...row, file_handlers: fileHandlers }), {
        '23505': `An app "${app.id}" is registered already.`,
      });
    },

    async remove(appId) {
      // 23503: Postgres' foreign key violation, here of an app that needs this one.
      voidOf(await client.from('apps').delete().eq('id', appId), {
        '23503': 'Another app of the catalog needs it.',
      });
    },
  };
}
