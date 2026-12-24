export type { City };
export { cities };

type City = {
  readonly name: { readonly en: string; readonly de: string };
  readonly timeZone: string;
};

const cities: readonly City[] = [
  { name: { en: 'San Francisco', de: 'San Francisco' }, timeZone: 'America/Los_Angeles' },
  { name: { en: 'New York', de: 'New York' }, timeZone: 'America/New_York' },
  { name: { en: 'London', de: 'London' }, timeZone: 'Europe/London' },
  { name: { en: 'Berlin', de: 'Berlin' }, timeZone: 'Europe/Berlin' },
  { name: { en: 'New Delhi', de: 'Neu-Delhi' }, timeZone: 'Asia/Kolkata' },
  { name: { en: 'Tokyo', de: 'Tokio' }, timeZone: 'Asia/Tokyo' },
];
