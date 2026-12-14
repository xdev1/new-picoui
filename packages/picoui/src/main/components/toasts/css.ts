export { css };

// Marks a template literal as CSS (for editors and formatters): it only joins the pieces.
function css(strings: TemplateStringsArray, ...values: unknown[]): string {
  return strings.reduce((out, piece, index) => out + String(values[index - 1]) + piece);
}
