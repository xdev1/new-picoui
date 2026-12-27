import { useState } from 'react';

export { useStoredWidth };

/** What is kept of a width, if it is a CSS length; else nothing. */
function storedWidth(key: string): string | undefined {
  try {
    const width = localStorage.getItem(key);

    return width !== null && CSS.supports('width', width) ? width : undefined;
  } catch {
    // No storage here (a browser that refuses it): the width is the page's then.
    return undefined;
  }
}

/**
 * The width of a pane the user resizes (a CSS length), kept on this device under `key`: `initial` until the user set
 * one. Gives the width and the function that takes a new one.
 */
function useStoredWidth(key: string, initial: string): [width: string, setWidth: (width: string) => void] {
  const [width, setWidth] = useState(() => storedWidth(key) ?? initial);

  return [
    width,
    (next) => {
      setWidth(next);

      try {
        localStorage.setItem(key, next);
      } catch {
        // Not kept then.
      }
    },
  ];
}
