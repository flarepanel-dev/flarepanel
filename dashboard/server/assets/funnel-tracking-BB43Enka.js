import { a as reactExports } from "./worker-entry-Cid0bYq6.js";
import { a$ as op } from "./router-BVwpBmB0.js";
function trackFunnel(name, properties) {
  op.track(name, properties);
}
function useSecondsOnStep() {
  const mountedAt = reactExports.useRef(Date.now());
  return reactExports.useCallback(
    () => Math.round((Date.now() - mountedAt.current) / 1e3),
    []
  );
}
function failureReason(error) {
  const message = error instanceof Error ? error.message : String(error);
  return message.slice(0, 80);
}
export {
  failureReason as f,
  trackFunnel as t,
  useSecondsOnStep as u
};
//# sourceMappingURL=funnel-tracking-BB43Enka.js.map
