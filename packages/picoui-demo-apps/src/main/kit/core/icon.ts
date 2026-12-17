export { icon };

// A line icon as a CSS image, from the content of its SVG (24 by 24).
const icon = (path: string) =>
  `url("data:image/svg+xml,${
    encodeURIComponent(
      `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='black' stroke-width='1.75' stroke-linecap='round' stroke-linejoin='round'>${path}</svg>`,
    )
  }")`;
