import { useMemo, useState } from 'react';

import { Alert, Button } from 'picoui/react';

export { MessageBody };

// An address of a picture on another server: `https://…`, or `//…`, which takes the page's scheme.
const remoteAddress = /^\s*(https:)?\/\//i;
const remoteStyleAddress = /url\(\s*['"]?\s*(https:)?\/\//i;

// What a message's markup may do in its frame: load nothing from anywhere (no picture that tells its sender that
// the message was read), only what the message has itself; its own styles count. With `remotePictures`, the
// user's answer, also pictures of other servers, over `https` only.
function contentPolicyOf(remotePictures: boolean): string {
  const pictures = remotePictures ? 'data: https:' : 'data:';

  return `default-src 'none'; img-src ${pictures}; style-src 'unsafe-inline'; font-src data:`;
}

// Whether a message's markup has pictures of other servers: its images, and the backgrounds of its styles.
function hasRemotePictures(html: string): boolean {
  if (html === '') {
    return false;
  }

  const content = new DOMParser().parseFromString(html, 'text/html');

  const addresses = Array.from(content.querySelectorAll('img, [background]')).flatMap((element) => [
    element.getAttribute('src'),
    ...(element.getAttribute('srcset') ?? '').split(','),
    element.getAttribute('background'),
  ]);

  const styles = [
    ...Array.from(content.querySelectorAll('style'), (element) => element.textContent),
    ...Array.from(content.querySelectorAll('[style]'), (element) => element.getAttribute('style')),
  ];

  return addresses.some((address) => remoteAddress.test(address ?? ''))
    || styles.some((style) => remoteStyleAddress.test(style ?? ''));
}

// A message is written for a white page, whatever the app's color scheme.
const frameStyles = 'html { color-scheme: light; background: #fff; color: #1f2328; }'
  + ' body { margin: 0; padding: 12px; font: 14px/1.5 system-ui, sans-serif; overflow-wrap: anywhere; }'
  + ' img { max-width: 100%; height: auto; }';

type MessageBodyProps = {
  /** The message's text, lines and all. */
  text: string;
  /** Its markup as its sender wrote it; `''`: only text. */
  html: string;
};

// A message's content. Markup of a sender is never part of the app's page: it is shown in a frame of its own
// that runs no script, sends no form and loads nothing; its links open in a new tab. Its pictures of other
// servers only once the user asked for them, for this message: the state is gone with the component.
function MessageBody({ text, html }: MessageBodyProps) {
  const [height, setHeight] = useState(0);
  const [remotePictures, setRemotePictures] = useState(false);
  const blocksPictures = useMemo(() => hasRemotePictures(html), [html]);

  const page = useMemo(
    () =>
      `<!doctype html><html><head><meta charset="utf-8">`
      + `<meta http-equiv="Content-Security-Policy" content="${contentPolicyOf(remotePictures)}">`
      + `<base target="_blank"><style>${frameStyles}</style></head><body>${html}</body></html>`,
    [html, remotePictures],
  );

  if (html === '') {
    return <div className="organizer__text">{text}</div>;
  }

  return (
    <>
      {blocksPictures && !remotePictures && (
        <Alert
          actions={
            <Button type="button" size="small" onClick={() => setRemotePictures(true)}>
              Show pictures
            </Button>
          }
        >
          Pictures from the internet are not shown.
        </Alert>
      )}
      <iframe
        className="organizer__html"
        title="Message"
        // The same origin only so that the page can measure the content: without scripts it can do nothing
        // with it.
        sandbox="allow-same-origin allow-popups allow-popups-to-escape-sandbox"
        srcDoc={page}
        // As high as its content, so the message scrolls as a whole: only known once it is laid out.
        style={{ height }}
        onLoad={({ currentTarget }) => {
          const root = currentTarget.contentDocument?.documentElement;

          if (root !== undefined) {
            const measure = () => setHeight(root.scrollHeight);

            new ResizeObserver(measure).observe(root.ownerDocument.body);
            measure();
          }
        }}
      />
    </>
  );
}
