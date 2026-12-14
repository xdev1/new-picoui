export { checkedValue, enumAttribute };

// A missing or invalid attribute is the default.
function enumAttribute<T extends string>(value: string | null, values: readonly T[], unset: T): T {
  return values.includes(value as T) ? value as T : unset;
}

// An invalid value throws, like the DOM's setters.
function checkedValue<T extends string>(value: T, values: readonly T[], property: string): T {
  if (!values.includes(value)) {
    throw new RangeError(`Invalid ${property}: ${String(value)} (one of ${values.join(', ')})`);
  }

  return value;
}
