import type { AppElement, AppHost } from 'app-api';

import type { City } from './cities.js';
import { cities } from './cities.js';
import type { ClockSettings } from './clock-settings.js';
import { defaultSettings, loadSettings } from './clock-settings.js';
import { create } from './ui.js';

export { WorldClockElement };

const texts = {
  en: {
    heading: 'World clock',
    greeting: (name: string) => `Hello ${name}, this is the time elsewhere.`,
    noCities: 'No city is chosen in the settings of this app.',
    newNote: 'New note',
    noteTitle: (city: string) => `Call ${city}`,
  },
  de: {
    heading: 'Weltzeituhr',
    greeting: (name: string) => `Hallo ${name}, so spät ist es anderswo.`,
    noCities: 'In den Einstellungen dieser App ist keine Stadt gewählt.',
    newNote: 'Neue Notiz',
    noteTitle: (city: string) => `Anruf in ${city}`,
  },
} as const;

/** The app's element, without any framework: rendered anew when the shell changes, the times every second. */
class WorldClockElement extends HTMLElement implements AppElement {
  host!: AppHost;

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
    const settings = await loadSettings(this.host).catch((error: unknown) => {
      console.error('The settings could not be loaded.', error);

      return defaultSettings;
    });

    // Another app was chosen meanwhile.
    if (signal.aborted) {
      return;
    }

    let showTimes = this.#render(settings);

    const timer = setInterval(() => showTimes(), 1000);

    const unsubscribe = this.host.onChange(() => {
      showTimes = this.#render(settings);
    });

    signal.addEventListener('abort', () => {
      clearInterval(timer);
      unsubscribe();
    });
  }

  // Renders the app, and returns the function that brings its times up to date.
  #render(settings: ClockSettings): () => void {
    const { theme, locale, user } = this.host;
    const language = new Intl.Locale(locale).language === 'de' ? 'de' : 'en';
    const cards = cities
      .filter(({ timeZone }) => settings.timeZones.includes(timeZone))
      .map((city) => this.#createCard(city, language, settings));

    const { heading, greeting, noCities } = texts[language];

    this.replaceChildren(
      create(
        'world-clock-app-root',
        { theme, i18n: { currentLocale: () => locale, translate: () => null } },
        create(
          'world-clock-app-frame',
          { heading, hideBreadcrumb: true },
          create(
            'world-clock-stack',
            {},
            create('world-clock-text', {}, cards.length === 0 ? noCities : greeting(user.name)),
            create('world-clock-grid', {}, ...cards.map(({ element }) => element)),
          ),
        ),
      ),
    );

    const showTimes = () => cards.forEach(({ showTime }) => showTime());

    showTimes();

    return showTimes;
  }

  #createCard({ name, timeZone }: City, language: keyof typeof texts, settings: ClockSettings) {
    const { locale, open } = this.host;
    const { newNote, noteTitle } = texts[language];
    const { hourFormat, showsSeconds } = settings;

    const time = new Intl.DateTimeFormat(locale, {
      timeZone,
      timeStyle: showsSeconds ? 'medium' : 'short',
      ...(hourFormat === 'language' ? {} : { hourCycle: hourFormat === '24' ? 'h23' : 'h12' }),
    });

    const day = new Intl.DateTimeFormat(locale, { timeZone, weekday: 'long', day: 'numeric', month: 'long' });
    const timeText = create('world-clock-heading', { level: 3 });
    const dayText = create('world-clock-text');
    const title = encodeURIComponent(noteTitle(name[language]));

    // Another app's URL: this app knows nothing else of the notes.
    const button = create('world-clock-button', {
      slot: 'actions',
      size: 'small',
      variant: 'subtle',
      onclick: () => open(`/notes/new?title=${title}`),
    }, newNote);

    return {
      element: create('world-clock-card', { heading: name[language] }, button, timeText, dayText),
      showTime: () => {
        const now = new Date();

        timeText.textContent = time.format(now);
        dayText.textContent = day.format(now);
      },
    };
  }
}
