const BOOLEAN_CONSTRAINTS = new Set([
  "echoCancellation",
  "noiseSuppression",
  "autoGainControl",
  "suppressLocalAudioPlayback",
  "voiceIsolation",
]);
const STRING_CONSTRAINTS = new Set(["deviceId", "groupId", "facingMode", "resizeMode"]);
const NUMBER_CONSTRAINTS = new Set([
  "latency",
  "sampleRate",
  "sampleSize",
  "channelCount",
  "volume",
]);

type ConstraintKind = "boolean" | "string" | "number" | "generic";

/** Picks the runtime type expected for a microphone constraint field. */
function constraintKind(key: string): ConstraintKind {
  if (BOOLEAN_CONSTRAINTS.has(key)) return "boolean";
  if (STRING_CONSTRAINTS.has(key)) return "string";
  if (NUMBER_CONSTRAINTS.has(key)) return "number";
  return "generic";
}

/** Checks whether a scalar matches one constraint kind. */
function matchesScalar(value: unknown, kind: ConstraintKind): boolean {
  if (kind === "boolean") return typeof value === "boolean";
  if (kind === "string") return typeof value === "string";
  if (kind === "number") return typeof value === "number" && Number.isFinite(value) && value >= 0;
  return (
    typeof value === "boolean" ||
    typeof value === "string" ||
    (typeof value === "number" && Number.isFinite(value) && value >= 0)
  );
}

/** Checks a scalar or string-array value for a nested constraint field. */
function matchesNestedValue(value: unknown, kind: ConstraintKind): boolean {
  const stringArray =
    kind === "string" &&
    Array.isArray(value) &&
    value.some((entry) => entry !== undefined) &&
    value.every((entry) => entry === undefined || typeof entry === "string");
  return value === undefined || matchesScalar(value, kind) || stringArray;
}

/** Checks a scalar, array or nested exact/ideal/min/max constraint object. */
function matchesConstraint(value: unknown, kind: ConstraintKind): boolean {
  if (matchesNestedValue(value, kind)) return true;
  if (typeof value !== "object" || value === null || Array.isArray(value)) return false;
  const entries = Object.entries(value);
  const defined = entries.filter(([, entry]) => entry !== undefined);
  const allowed =
    kind === "boolean" || kind === "string" ? ["exact", "ideal"] : ["exact", "ideal", "min", "max"];
  const min = entries.find(([key]) => key === "min")?.[1];
  const max = entries.find(([key]) => key === "max")?.[1];
  const validRange = typeof min !== "number" || typeof max !== "number" || min <= max;
  return (
    entries.length > 0 &&
    defined.length > 0 &&
    validRange &&
    entries.every(([key, entry]) => allowed.includes(key) && matchesNestedValue(entry, kind))
  );
}

/** Validates a constraints map while detecting cycles through advanced entries. */
function validateMap(value: unknown, path: string, active: WeakSet<object>): void {
  const validObject = typeof value === "object" && value !== null && !Array.isArray(value);
  if (!validObject) throw new TypeError(`${path} must be a media constraints object`);
  if (active.has(value)) throw new TypeError(`${path} contains a cyclic advanced reference`);
  active.add(value);
  for (const [key, entry] of Object.entries(value)) {
    if (key === "advanced") {
      if (entry === undefined) continue;
      const validAdvanced =
        Array.isArray(entry) &&
        entry.every((item) => {
          validateMap(item, `${path}.advanced`, active);
          return true;
        });
      if (!validAdvanced) throw new TypeError(`${path}.advanced must be an array of constraints`);
    } else if (!matchesConstraint(entry, constraintKind(key))) {
      throw new TypeError(`${path}.${key} must be a valid media constraint value`);
    }
  }
  active.delete(value);
}

/** Validates microphone constraints recursively and ignores explicit undefined members. */
export function assertMicrophoneConstraintsMap(
  value: unknown,
  path = "microphoneConstraints",
): void {
  validateMap(value, path, new WeakSet());
}
