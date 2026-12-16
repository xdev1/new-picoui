// The elements' manifest and the React components' reference, written by `npm run elements` (before `npm run dev` and
// the build).
import manifestJson from '../../../.generated/elements/custom-elements.json';
import reactJson from '../../../.generated/elements/react.json';
import type { ManifestClass, ManifestPackage, ReactComponent, ReactReference } from '../../../scripts/elements.js';
import { constant } from '../../main/components/shared/utils.js';

export { elementApi, pageElements, pageReactComponents, reactApi };

// The JSON's types are those of its content (texts, not the manifest's kinds).
const manifest = manifestJson as unknown as ManifestPackage;

const react = reactJson as unknown as ReactReference;

// The elements a page of the demo shows, by the page's id: the tags of `@local/picoui/all`. A page without one shows
// no element (functions: the dialogs, the toasts, the date picker).
const pageTags: Readonly<Record<string, readonly string[]>> = constant({
  'inputs': ['ui-text-field', 'ui-textarea-field', 'ui-email-field', 'ui-password-field', 'ui-number-field'],
  'choices': ['ui-select-field', 'ui-combo-field', 'ui-autocomplete-field', 'ui-option'],
  'date-field': ['ui-date-field'],
  'checkbox': ['ui-checkbox'],
  'switch': ['ui-switch'],
  'checkbox-group': ['ui-checkbox-group'],
  'radio-group': ['ui-radio-group'],
  'buttons': ['ui-button'],
  'tabs': ['ui-tabs', 'ui-tab', 'ui-tab-panel'],
  'form-layout': ['ui-form-layout', 'ui-form-section'],
  'data-table': ['ui-data-table'],
  'upload-manager': ['ui-upload-manager'],
  'tree-view': ['ui-tree-view'],
  'badge': ['ui-badge'],
  'status-view': ['ui-status-view'],
  'login': ['ui-login'],
  'nav-tree': ['ui-nav-tree'],
  'top-bar': ['ui-top-bar'],
  'cockpit': ['ui-cockpit'],
  'app-frame': ['ui-app-frame'],
  'page-header': ['ui-page-header'],
  'menus': ['ui-menu-button', 'ui-context-menu'],
});

// The React components a page shows, by the page's id, each with the tag of its element (whose declarations describe
// the props of the same name that have no TSDoc of their own).
const pageComponents: Readonly<Record<string, Readonly<Record<string, string>>>> = constant({
  'inputs': {
    TextField: 'ui-text-field',
    TextareaField: 'ui-textarea-field',
    EmailField: 'ui-email-field',
    PasswordField: 'ui-password-field',
    NumberField: 'ui-number-field',
  },
  'choices': {
    SelectField: 'ui-select-field',
    ComboField: 'ui-combo-field',
    AutocompleteField: 'ui-autocomplete-field',
  },
  'date-field': { DateField: 'ui-date-field' },
  'checkbox': { Checkbox: 'ui-checkbox' },
  'switch': { Switch: 'ui-switch' },
  'checkbox-group': { CheckboxGroup: 'ui-checkbox-group' },
  'radio-group': { RadioGroup: 'ui-radio-group' },
  'buttons': { Button: 'ui-button' },
  'tabs': { Tabs: 'ui-tabs', Tab: 'ui-tab', TabPanel: 'ui-tab-panel' },
  'form-layout': { FormLayout: 'ui-form-layout', FormSection: 'ui-form-section' },
  'data-table': { DataTable: 'ui-data-table' },
  'tree-view': { TreeView: 'ui-tree-view' },
  'badge': { Badge: 'ui-badge' },
  'status-view': { StatusView: 'ui-status-view' },
  'login': { Login: 'ui-login' },
  'nav-tree': { NavTree: 'ui-nav-tree' },
  'top-bar': { TopBar: 'ui-top-bar' },
  'cockpit': { Cockpit: 'ui-cockpit' },
  'app-frame': { AppFrame: 'ui-app-frame' },
  'page-header': { PageHeader: 'ui-page-header' },
  'menus': { MenuButton: 'ui-menu-button', ContextMenu: 'ui-context-menu' },
});

/** The React components a page shows, each with its element's tag; none for a page without them. */
function pageReactComponents(page: string): readonly (readonly [name: string, tag: string])[] {
  return Object.entries(pageComponents[page] ?? {});
}

/** A React component's reference; `undefined` for a name the React entry does not export as one. */
function reactApi(name: string): ReactComponent | undefined {
  return react.components.find((component) => component.name === name);
}

/** The tags of the elements a page shows; none for a page without elements. */
function pageElements(page: string): readonly string[] {
  return pageTags[page] ?? [];
}

/** What an element declares, from the manifest; `undefined` for one that does not declare itself. */
function elementApi(tag: string): ManifestClass | undefined {
  return manifest.modules
    .flatMap((module) => module.declarations)
    .find((declaration) => declaration.tagName === tag);
}
