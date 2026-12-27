import type { CitiesPort } from '../ports.js';

export { citiesOf };

/** The cities a user starts with in a tenant. */
const firstCities = ['America/New_York', 'Europe/London', 'Asia/Tokyo'] as const;

/** Every user's cities in the page's memory, by the tenant's id, `/` and the user's: gone with the page. */
const cities = new Map<string, string[]>();

function citiesOf(tenantId: string, userId: string): CitiesPort {
  const own = cities.getOrInsertComputed(`${tenantId}/${userId}`, () => [...firstCities]);

  return {
    async list() {
      return [...own];
    },

    async add(timeZone) {
      if (own.includes(timeZone)) {
        throw new Error('This city is there already.');
      }

      own.push(timeZone);
    },

    async remove(timeZone) {
      const index = own.indexOf(timeZone);

      if (index >= 0) {
        own.splice(index, 1);
      }
    },

    async reorder(timeZones) {
      const placeOf = (timeZone: string) => {
        const place = timeZones.indexOf(timeZone);

        return place < 0 ? timeZones.length : place;
      };

      own.sort((one, other) => placeOf(one) - placeOf(other));
    },
  };
}
