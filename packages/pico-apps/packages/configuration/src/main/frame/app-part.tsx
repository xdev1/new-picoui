import type { ReactNode } from 'react';
import { useEffect, useRef, useState } from 'react';

import { StatusView } from 'picoui/react';

export { AppPart };

type AppPartProps = {
  appId: string;
  /** Makes the element, not connected yet; `undefined`: the app has none. */
  create: (appId: string) => Promise<HTMLElement | undefined>;
  /** Shown when it has none. */
  fallback?: ReactNode;
  /** The heading when it could not be loaded. */
  failedHeading: string;
};

// A load that is faster shows no note, which would only flash.
const LOADING_DELAY = 300;

/** The place of an element that an app brings for its page here, of any framework. */
function AppPart({ appId, create, fallback, failedHeading }: AppPartProps) {
  const container = useRef<HTMLDivElement>(null);
  const [status, setStatus] = useState<'waiting' | 'loading' | 'shown' | 'none' | 'failed'>('waiting');

  useEffect(() => {
    const place = container.current!;
    const timer = setTimeout(() => setStatus('loading'), LOADING_DELAY);
    let isCurrent = true;

    const show = async () => {
      try {
        const element = await create(appId);

        if (isCurrent) {
          place.replaceChildren(...(element === undefined ? [] : [element]));
          setStatus(element === undefined ? 'none' : 'shown');
        }
      } catch (error) {
        console.error(`The part of the app "${appId}" could not be shown.`, error);

        if (isCurrent) {
          setStatus('failed');
        }
      } finally {
        clearTimeout(timer);
      }
    };

    void show();

    return () => {
      isCurrent = false;
      clearTimeout(timer);
      place.replaceChildren();
    };
  }, [appId, create]);

  return (
    <>
      {status === 'loading' && <StatusView heading="Loading…" />}
      {status === 'none' && fallback}
      {status === 'failed' && (
        <StatusView
          kind="error"
          heading={failedHeading}
          message="Please try again later."
          actionLabel="Try again"
          // A browser keeps a module's failed load as long as the page lives.
          onAction={() => location.reload()}
        />
      )}
      {/* Its content is the app's, not React's. */}
      <div ref={container} />
    </>
  );
}
