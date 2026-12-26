import { AvatarElement } from '../components/avatar/avatar-element.js';
import { defineUiElement } from './define.js';

declare global {
  interface HTMLElementTagNameMap {
    'ui-avatar': AvatarElement;
  }
}

defineUiElement('ui-avatar', AvatarElement);
