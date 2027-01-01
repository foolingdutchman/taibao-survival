export function createScene() {
  let press = null;
  return {
    mount() {
      window.startTaibaoRuntime();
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
      if (!press || event.pointerId !== press.id) return;
      if (type === 'pointerup' && Math.hypot(point.x - press.x, point.y - press.y) < 28) {
        window.douyinCanvasTap(point.x, point.y);
      }
      press = null;
    }
  };
}
