import { afterEach, describe, expect, it, vi } from 'vitest';

import { AvatarElement } from '../../../main/index.js';

customElements.define('plain-avatar', class extends AvatarElement {});

afterEach(() => {
  document.body.replaceChildren();
  vi.restoreAllMocks();
});

// An element with its internals, which only it has.
function mount(html: string): { avatar: AvatarElement; internals: ElementInternals } {
  const attach = vi.spyOn(HTMLElement.prototype, 'attachInternals');

  document.body.innerHTML = html;

  return {
    avatar: document.body.firstElementChild as AvatarElement,
    internals: attach.mock.results.at(-1)!.value as ElementInternals,
  };
}

const partOf = (avatar: AvatarElement, part: string) =>
  avatar.shadowRoot!.querySelector<HTMLElement>(`[part="${part}"]`);

// What shows without a picture and without content of the app's: the slot's own text.
const initialsOf = (avatar: AvatarElement) => avatar.shadowRoot!.querySelector('slot')?.textContent;

describe('AvatarElement', () => {
  it('shows the initials of the name: of its first and last word, of one word, in upper case', () => {
    const { avatar } = mount('<plain-avatar name="Priya Nair"></plain-avatar>');

    expect(initialsOf(avatar)).toBe('PN');

    avatar.name = 'acme';

    expect(initialsOf(avatar)).toBe('AC');

    avatar.name = 'Mia van der Lindgren';

    expect(initialsOf(avatar)).toBe('ML');

    avatar.name = 'Research & Development';

    expect(initialsOf(avatar)).toBe('RD');
    expect(avatar.getAttribute('name')).toBe('Research & Development');
  });

  it('shows the picture in place of the initials, and the initials again when it does not load', () => {
    const { avatar } = mount('<plain-avatar name="Priya Nair" src="/priya.jpg"></plain-avatar>');
    const image = partOf(avatar, 'image') as HTMLImageElement;

    expect([image.getAttribute('src'), image.alt]).toEqual(['/priya.jpg', '']);
    expect(avatar.shadowRoot!.querySelector('slot')).toBeNull();

    image.dispatchEvent(new Event('error'));

    expect(partOf(avatar, 'image')).toBeNull();
    expect(initialsOf(avatar)).toBe('PN');

    // Another picture is tried again.
    avatar.src = '/priya-2.jpg';

    expect(partOf(avatar, 'image')!.getAttribute('src')).toBe('/priya-2.jpg');
  });

  it('has a slot for content in place of the initials', () => {
    const { avatar } = mount('<plain-avatar name="general"><span>#</span></plain-avatar>');
    const slot = avatar.shadowRoot!.querySelector('slot')!;

    expect(slot.name).toBe('');
    expect(avatar.firstElementChild!.assignedSlot).toBe(slot);
  });

  it('is an image named by its name for assistive tech, and decoration without one', () => {
    const { avatar, internals } = mount('<plain-avatar name="Priya Nair"></plain-avatar>');

    void avatar.shadowRoot;

    expect([internals.role, internals.ariaLabel, internals.ariaHidden]).toEqual(['img', 'Priya Nair', null]);

    avatar.name = '';
    void avatar.shadowRoot;

    expect([internals.role, internals.ariaLabel, internals.ariaHidden]).toEqual([null, null, 'true']);
  });

  it('has a size and a shape, the default for an invalid attribute', () => {
    const { avatar } = mount('<plain-avatar size="huge" shape="star"></plain-avatar>');
    const box = () => partOf(avatar, 'avatar')!;

    expect([avatar.size, avatar.shape]).toEqual(['medium', 'circle']);
    expect([box().dataset['size'], box().dataset['shape']]).toEqual(['medium', 'circle']);

    avatar.size = 'extra-large';
    avatar.shape = 'square';

    expect([box().dataset['size'], box().dataset['shape']]).toEqual(['extra-large', 'square']);
    expect([avatar.getAttribute('size'), avatar.getAttribute('shape')]).toEqual(['extra-large', 'square']);
    expect(() => {
      avatar.size = 'huge' as never;
    }).toThrow(RangeError);
    expect(() => {
      avatar.shape = 'star' as never;
    }).toThrow(RangeError);
  });
});
