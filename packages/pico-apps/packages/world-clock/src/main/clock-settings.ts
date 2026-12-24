import type { AppHost } from 'app-api';

import { cities } from './cities.js';

export type { ClockSettings, HourFormat };
export { defaultSettings, hourFormats, loadSettings };

const hourFormats = ['language', '24', '12'] as const;

/** `language`: as the user's language writes the time. */
type HourFormat = (typeof hourFormats)[number];

type ClockSettings = {
  /** The cities shown, by their time zones. */
  readonly timeZones: readonly string[];
  readonly hourFormat: HourFormat;
  readonly showsSeconds: boolean;
};

const defaultSettings: ClockSettings = {
  timeZones: cities.map(({ timeZone }) => timeZone),
  hourFormat: 'language',
  showsSeconds: false,
};

/** The user's settings; one that is missing or unknown is its default. */
async function loadSettings({ settings }: AppHost): Promise<ClockSettings> {
  const { timeZones, hourFormat, showsSeconds } = await settings.load();

  return {
    timeZones: Array.isArray(timeZones)
      ? timeZones.filter((each) => typeof each === 'string')
      : defaultSettings.timeZones,
    hourFormat: hourFormats.find((each) => each === hourFormat) ?? defaultSettings.hourFormat,
    showsSeconds: showsSeconds === true,
  };
}
