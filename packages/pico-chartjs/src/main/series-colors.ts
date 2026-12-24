export { seriesColors };

// The series' colors, in this order: neighbors differ also for color-blind people, in both color schemes.
const seriesColors = [
  'light-dark(#257de0, #338ced)',
  'light-dark(#f47230, #e76624)',
  'light-dark(#00b894, #00a888)',
  'light-dark(#f2a600, #d28e05)',
  'light-dark(#ee7fac, #e24d8b)',
  'light-dark(#008a17, #0aac23)',
  'light-dark(#6a4ce2, #9887ef)',
] as const;
