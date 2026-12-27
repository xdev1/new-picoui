import { css, html, LitElement, nothing } from 'lit';
import { repeat } from 'lit/directives/repeat.js';

import type { ComboFieldElement, FieldOption } from 'picoui';
import { DialogsController, ToastsController } from 'picoui';
import 'picoui/app-frame';
import 'picoui/badge';
import 'picoui/button';
import 'picoui/combo-field';
import 'picoui/grid';
import 'picoui/status-view';
import 'picoui/tooltip';

import type { AppHost, AppManifest } from '../../src/main/apps.js';
import { cards } from './cards.js';
import { icons } from './icons.js';
import type { CitiesPort } from './ports.js';
import { citiesOf } from './ports.js';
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

/**
 * The world clock: the time in the cities the user chose, each a tile, beside the user's own time. The cities are
 * each user's own, kept per workspace.
 */
class WorldClockApp extends LitElement {
  static override properties = {
    host: { attribute: false },
    zones: { state: true },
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
      max-width: 72rem;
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
      gap: 0.5625rem;
      min-height: 2rem;
    }

    .city-name {
      flex: 1;
      min-width: 0;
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
    .city[data-zone] {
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
  /** The time zones of the user's cities; `null`: not loaded yet. */
  declare zones: readonly string[] | null;
  /** The moment shown: a new one with every minute. */
  declare now: Date;
  declare error: string;
  /** What a screen reader hears after a city moved. */
  declare announcement: string;

  readonly #drag = new TileDrag({
    tiles: () => [...this.renderRoot.querySelectorAll<HTMLElement>('.city[data-zone]')],
    moved: (from, to) => void this.#reorder(movedTo(this.#cities(), from, to)),
  });

  readonly #dialogs = new DialogsController(this);
  readonly #toasts = new ToastsController(this);

  #timer: ReturnType<typeof setInterval> | undefined;

  constructor() {
    super();

    this.host = null;
    this.zones = null;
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
    const { host, zones } = this;

    if (this.error !== '') {
      return html`<ui-status-view kind="error" message=${this.error}></ui-status-view>`;
    }

    if (!host || zones === null) {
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
            ${this.#card(host.timeZone, true)}
            ${repeat(this.#cities(), (timeZone) => timeZone, (timeZone) => this.#card(timeZone, false))}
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
  #card(timeZone: string, own: boolean) {
    const { locale } = this.host!;
    const city = cityOf(timeZone);
    const time = new Intl.DateTimeFormat(locale, { timeZone, timeStyle: 'short' }).format(this.now);
    const day = new Intl.DateTimeFormat(locale, { timeZone, weekday: 'long', day: 'numeric', month: 'long' })
      .format(this.now);

    const night = isNight(timeZone, this.now);
    const icon = night ? icons.moon : icons.sun;

    return html`
      <article
        class="city"
        aria-label=${city}
        data-zone=${own ? nothing : timeZone}
        tabindex=${own ? nothing : 0}
        aria-keyshortcuts=${own ? nothing : 'Alt+ArrowLeft Alt+ArrowRight'}
        @pointerdown=${own ? nothing : this.#drag.pressed}
        @pointermove=${own ? nothing : this.#drag.moved}
        @pointerup=${own ? nothing : this.#drag.released}
        @pointercancel=${own ? nothing : this.#drag.canceled}
        @contextmenu=${own ? nothing : this.#drag.contextMenu}
        @keydown=${own ? nothing : (event: KeyboardEvent) => this.#keyMoved(event, timeZone)}
      >
        <span class="mark" style=${`mask-image: ${icon}`}></span>
        <div class="city-top">
          <span class="city-name">${city}</span>
          ${
      own
        ? html`<ui-badge appearance="tinted" tone="info">Your time</ui-badge>`
        : html`
            <ui-tooltip text=${`Remove ${city}`}>
              <ui-button variant="subtle" size="small" @click=${() => this.#remove(timeZone)}>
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
              ${differenceOf(timeZone, this.host!.timeZone, this.now) || 'Same time as yours'}
            </div>
          `
    }
      </article>
    `;
  }

  /** The user's cities as shown: without the user's own time zone, which is the first tile anyway. */
  #cities(): string[] {
    return (this.zones ?? []).filter((timeZone) => timeZone !== this.host?.timeZone);
  }

  /** Escape gives a drag up. */
  readonly #escape = (event: KeyboardEvent): void => {
    if (event.key === 'Escape' && this.#drag.active) {
      this.#drag.canceled();
    }
  };

  /** Alt with an arrow key moves the focused city a place: left and up before, right and down after. */
  #keyMoved(event: KeyboardEvent, timeZone: string): void {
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

    const cities = this.#cities();
    const from = cities.indexOf(timeZone);
    const to = from + step;

    if (to < 0 || to >= cities.length) {
      return;
    }

    this.announcement = `${cityOf(timeZone)}, place ${to + 1} of ${cities.length}`;

    // The tile is moved in the DOM, which takes its focus away.
    void this.#reorder(movedTo(cities, from, to)).then(() =>
      this.renderRoot.querySelector<HTMLElement>(`.city[data-zone="${CSS.escape(timeZone)}"]`)?.focus()
    );
  }

  /** The cities in a new order: shown at once, then kept; a failed change puts the order back. */
  async #reorder(cities: readonly string[]): Promise<void> {
    const before = this.zones;

    this.zones = cities;
    await this.updateComplete;

    if (!await this.#change((port) => port.reorder(cities))) {
      this.zones = before;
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
      this.zones = await cities.list();

      return true;
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);

      if (this.zones === null) {
        this.error = message;
      } else {
        this.#toasts.error(message);
      }

      return false;
    }
  }

  /** Asks for a city, of all the time zones the browser knows but those shown, and adds it. */
  async #add(): Promise<void> {
    const { timeZone: own } = this.host!;
    const shown = new Set([own, ...(this.zones ?? [])]);

    const options: FieldOption[] = Intl.supportedValuesOf('timeZone')
      .filter((timeZone) => !shown.has(timeZone))
      .map((timeZone) => ({ value: timeZone, label: cityOf(timeZone), description: timeZone }));

    const field = Object.assign(document.createElement('ui-combo-field') as ComboFieldElement, {
      label: 'City',
      placeholder: 'Search a city…',
      required: true,
      options,
    });

    const answer = await this.#dialogs.form({ title: 'Add city', content: field, buttons: { confirm: 'Add' } });
    const timeZone = field.value;

    if (answer.canceled || timeZone === '') {
      return;
    }

    if (await this.#change((cities) => cities.add(timeZone))) {
      await this.updateComplete;
      this.#fade(timeZone, 'in');
    }
  }

  async #remove(timeZone: string): Promise<void> {
    const leaving = this.#fade(timeZone, 'out');

    await leaving?.finished;
    await this.#change((cities) => cities.remove(timeZone));
    leaving?.cancel();
  }

  /**
   * A city's tile appears or goes like a dialog: it fades and grows from a bit smaller, or the same played back.
   * One that goes stays gone until the animation is canceled. None for a user who asked for less motion.
   */
  #fade(timeZone: string, direction: 'in' | 'out'): Animation | undefined {
    const tile = this.renderRoot.querySelector<HTMLElement>(`.city[data-zone="${CSS.escape(timeZone)}"]`);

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
