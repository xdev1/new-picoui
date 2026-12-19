export type { CockpitCloseDetail, CockpitNav };

/** The detail of the cockpit's `close`: the open item whose task is to be closed. */
type CockpitCloseDetail = {
  id: string;
};

/**
 * Where the cockpit shows its navigation: `top` (the default) a top bar over the content, `side` a
 * sidebar beside it.
 */
type CockpitNav = 'top' | 'side';
