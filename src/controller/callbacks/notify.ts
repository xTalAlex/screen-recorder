/** Invokes a consumer callback without letting its failure break the controller. */
export function invokeCallback(callback: (() => void) | undefined): void {
  if (callback) {
    try {
      callback();
    } catch (error) {
      console.error("Recorder controller callback failed", error);
    }
  }
}
