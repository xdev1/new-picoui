export { icons, maskOf };

// A line icon as a CSS image, from the content of its SVG (24 by 24).
const icon = (path: string) =>
  maskOf(`data:image/svg+xml,${
    encodeURIComponent(
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="black" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">${path}</svg>`,
    )
  }`);

/** The CSS image of an SVG's URL. */
const maskOf = (url: string) => `url(${JSON.stringify(url)})`;

const icons = {
  apps: icon(
    '<rect x="4" y="4" width="6" height="6" rx="1"/><rect x="14" y="4" width="6" height="6" rx="1"/><rect x="4" y="14" width="6" height="6" rx="1"/><rect x="14" y="14" width="6" height="6" rx="1"/>',
  ),
  profile: icon(
    '<circle cx="12" cy="7" r="4"/><path d="M6 21v-2a4 4 0 0 1 4-4h4a4 4 0 0 1 4 4v2"/>',
  ),
  search: icon('<circle cx="10" cy="10" r="7"/><path d="m21 21-6-6"/>'),
  signOut: icon(
    '<path d="M14 8V6a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h7a2 2 0 0 0 2-2v-2"/><path d="M9 12h12l-3-3"/><path d="M18 15l3-3"/>',
  ),
} as const;
