import license from '../../../LICENSE?raw';
import notices from '../../../THIRD-PARTY-NOTICES.md?raw';

export { licenseHtml };

// The home's module "MIT License": the package's own files as they ship (`LICENSE`, `THIRD-PARTY-NOTICES.md`), so the
// page never differs from them. Their text is plain paragraphs, and in the notices `#` headings, a line that is
// only a link, and `code`.

const escaped = (text: string) => text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');

// A block of a file's text (its lines until an empty one) as an element; a heading is a level lower than in its file,
// below the module's title.
function blockHtml(block: string): string {
  const text = escaped(block.replaceAll('\n', ' ').trim());
  const heading = /^(#{1,2}) (.+)$/.exec(text);

  if (heading !== null) {
    const level = heading[1]!.length + 1;

    return `<ui-heading level="${level}" class="example-page__heading">${heading[2]}</ui-heading>`;
  }

  if (/^https:\/\/\S+$/.test(text)) {
    return `<p><a href="${text}" target="_blank" rel="noopener">${text}</a></p>`;
  }

  return `<p>${text.replace(/`([^`]+)`/g, '<code>$1</code>')}</p>`;
}

const textHtml = (text: string) => text.trim().split(/\n\s*\n/).map(blockHtml).join('');

const licenseHtml = `
  <div class="example-page">
    <ui-heading level="1" class="example-page__title">MIT License</ui-heading>
    <p>pico:ui is free to use, also in commercial products, under the MIT license.</p>
    ${textHtml(license)}
    ${textHtml(notices)}
  </div>
`;
