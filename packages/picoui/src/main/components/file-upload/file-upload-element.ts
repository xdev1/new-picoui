import type { UiTheme } from '../../index.js';
import { DEFAULT_THEME } from '../../themes/default.js';
import { UiConfigLink } from '../shared/ui-config.js';
import { FileUploadElementBase, setElementI18nAdapter, setElementStyles } from './element/file-upload-element-base.js';
import { createStyleSheet } from './element/styles.js';
import type { FileUploadTheme } from './index.js';
import { createFileUploadTheme } from './themes/default.js';

export { FileUploadElement };

// One stylesheet per theme, shared by every file upload of that theme.
const sheets = new WeakMap<UiTheme, CSSStyleSheet | string>();

/**
 * The file upload with the theme and the texts of its provider, like every other field: a drop area with "Browse",
 * the list of files with their progress, and the uploads (the app's `upload` function per file). Form-associated. A
 * change of the provider applies in place: the files and their uploads stay.
 *
 * ```ts
 * customElements.define('app-file-upload', FileUploadElement);
 * ```
 */
class FileUploadElement extends FileUploadElementBase {
  readonly #link = new UiConfigLink({
    config: () => {
      setElementStyles(this, stylesOf(this.#link.theme));
      setElementI18nAdapter(this, this.#link.i18n);
    },
    // The base follows the adapter itself.
    texts: () => {},
  });

  constructor() {
    super(stylesOf(DEFAULT_THEME), undefined);
  }

  override connectedCallback(): void {
    super.connectedCallback();
    this.#link.connect(this);
  }

  override disconnectedCallback(): void {
    this.#link.disconnect();
    super.disconnectedCallback();
  }
}

function stylesOf(theme: UiTheme): CSSStyleSheet | string {
  let styles = sheets.get(theme);

  if (styles === undefined) {
    styles = createStyleSheet({ theme: fileUploadThemeOf(theme) });
    sheets.set(theme, styles);
  }

  return styles;
}

// The file upload's theme from the package's theme: what has a key there; the statuses, the tooltip and the focus
// ring's size stay the file upload's own.
function fileUploadThemeOf(theme: UiTheme): FileUploadTheme {
  return createFileUploadTheme({
    borderColor: theme.dividerColor,
    borderRadius: theme.popupBorderRadius,
    buttonBorderColor: theme.borderColor,
    buttonBorderRadius: theme.buttonBorderRadius,
    buttonHoverBackgroundColor: theme.hoverBackgroundColor,
    dangerColor: theme.dangerColor,
    dividerColor: theme.dividerColor,
    dragOverBackgroundColor: `color-mix(in srgb, ${theme.accentColor} 10%, transparent)`,
    dragOverBorderColor: theme.accentColor,
    focusRingColor: theme.accentColor,
    focusRingOffset: theme.focusRingOffset,
    fontSize: theme.fontSize,
    iconButtonColor: theme.mutedTextColor,
    mutedTextColor: theme.mutedTextColor,
    previewBackgroundColor: theme.backgroundColor,
    previewBorderRadius: theme.popupBorderRadius,
    progressColor: theme.accentColor,
    progressTrackColor: theme.dividerColor,
    textColor: theme.textColor,
    thumbnailBackgroundColor: theme.hoverBackgroundColor,
    thumbnailBorderRadius: theme.borderRadius,
    thumbnailIconColor: theme.mutedTextColor,
  });
}
