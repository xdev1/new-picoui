export { withKey };

// The set with the key added (`included`) or removed: a new set.
function withKey(keys: ReadonlySet<string>, key: string, included: boolean): ReadonlySet<string> {
  const next = new Set(keys);

  if (included) {
    next.add(key);
  } else {
    next.delete(key);
  }

  return next;
}
