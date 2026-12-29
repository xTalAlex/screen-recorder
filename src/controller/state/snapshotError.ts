/** Safely reads one own property descriptor without invoking getters. */
function getDescriptor(value: object, key: PropertyKey): PropertyDescriptor | undefined {
  let descriptor: PropertyDescriptor | undefined;
  try {
    descriptor = Object.getOwnPropertyDescriptor(value, key);
  } catch {
    descriptor = undefined;
  }
  return descriptor;
}

/** Clones an Error preserving stack, subclass prototype and own data properties. */
export function cloneErrorSnapshot(
  value: Error,
  seen: WeakMap<object, unknown>,
  clone: (entry: unknown) => unknown,
): Error {
  const messageDescriptor = getDescriptor(value, "message");
  const message =
    messageDescriptor && "value" in messageDescriptor && typeof messageDescriptor.value === "string"
      ? messageDescriptor.value
      : "";
  const copy = new Error(message);
  Object.setPrototypeOf(copy, Object.getPrototypeOf(value));
  seen.set(value, copy);
  const keys = [
    ...Object.getOwnPropertyNames(value),
    ...Object.getOwnPropertySymbols(value),
  ] as PropertyKey[];
  keys.forEach((key) => {
    const descriptor = getDescriptor(value, key);
    if (descriptor && "value" in descriptor) {
      Object.defineProperty(copy, key, { ...descriptor, value: clone(descriptor.value) });
    }
  });
  for (const key of ["stack", "message"]) {
    const existing = getDescriptor(copy, key);
    if (!existing || !("value" in existing)) {
      let entry: unknown;
      try {
        entry = (value as unknown as Record<string, unknown>)[key];
      } catch {
        entry = undefined;
      }
      if (typeof entry === "string") {
        Object.defineProperty(copy, key, { value: entry, enumerable: false, configurable: true });
      }
    }
  }
  return copy;
}

/** Clones DOMException preserving its native prototype, name and message. */
export function cloneDomExceptionSnapshot(
  value: DOMException,
  seen: WeakMap<object, unknown>,
): DOMException {
  const nameDescriptor = getDescriptor(value, "name");
  const messageDescriptor = getDescriptor(value, "message");
  const name =
    nameDescriptor && "value" in nameDescriptor && typeof nameDescriptor.value === "string"
      ? nameDescriptor.value
      : "Error";
  const message =
    messageDescriptor && "value" in messageDescriptor && typeof messageDescriptor.value === "string"
      ? messageDescriptor.value
      : "";
  const copy = new DOMException(message, name);
  seen.set(value, copy);
  Object.getOwnPropertyNames(value).forEach((key) => {
    if (key === "name" || key === "message") return;
    const descriptor = getDescriptor(value, key);
    if (descriptor && "value" in descriptor) Object.defineProperty(copy, key, descriptor);
  });
  return copy;
}
