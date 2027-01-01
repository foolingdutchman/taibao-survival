const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

const read = name => fs.readFileSync(path.join(__dirname, 'douyin-game', name), 'utf8');
const entry = read('index.html');
const sdk = '<script defer src="douyin-interact-bridge-sdk.js"></script>';
const main = '<script type="module" src="main.js"></script>';
if (!entry.includes(sdk) || !entry.includes(main)) throw new Error('抖音入口已变更，请检查预览脚本');

// file: 页面不能跨文件导入 ES 模块，内联详情入口，玩法脚本和素材仍直接读取源码。
const base = pathToFileURL(path.join(__dirname, 'douyin-game') + path.sep).href;
const detail = entry.replace(sdk, `<base href="${base}">`).replace(main, () => `
<script type="module">
${read('scenes/detail.js')}
document.documentElement.dataset.scene = 'detail';
const canvas = document.getElementById('world');
const scene = createScene();
scene.mount({ canvas });
for (const type of ['pointerdown', 'pointerup', 'pointercancel']) {
  canvas.addEventListener(type, event => {
    const rect = canvas.getBoundingClientRect();
    scene.onPointer(type, { x: event.clientX - rect.left, y: event.clientY - rect.top }, event);
  });
}
</script>`);
const output = path.join(__dirname, 'douyin-preview.html');
fs.writeFileSync(output, `<!doctype html><meta charset="utf-8">
<title>太饱求生 · 抖音详情源码预览（非模拟器）</title>
<style>body{margin:0;background:#17201d;display:grid;place-items:center;height:100dvh}
iframe{border:0;width:min(100vw,46.21dvh);height:min(100dvh,216.41vw)}</style>
<iframe title="太饱求生" allow="autoplay" srcdoc="${detail.replaceAll('&', '&amp;').replaceAll('"', '&quot;')}"></iframe>`);
console.log(output);
