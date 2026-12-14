export { DEFAULT_LOGO_CSS };

// Four squares, two of them lighter (the mask's opacity).
const DEFAULT_LOGO = `url("data:image/svg+xml,${
  encodeURIComponent(
    `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'><rect x='3' y='3' width='7.5' height='7.5' rx='2'/><rect x='13.5' y='3' width='7.5' height='7.5' rx='2' opacity='0.6'/><rect x='3' y='13.5' width='7.5' height='7.5' rx='2' opacity='0.6'/><rect x='13.5' y='13.5' width='7.5' height='7.5' rx='2'/></svg>`,
  )
}")`;

// The package's default logo, the fallback of every slot `logo` (`<span class="default-logo">` in the slot): a mask
// in the text color of its place (the accent). Its size is the place's, like a slotted logo's.
const DEFAULT_LOGO_CSS = /* css */ `
  .default-logo {
    display: block;
    background: currentColor;
    mask: ${DEFAULT_LOGO} center / contain no-repeat;
  }
`;
