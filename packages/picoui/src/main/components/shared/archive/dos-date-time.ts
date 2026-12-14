export { dosDateTime };

// The ZIP's date and time (MS-DOS): local time, years 1980 to 2107, seconds in steps of two. A date outside is
// clamped to the nearest one inside.
function dosDateTime(date: Date): { date: number; time: number } {
  if (date.getFullYear() < 1980) {
    return { date: (1 << 5) | 1, time: 0 };
  }

  if (date.getFullYear() > 2107) {
    return { date: (127 << 9) | (12 << 5) | 31, time: (23 << 11) | (59 << 5) | 29 };
  }

  return {
    date: ((date.getFullYear() - 1980) << 9) | ((date.getMonth() + 1) << 5) | date.getDate(),
    time: (date.getHours() << 11) | (date.getMinutes() << 5) | (date.getSeconds() >> 1),
  };
}
