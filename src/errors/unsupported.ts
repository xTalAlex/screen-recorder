/** Creates an error tagged as an unsupported-browser failure. */
export function createUnsupportedBrowserError(message: string): Error {
  const error = new Error(message);
  error.name = "NotSupportedError";
  return error;
}
