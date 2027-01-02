export { customerIcon, logoutIcon, orderIcon, salesIcon, settingsIcon, userIcon };

// Tabler's line icons (MIT), as CSS images.
function icon(paths: string): string {
  return `url("data:image/svg+xml,${
    encodeURIComponent(
      `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='black' stroke-width='2' `
        + `stroke-linecap='round' stroke-linejoin='round'>${paths}</svg>`,
    )
  }")`;
}

const salesIcon = icon(`<path d='M3 17l6-6 4 4 8-8M14 7h7v7'/>`);
const customerIcon = icon(
  `<path d='M5 7a4 4 0 1 0 8 0a4 4 0 1 0-8 0M3 21v-2a4 4 0 0 1 4-4h4a4 4 0 0 1 4 4v2M16 3.13a4 4 0 0 1 0 7.75`
    + `M21 21v-2a4 4 0 0 0-3-3.85'/>`,
);
const orderIcon = icon(`<path d='M12 3l8 4.5v9L12 21l-8-4.5v-9L12 3M12 12l8-4.5M12 12v9M12 12L4 7.5'/>`);
const userIcon = icon(
  `<path d='M8 7a4 4 0 1 0 8 0a4 4 0 0 0-8 0M6 21v-2a4 4 0 0 1 4-4h4a4 4 0 0 1 4 4v2'/>`,
);
const settingsIcon = icon(
  `<path d='M4 6h8M16 6h4M4 12h2M10 12h10M4 18h11M19 18h1M12 6a2 2 0 1 0 4 0a2 2 0 1 0-4 0M6 12a2 2 0 1 0 4 0a2 2 `
    + `0 1 0-4 0M15 18a2 2 0 1 0 4 0a2 2 0 1 0-4 0'/>`,
);
const logoutIcon = icon(
  `<path d='M14 8V6a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h7a2 2 0 0 0 2-2v-2M9 12h12l-3-3M18 15l3-3'/>`,
);
