import { describe, expect, it } from 'vitest';

import { AppRootElement, ButtonElement, DateFieldElement, TextFieldElement } from '../../main/index.js';

const tags = [
  'ui-text-field',
  'ui-textarea-field',
  'ui-email-field',
  'ui-password-field',
  'ui-number-field',
  'ui-select-field',
  'ui-combo-field',
  'ui-autocomplete-field',
  'ui-date-field',
  'ui-checkbox',
  'ui-switch',
  'ui-checkbox-group',
  'ui-radio-group',
  'ui-badge',
  'ui-button',
  'ui-menu-button',
  'ui-meter',
  'ui-sparkline',
  'ui-avatar',
  'ui-context-menu',
  'ui-card-button',
  'ui-timeline',
  'ui-timeline-item',
  'ui-tooltip',
  'ui-pagination',
  'ui-popover',
  'ui-link',
  'ui-list-detail',
  'ui-split-panel',
  'ui-alert',
  'ui-breadcrumb',
  'ui-breadcrumb-item',
  'ui-card',
  'ui-description-list',
  'ui-description-list-item',
  'ui-form-layout',
  'ui-form-section',
  'ui-form-actions',
  'ui-tabs',
  'ui-tab',
  'ui-tab-panel',
  'ui-data-table',
  'ui-file-upload',
  'ui-file-picker',
  'ui-status-view',
  'ui-login',
  'ui-nav-tree',
  'ui-top-bar',
  'ui-tree-view',
  'ui-event-calendar',
  'ui-quick-search',
  'ui-cockpit',
  'ui-app-frame',
  'ui-page-header',
  'ui-app-root',
];

describe('picoui/all', () => {
  it('registers every element under its ui-* tag, and skips a tag that is taken', async () => {
    class OwnButton extends HTMLElement {}

    customElements.define('ui-button', OwnButton);
    await import('../../main/ui/index.js');

    for (const tag of tags) {
      expect(customElements.get(tag), tag).toBeDefined();
    }

    expect(customElements.get('ui-button')).toBe(OwnButton);
    expect(document.createElement('ui-text-field')).toBeInstanceOf(TextFieldElement);
    expect(document.createElement('ui-date-field')).toBeInstanceOf(DateFieldElement);
    expect(document.createElement('ui-app-root')).toBeInstanceOf(AppRootElement);
    expect(document.createElement('ui-button')).not.toBeInstanceOf(ButtonElement);
  });

  it('registers a subclass, so the app can still register the class itself', () => {
    expect(customElements.get('ui-text-field')).not.toBe(TextFieldElement);
    expect(() => customElements.define('app-text-field', TextFieldElement)).not.toThrow();
  });
});
