import type { I18nAdapter, UiTheme } from '../../index.js';
import { createFileUploadClass } from '../file-upload/element/create-file-upload-class.js';
import type { FileUploadElement, FileUploadTheme } from '../file-upload/index.js';
import { createFileUploadTheme } from '../file-upload/themes/default.js';
import { createRegistry } from '../shared/registry.js';

export type { ManagedUpload };
export { managedUploadTag };

// The manager's file upload: `goHome` puts it back into its manager when the drawer it is in leaves the page.
type ManagedUpload = FileUploadElement & { goHome: (() => void) | null; clearFiles: () => void };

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

// The file upload takes its theme and adapter per class: a class per pair of them, registered on first use.
const tags = new WeakMap<UiTheme, Map<I18nAdapter | undefined, () => string>>();

// The tag of the manager's file upload in a theme and with an adapter (a provider's).
function managedUploadTag(theme: UiTheme, i18n: I18nAdapter | undefined): string {
  let byAdapter = tags.get(theme);

  if (byAdapter === undefined) {
    byAdapter = new Map();
    tags.set(theme, byAdapter);
  }

  let tag = byAdapter.get(i18n);

  if (tag === undefined) {
    tag = createRegistry('upload-manager-upload', () => managedUploadClass(theme, i18n));
    byAdapter.set(i18n, tag);
  }

  return tag();
}

function managedUploadClass(theme: UiTheme, i18n: I18nAdapter | undefined): CustomElementConstructor {
  // Its lifecycle callbacks, which its public type leaves out (a custom element has them).
  const Base = createFileUploadClass({
    theme: fileUploadThemeOf(theme),
    ...(i18n === undefined ? {} : { i18n }),
  }) as unknown as new() => FileUploadElement & { disconnectedCallback(): void; formResetCallback(): void };

  return class extends Base implements ManagedUpload {
    goHome: (() => void) | null = null;

    // Empties the list, aborting what still uploads (like a form's reset).
    clearFiles(): void {
      this.formResetCallback();
    }

    // Taken off the page with the drawer it is in (after the drawer's slide-out): it goes back to its manager
    // before its own `disconnectedCallback` sees it gone, which would abort its running uploads.
    override disconnectedCallback(): void {
      if (!this.isConnected) {
        this.goHome?.();
      }

      super.disconnectedCallback();
    }
  };
}
