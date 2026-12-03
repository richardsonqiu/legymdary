import type { PermissionState } from "./types";

/**
 * One answer to "is the phone's health store connected?" for the Account row and the Health screen.
 * Connected when this phone has permission, or the account already holds data imported from it
 * (permission can be off after a reinstall or a change in Health Connect; "Sync now" asks again).
 * Not connected only when neither is true. The store being missing or unavailable is never "connected".
 */
export function healthConnected(state: PermissionState | null, imported: boolean): boolean {
  if (state === "granted") return true;
  return imported && (state === "needed" || state === null);
}
