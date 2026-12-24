export { icons };

// A line icon as a CSS image, from the content of its SVG (24 by 24).
const icon = (path: string) =>
  `url(${
    JSON.stringify(`data:image/svg+xml,${
      encodeURIComponent(
        `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="black" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">${path}</svg>`,
      )
    }`)
  })`;

const icons = {
  personal: icon('<circle cx="12" cy="7" r="4"/><path d="M6 21v-2a4 4 0 0 1 4-4h4a4 4 0 0 1 4 4v2"/>'),
  appearance: icon(
    '<path d="M12 21a9 9 0 0 1 0-18c4.97 0 9 3.58 9 8 0 1.06-.47 2.08-1.32 2.83-.84.75-1.99 1.17-3.18 1.17H14a2 2 0 0 0-1 3.75A1.3 1.3 0 0 1 12 21"/><path d="M8.5 10.5h.01M12.5 7.5h.01M16.5 10.5h.01"/>',
  ),
  apps: icon(
    '<rect x="4" y="4" width="6" height="6" rx="1"/><rect x="4" y="14" width="6" height="6" rx="1"/><rect x="14" y="14" width="6" height="6" rx="1"/><path d="M14 7h6M17 4v6"/>',
  ),
  users: icon(
    '<circle cx="9" cy="7" r="4"/><path d="M3 21v-2a4 4 0 0 1 4-4h4a4 4 0 0 1 4 4v2M16 3.13a4 4 0 0 1 0 7.75M21 21v-2a4 4 0 0 0-3-3.85"/>',
  ),
  system: icon(
    '<rect x="3" y="4" width="18" height="8" rx="3"/><rect x="3" y="12" width="18" height="8" rx="3"/><path d="M7 8h.01M7 16h.01"/>',
  ),
  password: icon('<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M12 16h.01M8 11V7a4 4 0 1 1 8 0v4"/>'),
  devices: icon(
    '<rect x="13" y="8" width="8" height="12" rx="1"/><path d="M18 8V5a1 1 0 0 0-1-1H4a1 1 0 0 0-1 1v12a1 1 0 0 0 1 1h9M16 11h2"/>',
  ),
  look: icon('<circle cx="12" cy="12" r="9"/><path d="M12 3v18M12 9l4.65-4.65M12 14.3l7.37-7.37M12 19.6l8.85-8.85"/>'),
  language: icon(
    '<path d="M4 5h7M9 3v2c0 4.418-2.239 8-5 8M5 9c0 2.144 2.952 3.908 6.7 4M12 20l4-9l4 9M19.1 18h-6.2"/>',
  ),
  start: icon(
    '<path d="M5 12H3l9-9l9 9h-2M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7M9 21v-6a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v6"/>',
  ),
  groups: icon(
    '<circle cx="12" cy="13" r="2"/><circle cx="17" cy="5" r="2"/><circle cx="7" cy="5" r="2"/><path d="M8 21v-1a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v1M17 10h2a2 2 0 0 1 2 2v1M5 10h2M3 13v-1a2 2 0 0 1 2-2"/>',
  ),
  signIn: icon(
    '<path d="M15 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h7a2 2 0 0 0 2-2v-2M21 12H8l3-3M11 15l-3-3"/>',
  ),
  storage: icon(
    '<ellipse cx="12" cy="6" rx="8" ry="3"/><path d="M4 6v6c0 1.657 3.582 3 8 3s8-1.343 8-3V6M4 12v6c0 1.657 3.582 3 8 3s8-1.343 8-3v-6"/>',
  ),
  edit: icon('<path d="M4 20h4l10.5-10.5a2.828 2.828 0 1 0-4-4L4 16v4"/>'),
  trash: icon(
    '<path d="M4 7h16M10 11v6M14 11v6M5 7l1 12a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2l1-12M9 7V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v3"/>',
  ),
  dots: icon(
    '<path d="M11 12a1 1 0 1 0 2 0a1 1 0 1 0-2 0M11 19a1 1 0 1 0 2 0a1 1 0 1 0-2 0M11 5a1 1 0 1 0 2 0a1 1 0 1 0-2 0"/>',
  ),
} as const;
