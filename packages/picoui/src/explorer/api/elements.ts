// The elements' manifest and the React and the Vue components' references, written by `npm run elements` (before `npm run dev` and
// the build).
import manifestJson from '../../../.generated/elements/custom-elements.json';
import reactJson from '../../../.generated/elements/react.json';
import vueJson from '../../../.generated/elements/vue.json';
import type { ComponentApi, ComponentReference, ManifestClass, ManifestPackage } from '../../../scripts/elements.js';

export type { ComponentStack };
export { componentApi, elementApi, pageComponents, pageElements };

/** A stack of components: React's or Vue's. */
type ComponentStack = 'react' | 'vue';

// The JSON's types are those of its content (texts, not the manifest's kinds).
const manifest = manifestJson as unknown as ManifestPackage;

const references = { react: reactJson, vue: vueJson } as unknown as Readonly<
  Record<ComponentStack, ComponentReference>
>;

// The elements a page of the explorer shows, by the page's id: the tags of `picoui/all`. A page without one shows
// no element (functions: the toasts).
const pageTags: Readonly<Record<string, readonly string[]>> = {
  'inputs': ['ui-text-field', 'ui-textarea-field', 'ui-email-field', 'ui-password-field', 'ui-number-field'],
  'choices': ['ui-select-field', 'ui-combo-field', 'ui-autocomplete-field', 'ui-option'],
  'date-field': ['ui-date-field'],
  'date-picker': ['ui-date-picker'],
  'checkbox': ['ui-checkbox'],
  'switch': ['ui-switch'],
  'checkbox-group': ['ui-checkbox-group'],
  'radio-group': ['ui-radio-group'],
  'buttons': ['ui-button'],
  'tabs': ['ui-tabs', 'ui-tab', 'ui-tab-panel'],
  'form-layout': ['ui-form-layout', 'ui-form-section', 'ui-form-actions'],
  'data-table': ['ui-data-table'],
  'file-upload': ['ui-file-upload'],
  'file-picker': ['ui-file-picker'],
  'tree-view': ['ui-tree-view'],
  'list-detail': ['ui-list-detail'],
  'event-calendar': ['ui-event-calendar'],
  'quick-search': ['ui-quick-search'],
  'badge': ['ui-badge'],
  'meter': ['ui-meter'],
  'sparkline': ['ui-sparkline'],
  'avatar': ['ui-avatar'],
  'typography': ['ui-heading', 'ui-text'],
  'card': ['ui-card'],
  'split-panel': ['ui-split-panel'],
  'alert': ['ui-alert'],
  'description-list': ['ui-description-list', 'ui-description-list-item'],
  'layout': ['ui-stack', 'ui-cluster', 'ui-flank', 'ui-grid', 'ui-columns', 'ui-column', 'ui-center'],
  'status-view': ['ui-status-view'],
  'login': ['ui-login'],
  'nav-tree': ['ui-nav-tree'],
  'top-bar': ['ui-top-bar'],
  'cockpit': ['ui-cockpit'],
  'app-frame': ['ui-app-frame'],
  'page-header': ['ui-page-header'],
  'menus': ['ui-menu-button', 'ui-context-menu'],
  'card-button': ['ui-card-button'],
  'timeline': ['ui-timeline', 'ui-timeline-item'],
  'tooltip': ['ui-tooltip'],
  'pagination': ['ui-pagination'],
  'popover': ['ui-popover'],
  'dialogs': ['ui-dialog'],
  'link': ['ui-link'],
  'breadcrumb': ['ui-breadcrumb', 'ui-breadcrumb-item'],
};

// The components a page shows with React and with Vue (the same names), by the page's id, each with the tag of its element (whose declarations describe
// the props of the same name that have no TSDoc of their own).
const componentTags: Readonly<Record<string, Readonly<Record<string, string>>>> = {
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
  'date-picker': { DatePicker: 'ui-date-picker' },
  'checkbox': { Checkbox: 'ui-checkbox' },
  'switch': { Switch: 'ui-switch' },
  'checkbox-group': { CheckboxGroup: 'ui-checkbox-group' },
  'radio-group': { RadioGroup: 'ui-radio-group' },
  'buttons': { Button: 'ui-button' },
  'tabs': { Tabs: 'ui-tabs', Tab: 'ui-tab', TabPanel: 'ui-tab-panel' },
  'form-layout': {
    FormLayout: 'ui-form-layout',
    FormSection: 'ui-form-section',
    FormActions: 'ui-form-actions',
  },
  'data-table': { DataTable: 'ui-data-table' },
  'file-upload': { FileUpload: 'ui-file-upload' },
  'tree-view': { TreeView: 'ui-tree-view' },
  'list-detail': { ListDetail: 'ui-list-detail' },
  'event-calendar': { EventCalendar: 'ui-event-calendar' },
  'quick-search': { QuickSearch: 'ui-quick-search' },
  'badge': { Badge: 'ui-badge' },
  'meter': { Meter: 'ui-meter' },
  'sparkline': { Sparkline: 'ui-sparkline' },
  'avatar': { Avatar: 'ui-avatar' },
  'typography': { Heading: 'ui-heading', Text: 'ui-text' },
  'card': { Card: 'ui-card' },
  'split-panel': { SplitPanel: 'ui-split-panel' },
  'alert': { Alert: 'ui-alert' },
  'description-list': { DescriptionList: 'ui-description-list', DescriptionListItem: 'ui-description-list-item' },
  'layout': {
    Stack: 'ui-stack',
    Cluster: 'ui-cluster',
    Flank: 'ui-flank',
    Grid: 'ui-grid',
    Columns: 'ui-columns',
    Column: 'ui-column',
    Center: 'ui-center',
  },
  'status-view': { StatusView: 'ui-status-view' },
  'login': { Login: 'ui-login' },
  'nav-tree': { NavTree: 'ui-nav-tree' },
  'top-bar': { TopBar: 'ui-top-bar' },
  'cockpit': { Cockpit: 'ui-cockpit' },
  'app-frame': { AppFrame: 'ui-app-frame' },
  'page-header': { PageHeader: 'ui-page-header' },
  'menus': { MenuButton: 'ui-menu-button', ContextMenu: 'ui-context-menu' },
  'card-button': { CardButton: 'ui-card-button' },
  'timeline': { Timeline: 'ui-timeline', TimelineItem: 'ui-timeline-item' },
  'tooltip': { Tooltip: 'ui-tooltip' },
  'pagination': { Pagination: 'ui-pagination' },
  'popover': { Popover: 'ui-popover' },
  'dialogs': { Dialog: 'ui-dialog' },
  'link': { Link: 'ui-link' },
  'breadcrumb': { Breadcrumb: 'ui-breadcrumb' },
};

/** The React or Vue components a page shows, each with its element's tag; none for a page without them. */
function pageComponents(page: string): readonly (readonly [name: string, tag: string])[] {
  return Object.entries(componentTags[page] ?? {});
}

/** A component's reference of a stack; `undefined` for a name its entry does not export as one. */
function componentApi(stack: ComponentStack, name: string): ComponentApi | undefined {
  return references[stack].components.find((component) => component.name === name);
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
