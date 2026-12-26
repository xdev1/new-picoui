import type { OrganizerSources } from '../../../../picoui-demo-apps/src/main/organizer/app/sources.js';
import { createSampleAccountSource } from '../../../../picoui-demo-apps/src/main/organizer/infra/sample-account-source.js';
import { createSampleCalendarSource } from '../../../../picoui-demo-apps/src/main/organizer/infra/sample-calendar-source.js';
import { createSampleContactSource } from '../../../../picoui-demo-apps/src/main/organizer/infra/sample-contact-source.js';
import { createSampleMailSource } from '../../../../picoui-demo-apps/src/main/organizer/infra/sample-mail-source.js';

export { sourcesOf };

/** Every user's organizer in the page's memory, by the tenant's id, `/` and the user's: gone with the page. */
const organizers = new Map<string, OrganizerSources>();

/**
 * The organizer in the page's memory: the made-up mail, accounts, address books and calendars of picoui's demo
 * app, each user's own per tenant, the same for the app and its card.
 */
function sourcesOf(tenantId: string, userId: string): OrganizerSources {
  return organizers.getOrInsertComputed(`${tenantId}/${userId}`, () => ({
    mail: createSampleMailSource(),
    accounts: createSampleAccountSource(),
    contacts: createSampleContactSource(),
    calendar: createSampleCalendarSource(),
  }));
}
