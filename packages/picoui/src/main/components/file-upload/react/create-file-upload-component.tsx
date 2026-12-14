import type { ReactNode, Ref } from 'react';
import { createElement, useEffect, useLayoutEffect, useRef, useState } from 'react';

import { constant } from '../core/utils.js';
import { emptyHeight } from '../element/styles.js';
import type { FileItem, FileUploadElement, I18nAdapter } from '../index.js';
import { DEFAULT_THEME } from '../themes/default.js';
import type { FileUploadComponentConfig, FileUploadProps } from './index.js';

export { createFileUploadComponent };

// The element class, registered under its tag name, and the internal setter for an adapter per element.
type Registration = {
  readonly tag: string;
  readonly setI18nAdapter: (element: FileUploadElement, adapter: I18nAdapter | undefined) => void;
};

// The props that become properties of the element, with the value for "not set".
const PROPERTY_DEFAULTS = constant(
  {
    upload: null,
    accept: '',
    maxFiles: Infinity,
    maxFileSize: Infinity,
    multiple: false,
    manualUpload: false,
    previews: false,
    removeDone: false,
    density: 'normal',
    dropzonePosition: 'bottom',
    disabled: false,
    name: '',
    required: false,
  } as const satisfies Partial<Record<keyof FileUploadElement, unknown>>,
);

const PROPERTIES = constant(Object.keys(PROPERTY_DEFAULTS) as readonly (keyof typeof PROPERTY_DEFAULTS)[]);

const SLOTS = constant(['label', 'error', 'icon', 'prompt', 'limits']);

// A generated tag name: the first free one of `internal-file-upload-1`, `-2`, ...
const TAG_PREFIX = 'internal-file-upload-';

// The placeholder is as high as the empty element (`emptyHeight`, the dropzone only).
const placeholderHeight = emptyHeight;

const useNoI18nAdapter = (): I18nAdapter | undefined => undefined;

/**
 * A React component for the file upload element. The call itself has no side effect (it also works on the server):
 * the element class is created and registered on the first mount on the client. Until then (and on the server) the
 * component renders a placeholder with the height of the empty element.
 */
function createFileUploadComponent(
  config: FileUploadComponentConfig = {},
): (props: FileUploadProps) => ReactNode {
  const { useI18n = useNoI18nAdapter, ...elementConfig } = config;
  const fontSize = (config.theme ?? DEFAULT_THEME).fontSize;
  let registration: Promise<Registration> | undefined;

  // The hook runs in the component; its adapter is set on the element (the class has none).
  const register = () =>
    registration ??= import('./client.js').then(({ createFileUploadClass, setElementI18nAdapter }) => {
      const elementClass = createFileUploadClass(elementConfig);
      const tag = freeTagName();

      customElements.define(tag, elementClass);

      return { tag, setI18nAdapter: setElementI18nAdapter };
    });

  function FileUpload(given: FileUploadProps): ReactNode {
    const props = withBinding(given);
    const {
      ref,
      onChange,
      bind,
      lang,
      id,
      className,
      style,
      maxParallel,
      label,
      error,
      icon,
      prompt,
      limits,
      ...rest
    } = props;
    const adapter = useI18n();
    const [registered, setRegistered] = useState<Registration>();
    const [failure, setFailure] = useState<{ error: unknown }>();
    const [element, setElement] = useState<FileUploadElement | null>(null);
    const onChangeRef = useRef(onChange);
    const bindRef = useRef(bind);

    // Client only: effects do not run on the server.
    useEffect(() => {
      let active = true;

      register().then(
        (result) => active && setRegistered(result),
        (error: unknown) => active && setFailure({ error }),
      );

      return () => {
        active = false;
      };
    }, []);

    useLayoutEffect(() => {
      onChangeRef.current = onChange;
      bindRef.current = bind;
    });

    // Only the properties that changed: every change renders the list of the element again.
    useLayoutEffect(() => {
      if (element === null) {
        return;
      }

      for (const property of PROPERTIES) {
        const value = props[property] ?? PROPERTY_DEFAULTS[property];

        if (element[property] !== value) {
          Reflect.set(element, property, value);
        }
      }

      // Not set: the attribute goes away, so the element's default applies.
      if (maxParallel === undefined) {
        element.removeAttribute('max-parallel');
      } else if (element.maxParallel !== maxParallel) {
        element.maxParallel = maxParallel;
      }
    });

    useLayoutEffect(() => {
      if (element !== null) {
        registered?.setI18nAdapter(element, adapter);
      }
    }, [element, registered, adapter]);

    useEffect(() => {
      if (element === null) {
        return;
      }

      const listener = () => {
        bindRef.current?.onChange(resultsOf(element.items));
        onChangeRef.current?.(element.items);
      };

      // The focus left the element (not only moved inside it).
      const blur = (event: FocusEvent) => {
        const next = event.relatedTarget;

        if (!(next instanceof Node && (next === element || element.contains(next)))) {
          bindRef.current?.onBlur?.();
        }
      };

      element.addEventListener('change', listener);
      element.addEventListener('focusout', blur);

      return () => {
        element.removeEventListener('change', listener);
        element.removeEventListener('focusout', blur);
      };
    }, [element]);

    useLayoutEffect(() => (element === null ? undefined : assignRef(ref, element)), [element, ref]);

    // A tag name that is taken, e.g.: thrown during rendering, so an error boundary gets it.
    if (failure !== undefined) {
      throw failure.error;
    }

    if (registered === undefined) {
      return (
        <div
          id={id}
          className={className}
          style={{ fontSize, minHeight: placeholderHeight(props.density ?? 'normal'), ...style }}
          aria-busy
        />
      );
    }

    const slots = { label, error, icon, prompt, limits };
    const attributes = Object.fromEntries(
      Object.entries(rest).filter(([key]) => key.startsWith('aria-') || key.startsWith('data-')),
    );

    return createElement(
      registered.tag,
      { ...attributes, ref: setElement, lang, id, className, style },
      SLOTS.map((slot) => slots[slot] === undefined ? null : <span key={slot} slot={slot}>{slots[slot]}</span>),
    );
  }

  return FileUpload;
}

// The props with the binding's beneath them: its name, `required`, label and error (an empty error is none).
function withBinding(props: FileUploadProps): FileUploadProps {
  const { bind } = props;

  if (bind === undefined) {
    return props;
  }

  return {
    ...props,
    name: props.name ?? bind.name,
    required: props.required ?? bind.required,
    label: props.label ?? bind.label,
    error: props.error ?? (bind.error === '' ? undefined : bind.error),
  };
}

// The results of the uploaded files: the value of the form's field.
function resultsOf(items: readonly FileItem[]): readonly string[] {
  return items.flatMap((item) => (item.status === 'done' && item.result !== undefined ? [item.result] : []));
}

function freeTagName(): string {
  let index = 1;

  while (customElements.get(`${TAG_PREFIX}${index}`) !== undefined) {
    index++;
  }

  return `${TAG_PREFIX}${index}`;
}

// Sets the app's ref to the element, and back to `null` when it goes away. A callback ref may return its own cleanup.
function assignRef(
  ref: Ref<FileUploadElement> | undefined,
  element: FileUploadElement,
): (() => void) | undefined {
  if (typeof ref === 'function') {
    const cleanup = ref(element);

    return typeof cleanup === 'function' ? cleanup : () => ref(null);
  }

  if (ref !== undefined && ref !== null) {
    ref.current = element;

    return () => {
      ref.current = null;
    };
  }

  return undefined;
}
