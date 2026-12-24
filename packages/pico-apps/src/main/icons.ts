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
  signOut: icon(
    '<path d="M14 8V6a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h7a2 2 0 0 0 2-2v-2"/><path d="M9 12h12l-3-3"/><path d="M18 15l3-3"/>',
  ),
} as const;
