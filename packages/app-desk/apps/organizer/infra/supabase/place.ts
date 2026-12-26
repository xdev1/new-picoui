import type { SupabaseClient } from '@supabase/supabase-js';

export type { Place };

/** Where the organizer's Supabase sources ask: the page's client, the tenant, and the user's time zone. */
type Place = {
  client: SupabaseClient;
  tenantId: string;
  /** An IANA name: the times of the mail are the clock's there. */
  timeZone: string;
};
