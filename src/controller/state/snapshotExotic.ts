/** Throws the common immutability error for exotic snapshot wrappers. */
function immutable(): never {
  throw new TypeError("Snapshot values are immutable");
}

/** Date subclass whose mutator methods are disabled. */
class ImmutableDate extends Date {}

/** Map subclass whose mutator methods are disabled. */
class ImmutableMap extends Map {}

/** Set subclass whose mutator methods are disabled. */
class ImmutableSet extends Set {}

for (const name of [
  "setTime",
  "setMilliseconds",
  "setSeconds",
  "setMinutes",
  "setHours",
  "setDate",
  "setMonth",
  "setFullYear",
  "setUTCMilliseconds",
  "setUTCSeconds",
  "setUTCMinutes",
  "setUTCHours",
  "setUTCDate",
  "setUTCMonth",
  "setUTCFullYear",
]) {
  Object.defineProperty(ImmutableDate.prototype, name, { value: immutable });
}
for (const name of ["set", "delete", "clear"]) {
  Object.defineProperty(ImmutableMap.prototype, name, { value: immutable });
}
for (const name of ["add", "delete", "clear"]) {
  Object.defineProperty(ImmutableSet.prototype, name, { value: immutable });
}

/** Clones a Date into an immutable Date subclass. */
export function cloneFrozenDate(value: Date): Date {
  return Object.freeze(new ImmutableDate(value.getTime()));
}

/** Clones RegExp state into a frozen instance. */
export function cloneFrozenRegExp(value: RegExp): RegExp {
  const copy = new RegExp(value.source, value.flags);
  copy.lastIndex = value.lastIndex;
  return Object.freeze(copy);
}

/** Clones Map entries into a Map without mutator methods. */
export function cloneFrozenMap(
  value: Map<unknown, unknown>,
  seen: WeakMap<object, unknown>,
  clone: (entry: unknown) => unknown,
): Map<unknown, unknown> {
  const copy = new ImmutableMap();
  seen.set(value, copy);
  value.forEach((entry, key) => {
    Map.prototype.set.call(copy, clone(key), clone(entry));
  });
  return Object.freeze(copy);
}

/** Clones Set entries into a Set without mutator methods. */
export function cloneFrozenSet(
  value: Set<unknown>,
  seen: WeakMap<object, unknown>,
  clone: (entry: unknown) => unknown,
): Set<unknown> {
  const copy = new ImmutableSet();
  seen.set(value, copy);
  value.forEach((entry) => Set.prototype.add.call(copy, clone(entry)));
  return Object.freeze(copy);
}
