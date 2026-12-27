import type { SupabaseClient } from '@supabase/supabase-js';

import type { CitiesPort } from '../ports.js';

export { citiesOf };

/** The table `world_clock_cities`: its row-level rules give and take only the user's own rows. */
function citiesOf(client: SupabaseClient, tenantId: string): CitiesPort {
  return {
    async list() {
      const { data, error } = await client
        .from('world_clock_cities')
        .select('time_zone')
        .eq('tenant_id', tenantId)
        .order('position')
        .order('created_at')
        .overrideTypes<{ time_zone: string }[]>();

      if (error) {
        throw new Error(error.message);
      }

      return data.map((row) => row.time_zone);
    },

    async add(timeZone) {
      // After the others: their number is the next position.
      const { count, error: countError } = await client
        .from('world_clock_cities')
        .select('id', { count: 'exact', head: true })
        .eq('tenant_id', tenantId);

      if (countError) {
        throw new Error(countError.message);
      }

      const { error } = await client
        .from('world_clock_cities')
        .insert({ tenant_id: tenantId, time_zone: timeZone, position: count ?? 0 });

      if (error) {
        throw new Error(error.message);
      }
    },

    async remove(timeZone) {
      const { error } = await client
        .from('world_clock_cities')
        .delete()
        .eq('tenant_id', tenantId)
        .eq('time_zone', timeZone);

      if (error) {
        throw new Error(error.message);
      }
    },

    async reorder(timeZones) {
      const { error } = await client.rpc('world_clock_reorder', { tenant: tenantId, time_zones: timeZones });

      if (error) {
        throw new Error(error.message);
      }
    },
  };
}
