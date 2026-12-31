import type { ReactElement } from 'react';

import { DialogForm, StatusView } from 'picoui/react';

import { useToday, useViewData, useViewTexts } from './data.js';
import { useIsDialogForm } from './form-context.js';

export { LoadFailed, WithToday };

/** In the place of what could not be loaded: a way to try it again. */
function LoadFailed(): ReactElement {
  const { cache } = useViewData();
  const texts = useViewTexts();

  return (
    <StatusView
      kind="error"
      heading={texts.kit('loadFailed')}
      message=""
      actionLabel={texts.kit('tryAgain')}
      onAction={() => void cache.refresh()}
    />
  );
}

type WithTodayProps = { children: (today: Temporal.PlainDate) => ReactElement };

/** A form, once the business's day is there: a field may start with it. */
function WithToday({ children }: WithTodayProps): ReactElement | null {
  const { today, error } = useToday();
  const inDialog = useIsDialogForm();

  if (today !== undefined) {
    return children(today);
  }

  const content = error === null ? null : <LoadFailed />;

  // There from the start: the dialog asks it.
  return inDialog
    ? <DialogForm confirm={async () => ({ ok: false })} dirty={() => false}>{content}</DialogForm>
    : content;
}
