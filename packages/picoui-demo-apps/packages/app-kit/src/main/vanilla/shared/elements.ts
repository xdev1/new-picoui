import {
  AlertElement,
  AppFrameElement,
  AppRootElement,
  AutocompleteFieldElement,
  ButtonElement,
  CheckboxElement,
  ComboFieldElement,
  DataTableElement,
  DateFieldElement,
  DescriptionListElement,
  DescriptionListItemElement,
  EmailFieldElement,
  FileUploadElement,
  FormActionsElement,
  FormLayoutElement,
  FormSectionElement,
  HeadingElement,
  LinkElement,
  MenuButtonElement,
  NumberFieldElement,
  PageHeaderElement,
  PasswordFieldElement,
  SelectFieldElement,
  StackElement,
  StatusViewElement,
  TabElement,
  TabPanelElement,
  TabsElement,
  TextareaFieldElement,
  TextFieldElement,
} from 'picoui';
import { createRegistry } from 'picoui/internal';

export { elementOf, tags };

// picoui's elements in the kit's views, each under an internal tag, registered on first use: the
// app's own `<ui-…>` stay its business.
const tags = {
  alert: /* @__PURE__ */ createRegistry('app-kit-alert', () => class extends AlertElement {}),
  appFrame: /* @__PURE__ */ createRegistry('app-kit-frame', () => class extends AppFrameElement {}),
  appRoot: /* @__PURE__ */ createRegistry('app-kit-root', () => class extends AppRootElement {}),
  autocompleteField: /* @__PURE__ */ createRegistry(
    'app-kit-autocomplete-field',
    () => class extends AutocompleteFieldElement {},
  ),
  button: /* @__PURE__ */ createRegistry('app-kit-button', () => class extends ButtonElement {}),
  checkbox: /* @__PURE__ */ createRegistry('app-kit-checkbox', () => class extends CheckboxElement {}),
  comboField: /* @__PURE__ */ createRegistry('app-kit-combo-field', () => class extends ComboFieldElement {}),
  dataTable: /* @__PURE__ */ createRegistry('app-kit-data-table', () => class extends DataTableElement {}),
  dateField: /* @__PURE__ */ createRegistry('app-kit-date-field', () => class extends DateFieldElement {}),
  descriptionList: /* @__PURE__ */ createRegistry(
    'app-kit-description-list',
    () => class extends DescriptionListElement {},
  ),
  descriptionListItem: /* @__PURE__ */ createRegistry(
    'app-kit-description-list-item',
    () => class extends DescriptionListItemElement {},
  ),
  emailField: /* @__PURE__ */ createRegistry('app-kit-email-field', () => class extends EmailFieldElement {}),
  fileUpload: /* @__PURE__ */ createRegistry('app-kit-file-upload', () => class extends FileUploadElement {}),
  formActions: /* @__PURE__ */ createRegistry('app-kit-form-actions', () => class extends FormActionsElement {}),
  formLayout: /* @__PURE__ */ createRegistry('app-kit-form-layout', () => class extends FormLayoutElement {}),
  formSection: /* @__PURE__ */ createRegistry('app-kit-form-section', () => class extends FormSectionElement {}),
  heading: /* @__PURE__ */ createRegistry('app-kit-heading', () => class extends HeadingElement {}),
  link: /* @__PURE__ */ createRegistry('app-kit-form-link', () => class extends LinkElement {}),
  menuButton: /* @__PURE__ */ createRegistry('app-kit-menu-button', () => class extends MenuButtonElement {}),
  numberField: /* @__PURE__ */ createRegistry('app-kit-number-field', () => class extends NumberFieldElement {}),
  pageHeader: /* @__PURE__ */ createRegistry('app-kit-page-header', () => class extends PageHeaderElement {}),
  passwordField: /* @__PURE__ */ createRegistry('app-kit-password-field', () => class extends PasswordFieldElement {}),
  selectField: /* @__PURE__ */ createRegistry('app-kit-select-field', () => class extends SelectFieldElement {}),
  stack: /* @__PURE__ */ createRegistry('app-kit-stack', () => class extends StackElement {}),
  statusView: /* @__PURE__ */ createRegistry('app-kit-status-view', () => class extends StatusViewElement {}),
  tab: /* @__PURE__ */ createRegistry('app-kit-tab', () => class extends TabElement {}),
  tabPanel: /* @__PURE__ */ createRegistry('app-kit-tab-panel', () => class extends TabPanelElement {}),
  tabs: /* @__PURE__ */ createRegistry('app-kit-tabs', () => class extends TabsElement {}),
  textareaField: /* @__PURE__ */ createRegistry('app-kit-textarea-field', () => class extends TextareaFieldElement {}),
  textField: /* @__PURE__ */ createRegistry('app-kit-text-field', () => class extends TextFieldElement {}),
} as const;

/** A new element of one of these tags, with its properties. */
const elementOf = <E extends HTMLElement>(tagOf: () => string, props: Partial<E> = {}): E =>
  Object.assign(document.createElement(tagOf()) as E, props);
