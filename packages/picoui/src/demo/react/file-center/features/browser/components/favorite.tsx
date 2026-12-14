import { useEffect, useState } from 'react';

import { Button } from '../../../../../../main/react/index.js';
import { appIcons } from '../../../shared/ui/icons.js';

export { FavoriteButton, FavoriteStar };

type FavoriteProps = {
  favorite: boolean;
  onChange: (favorite: boolean) => Promise<void>;
};

// The star of a folder or file in a table: filled while it is a favorite, an outline (only while the name is hovered
// or the star has the focus) otherwise. A click marks or unmarks it at once, then saves (`onChange`); a failed save
// takes it back.
function FavoriteStar({ favorite, onChange }: FavoriteProps) {
  const [shown, setShown] = useState(favorite);

  useEffect(() => setShown(favorite), [favorite]);

  return (
    <button
      type="button"
      className="file-center__icon-button file-center__star"
      data-on={shown ? '' : undefined}
      aria-pressed={shown}
      aria-label={shown ? 'Remove from favorites' : 'Add to favorites'}
      onClick={(event) => {
        event.stopPropagation();
        setShown(!shown);
        onChange(!shown).catch(() => setShown(shown));
      }}
      // Not the row's default action.
      onDoubleClick={(event) => event.stopPropagation()}
    >
      {shown ? appIcons.starFilled : appIcons.star}
    </button>
  );
}

// The same in a drawer of details: a button that says what it does.
function FavoriteButton({ favorite, onChange }: FavoriteProps) {
  const [on, setOn] = useState(favorite);
  const [saving, setSaving] = useState(false);

  return (
    <Button
      type="button"
      variant="secondary"
      size="small"
      disabled={saving}
      onClick={async () => {
        setSaving(true);

        try {
          await onChange(!on);
          setOn(!on);
        } finally {
          setSaving(false);
        }
      }}
    >
      <span className="file-center__star" data-on={on ? '' : undefined}>
        {on ? appIcons.starFilled : appIcons.star}
      </span>
      {on ? 'Remove from favorites' : 'Add to favorites'}
    </Button>
  );
}
