import { cloneDomExceptionSnapshot, cloneErrorSnapshot } from "@src/controller/state/snapshotError";
import {
  cloneFrozenDate,
  cloneFrozenMap,
  cloneFrozenRegExp,
  cloneFrozenSet,
} from "@src/controller/state/snapshotExotic";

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
  } else if (typeof DOMException !== "undefined" && value instanceof DOMException) {
    copy = cloneDomExceptionSnapshot(value, seen);
  } else if (value instanceof Error) {
    copy = cloneErrorSnapshot(value, seen, (entry) => cloneSnapshotValue(entry, seen));
  } else if (value instanceof Date) {
    copy = cloneFrozenDate(value);
  } else if (value instanceof RegExp) {
    copy = cloneFrozenRegExp(value);
  } else if (value instanceof Map) {
    copy = cloneFrozenMap(value, seen, (entry) => cloneSnapshotValue(entry, seen));
  } else if (value instanceof Set) {
    copy = cloneFrozenSet(value, seen, (entry) => cloneSnapshotValue(entry, seen));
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
