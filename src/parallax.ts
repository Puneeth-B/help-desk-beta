export type GyroStatus =
  | "desktop"
  | "active"
  | "ready"
  | "needs-permission"
  | "denied"
  | "unsupported";

type GyroListener = (status: GyroStatus) => void;

interface DeviceOrientationEventWithPermission {
  requestPermission?: () => Promise<"granted" | "denied">;
}

let currentStatus: GyroStatus = detectInitialGyroStatus();
const listeners = new Set<GyroListener>();

function isCoarseTouchDevice(): boolean {
  if (typeof window === "undefined") return false;
  return (
    window.matchMedia?.("(pointer: coarse)").matches ||
    "ontouchstart" in window ||
    navigator.maxTouchPoints > 0
  );
}

function detectInitialGyroStatus(): GyroStatus {
  if (typeof window === "undefined") return "desktop";
  if (!isCoarseTouchDevice()) return "desktop";
  if (typeof window.DeviceOrientationEvent === "undefined") {
    return "unsupported";
  }
  const ctor = window.DeviceOrientationEvent as unknown as DeviceOrientationEventWithPermission;
  if (typeof ctor.requestPermission === "function") {
    return "needs-permission";
  }
  return "ready";
}

function setGyroStatus(next: GyroStatus) {
  if (currentStatus === next) return;
  currentStatus = next;
  listeners.forEach((fn) => fn(next));
}

export function getGyroStatus(): GyroStatus {
  return currentStatus;
}

export function markGyroActive() {
  setGyroStatus("active");
}

export function subscribeGyroStatus(fn: GyroListener): () => void {
  listeners.add(fn);
  fn(currentStatus);
  return () => {
    listeners.delete(fn);
  };
}

/**
 * Requests DeviceOrientation permission on iOS 13+ Safari (must be called
 * from a direct user tap/click handler). On Android/standard browsers it
 * immediately marks the sensor ready.
 */
export async function requestGyroPermission(): Promise<GyroStatus> {
  if (typeof window === "undefined") return "unsupported";
  if (typeof window.DeviceOrientationEvent === "undefined") {
    setGyroStatus("unsupported");
    return "unsupported";
  }

  const ctor = window.DeviceOrientationEvent as unknown as DeviceOrientationEventWithPermission;
  if (typeof ctor.requestPermission === "function") {
    try {
      const result = await ctor.requestPermission();
      if (result === "granted") {
        setGyroStatus("ready");
        return "ready";
      }
      setGyroStatus("denied");
      return "denied";
    } catch {
      setGyroStatus("denied");
      return "denied";
    }
  }

  setGyroStatus("ready");
  return "ready";
}
