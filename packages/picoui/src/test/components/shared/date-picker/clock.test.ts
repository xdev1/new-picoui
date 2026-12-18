import { describe, expect, it } from 'vitest';

import {
  dayPeriodNames,
  partText,
  steppedTime,
  typedTime,
  uses12HourClock,
} from '../../../../main/components/shared/date-picker/model/clock.js';

const time = (text: string) => Temporal.PlainTime.from(text);
const text = (value: Temporal.PlainTime | null) => value?.toString({ smallestUnit: 'minute' }) ?? null;

describe('the clock', () => {
  it('knows the locale\'s clock and its names of the halves of the day', () => {
    expect(uses12HourClock('en-US')).toBe(true);
    expect(uses12HourClock('de-DE')).toBe(false);
    expect(uses12HourClock('en-GB-u-hc-h12')).toBe(true);
    expect(dayPeriodNames('en-US')).toEqual(['AM', 'PM']);
    expect(dayPeriodNames('ko-KR')).toEqual(['오전', '오후']);
  });

  it('shows a part of a time with two digits', () => {
    expect(partText(time('09:05'), 'hour', false)).toBe('09');
    expect(partText(time('09:05'), 'minute', false)).toBe('05');
    expect(partText(time('00:00'), 'hour', true)).toBe('12');
    expect(partText(time('15:00'), 'hour', true)).toBe('03');
    expect(partText(time('12:00'), 'hour', true)).toBe('12');
  });

  it('takes a typed number, unless the clock has no such', () => {
    expect(text(typedTime(time('10:00'), 'minute', 45, false))).toBe('10:45');
    expect(typedTime(time('10:00'), 'minute', 60, false)).toBeNull();
    expect(text(typedTime(time('10:30'), 'hour', 23, false))).toBe('23:30');
    expect(typedTime(time('10:30'), 'hour', 24, false)).toBeNull();
    expect(typedTime(time('10:30'), 'hour', Number.NaN, false)).toBeNull();
  });

  it('a typed hour of a 12-hour clock stays in the half of the day', () => {
    expect(text(typedTime(time('14:00'), 'hour', 3, true))).toBe('15:00');
    expect(text(typedTime(time('09:00'), 'hour', 3, true))).toBe('03:00');
    expect(text(typedTime(time('09:00'), 'hour', 12, true))).toBe('00:00');
    expect(text(typedTime(time('14:00'), 'hour', 12, true))).toBe('12:00');
    expect(typedTime(time('14:00'), 'hour', 13, true)).toBeNull();
    expect(typedTime(time('14:00'), 'hour', 0, true)).toBeNull();
  });

  it('steps the hour by one, around both ends, and leaves the minute', () => {
    expect(text(steppedTime(time('23:30'), 'hour', 1, 1))).toBe('00:30');
    expect(text(steppedTime(time('00:30'), 'hour', -1, 1))).toBe('23:30');
  });

  it('steps the minute to the next multiple of the step, around both ends, and leaves the hour', () => {
    expect(text(steppedTime(time('10:00'), 'minute', 1, 15))).toBe('10:15');
    expect(text(steppedTime(time('10:07'), 'minute', 1, 15))).toBe('10:15');
    expect(text(steppedTime(time('10:07'), 'minute', -1, 15))).toBe('10:00');
    expect(text(steppedTime(time('10:45'), 'minute', 1, 15))).toBe('10:00');
    expect(text(steppedTime(time('10:00'), 'minute', -1, 15))).toBe('10:45');
    expect(text(steppedTime(time('10:59'), 'minute', 1, 1))).toBe('10:00');
    expect(text(steppedTime(time('10:20'), 'minute', 1, 60))).toBe('10:00');
  });
});
