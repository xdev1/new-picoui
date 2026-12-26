import { useMemo, useState } from 'react';

export { MessageBody };

// What a message's markup may do in its frame: load nothing from anywhere (no picture that tells its sender that
// the message was read), only what the message has itself; its own styles count.
const CONTENT_POLICY = 'default-src \'none\'; img-src data:; style-src \'unsafe-inline\'; font-src data:';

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
// that runs no script, sends no form and loads nothing; its links open in a new tab.
function MessageBody({ text, html }: MessageBodyProps) {
  const [height, setHeight] = useState(0);

  const page = useMemo(
    () =>
      `<!doctype html><html><head><meta charset="utf-8">`
      + `<meta http-equiv="Content-Security-Policy" content="${CONTENT_POLICY}">`
      + `<base target="_blank"><style>${frameStyles}</style></head><body>${html}</body></html>`,
    [html],
  );

  if (html === '') {
    return <div className="organizer__text">{text}</div>;
  }

  return (
    <iframe
      className="organizer__html"
      title="Message"
      // The same origin only so that the page can measure the content: without scripts it can do nothing with it.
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
  );
}
