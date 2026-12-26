import type { AppHost } from '../../src/main/apps.js';

export { cityOf, differenceOf, loadZones };

/** The city a time zone is named after: `America/New_York` is "New York". */
function cityOf(timeZone: string): string {
  return timeZone.slice(timeZone.lastIndexOf('/') + 1).replaceAll('_', ' ');
}

// A time zone's distance from UTC at a moment, in minutes: read from its name as an offset (`GMT+05:30`, `GMT`).
function offsetOf(timeZone: string, moment: Date): number {
  const name = new Intl.DateTimeFormat('en-US', { timeZone, timeZoneName: 'longOffset' })
    .formatToParts(moment)
    .find(({ type }) => type === 'timeZoneName')?.value ?? '';

  const [, sign, hours, minutes] = /^GMT([+-])(\d{2}):(\d{2})/.exec(name) ?? [];

  return sign === undefined ? 0 : (sign === '-' ? -1 : 1) * (Number(hours) * 60 + Number(minutes));
}

/** How far a time zone is ahead of another one at a moment, as the user reads it: `+8 h`, `−3:30 h`; `''`: not. */
function differenceOf(timeZone: string, from: string, moment: Date): string {
  const minutes = offsetOf(timeZone, moment) - offsetOf(from, moment);

  if (minutes === 0) {
    return '';
  }

  const rest = Math.abs(minutes) % 60;

  return `${minutes < 0 ? '−' : '+'}${Math.floor(Math.abs(minutes) / 60)}${
    rest === 0 ? '' : `:${String(rest).padStart(2, '0')}`
  } h`;
}

/** The time zones of the user's cities in the tenant, in the order they were added. */
async function loadZones({ supabase, tenant }: Pick<AppHost, 'supabase' | 'tenant'>): Promise<string[]> {
  const { data, error } = await supabase
    .from('world_clock_cities')
    .select('time_zone')
    .eq('tenant_id', tenant.id)
    .order('created_at')
    .overrideTypes<{ time_zone: string }[]>();

  if (error) {
    throw new Error(error.message);
  }

  return data.map((row) => row.time_zone);
}
