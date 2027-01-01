/// <reference path="./.dy/dy.d.ts" />
import { createScene as createFeedScene } from './scenes/feed.js';

const ready = dy.deferFeedReady();
const canvas = document.getElementById('world');
let scene = null;
let sceneName = '';
let readyCalled = false;
let enteringDetail = false;
let safeArea = null;

function scheduleReady() {
  if (readyCalled || document.documentElement.dataset.paused === 'true') return;
  requestAnimationFrame(() => requestAnimationFrame(() => {
    readyCalled = true;
    ready();
  }));
}

async function loadScene(name) {
  scene?.unmount?.();
  document.documentElement.dataset.scene = name;
  sceneName = name;
  if (name === 'detail') {
    const module = await import('./scenes/detail.js');
    scene = module.createScene();
  } else {
    scene = createFeedScene();
  }
  scene.mount?.({
    canvas,
    enterDetail: async () => {
      if (enteringDetail) return;
      enteringDetail = true;
      try {
        await dy.enterDetail();
      } finally {
        enteringDetail = false;
      }
    }
  });
  scheduleReady();
}

function pointerPosition(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: event.clientX - rect.left,
    y: event.clientY - rect.top
  };
}

canvas.addEventListener('pointerdown', event => {
  if (document.documentElement.dataset.paused === 'true') return;
  const point = pointerPosition(event);
  scene?.onPointer?.('pointerdown', point, event);
});
canvas.addEventListener('pointerup', event => {
  if (document.documentElement.dataset.paused === 'true') return;
  const point = pointerPosition(event);
  scene?.onPointer?.('pointerup', point, event);
});
canvas.addEventListener('pointercancel', event => {
  scene?.onPointer?.('pointercancel', pointerPosition(event), event);
});

window.addEventListener('douyin-detail-request', () => {
  scene?.enterDetail?.();
});
window.addEventListener('resize', () => {
  safeArea = dy.refreshSafeArea?.() || safeArea;
});

dy.watchSafeArea(snapshot => {
  safeArea = snapshot;
});

function handleLifecycle(state) {
  document.documentElement.dataset.paused = state.visible ? 'false' : 'true';
  if (!state.visible) return;
  const target = state.scene || 'feed';
  loadScene(target);
}

dy.onLifecycleChange(handleLifecycle);
