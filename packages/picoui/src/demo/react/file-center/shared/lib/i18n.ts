import i18next from 'i18next';
import MF2 from 'i18next-mf2';

import { appKitResources } from '../../../kit/index.js';

export { i18n };

// The app's i18next instance, for the building blocks' texts (the kit's and the package's). The app is English only:
// its own texts are in its code, and the instance stays English whatever `<html lang>` says.
const i18n = i18next.createInstance();

void i18n.use(new MF2({ bidiIsolation: 'none' })).init({
  // The resources are inline, so `init` finishes synchronously.
  initAsync: false,
  lng: 'en',
  fallbackLng: 'en',
  resources: { en: appKitResources.en },
  interpolation: { escapeValue: false }, // React escapes
});
