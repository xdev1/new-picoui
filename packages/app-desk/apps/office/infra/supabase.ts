import type { SupabaseClient } from '@supabase/supabase-js';

import type { OfficePort, OfficeSession } from '../ports.js';

export { officeOf };

/** The table `office_settings`, and the gateway (the Edge Function `office-gateway`), which signs what is opened. */
function officeOf(client: SupabaseClient, tenantId: string): OfficePort {
  return {
    async settings() {
      const { data, error } = await client
        .from('office_settings')
        .select('server, has_secret, chat')
        .eq('tenant_id', tenantId)
        .maybeSingle()
        .overrideTypes<{ server: string; has_secret: boolean; chat: boolean }>();

      if (error) {
        throw new Error(error.message);
      }

      return { server: data?.server ?? '', hasSecret: data?.has_secret ?? false, chat: data?.chat ?? false };
    },

    async saveSettings({ server, chat }, secret) {
      const { error } = await client.rpc('office_save_settings', { tenant: tenantId, server, secret, chat });

      if (error) {
        throw new Error(error.message);
      }
    },

    async open(fileId, look) {
      const query = new URLSearchParams({
        op: 'open',
        tenant: tenantId,
        file: fileId,
        language: look.language,
        locale: look.locale,
        dark: String(look.dark),
      });
      const { data, error } = await client.functions.invoke(`office-gateway?${query}`, { method: 'POST' });

      if (error) {
        // The gateway's own message, where it answered with one.
        const answer: { message?: string } | undefined = await error.context?.json?.().catch(() => undefined);

        throw new Error(answer?.message ?? 'The document could not be opened.');
      }

      return data as OfficeSession;
    },
  };
}
