import type { AddressedFile } from '../api/index.js';

export { contentTypeOf, dispositionOf };

// What a browser shows without running any of it. All else is a download: an HTML page or an SVG
// would run its scripts as a page of the app.
const shownTypes = /^(?:image\/(?:avif|gif|jpeg|png|webp)|(?:audio|video)\/[\w.+-]+|application\/pdf|text\/plain)$/;

const typePattern = /^[\w.+-]+\/[\w.+-]+(?:; ?charset=[\w-]+)?$/;

/** The type a browser is told; one that is none is that of any bytes. */
const contentTypeOf = ({ type }: AddressedFile): string => (typePattern.test(type) ? type : 'application/octet-stream');

/** Whether a browser shows the file or saves it, and its name. */
function dispositionOf(file: AddressedFile): string {
  const isShown = shownTypes.test(contentTypeOf(file).split(';')[0] ?? '');
  const name = file.name.toWellFormed();
  // The plain name is for a client that does not read the other one.
  const plain = name.replace(/[^\w .()-]/g, '_');
  const whole = encodeURIComponent(name).replace(/['()*]/g, (each) => `%${each.charCodeAt(0).toString(16)}`);

  return `${isShown ? 'inline' : 'attachment'}; filename="${plain}"; filename*=UTF-8''${whole}`;
}
