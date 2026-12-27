import { css, html, LitElement, nothing } from 'lit';
import { repeat } from 'lit/directives/repeat.js';

import type { ComboFieldElement, FieldOption, TextFieldElement } from 'picoui';
import { DialogsController, ToastsController } from 'picoui';
import 'picoui/app-frame';
import 'picoui/badge';
import 'picoui/button';
import 'picoui/combo-field';
import 'picoui/grid';
import 'picoui/stack';
import 'picoui/status-view';
import 'picoui/text-field';
import 'picoui/tooltip';

import type { AppHost, AppManifest } from '../../src/main/apps.js';
import { cards } from './cards.js';
import { icons } from './icons.js';
import type { CitiesPort, City } from './ports.js';
import { citiesOf, NAME_LIMIT } from './ports.js';
import { movedTo, TileDrag } from './tile-drag.js';
import { cityOf, differenceOf, isNight } from './zones.js';

export { cards, manifest, WorldClockApp as element };

/** How long a tile takes to appear and to go, in milliseconds: a dialog's time. */
const FADE_TIME = 300;

const manifest: AppManifest = {
  id: 'world-clock',
  name: 'World clock',
  description: 'What time it is elsewhere: the cities you choose, beside your own time.',
  icon: icons.app,
};

/** What a city's tile is headed: the user's own name for it, else its time zone's city. */
const nameOf = ({ timeZone, name }: City) => name || cityOf(timeZone);

/**
 * The world clock: the time in the cities the user chose, each a tile, beside the user's own time. The cities are
 * each user's own, kept per workspace.
 */
class WorldClockApp extends LitElement {
  static override properties = {
    host: { attribute: false },
    cities: { state: true },
    now: { state: true },
    error: { state: true },
    announcement: { state: true },
  };

  static override styles = css`
    /* Nothing to select: the view is tiles to look at and to act on. */
    :host {
      display: block;
      height: 100%;
      user-select: none;
    }

    /* Not the host: the shell's rule for an app's element comes before the app's own for its host. */
    ui-app-frame {
      height: 100%;
    }

    .icon {
      display: block;
      width: 1.25em;
      height: 1.25em;
      background: currentcolor;
      mask: center / contain no-repeat;
    }

    ui-button .icon {
      width: 1.1em;
      height: 1.1em;
    }

    .page {
      box-sizing: border-box;
      padding-block-end: 1rem;
      overflow: auto;
      overscroll-behavior: none;
    }

    /* A city: a tile like the dashboard's numbers, tinted towards the corner with a faint sun or moon. */
    .city {
      --surface: var(--ui-color-background, Canvas);
      --tint: var(--ui-color-accent, currentcolor);
      position: relative;
      display: flex;
      flex-direction: column;
      min-width: 0;
      min-height: 7.5rem;
      padding: 0.625rem 1rem 0.75rem;
      overflow: hidden;
      border: 1px solid color-mix(in srgb, var(--tint) 14%, var(--ui-color-divider, transparent));
      border-radius: 0.75rem;
      background: linear-gradient(135deg, var(--surface) 55%, color-mix(in srgb, var(--tint) 16%, var(--surface)));
    }

    .city-top {
      display: flex;
      align-items: center;
      gap: 1px;
      min-height: 2rem;
    }

    .city-name {
      flex: 1;
      min-width: 0;
      margin-inline-end: 0.5rem;
      overflow: hidden;
      font-size: 0.875rem;
      font-weight: 600;
      white-space: nowrap;
      text-overflow: ellipsis;
    }

    .time {
      margin-block-start: 0.25rem;
      font-size: 1.875rem;
      font-weight: 650;
      font-variant-numeric: tabular-nums;
      line-height: 1.1;
      letter-spacing: -0.02em;
    }

    .day {
      margin-block-start: 0.125rem;
      font-size: 0.8125rem;
    }

    .difference {
      font-size: 0.8125rem;
      opacity: 0.65;
    }

    /* The sun or the moon, large and faint, in the tile's corner: only decoration. */
    .mark {
      position: absolute;
      inset-block-end: 0.375rem;
      inset-inline-end: 0.375rem;
      width: 3.25rem;
      height: 3.25rem;
      background: var(--tint);
      opacity: 0.14;
      mask: center / contain no-repeat;
      pointer-events: none;
    }

    /* A city of the user's is moved by dragging it, or with Alt and an arrow key. */
    .city[data-city] {
      cursor: grab;
    }

    .city:focus-visible {
      outline: 2px solid var(--tint);
      outline-offset: 2px;
    }

    /* While one is dragged, the others slide to the places they would have. */
    .city[data-sorting] {
      transition: transform 0.18s ease;
    }

    .city[data-dragging] {
      z-index: 1;
      box-shadow: 0 0.5rem 1.5rem color-mix(in srgb, black 22%, transparent);
      cursor: grabbing;
      transition: none;
    }

    @media (prefers-reduced-motion: reduce) {
      .city[data-sorting] {
        transition: none;
      }
    }

    .announcement {
      position: absolute;
      width: 1px;
      height: 1px;
      overflow: hidden;
      clip-path: inset(50%);
      white-space: nowrap;
    }

    /* Over the mark, to be clicked. */
    .city ui-tooltip,
    .city ui-badge {
      position: relative;
    }
  `;

  declare host: AppHost | null;
  /** The user's cities, in the user's order; `null`: not loaded yet. */
  declare cities: readonly City[] | null;
  /** The moment shown: a new one with every minute. */
  declare now: Date;
  declare error: string;
  /** What a screen reader hears after a city moved. */
  declare announcement: string;

  readonly #drag = new TileDrag({
    tiles: () => [...this.renderRoot.querySelectorAll<HTMLElement>('.city[data-city]')],
    moved: (from, to) => void this.#reorder(movedTo(this.cities ?? [], from, to)),
  });

  readonly #dialogs = new DialogsController(this);
  readonly #toasts = new ToastsController(this);

  #timer: ReturnType<typeof setInterval> | undefined;

  constructor() {
    super();

    this.host = null;
    this.cities = null;
    this.now = new Date();
    this.error = '';
    this.announcement = '';
  }

  override connectedCallback() {
    super.connectedCallback();

    // Looked at every second, so a new minute shows as it starts; rendered only then.
    this.#timer = setInterval(() => {
      const now = new Date();

      if (now.getMinutes() !== this.now.getMinutes()) {
        this.now = now;
      }
    }, 1000);

    // Not passive: a finger that drags a tile must not scroll.
    this.addEventListener('touchmove', this.#drag.touchMoved, { passive: false });
    this.addEventListener('keydown', this.#escape);

    void this.#change(async () => {});
  }

  override disconnectedCallback() {
    super.disconnectedCallback();
    clearInterval(this.#timer);
    this.removeEventListener('touchmove', this.#drag.touchMoved);
    this.removeEventListener('keydown', this.#escape);
    this.#drag.canceled();
  }

  override render() {
    const { host, cities } = this;

    if (this.error !== '') {
      return html`<ui-status-view kind="error" message=${this.error}></ui-status-view>`;
    }

    if (!host || cities === null) {
      return html``;
    }

    return html`
      <ui-app-frame
        heading="World clock"
        hide-breadcrumb
        ?closable=${host.close !== undefined}
        @close=${() => host.close?.()}
      >
        <span slot="icon" class="icon" style=${`mask-image: ${icons.app}`}></span>
        <ui-button slot="end" size="small" @click=${this.#add}>
          <span class="icon" style=${`mask-image: ${icons.add}`}></span>
          Add city
        </ui-button>

        <div class="page">
          <ui-grid min-column-width="15em">
            ${this.#card({ id: '', timeZone: host.timeZone, name: '' }, true)}
            ${repeat(cities, ({ id }) => id, (city) => this.#card(city, false))}
          </ui-grid>
          <div class="announcement" role="status">${this.announcement}</div>
        </div>
      </ui-app-frame>
    `;
  }

  /**
   * A city's tile: its time and its day, as the user's locale writes them, with a sun by day and a moon by night;
   * `own`: the user's own time zone.
   */
  #card(shown: City, own: boolean) {
    const { locale } = this.host!;
    // The user's own name for it; then the tile still says whose time it is.
    const { id, timeZone, name: named } = shown;
    const city = nameOf(shown);
    const time = new Intl.DateTimeFormat(locale, { timeZone, timeStyle: 'short' }).format(this.now);
    const day = new Intl.DateTimeFormat(locale, { timeZone, weekday: 'long', day: 'numeric', month: 'long' })
      .format(this.now);

    const night = isNight(timeZone, this.now);
    const icon = night ? icons.moon : icons.sun;

    return html`
      <article
        class="city"
        aria-label=${city}
        data-city=${own ? nothing : id}
        tabindex=${own ? nothing : 0}
        aria-keyshortcuts=${own ? nothing : 'Alt+ArrowLeft Alt+ArrowRight'}
        @pointerdown=${own ? nothing : this.#drag.pressed}
        @pointermove=${own ? nothing : this.#drag.moved}
        @pointerup=${own ? nothing : this.#drag.released}
        @pointercancel=${own ? nothing : this.#drag.canceled}
        @contextmenu=${own ? nothing : this.#drag.contextMenu}
        @keydown=${own ? nothing : (event: KeyboardEvent) => this.#keyMoved(event, shown)}
      >
        <span class="mark" style=${`mask-image: ${icon}`}></span>
        <div class="city-top">
          <span class="city-name">${city}</span>
          ${
      own
        ? html`<ui-badge appearance="tinted" tone="info">Your time</ui-badge>`
        : html`
            <ui-tooltip text=${`Rename ${city}`}>
              <ui-button variant="subtle" size="small" @click=${() => this.#rename(shown)}>
                <span class="icon" style=${`mask-image: ${icons.edit}`}></span>
              </ui-button>
            </ui-tooltip>
            <ui-tooltip text=${`Remove ${city}`}>
              <ui-button variant="subtle" size="small" @click=${() => this.#remove(id)}>
                <span class="icon" style=${`mask-image: ${icons.remove}`}></span>
              </ui-button>
            </ui-tooltip>
          `
    }
        </div>
        <div class="time">${time}</div>
        <div class="day">${day}</div>
        ${
      own
        ? ''
        : html`
            <div class="difference">
              ${named ? `${cityOf(timeZone)} · ` : ''}${
          differenceOf(timeZone, this.host!.timeZone, this.now) || 'Same time as yours'
        }
            </div>
          `
    }
      </article>
    `;
  }

  /** A city's tile. */
  #tile(id: string): HTMLElement | null {
    return this.renderRoot.querySelector<HTMLElement>(`.city[data-city="${CSS.escape(id)}"]`);
  }

  /** Escape gives a drag up. */
  readonly #escape = (event: KeyboardEvent): void => {
    if (event.key === 'Escape' && this.#drag.active) {
      this.#drag.canceled();
    }
  };

  /** Alt with an arrow key moves the focused city a place: left and up before, right and down after. */
  #keyMoved(event: KeyboardEvent, city: City): void {
    const rightToLeft = getComputedStyle(this).direction === 'rtl';
    const steps: Record<string, number> = {
      ArrowLeft: rightToLeft ? 1 : -1,
      ArrowRight: rightToLeft ? -1 : 1,
      ArrowUp: -1,
      ArrowDown: 1,
    };
    const step = steps[event.key];

    if (!event.altKey || step === undefined || event.target !== event.currentTarget) {
      return;
    }

    event.preventDefault();

    const cities = this.cities ?? [];
    const from = cities.indexOf(city);
    const to = from + step;

    if (to < 0 || to >= cities.length) {
      return;
    }

    this.announcement = `${nameOf(city)}, place ${to + 1} of ${cities.length}`;

    // The tile is moved in the DOM, which takes its focus away.
    void this.#reorder(movedTo(cities, from, to)).then(() => this.#tile(city.id)?.focus());
  }

  /** The cities in a new order: shown at once, then kept; a failed change puts the order back. */
  async #reorder(cities: readonly City[]): Promise<void> {
    const before = this.cities;

    this.cities = cities;
    await this.updateComplete;

    if (!await this.#change((port) => port.reorder(cities.map(({ id }) => id)))) {
      this.cities = before;
    }
  }

  /**
   * A change, then the cities loaded again; whether it worked. A failed one says so: in a toast, or in place of a
   * page not shown yet.
   */
  async #change(work: (cities: CitiesPort) => Promise<void>): Promise<boolean> {
    try {
      const cities = await citiesOf(this.host!);

      await work(cities);

      this.cities = await cities.list();

      return true;
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);

      if (this.cities === null) {
        this.error = message;
      } else {
        this.#toasts.error(message);
      }

      return false;
    }
  }

  /**
   * Asks for a city, of all the time zones the browser knows, also one that is shown, and for a name of the user's
   * own (a city that has no time zone of its own: "Hamburg" on Berlin's), and adds it.
   */
  async #add(): Promise<void> {
    const options: FieldOption[] = Intl.supportedValuesOf('timeZone')
      .map((timeZone) => ({ value: timeZone, label: cityOf(timeZone), description: timeZone }));

    const field = Object.assign(document.createElement('ui-combo-field') as ComboFieldElement, {
      label: 'City',
      description: 'Whose time it shows',
      placeholder: 'Search a city…',
      required: true,
      options,
    });

    const named = Object.assign(document.createElement('ui-text-field') as TextFieldElement, {
      label: 'Name',
      description: 'Your own, for a place that is not in the list; else the city\'s',
      maxLength: NAME_LIMIT,
    });

    const content = document.createElement('ui-stack');

    content.append(field, named);

    const answer = await this.#dialogs.form({ title: 'Add city', content, buttons: { confirm: 'Add' } });
    const timeZone = field.value;

    if (answer.canceled || timeZone === '') {
      return;
    }

    const name = named.value.trim();
    let added = '';

    const worked = await this.#change(async (cities) => {
      added = await cities.add(timeZone, name === cityOf(timeZone) ? '' : name);
    });

    if (worked) {
      await this.updateComplete;
      this.#fade(added, 'in');
    }
  }

  /**
   * Asks for a city's name of the user's own; an empty one is the time zone's city again, and so is "Reset".
   */
  async #rename({ id, timeZone, name: named }: City): Promise<void> {
    const field = Object.assign(document.createElement('ui-text-field') as TextFieldElement, {
      label: 'Name',
      value: named || cityOf(timeZone),
      placeholder: cityOf(timeZone),
      maxLength: NAME_LIMIT,
    });

    const asked = this.#dialogs.form({
      title: `Rename ${cityOf(timeZone)}`,
      content: field,
      buttons: {
        confirm: 'Rename',
        reset: { text: 'Reset', variant: 'link', validate: false },
      },
    });

    // The whole name, to type another one over it.
    setTimeout(() => field.select());

    const answer = await asked;

    if (answer.canceled) {
      return;
    }

    const name = answer.action === 'reset' ? '' : field.value.trim();

    await this.#change((cities) => cities.rename(id, name === cityOf(timeZone) ? '' : name));
  }

  async #remove(id: string): Promise<void> {
    const leaving = this.#fade(id, 'out');

    await leaving?.finished;
    await this.#change((cities) => cities.remove(id));
    leaving?.cancel();
  }

  /**
   * A city's tile appears or goes like a dialog: it fades and grows from a bit smaller, or the same played back.
   * One that goes stays gone until the animation is canceled. None for a user who asked for less motion.
   */
  #fade(id: string, direction: 'in' | 'out'): Animation | undefined {
    const tile = this.#tile(id);

    if (!tile || matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return undefined;
    }

    const small = { opacity: 0, scale: 0.95 };
    const full = { opacity: 1, scale: 1 };

    return tile.animate(direction === 'in' ? [small, full] : [full, small], {
      duration: FADE_TIME,
      easing: 'ease',
      fill: direction === 'in' ? 'none' : 'forwards',
    });
  }
}
