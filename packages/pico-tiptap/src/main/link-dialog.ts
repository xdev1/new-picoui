import type { DialogsController } from 'picoui';
import { TextFieldElement } from 'picoui';
import { createRegistry } from 'picoui/internal';

import type { RichTextLink } from './api.js';
import { hrefOf } from './links.js';
import type { Localizer } from './texts/localizer.js';

export { askForLink };

const textFieldTag = createRegistry('rich-text-text-field', () => class extends TextFieldElement {});

type LinkQuestion = {
  current: RichTextLink | null;
  /** Whether it needs a text: nothing is selected that becomes the link. */
  withText: boolean;
  /** Whether an address may become a link. */
  isAllowed: (href: string) => boolean;
  text: Localizer;
};

/** The field's own way to choose a link: a dialog with its address; `null`: canceled. */
async function askForLink(
  dialogs: DialogsController,
  { current, withText, isAllowed, text }: LinkQuestion,
): Promise<RichTextLink | null> {
  const address = fieldOf('href', text('linkAddress', null), current?.href ?? '');

  address.required = true;

  const content = document.createElement('div');

  content.style.cssText = 'display: grid; gap: 1em';
  content.append(address);

  if (withText) {
    content.append(fieldOf('text', text('linkText', null), ''));
  }

  const confirm = text('linkApply', null);
  const remove = { text: text('linkRemove', null), variant: 'link', danger: true, validate: false } as const;

  const dialog = dialogs.formAttempts<'remove'>({
    title: text('link', null),
    content,
    // Only a link that is there can be removed.
    buttons: (current === null ? { confirm } : { confirm, remove }) as { confirm: string; remove: typeof remove },
  });

  let link: RichTextLink | null = null;

  for await (const attempt of dialog) {
    if (attempt.action !== 'confirm') {
      link = { href: '' };
      attempt.accept();

      continue;
    }

    const href = hrefOf(address.value);

    if (isAllowed(href)) {
      link = withText ? { href, text: attempt.data.string('text') ?? '' } : { href };
      attempt.accept();
    } else {
      attempt.reject(text('linkInvalid', null));
    }
  }

  return link;
}

function fieldOf(name: string, label: string, value: string): TextFieldElement {
  const field = document.createElement(textFieldTag()) as TextFieldElement;

  field.name = name;
  field.label = label;
  field.value = value;

  return field;
}
