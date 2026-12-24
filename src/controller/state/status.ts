import type { RecorderControllerStatus } from "@src/controller/types";
import type { SessionStatus } from "@src/session/status";

/** Maps a session status into the controller lifecycle, preserving terminal outcomes. */
export function mapSessionStatus(
  sessionStatus: SessionStatus,
  current: RecorderControllerStatus,
): RecorderControllerStatus {
  let status = current;
  if (sessionStatus === "beginning") {
    status = "requesting";
  } else if (sessionStatus === "recording") {
    status = "recording";
  } else if (sessionStatus === "paused") {
    status = "paused";
  } else if (sessionStatus === "ending") {
    status = "stopping";
  } else if (sessionStatus === "disposed") {
    status = "disposed";
  } else if (current !== "stopped" && current !== "error" && current !== "disposed") {
    status = "idle";
  }
  return status;
}
