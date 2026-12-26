export { initialsOf };

/**
 * A name's initials, in upper case: the first letters of its first two words, of one word its first two
 * letters. A word is what has a letter or a digit ("Research & Development": "RD").
 */
function initialsOf(name: string): string {
  const [first = '', second] = name.split(/[\s\-_/+&]+/).filter((word) => /\p{L}|\p{N}/u.test(word));

  return (second === undefined ? first.slice(0, 2) : `${first.charAt(0)}${second.charAt(0)}`).toUpperCase();
}
