import type { ReactElement } from 'react';

import { useText } from '../../shared/texts/use-text.js';

export { MinutesText };

/** The minutes of an agenda item as written, with their line breaks; a note without any. */
function MinutesText({ minutes }: { minutes: string | undefined }): ReactElement {
  const t = useText();

  return minutes === undefined
    ? <p className="board-manager-next__muted">{t('ownMinutesNone')}</p>
    : <p className="board-manager-next__minutes-text">{minutes}</p>;
}
