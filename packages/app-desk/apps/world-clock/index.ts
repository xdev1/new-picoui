import { css, html, LitElement } from 'lit';

import type { ComboFieldElement, FieldOption } from 'picoui';
import { DialogsController, ToastsController } from 'picoui';
import 'picoui/app-frame';
import 'picoui/badge';
import 'picoui/button';
import 'picoui/card';
import 'picoui/combo-field';
import 'picoui/grid';
import 'picoui/heading';
import 'picoui/status-view';
import 'picoui/text';
import 'picoui/tooltip';

import type { AppHost, AppManifest } from '../../src/main/apps.js';
import { cards } from './cards.js';
import { icons } from './icons.js';
import { cityOf, differenceOf, loadZones } from './zones.js';

export { cards, manifest, WorldClockApp as element };

const manifest: AppManifest = {
  id: 'world-clock',
  name: 'World clock',
  description: 'What time it is elsewhere: the cities you choose, beside your own time.',
  icon: icons.app,
};

/**
 * The world clock: the time in the cities the user chose, each a card, beside the user's own time. The cities are
 * each user's own, kept per workspace.
 */
class WorldClockApp extends LitElement {
  static override properties = {
    host: { attribute: false },
    zones: { state: true },
    now: { state: true },
    error: { state: true },
  };

  static override styles = css`
    :host {
      display: block;
      height: 100%;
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

    .time {
      font-variant-numeric: tabular-nums;
    }

    .difference {
      opacity: 0.65;
    }
  `;

  declare host: AppHost | null;
  /** The time zones of the user's cities; `null`: not loaded yet. */
  declare zones: readonly string[] | null;
  /** The moment shown: a new one with every minute. */
  declare now: Date;
  declare error: string;

  readonly #dialogs = new DialogsController(this);
  readonly #toasts = new ToastsController(this);

  #timer: ReturnType<typeof setInterval> | undefined;

  constructor() {
    super();

    this.host = null;
    this.zones = null;
    this.now = new Date();
    this.error = '';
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

    void this.#change(async () => {});
  }

  override disconnectedCallback() {
    super.disconnectedCallback();
    clearInterval(this.#timer);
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
            ${zones.filter((timeZone) => timeZone !== host.timeZone).map((timeZone) => this.#card(timeZone, false))}
          </ui-grid>
        </div>
      </ui-app-frame>
    `;
  }

  /** A city's card: its time and its day, as the user's locale writes them; `own`: the user's own time zone. */
  #card(timeZone: string, own: boolean) {
    const { locale } = this.host!;
    const city = cityOf(timeZone);
    const time = new Intl.DateTimeFormat(locale, { timeZone, timeStyle: 'short' }).format(this.now);
    const day = new Intl.DateTimeFormat(locale, { timeZone, weekday: 'long', day: 'numeric', month: 'long' })
      .format(this.now);

    return html`
      <ui-card heading=${city}>
        ${
      own
        ? html`<ui-badge slot="actions" appearance="tinted" tone="info">Your time</ui-badge>`
        : html`
            <ui-tooltip slot="actions" text=${`Remove ${city}`}>
              <ui-button variant="subtle" size="small" @click=${() => this.#remove(timeZone)}>
                <span class="icon" style=${`mask-image: ${icons.remove}`}></span>
              </ui-button>
            </ui-tooltip>
          `
    }
        <ui-heading class="time" level="2">${time}</ui-heading>
        <ui-text>${day}</ui-text>
        ${
      own
        ? ''
        : html`
            <ui-text class="difference" size="small">
              ${differenceOf(timeZone, this.host!.timeZone, this.now) || 'Same time as yours'}
            </ui-text>
          `
    }
      </ui-card>
    `;
  }

  /** A change, then the cities loaded again. A failed one says so: in a toast, or in place of a page not shown yet. */
  async #change(work: () => Promise<void>): Promise<void> {
    try {
      await work();
      this.zones = await loadZones(this.host!);
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);

      if (this.zones === null) {
        this.error = message;
      } else {
        this.#toasts.error(message);
      }
    }
  }

  /** Asks for a city, of all the time zones the browser knows but those shown, and adds it. */
  async #add(): Promise<void> {
    const { supabase, tenant, timeZone: own } = this.host!;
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

    await this.#change(async () => {
      const { error } = await supabase.from('world_clock_cities').insert({ tenant_id: tenant.id, time_zone: timeZone });

      if (error) {
        throw new Error(error.message);
      }
    });
  }

  async #remove(timeZone: string): Promise<void> {
    const { supabase, tenant } = this.host!;

    await this.#change(async () => {
      const { error } = await supabase
        .from('world_clock_cities')
        .delete()
        .eq('tenant_id', tenant.id)
        .eq('time_zone', timeZone);

      if (error) {
        throw new Error(error.message);
      }
    });
  }
}
