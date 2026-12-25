import type { AppUser } from 'app-api';
import { manifest as administration } from 'configuration/administration/manifest';
import type { Accent, Appearance, ColorScheme, Locale, ThemeName } from 'configuration/host';

import type { Theme } from 'picoui';
import { createFluentTheme, createMantineTheme, createTheme } from 'picoui/themes';

export type { Account };
export { Session };

const locales = ['en-US', 'de-DE'] as const satisfies readonly Locale[];
const schemes = ['system', 'light', 'dark'] as const satisfies readonly ColorScheme[];

const themeMakers = {
  default: createTheme,
  fluent: createFluentTheme,
  mantine: createMantineTheme,
} as const satisfies Record<ThemeName, typeof createTheme>;

// The accent colors on a light ground.
const accentColors = {
  blue: '#228be6',
  indigo: '#4c6ef5',
  violet: '#7950f2',
  grape: '#be4bdb',
  pink: '#e64980',
  red: '#fa5252',
  orange: '#fd7e14',
  teal: '#12b886',
  green: '#40c057',
  cyan: '#15aabf',
} as const satisfies Record<Accent, string>;

/** What the server knows of the signed-in user; the settings are not checked yet. */
type Account = {
  readonly user: AppUser;
  /** `''`: none. Only the shell's: no app gets it. */
  readonly email: string;
  readonly settings: unknown;
  readonly isAdministrator: boolean;
  /** The ids of the apps that are only for groups they are not in. */
  readonly closedApps: readonly string[];
  /** What they may do in the apps, each as `<app>/<permission>`. */
  readonly permissions: readonly string[];
};

const themeNames = Object.keys(themeMakers) as readonly ThemeName[];
const accents = Object.keys(accentColors) as readonly Accent[];

const SETTINGS_KEY = 'pico-apps-settings';

const defaultSettings: Appearance = {
  locale: 'en-US',
  scheme: 'system',
  theme: 'default',
  accent: 'violet',
};

/**
 * Who uses the shell, and how: the user, the language, the look. The settings are the user's (the server has them); the
 * browser keeps the last ones too, for the sign-in, which knows nobody yet.
 */
class Session {
  readonly #listeners = new Set<() => void>();
  #user: AppUser | undefined;
  #email = '';
  #isAdministrator = false;
  #closedApps: readonly string[] = [];
  #permissions: readonly string[] = [];
  #settings: Appearance = settingsOf(readStorage(), defaultSettings);
  #theme = themeOf(this.#settings);

  constructor() {
    this.#applyToPage();
  }

  /** Only once somebody is signed in: before, there is no app and no shell to ask. */
  get user(): AppUser {
    if (this.#user === undefined) {
      throw new Error('Nobody is signed in.');
    }

    return this.#user;
  }

  /** The user's, `''`: none. */
  get email(): string {
    return this.#email;
  }

  /** Whether the user may open an app; the server checks it again. */
  mayOpen(appId: string): boolean {
    return appId === administration.id ? this.#isAdministrator : !this.#closedApps.includes(appId);
  }

  /** Whether the user has a permission of an app; the app's part of the server checks it again. */
  may(appId: string, permission: string): boolean {
    return this.#permissions.includes(`${appId}/${permission}`);
  }

  get theme(): Theme {
    return this.#theme;
  }

  get settings(): Appearance {
    return this.#settings;
  }

  get locale(): Locale {
    return this.#settings.locale;
  }

  /** Somebody signed in; what they have not set yet stays as the browser has it. */
  start({ user, email, settings, isAdministrator, closedApps, permissions }: Account): void {
    this.#user = user;
    this.#email = email;
    this.#isAdministrator = isAdministrator;
    this.#closedApps = closedApps;
    this.#permissions = permissions;
    this.update(settingsOf(settings, this.#settings));
  }

  /** Changes settings, at once and for the browser's next sign-in. */
  update(settings: Partial<Appearance>): void {
    const { theme, accent } = this.#settings;

    this.#settings = { ...this.#settings, ...settings };

    if (this.#settings.theme !== theme || this.#settings.accent !== accent) {
      this.#theme = themeOf(this.#settings);
    }

    localStorage.setItem(SETTINGS_KEY, JSON.stringify(this.#settings));
    this.#applyToPage();
    this.#listeners.forEach((listener) => listener());
  }

  readonly onChange = (listener: () => void): () => void => {
    this.#listeners.add(listener);

    return () => this.#listeners.delete(listener);
  };

  #applyToPage(): void {
    document.documentElement.lang = this.#settings.locale;
    document.documentElement.dataset['scheme'] = this.#settings.scheme;
  }
}

// The accent is lighter on a dark ground.
function themeOf({ theme, accent }: Appearance): Theme {
  const color = accentColors[accent];

  return themeMakers[theme]({ accentColor: `light-dark(${color}, color-mix(in oklab, ${color} 60%, white))` });
}

// Settings as they were saved; one that is missing or unknown is that of `fallback`.
function settingsOf(saved: unknown, fallback: Appearance): Appearance {
  const { locale, scheme, theme, accent } = (saved ?? {}) as Partial<Record<string, unknown>>;

  return {
    locale: locales.find((each) => each === locale) ?? fallback.locale,
    scheme: schemes.find((each) => each === scheme) ?? fallback.scheme,
    theme: themeNames.find((each) => each === theme) ?? fallback.theme,
    accent: accents.find((each) => each === accent) ?? fallback.accent,
  };
}

function readStorage(): unknown {
  try {
    return JSON.parse(localStorage.getItem(SETTINGS_KEY) ?? 'null');
  } catch {
    // Not readable: as if there were none.
    return null;
  }
}
