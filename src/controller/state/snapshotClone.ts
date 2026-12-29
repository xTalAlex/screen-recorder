/** Clones and freezes plain data so snapshots never mutate caller-owned objects. */
export function cloneSnapshotValue<T>(value: T, seen = new WeakMap<object, unknown>()): T {
  if (typeof value !== "object" || value === null) return value;
  if (typeof Blob !== "undefined" && value instanceof Blob) return value;
  if (seen.has(value)) return seen.get(value) as T;

  let copy: object;
  if (Array.isArray(value)) {
    const array: unknown[] = [];
    seen.set(value, array);
    value.forEach((entry) => array.push(cloneSnapshotValue(entry, seen)));
    copy = array;
  } else if (value instanceof Error) {
    const message = safeString(value, "message");
    const error =
      value instanceof TypeError
        ? new TypeError(message)
        : value instanceof RangeError
          ? new RangeError(message)
          : new Error(message);
    seen.set(value, error);
    const name = safeString(value, "name");
    if (name !== "" && name !== error.name) error.name = name;
    const cause = safeProperty(value, "cause");
    if (cause !== undefined)
      (error as Error & { cause?: unknown }).cause = cloneSnapshotValue(cause, seen);
    copy = error;
  } else if (value instanceof Date) {
    copy = new Date(value.getTime());
  } else if (value instanceof RegExp) {
    copy = new RegExp(value.source, value.flags);
  } else if (value instanceof Map) {
    const map = new Map<unknown, unknown>();
    seen.set(value, map);
    value.forEach((entry, key) => {
      map.set(cloneSnapshotValue(key, seen), cloneSnapshotValue(entry, seen));
    });
    copy = map;
  } else if (value instanceof Set) {
    const set = new Set<unknown>();
    seen.set(value, set);
    value.forEach((entry) => set.add(cloneSnapshotValue(entry, seen)));
    copy = set;
  } else {
    const record: Record<string, unknown> = {};
    seen.set(value, record);
    Object.keys(value).forEach((key) => {
      record[key] = cloneSnapshotValue(safeProperty(value, key), seen);
    });
    const name = safeString(value, "name");
    const message = safeString(value, "message");
    if (name !== "" && !("name" in record)) record.name = name;
    if (message !== "" && !("message" in record)) record.message = message;
    copy = record;
  }
  return Object.freeze(copy) as T;
}

/** Safely reads a string property from an exotic object. */
function safeString(value: object, key: string): string {
  const property = safeProperty(value, key);
  return typeof property === "string" ? property : "";
}

/** Safely reads one property without letting getters break snapshots. */
function safeProperty(value: object, key: string): unknown {
  let property: unknown;
  try {
    property = (value as Record<string, unknown>)[key];
  } catch {
    property = undefined;
  }
  return property;
}
