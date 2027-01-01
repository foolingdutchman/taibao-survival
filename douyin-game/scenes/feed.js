export function createScene() {
  let host = null;
  let press = null;
  return {
    mount(app) {
      host = app;
    },
    unmount() {
      host = null;
      press = null;
    },
    enterDetail() {
      host?.enterDetail?.();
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
