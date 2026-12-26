export { picture };

/** A made-up portrait, as a picture's address. */
const picture = `data:image/svg+xml,${
  encodeURIComponent(
    `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 8 8'><rect width='8' height='8' fill='#f4b183'/>`
      + `<circle cx='4' cy='3' r='1.6' fill='#7a4a2b'/><path d='M1 8a3 3 0 0 1 6 0' fill='#2f5d8a'/></svg>`,
  )
}`;
