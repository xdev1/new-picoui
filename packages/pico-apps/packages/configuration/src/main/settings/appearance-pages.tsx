import { useState, useSyncExternalStore } from 'react';

import { FormLayout, RadioGroup, SelectField } from 'picoui/react';

import { Page } from '../frame/page.js';
import type { Accent, ColorScheme, Locale, SettingsHost, ThemeName } from '../host.js';

export { LanguagePage, LookPage, StartPage };

type AppearancePageProps = {
  host: SettingsHost;
};

// Each by its own name, so everybody finds theirs.
const languages = [
  { value: 'en-US', label: 'English' },
  { value: 'de-DE', label: 'Deutsch' },
] as const satisfies readonly Choice<Locale>[];

const schemes = [
  { value: 'system', label: 'System' },
  { value: 'light', label: 'Light' },
  { value: 'dark', label: 'Dark' },
] as const satisfies readonly Choice<ColorScheme>[];

const themes = [
  { value: 'default', label: 'Default' },
  { value: 'fluent', label: 'Fluent UI style' },
  { value: 'mantine', label: 'Mantine style' },
] as const satisfies readonly Choice<ThemeName>[];

const accents = [
  { value: 'blue', label: 'Blue' },
  { value: 'indigo', label: 'Indigo' },
  { value: 'violet', label: 'Violet' },
  { value: 'grape', label: 'Grape' },
  { value: 'pink', label: 'Pink' },
  { value: 'red', label: 'Red' },
  { value: 'orange', label: 'Orange' },
  { value: 'teal', label: 'Teal' },
  { value: 'green', label: 'Green' },
  { value: 'cyan', label: 'Cyan' },
] as const satisfies readonly Choice<Accent>[];

const startPages = [
  { value: 'cards', label: 'All apps' },
  { value: 'last', label: 'The app used last' },
] as const;

type Choice<T> = { readonly value: T; readonly label: string };

const useAppearance = (host: SettingsHost) => useSyncExternalStore(host.onChange, host.getAppearance);

function LanguagePage({ host }: AppearancePageProps) {
  const { locale } = useAppearance(host);

  return (
    <Page heading="Language" subheading="Of the texts, the dates and the numbers, in every app">
      <FormLayout labels="aside">
        <SelectField
          label="Language"
          options={languages}
          value={locale}
          onChange={([value]) => host.updateAppearance({ locale: value as Locale })}
          required
        />
      </FormLayout>
    </Page>
  );
}

function LookPage({ host }: AppearancePageProps) {
  const { scheme, theme, accent } = useAppearance(host);

  return (
    <Page heading="Look" subheading="The colors and shapes, in every app">
      <FormLayout labels="aside">
        <RadioGroup
          label="Color scheme"
          appearance="segmented"
          options={schemes}
          value={scheme}
          onChange={(value) => host.updateAppearance({ scheme: value as ColorScheme })}
        />
        <SelectField
          label="Theme"
          options={themes}
          value={theme}
          onChange={([value]) => host.updateAppearance({ theme: value as ThemeName })}
          required
        />
        <SelectField
          label="Accent color"
          options={accents}
          value={accent}
          onChange={([value]) => host.updateAppearance({ accent: value as Accent })}
          required
        />
      </FormLayout>
    </Page>
  );
}

function StartPage() {
  const [startPage, setStartPage] = useState('cards');

  return (
    <Page heading="Start" subheading="What you see after the sign-in">
      <FormLayout labels="aside">
        <RadioGroup label="Open with" options={startPages} value={startPage} onChange={setStartPage} />
      </FormLayout>
    </Page>
  );
}
