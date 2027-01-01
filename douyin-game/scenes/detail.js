export function createScene() {
  let press = null;
  let started = false;
  return {
    mount() {
      window.douyinPreloadRuntimeAssets?.();
      if (!started) {
        started = true;
        setTimeout(() => window.startTaibaoRuntime?.(), 80);
      }
    },
    unmount() {
      window.douyinReleaseRuntimeAssets?.();
      press = null;
    },
    onPointer(type, point, event) {
      if (type === 'pointerdown') {
        press = { id: event.pointerId, x: point.x, y: point.y };
        return;
      }
      if (!press || event.pointerId !== press.id || type === 'pointercancel') return;
      if (type === 'pointerup' && Math.hypot(point.x - press.x, point.y - press.y) < 28) {
        window.douyinCanvasTap?.(point.x, point.y);
      }
      press = null;
    }
  };
}
