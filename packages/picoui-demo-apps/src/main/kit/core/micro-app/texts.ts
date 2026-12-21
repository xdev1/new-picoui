import uiDe from 'picoui/locales/de.json' with { type: 'json' };
import uiEn from 'picoui/locales/en.json' with { type: 'json' };

import formValidationDe from '../../locales/de.json' with { type: 'json' };
import formValidationEn from '../../locales/en.json' with { type: 'json' };

export { appKitResources };

// The kit's own texts (the namespace `appKit`): MessageFormat 2 messages, like the app's.
const appKitTexts = {
  en: {
    tableOpen: 'Open',
    tableEdit: 'Edit',
    tableDelete: 'Delete',
    recordOverview: 'Overview',
    recordEdit: 'Edit',
    recordDelete: 'Delete',
  },
  de: {
    tableOpen: 'Öffnen',
    tableEdit: 'Bearbeiten',
    tableDelete: 'Löschen',
    recordOverview: 'Übersicht',
    recordEdit: 'Bearbeiten',
    recordDelete: 'Löschen',
  },
} as const;

/**
 * The i18next resources of the building blocks in English and German (MessageFormat 2), for the app's instance's
 * `resources`: the kit's namespace `appKit`, the forms' messages (`formValidation`), and the package's translations as
 * it ships them (`ui`).
 */
const appKitResources = {
  en: {
    appKit: appKitTexts.en,
    ui: uiEn,
    formValidation: formValidationEn,
  },
  de: {
    appKit: appKitTexts.de,
    ui: uiDe,
    formValidation: formValidationDe,
  },
} as const;
