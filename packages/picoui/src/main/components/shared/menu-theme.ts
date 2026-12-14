import type { UiTheme } from '../../api/theme.js';
import { createMenuTheme } from './menu/default-theme.js';
import type { MenuTheme } from './menu/types.js';

export { menuThemeOf };

// The popup menu in the theme, one per theme.
const menuThemes = new WeakMap<UiTheme, MenuTheme>();

function menuThemeOf(theme: UiTheme): MenuTheme {
  let menuTheme = menuThemes.get(theme);

  if (menuTheme === undefined) {
    menuTheme = createMenuTheme({
      backgroundColor: theme.fieldBackgroundColor,
      borderColor: theme.borderColor,
      borderRadius: theme.popupBorderRadius,
      boxShadow: theme.popupBoxShadow,
      checkboxMarkColor: theme.accentColor,
      detailTextColor: theme.mutedTextColor,
      fontSize: theme.fontSize,
      itemActiveBackgroundColor: theme.hoverBackgroundColor,
      itemBorderRadius: theme.borderRadius,
      itemDangerTextColor: theme.dangerColor,
      itemFocusRingColor: theme.accentColor,
      itemIconColor: theme.mutedTextColor,
      radioMarkColor: theme.accentColor,
      sectionTextColor: theme.mutedTextColor,
      separatorColor: theme.dividerColor,
      textColor: theme.fieldTextColor,
    });
    menuThemes.set(theme, menuTheme);
  }

  return menuTheme;
}
