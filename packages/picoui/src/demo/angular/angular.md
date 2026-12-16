# Angular

Angular works with custom elements directly, without wrappers: `[…]` sets a property, `(…)` listens to an event. Only
Angular's forms need a small adapter.

## Setup

One import registers every element, once for the whole app:

```ts
// main.ts
import '@local/picoui/all';
```

A component whose template has `ui-…` tags allows custom elements in it. Angular then checks no tag with a hyphen and none
of its properties: a misspelled one reports no error.

```angular-ts
import { Component, CUSTOM_ELEMENTS_SCHEMA } from '@angular/core';
import { RouterOutlet } from '@angular/router';

@Component({
  selector: 'app-root',
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  imports: [RouterOutlet],
  template: `
    <ui-app-root [theme]="theme" [i18n]="i18nAdapter">
      <router-outlet />
    </ui-app-root>
  `,
})
class App { … }
```

The `<ui-app-root>` has the theme and the language of everything in it.

## Properties and events

A field's value is a property, its change an event. An empty number field is `null`, which Angular passes as it is. A
property of several words is written like in JavaScript (`[maxChips]`, not `[max-chips]`).

```angular-ts example
import { Component, CUSTOM_ELEMENTS_SCHEMA, signal } from '@angular/core';

@Component({
  selector: 'app-example',
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  template: `
    <ui-form-layout style="max-width: 24rem">
      <ui-text-field label="Name" [value]="name()" (input)="name.set($event.target.value)"></ui-text-field>
      <ui-number-field
        label="Amount"
        [min]="0"
        [step]="1"
        [value]="amount()"
        (input)="amount.set($event.target.value)"
        (change)="amount.set($event.target.value)"
      ></ui-number-field>
      <ui-checkbox
        label="Newsletter"
        [checked]="subscribed()"
        (change)="subscribed.set($event.target.checked)"
      ></ui-checkbox>
    </ui-form-layout>
    <p>Data: <output>{{ name() }}, {{ amount() ?? 'none' }}, {{ subscribed() }}</output></p>
    <ui-button (click)="amount.set(null)">Clear the amount</ui-button>
  `,
})
class Example {
  readonly name = signal('Ada');
  readonly amount = signal<number | null>(5);
  readonly subscribed = signal(true);
}
```

## Objects

Lists, objects and functions are properties, bound like any other. An event of the elements has its data in `detail`.

```angular-ts example
import { Component, CUSTOM_ELEMENTS_SCHEMA, signal } from '@angular/core';

import type { TreeViewNode } from '@local/picoui';

@Component({
  selector: 'app-example',
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  template: `
    <ui-tree-view
      label="Folders"
      style="width: 18rem"
      [nodes]="nodes()"
      [selected]="selected()"
      (select)="selected.set($event.detail.id)"
    ></ui-tree-view>
    <p>Selected: <output>{{ selected() }}</output></p>
    <ui-button (click)="addFolder()">New folder</ui-button>
  `,
})
class Example {
  readonly selected = signal('contracts');

  readonly nodes = signal<readonly TreeViewNode[]>([
    {
      id: 'documents',
      label: 'Documents',
      children: [
        { id: 'contracts', label: 'Contracts' },
        { id: 'templates', label: 'Templates' },
      ],
    },
  ]);

  addFolder(): void {
    this.nodes.update((nodes) => [...nodes, { id: `folder-${nodes.length}`, label: `Folder ${nodes.length}` }]);
  }
}
```

## Slots

The slots are the browser's: the attribute `slot` on the content, no `<ng-content>`. The content is Angular's, also its
own components.

```angular-ts example
import { Component, CUSTOM_ELEMENTS_SCHEMA, signal } from '@angular/core';

@Component({
  selector: 'app-example',
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  template: `
    <ui-page-header heading="Supervisory Board">
      <ui-badge slot="badges">{{ members() }} members</ui-badge>
      <ui-button slot="actions" (click)="members.set(members() + 1)">Add member</ui-button>
    </ui-page-header>
  `,
})
class Example {
  readonly members = signal(7);
}
```

## Dialogs

A dialog takes its content as a DOM node: an element of the template, hidden until the dialog shows it. It can have any
HTML and any elements, which stay part of the component, with its state and its events.

```angular-ts example
import { Component, CUSTOM_ELEMENTS_SCHEMA, signal } from '@angular/core';

import { createDialogsController } from '@local/picoui';

@Component({
  selector: 'app-example',
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  template: `
    <ui-button (click)="invite(content)">Invite a guest</ui-button>
    <p>Result: <output>{{ result() }}</output></p>
    <div hidden>
      <div #content>
        <p>The guest gets an <strong>email</strong> with:</p>
        <ul>
          @for (part of parts; track part) {
            <li>{{ part }}</li>
          }
        </ul>
        <ui-text-field label="Name" required [value]="guest()" (input)="guest.set($event.target.value)"></ui-text-field>
        <p>It begins with <em>Dear {{ guest() || '…' }}</em>.</p>
      </div>
    </div>
  `,
})
class Example {
  readonly parts = ['the date and the place', 'the agenda', 'a link to answer'];
  readonly guest = signal('');
  readonly result = signal('–');
  readonly #dialogs = createDialogsController();

  async invite(content: HTMLElement): Promise<void> {
    this.guest.set('');

    const answer = await this.#dialogs.form({ title: 'Invite a guest', content, buttons: { confirm: 'Invite' } });

    this.result.set(answer.canceled ? 'Canceled' : this.guest());
  }
}
```

## Forms

Angular's forms know the browser's own fields only. One directive, a `ControlValueAccessor`, connects every field of
pico:ui whose value is its `value` or its `checked`; an app writes it once,
with the tags it uses in the `selector`.

With `ngNativeValidate` the fields check themselves and show their messages, and `ngSubmit` comes only when all are valid.

```angular-ts example
import { Component, CUSTOM_ELEMENTS_SCHEMA, Directive, ElementRef, forwardRef, inject, signal } from '@angular/core';
import type { ControlValueAccessor } from '@angular/forms';
import { FormControl, FormGroup, NG_VALUE_ACCESSOR, ReactiveFormsModule } from '@angular/forms';

type Field = HTMLElement & { value: unknown; checked?: boolean; disabled: boolean };

@Directive({
  selector: 'ui-text-field[formControlName], ui-number-field[formControlName], ui-checkbox[formControlName]',
  providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => FieldAccessor), multi: true }],
  host: { '(input)': 'change()', '(change)': 'change()', '(focusout)': 'touch()' },
})
class FieldAccessor implements ControlValueAccessor {
  readonly #field: Field = inject<ElementRef<Field>>(ElementRef).nativeElement;
  readonly #property = 'checked' in this.#field ? 'checked' : 'value';
  #onChange: (value: unknown) => void = () => {};
  #onTouched: () => void = () => {};

  change(): void {
    this.#onChange(this.#field[this.#property]);
  }

  touch(): void {
    this.#onTouched();
  }

  writeValue(value: unknown): void {
    Object.assign(this.#field, { [this.#property]: value });
  }

  registerOnChange(onChange: (value: unknown) => void): void {
    this.#onChange = onChange;
  }

  registerOnTouched(onTouched: () => void): void {
    this.#onTouched = onTouched;
  }

  setDisabledState(disabled: boolean): void {
    this.#field.disabled = disabled;
  }
}

@Component({
  selector: 'app-example',
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  imports: [ReactiveFormsModule, FieldAccessor],
  template: `
    <form ngNativeValidate style="max-width: 24rem" [formGroup]="form" (ngSubmit)="save()">
      <ui-form-layout>
        <ui-text-field formControlName="name" label="Name" required></ui-text-field>
        <ui-number-field formControlName="guests" label="Guests" min="1" step="1"></ui-number-field>
        <ui-checkbox formControlName="vegetarian" label="Vegetarian"></ui-checkbox>
      </ui-form-layout>
      <p style="display: flex; gap: 0.5rem">
        <ui-button type="submit" variant="primary">Save</ui-button>
        <ui-button (click)="form.reset()">Reset</ui-button>
      </p>
    </form>
    <p>Saved: <output>{{ result() }}</output></p>
  `,
})
class Example {
  readonly result = signal('–');

  readonly form = new FormGroup({
    name: new FormControl('', { nonNullable: true }),
    guests: new FormControl<number | null>(null),
    vegetarian: new FormControl(false, { nonNullable: true }),
  });

  save(): void {
    this.result.set(JSON.stringify(this.form.value));
  }
}
```
