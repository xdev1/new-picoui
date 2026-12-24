import { useEffect, useRef, useState } from 'react';

import { StatusView } from 'picoui/react';

export { AppSettings };

type AppSettingsProps = {
  appId: string;
  title: string;
  createSettings: (appId: string) => Promise<HTMLElement | undefined>;
};

// A load that is faster shows no note, which would only flash.
const LOADING_DELAY = 300;

/** The place of an app's own settings: the element it brings, of any framework. */
function AppSettings({ appId, title, createSettings }: AppSettingsProps) {
  const container = useRef<HTMLDivElement>(null);
  const [status, setStatus] = useState<'waiting' | 'loading' | 'shown' | 'none' | 'failed'>('waiting');

  useEffect(() => {
    const place = container.current!;
    const timer = setTimeout(() => setStatus('loading'), LOADING_DELAY);
    let isCurrent = true;

    const show = async () => {
      try {
        const element = await createSettings(appId);

        if (isCurrent) {
          place.replaceChildren(...(element === undefined ? [] : [element]));
          setStatus(element === undefined ? 'none' : 'shown');
        }
      } catch (error) {
        console.error(`The settings of the app "${appId}" could not be shown.`, error);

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
  }, [appId, createSettings]);

  return (
    <>
      {status === 'loading' && <StatusView heading="Loading…" />}
      {status === 'none' && <StatusView heading="No settings" message={`${title} has nothing to configure.`} />}
      {status === 'failed' && (
        <StatusView
          kind="error"
          heading="The settings could not be loaded"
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
