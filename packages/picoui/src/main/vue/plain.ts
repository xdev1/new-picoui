import { isReactive, toRaw } from 'vue';

export { plain };

/**
 * A prop's value as an element gets it: without Vue's proxies. A reactive list or plain object is copied, deeply: so
 * Vue tracks everything in it (read in a `computed`), and a change in place (`options.push(…)`) gives the element a
 * new value. Anything else is the value itself.
 */
function plain(value: unknown): unknown {
  if (!isReactive(value)) {
    return value;
  }

  if (Array.isArray(value)) {
    return value.map(plain);
  }

  // An object of a class may have private fields, which only the object itself gives.
  return Object.getPrototypeOf(value) === Object.prototype
    ? Object.fromEntries(Reflect.ownKeys(value as object).map((key) => [key, plain(Reflect.get(value as object, key))]))
    : toRaw(value);
}
