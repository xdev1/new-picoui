import type { AppHost, AppManifest } from 'app-api';

export type {
  Accent,
  AdministrationHost,
  Appearance,
  ColorScheme,
  ConfigurationHost,
  Locale,
  SettingsHost,
  ShellApp,
  ThemeName,
};

type Locale = 'en-US' | 'de-DE';
type ColorScheme = 'system' | 'light' | 'dark';
type ThemeName = 'default' | 'fluent' | 'mantine';

type Accent =
  | 'blue'
  | 'indigo'
  | 'violet'
  | 'grape'
  | 'pink'
  | 'red'
  | 'orange'
  | 'teal'
  | 'green'
  | 'cyan';

/** The user's language and look, in the shell and in every app. */
type Appearance = {
  readonly locale: Locale;
  readonly scheme: ColorScheme;
  readonly theme: ThemeName;
  readonly accent: Accent;
};

/** An app the shell has, as the two apps of this package list it. */
type ShellApp = AppManifest & {
  /** Whether it was built together with the shell. */
  readonly isBuiltIn: boolean;
};

/** What the shell gives both beyond every other app's host. */
type ConfigurationHost = AppHost & {
  /** But for the two of this package: every app for the administration, the user's for the settings. */
  readonly apps: readonly ShellApp[];
};

/** What it gives the administration. */
type AdministrationHost = ConfigurationHost & {
  /** The same as `createSettings`, for what an app has to administer. */
  createAdministration: (appId: string) => Promise<HTMLElement | undefined>;
};

/** What it gives the settings. */
type SettingsHost = ConfigurationHost & {
  /**
   * Loads an app and makes the element of its settings, not connected yet; `undefined`: it has
   * none. Rejects when the app cannot be loaded.
   */
  createSettings: (appId: string) => Promise<HTMLElement | undefined>;
  /** The same object until a change, which `onChange` tells. */
  getAppearance: () => Appearance;
  /** Applies at once, and is saved with the user. */
  updateAppearance: (changes: Partial<Appearance>) => void;
};
