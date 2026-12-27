import type { CitiesPort, City } from '../ports.js';
import { NAME_LIMIT } from '../ports.js';

export { citiesOf };

/** The cities a user starts with in a tenant. */
const firstCities = ['America/New_York', 'Europe/London', 'Asia/Tokyo'] as const;

/** Every user's cities in the page's memory, by the tenant's id, `/` and the user's: gone with the page. */
const cities = new Map<string, City[]>();

function citiesOf(tenantId: string, userId: string): CitiesPort {
  const own = cities.getOrInsertComputed(
    `${tenantId}/${userId}`,
    () => firstCities.map((timeZone) => ({ id: crypto.randomUUID(), timeZone, name: '' })),
  );

  const checked = (name: string) => {
    if (name.length > NAME_LIMIT) {
      throw new Error(`A name has at most ${NAME_LIMIT} characters.`);
    }

    return name;
  };

  return {
    async list() {
      return own.map((city) => ({ ...city }));
    },

    async add(timeZone, name) {
      const id = crypto.randomUUID();

      own.push({ id, timeZone, name: checked(name) });

      return id;
    },

    async remove(id) {
      const index = own.findIndex((city) => city.id === id);

      if (index >= 0) {
        own.splice(index, 1);
      }
    },

    async rename(id, name) {
      const city = own.find((one) => one.id === id);

      if (city) {
        city.name = checked(name);
      }
    },

    async reorder(ids) {
      const placeOf = ({ id }: City) => {
        const place = ids.indexOf(id);

        return place < 0 ? ids.length : place;
      };

      own.sort((one, other) => placeOf(one) - placeOf(other));
    },
  };
}
