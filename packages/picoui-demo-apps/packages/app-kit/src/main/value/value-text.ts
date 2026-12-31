import type { NumberFormat } from 'domain-spec';
import type { FieldData } from 'domain-spec/reading';
import { isBlank } from 'domain-spec/reading';

import type { BadgeTone } from 'picoui';

import type { ViewTexts } from '../texts/texts.js';

export type { ChoiceLook, ValueContent, ValuePart };
export { labelOf, valueContent, valueText };

/** A part of what a value shows: a text, a link, a badge. */
type ValuePart = {
  readonly text: string;
  readonly href?: string | undefined;
  /** The link leads out of the app: it opens a new tab. */
  readonly external?: boolean;
  readonly tone?: BadgeTone | undefined;
  /** Said in passing, in the muted color. */
  readonly muted?: boolean;
};

/** What a value shows: a plain text, or parts, which the element of the values draws (`ValueElement`). */
type ValueContent = string | readonly ValuePart[];

/** What a choice's values are called, and the badges they have. */
type ChoiceLook = {
  readonly labels?: Readonly<Record<string, string>> | ((value: never) => string) | undefined;
  readonly tones?: Readonly<Record<string, BadgeTone | undefined>> | undefined;
};

const labelOf = (labels: ChoiceLook['labels'], value: string): string =>
  (typeof labels === 'function' ? labels(value as never) : labels?.[value]) ?? value;

const date = { dateStyle: 'medium' } as const;
const time = { timeStyle: 'short' } as const;

/** A value as a text in the language's format; `''` for none. */
function valueText(field: FieldData, value: unknown, texts: ViewTexts, look: ChoiceLook = {}): string {
  if (isBlank(value)) {
    return '';
  }

  if (Array.isArray(value)) {
    return value.map((each) => valueText({ ...field, multiple: false }, each, texts, look)).join(', ');
  }

  const { locale } = texts;

  switch (field.kind) {
    case 'number':
      return field.format === undefined
        ? new Intl.NumberFormat(locale).format(value as number)
        : formatUnit(field.format, value as number, locale);

    case 'boolean':
      return texts.kit(value === true ? 'yes' : 'no');

    case 'date':
      return (value as Temporal.PlainDate).toLocaleString(locale, date);

    case 'dateTime':
      return (value instanceof Temporal.ZonedDateTime
        ? value.withTimeZone(Temporal.Now.timeZoneId()).toPlainDateTime()
        : value as Temporal.PlainDateTime).toLocaleString(locale, { ...date, ...time });

    case 'instant':
      return (value as Temporal.Instant).toLocaleString(locale, { ...date, ...time });

    case 'time':
      return (value as Temporal.PlainTime).toLocaleString(locale, time);

    case 'choice':
      return labelOf(look.labels, String(value));

    case 'oneOf':
      return labelOf(look.labels, (value as { readonly is: string }).is);

    case 'file':
      return (value as { readonly name: string }).name;

    case 'password':
      return '';

    default:
      return String(value);
  }
}

/** A value as it shows: badges for a choice with tones, links for the addresses, a long text with its lines. */
function valueContent(field: FieldData, value: unknown, texts: ViewTexts, look: ChoiceLook = {}): ValueContent {
  const { tones } = look;

  if (isBlank(value)) {
    return '';
  }

  if (tones !== undefined) {
    return [value].flat().flatMap((each, index): readonly ValuePart[] => {
      const name = field.kind === 'oneOf' ? (each as { readonly is: string }).is : String(each);

      return [...(index === 0 ? [] : [{ text: ' ' }]), { text: labelOf(look.labels, name), tone: tones[name] }];
    });
  }

  if (typeof value !== 'string') {
    return valueText(field, value, texts, look);
  }

  switch (field.kind) {
    case 'url':
      return [{ text: value.replace(/^https?:\/\//, '').replace(/\/$/, ''), href: value, external: true }];

    case 'email':
      return [{ text: value, href: `mailto:${value}` }];

    case 'longText':
      return value.includes('\n') ? [{ text: value }] : value;

    default:
      return valueText(field, value, texts, look);
  }
}

const byteUnits = ['byte', 'kilobyte', 'megabyte', 'gigabyte'] as const;

// A number with its unit: money, minutes, or bytes in the unit that fits (1 kB = 1024 bytes).
function formatUnit(format: NumberFormat, value: number, locale: string): string {
  if (typeof format === 'object') {
    return new Intl.NumberFormat(locale, { style: 'currency', currency: format.currency }).format(value);
  }

  const step = format === 'bytes' && value > 0
    ? Math.min(Math.floor(Math.log(value) / Math.log(1024)), byteUnits.length - 1)
    : 0;

  return new Intl.NumberFormat(locale, {
    style: 'unit',
    unit: format === 'minutes' ? 'minute' : (byteUnits[step] ?? 'byte'),
    unitDisplay: 'short',
    maximumFractionDigits: step === 0 ? 0 : 1,
  }).format(value / 1024 ** step);
}
