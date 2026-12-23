/** Controls the beforeunload prompt shown while a recording is active. */
export interface UnloadGuard {
  activate(): void;
  deactivate(): void;
}

/** Creates an idempotent guard that warns before closing the page. */
export function createUnloadGuard(): UnloadGuard {
  let active = false;
  const handleBeforeUnload = (event: BeforeUnloadEvent): void => {
    event.preventDefault();
  };

  return {
    activate() {
      if (!active) {
        active = true;
        window.addEventListener("beforeunload", handleBeforeUnload);
      }
    },
    deactivate() {
      if (active) {
        active = false;
        window.removeEventListener("beforeunload", handleBeforeUnload);
      }
    },
  };
}
