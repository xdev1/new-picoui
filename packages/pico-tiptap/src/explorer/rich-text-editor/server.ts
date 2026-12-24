import type { RichTextImage } from 'pico-tiptap';

export { mediaLibrary, uploadImage };

const pictureOf = (from: string, to: string): string =>
  `data:image/svg+xml,${
    encodeURIComponent(
      `<svg xmlns='http://www.w3.org/2000/svg' width='480' height='200' viewBox='0 0 480 200'><defs><linearGradient id='g' x2='1' y2='1'><stop stop-color='${from}'/><stop offset='1' stop-color='${to}'/></linearGradient></defs><rect width='480' height='200' fill='url(#g)'/><circle cx='390' cy='55' r='26' fill='white' opacity='.8'/><path d='M0 200 130 80l90 80 70-55 190 95z' fill='white' opacity='.35'/></svg>`,
    )
  }`;

/** The images an app would have on its server. */
const mediaLibrary: readonly (RichTextImage & { id: string; title: string })[] = [
  {
    id: 'morning',
    title: 'Morning',
    src: pictureOf('#f6b26b', '#8e7cc3'),
    alt: 'Mountains in the morning',
  },
  {
    id: 'evening',
    title: 'Evening',
    src: pictureOf('#5b6ee1', '#1b2a52'),
    alt: 'Mountains in the evening',
  },
];

/** A made-up upload: it takes two seconds, and the image stays in the page. */
async function uploadImage(file: File, signal: AbortSignal): Promise<RichTextImage> {
  await new Promise((resolve) => setTimeout(resolve, 2000));
  signal.throwIfAborted();

  const reader = new FileReader();

  const { promise, resolve, reject } = Promise.withResolvers<string>();

  reader.onload = () => resolve(String(reader.result));
  reader.onerror = () => reject(reader.error);
  reader.readAsDataURL(file);

  return { src: await promise, alt: file.name };
}
