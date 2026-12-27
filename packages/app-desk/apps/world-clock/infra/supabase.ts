import type { SupabaseClient } from '@supabase/supabase-js';

import type { CitiesPort } from '../ports.js';

export { citiesOf };

/** The table `world_clock_cities`: its row-level rules give and take only the user's own rows. */
function citiesOf(client: SupabaseClient, tenantId: string): CitiesPort {
  return {
    async list() {
      const { data, error } = await client
        .from('world_clock_cities')
        .select('id, time_zone, label')
        .eq('tenant_id', tenantId)
        .order('position')
        .order('created_at')
        .overrideTypes<{ id: string; time_zone: string; label: string }[]>();

      if (error) {
        throw new Error(error.message);
      }

      return data.map((row) => ({ id: row.id, timeZone: row.time_zone, name: row.label }));
    },

    async add(timeZone, name) {
      // After the others: their number is the next position.
      const { count, error: countError } = await client
        .from('world_clock_cities')
        .select('id', { count: 'exact', head: true })
        .eq('tenant_id', tenantId);

      if (countError) {
        throw new Error(countError.message);
      }

      const { data, error } = await client
        .from('world_clock_cities')
        .insert({ tenant_id: tenantId, time_zone: timeZone, label: name, position: count ?? 0 })
        .select('id')
        .single()
        .overrideTypes<{ id: string }>();

      if (error) {
        throw new Error(error.message);
      }

      return data.id;
    },

    async remove(id) {
      const { error } = await client.from('world_clock_cities').delete().eq('id', id);

      if (error) {
        throw new Error(error.message);
      }
    },

    async rename(id, name) {
      const { error } = await client.from('world_clock_cities').update({ label: name }).eq('id', id);

      if (error) {
        throw new Error(error.message);
      }
    },

    async reorder(ids) {
      const { error } = await client.rpc('world_clock_reorder', { tenant: tenantId, cities: ids });

      if (error) {
        throw new Error(error.message);
      }
    },
  };
}
