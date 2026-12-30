import type { OptionalValues } from '../api/common/optional-values.js';
import type { Theme } from '../api/common/theme.js';
import { withoutUndefined } from '../components/shared/utils.js';

export { themeWith };

// A ready theme with the given keys on top (an `undefined` key hides nothing): a new object each call. A `borderColor`
// without a `fieldBorderBottomColor` is the whole frame's.
function themeWith(base: Theme, theme: OptionalValues<Theme>): Theme {
  const given = withoutUndefined(theme);
  const frame = given.borderColor === undefined ? {} : { fieldBorderBottomColor: given.borderColor };

  return { ...base, ...frame, ...given };
}
