import type { AppElement, AppHost } from 'app-api';

import { cities } from './cities.js';
import type { ClockSettings, HourFormat } from './clock-settings.js';
import { hourFormats, loadSettings } from './clock-settings.js';
import { create } from './ui.js';

export { SettingsElement };

const texts = {
  en: {
    clocks: 'Clocks',
    cities: 'Cities',
    hourFormat: 'Show the time',
    hourFormats: { language: 'As in my language', 24: '24 hours', 12: 'AM and PM' },
    seconds: 'Show the seconds',
    notSaved: 'Not saved. Please try again.',
    notLoaded: 'The settings could not be loaded. Please try again later.',
  },
  de: {
    clocks: 'Uhren',
    cities: 'Städte',
    hourFormat: 'Uhrzeit anzeigen',
    hourFormats: { language: 'Wie in meiner Sprache', 24: '24 Stunden', 12: 'AM und PM' },
    seconds: 'Sekunden anzeigen',
    notSaved: 'Nicht gespeichert. Bitte versuche es noch einmal.',
    notLoaded: 'Die Einstellungen konnten nicht geladen werden. Bitte versuche es später noch einmal.',
  },
} as const;

/** The app's settings, shown by the app "Settings": a choice is saved at once. */
class SettingsElement extends HTMLElement implements AppElement {
  host!: AppHost;

  // `undefined`: they could not be loaded.
  #settings: ClockSettings | undefined;
  #end: (() => void) | undefined;

  connectedCallback(): void {
    const connection = new AbortController();

    this.#end = () => connection.abort();
    void this.#start(connection.signal);
  }

  disconnectedCallback(): void {
    this.#end?.();
    this.replaceChildren();
  }

  async #start(signal: AbortSignal): Promise<void> {
    this.#settings = await loadSettings(this.host).catch((error: unknown) => {
      console.error('The settings could not be loaded.', error);

      return undefined;
    });

    if (!signal.aborted) {
      this.#render();
      signal.addEventListener('abort', this.host.onChange(() => this.#render()));
    }
  }

  #render(): void {
    const { theme, locale } = this.host;
    const language = new Intl.Locale(locale).language === 'de' ? 'de' : 'en';

    this.replaceChildren(
      create(
        'world-clock-app-root',
        { theme, i18n: { currentLocale: () => locale, translate: () => null } },
        this.#settings === undefined
          ? create('world-clock-text', {}, texts[language].notLoaded)
          : this.#createForm(this.#settings, language),
      ),
    );
  }

  #createForm({ timeZones, hourFormat, showsSeconds }: ClockSettings, language: keyof typeof texts): HTMLElement {
    const t = texts[language];

    // The last choice's result is the one that shows.
    const save = async (field: { error: string }, changes: Partial<ClockSettings>) => {
      this.#settings = { ...this.#settings!, ...changes };

      try {
        await this.host.settings.save(changes);
        field.error = '';
      } catch (error) {
        console.error('The settings could not be saved.', error);
        field.error = t.notSaved;
      }
    };

    const cityGroup = create('world-clock-checkbox-group', {
      label: t.cities,
      options: cities.map(({ name, timeZone }) => ({ value: timeZone, label: name[language] })),
      values: timeZones,
      onchange: () => void save(cityGroup, { timeZones: cityGroup.values }),
    });

    const hourGroup = create('world-clock-radio-group', {
      label: t.hourFormat,
      options: hourFormats.map((value) => ({ value, label: t.hourFormats[value] })),
      value: hourFormat,
      // One of the options above.
      onchange: () => void save(hourGroup, { hourFormat: hourGroup.value as HourFormat }),
    });

    const secondsSwitch = create('world-clock-switch', {
      label: t.seconds,
      checked: showsSeconds,
      onchange: () => void save(secondsSwitch, { showsSeconds: secondsSwitch.checked }),
    });

    return create(
      'world-clock-form-layout',
      { labels: 'aside' },
      create('world-clock-form-section', { heading: t.clocks }, cityGroup, hourGroup, secondsSwitch),
    );
  }
}
