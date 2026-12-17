import { useNavigate } from '@tanstack/react-router';

import { StatusView } from '../../../kit/index.js';
import { useTranslate } from '../lib/i18n/index.js';

export { NotFound };

// A path without a page, or a board or meeting that does not exist (any more: it may have been deleted): the kit's
// status view (its heading "Not found"), with the reason and a button to the start page.
function NotFound(
  { what = 'page' }: { what?: 'page' | 'board' | 'meeting' | 'member' | 'organization' },
) {
  const t = useTranslate();
  const navigate = useNavigate();

  return (
    <StatusView
      kind="not-found"
      message={t(`notFound.${what}`)}
      actionLabel={t('notFound.goHome')}
      onAction={() => void navigate({ to: '/' })}
    />
  );
}
