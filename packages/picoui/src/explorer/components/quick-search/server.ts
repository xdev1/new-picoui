import type { QuickSearchItem } from '../../../main/index.js';
import { icons } from '../../icons.js';

export { findCustomers };

// A made-up server of the quick search's page.

const ANSWER_MS = 400;

const customers = [
  ['c1', 'Adler Logistik GmbH', 'Hamburg'],
  ['c2', 'Bergmann & Söhne', 'München'],
  ['c3', 'Boardwalk Media', 'Berlin'],
  ['c4', 'Hansa Board Services', 'Bremen'],
  ['c5', 'Meyer Werkzeugbau', 'Stuttgart'],
  ['c6', 'Nordlicht Energie', 'Kiel'],
] as const;

// The customers whose name or city has the text, after a moment; an aborted request rejects.
function findCustomers(query: string, signal: AbortSignal): Promise<QuickSearchItem[]> {
  const text = query.toLowerCase();

  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      resolve(
        customers
          .filter(([, name, city]) => `${name} ${city}`.toLowerCase().includes(text))
          .map(([id, name, city]) => ({
            id,
            label: name,
            description: city,
            icon: icons.building,
            group: 'Customers',
          })),
      );
    }, ANSWER_MS);

    signal.addEventListener('abort', () => {
      clearTimeout(timer);
      reject(signal.reason);
    });
  });
}
