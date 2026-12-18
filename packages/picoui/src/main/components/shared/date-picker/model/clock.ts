export type { TimePart };
export { dayPeriodNames, partText, steppedTime, typedTime, uses12HourClock };

// The two numbers of a time of day.
type TimePart = 'hour' | 'minute';

const HOURS_PER_HALF_DAY = 12;
const LAST_MINUTE = 59;

// What `Intl` says of a locale's clock, read once per locale.
const twelveHourClocks = new Map<string, boolean>();
const dayPeriodNamesByLocale = new Map<string, readonly [string, string]>();

// Whether a locale writes times with AM and PM. (Asked of `Intl`, so `en-GB-u-hc-h12` counts too.)
function uses12HourClock(locale: string): boolean {
  return twelveHourClocks.getOrInsertComputed(locale, () => {
    const { hourCycle } = new Intl.DateTimeFormat(locale, { hour: 'numeric' }).resolvedOptions();

    return hourCycle === 'h11' || hourCycle === 'h12';
  });
}

// The locale's names of the two halves of the day: "AM" and "PM", "a.m." and "p.m.", "오전" and "오후".
function dayPeriodNames(locale: string): readonly [string, string] {
  return dayPeriodNamesByLocale.getOrInsertComputed(locale, () => {
    const format = new Intl.DateTimeFormat(locale, { hour: 'numeric', hourCycle: 'h12' });

    const nameAt = (hour: number, fallback: string) =>
      format.formatToParts(new Temporal.PlainTime(hour)).find((part) => part.type === 'dayPeriod')?.value ?? fallback;

    return [nameAt(9, 'AM'), nameAt(21, 'PM')];
  });
}

// A part of a time as the text of its box, two digits: `09`, `30`; the hour of a 12-hour clock from `12` to `11`.
function partText(time: Temporal.PlainTime, part: TimePart, twelveHour: boolean): string {
  const hour = twelveHour ? time.hour % HOURS_PER_HALF_DAY || HOURS_PER_HALF_DAY : time.hour;

  return String(part === 'hour' ? hour : time.minute).padStart(2, '0');
}

// The time with a typed number as one of its parts; `null` for a number the clock does not have. A typed hour of a
// 12-hour clock (1 to 12) stays in the time's half of the day: "3" in the afternoon is 15:00.
function typedTime(
  time: Temporal.PlainTime,
  part: TimePart,
  typed: number,
  twelveHour: boolean,
): Temporal.PlainTime | null {
  if (part === 'minute') {
    return typed <= LAST_MINUTE ? time.with({ minute: typed }) : null;
  }

  if (!twelveHour) {
    return typed < 2 * HOURS_PER_HALF_DAY ? time.with({ hour: typed }) : null;
  }

  const afternoon = time.hour >= HOURS_PER_HALF_DAY;

  return typed >= 1 && typed <= HOURS_PER_HALF_DAY
    ? time.with({ hour: (typed % HOURS_PER_HALF_DAY) + (afternoon ? HOURS_PER_HALF_DAY : 0) })
    : null;
}

// The time one step up or down in one of its parts; the other part stays, and both ends wrap around. The hour by
// one; the minute to the next multiple of `minuteStep`, also from a minute that is none.
function steppedTime(
  time: Temporal.PlainTime,
  part: TimePart,
  direction: 1 | -1,
  minuteStep: number,
): Temporal.PlainTime {
  if (part === 'hour') {
    return time.add({ hours: direction });
  }

  const next = direction > 0
    ? (Math.floor(time.minute / minuteStep) + 1) * minuteStep
    : (Math.ceil(time.minute / minuteStep) - 1) * minuteStep;

  const lastStep = Math.floor(LAST_MINUTE / minuteStep) * minuteStep;

  return time.with({ minute: next > LAST_MINUTE ? 0 : next < 0 ? lastStep : next });
}
