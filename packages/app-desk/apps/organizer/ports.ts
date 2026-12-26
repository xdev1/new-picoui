import type { OrganizerSources } from '../../../picoui-demo-apps/src/main/organizer/app/sources.js';
import type { AppHost } from '../../src/main/apps.js';

export { sourcesOf };

/**
 * The organizer's sources on the backend the app runs on: only its adapter is loaded. Its ports are the wrapped
 * app's own (`MailSource`, `AccountSource`, `ContactSource`, `CalendarSource` of its `domain/`).
 */
async function sourcesOf(
  { backend, tenant, user, timeZone }: Pick<AppHost, 'backend' | 'tenant' | 'user' | 'timeZone'>,
): Promise<OrganizerSources> {
  return backend.kind === 'supabase'
    ? (await import('./infra/supabase/index.js')).sourcesOf({ client: backend.client, tenantId: tenant.id, timeZone })
    : (await import('./infra/in-memory.js')).sourcesOf(tenant.id, user.id);
}
