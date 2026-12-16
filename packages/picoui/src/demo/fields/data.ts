import { constant } from '../../main/components/shared/utils.js';
import type { FieldOption } from '../../main/index.js';

export { countries, languages, loadPeople };

// Made-up options of the choice fields' examples.

const languages: readonly FieldOption[] = constant([
  { value: 'de', label: 'German' },
  { value: 'en', label: 'English' },
  { value: 'fr', label: 'French' },
  { value: 'it', label: 'Italian' },
  { value: 'es', label: 'Spanish' },
]);

const countries: readonly FieldOption[] = [
  'Austria',
  'Belgium',
  'Denmark',
  'Finland',
  'France',
  'Germany',
  'Ireland',
  'Italy',
  'Netherlands',
  'Norway',
  'Portugal',
  'Spain',
  'Sweden',
  'Switzerland',
].map((label) => ({ value: label.toLowerCase(), label }));

const people: readonly FieldOption[] = [
  ['Ada Brooks', 'Finance'],
  ['Ben Carter', 'Sales'],
  ['Clara Diaz', 'Engineering'],
  ['David Evans', 'Engineering'],
  ['Emma Fischer', 'Human resources'],
  ['Felix Gray', 'Legal'],
  ['Grace Hall', 'Marketing'],
  ['Henry Iversen', 'Sales'],
  ['Isabel Jones', 'Finance'],
  ['Jane Doe', 'Engineering'],
  ['John Roe', 'Legal'],
].map(([label, department], index) => ({ value: `u${index + 1}`, label: label!, description: department }));

// A made-up server: the people whose name contains the text, after 400 ms; "fail" fails.
function loadPeople(query: string, signal: AbortSignal): Promise<readonly FieldOption[]> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      if (query.trim().toLowerCase() === 'fail') {
        reject(new Error('The made-up server failed.'));
      } else {
        resolve(people.filter((person) => person.label.toLowerCase().includes(query.trim().toLowerCase())));
      }
    }, 400);

    signal.addEventListener('abort', () => {
      clearTimeout(timer);
      reject(signal.reason);
    });
  });
}
