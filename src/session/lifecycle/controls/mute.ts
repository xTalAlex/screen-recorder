import { applyMicrophoneMute, type SessionState } from "@src/session/lifecycle/state";

/** Updates the stored mute flag and applies it to the microphone tracks. */
export function setMicrophoneMuted(state: SessionState, muted: boolean): void {
  if (state.status !== "disposed") {
    state.microphoneMuted = muted;
    applyMicrophoneMute(state);
  }
}
