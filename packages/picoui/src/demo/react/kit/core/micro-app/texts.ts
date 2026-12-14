import datePickerDe from '../../../../../../locales/date-picker/de.json' with { type: 'json' };
import datePickerEn from '../../../../../../locales/date-picker/en.json' with { type: 'json' };
import uiDe from '../../../../../../locales/de.json' with { type: 'json' };
import uiEn from '../../../../../../locales/en.json' with { type: 'json' };
import fileUploadDe from '../../../../../../locales/file-upload/de.json' with { type: 'json' };
import fileUploadEn from '../../../../../../locales/file-upload/en.json' with { type: 'json' };
import formValidationDe from '../../locales/de.json' with { type: 'json' };
import formValidationEn from '../../locales/en.json' with { type: 'json' };

export { appKitResources };

// The kit's own texts (the namespace `appKit`): MessageFormat 2 messages, like the app's.
const APP_KIT_TEXTS = {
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
 * it ships them (`ui`; `datePicker`, the calendars; `fileUpload`).
 */
const appKitResources = {
  en: {
    appKit: APP_KIT_TEXTS.en,
    ui: uiEn,
    datePicker: datePickerEn,
    fileUpload: fileUploadEn,
    formValidation: formValidationEn,
  },
  de: {
    appKit: APP_KIT_TEXTS.de,
    ui: uiDe,
    datePicker: datePickerDe,
    fileUpload: fileUploadDe,
    formValidation: formValidationDe,
  },
} as const;
