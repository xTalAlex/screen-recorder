type ConstraintPrimitive = boolean | string | number;

/** Checks whether a value is a valid scalar media constraint. */
function isConstraintPrimitive(value: unknown): value is ConstraintPrimitive {
  return (
    typeof value === "boolean" ||
    typeof value === "string" ||
    (typeof value === "number" && Number.isFinite(value))
  );
}

const BOOLEAN_CONSTRAINTS = new Set(["echoCancellation", "noiseSuppression", "autoGainControl"]);

/** Checks whether a field/object value matches its primitive constraint type. */
function matchesConstraint(value: unknown, booleanField: boolean): boolean {
  const validPrimitive = booleanField ? typeof value === "boolean" : isConstraintPrimitive(value);
  const validArray =
    Array.isArray(value) &&
    value.every((entry) =>
      booleanField ? typeof entry === "boolean" : isConstraintPrimitive(entry),
    );
  const validObject =
    typeof value === "object" &&
    value !== null &&
    !Array.isArray(value) &&
    Object.entries(value).every(([key, entry]) => {
      const allowed = booleanField
        ? ["exact", "ideal"].includes(key)
        : ["exact", "ideal", "min", "max"].includes(key);
      const entryValid = booleanField
        ? typeof entry === "boolean"
        : isConstraintPrimitive(entry) ||
          (Array.isArray(entry) && entry.every(isConstraintPrimitive));
      return allowed && entryValid;
    });
  return validPrimitive || validArray || validObject;
}

/** Validates a primitive, array or nested media constraint value. */
function assertConstraintValue(path: string, value: unknown, booleanField: boolean): void {
  if (!matchesConstraint(value, booleanField)) {
    throw new TypeError(`${path} must be a valid media constraint value`);
  }
}

/** Validates a map of microphone constraints recursively. */
export function assertMicrophoneConstraintsMap(
  value: unknown,
  path = "microphoneConstraints",
): void {
  const validMap =
    typeof value === "object" &&
    value !== null &&
    !Array.isArray(value) &&
    Object.entries(value).every(([key, entry]) => {
      if (key === "advanced") {
        const validAdvanced =
          Array.isArray(entry) &&
          entry.every((item) => {
            try {
              assertMicrophoneConstraintsMap(item, `${path}.advanced`);
              return true;
            } catch {
              return false;
            }
          });
        if (!validAdvanced) throw new TypeError(`${path}.advanced must be an array of constraints`);
      } else {
        assertConstraintValue(`${path}.${key}`, entry, BOOLEAN_CONSTRAINTS.has(key));
      }
      return true;
    });
  if (!validMap) throw new TypeError(`${path} must be a media constraints object`);
}
