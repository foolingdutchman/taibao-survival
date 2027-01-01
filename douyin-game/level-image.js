// 每组只列可玩必需的图片，首图作背景，其余按优先级排列。普通图用到时再调 loadLevelImage(path)。
// 例如 [['detail/assets/bg.png', 'detail/assets/actor.png'], ['detail/assets/next.png']]。
const levelImages = [];
const sequence = Array.isArray(levelImages[0]) ? [...levelImages] : [levelImages];
let current = sequence.shift();
let next = sequence[0];
let prepared = 0;
const requests = new Map();
const active = new Map();
let queue = [];
let paused = false;

export function setLevelImagesPaused(value) {
  paused = value;
  if (!paused) pump();
}

export function prefetchLevelImages(source) {
  // Feed 只预取首图，进入详情后由 loadLevelImages() 补齐本组关键图。
  if (current.length) requestImage(current[0], source);
}

export function hasNextGroup() {
  return sequence.length > 0;
}

// 按内容比较，避免重绘时反复重试，也允许游戏原地更新路径数组。
function samePaths(a, b) {
  return a === b || (a && b && a.length === b.length && a.every((path, i) => path === b[i]));
}

// 当前画面可操作后预取。分支未定时只传共用图，选定后传目标组。
export function prefetchNextImages(paths) {
  const automatic = paths === undefined;
  if (automatic) paths = next;
  if (!samePaths(paths, next)) {
    next = paths?.slice();
    prepared = 0;
    retainGroups(true);
  }
  if (paused || !next?.length) return;
  const limit = automatic ? 1 : next.length;
  while (prepared < limit) requestImage(next[prepared++], 'next');
}

// 预取不触发切换。传入目标组后由游戏控制后续进度。
export function enterImageGroup(paths) {
  if (!paths && !hasNextGroup()) return false;
  if (paths) sequence.length = 0;
  current = paths ? paths.slice() : sequence.shift();
  next = sequence[0];
  prepared = 0;
  retainGroups(false);
  return true;
}

function retainGroups(keepCurrentRequests) {
  const keep = new Set([...current, ...(next || [])].map(imageSource));
  // 改选时当前画面仍在用的图可能是按路径临时加载的。
  if (keepCurrentRequests) {
    for (const [src, task] of requests) if (task.needed) keep.add(src);
  }
  releaseLevelImages(keep);
}

// 返回 Feed 时只保留重进本关要用的图片，下一关等再次可玩后再预取。
export function releaseNextImages() {
  prepared = 0;
  const keep = new Set(current.map(imageSource));
  releaseLevelImages(keep);
  for (const [src, cancel] of active) if (!keep.has(src)) cancel();
}

export function releaseLevelImages(keep) {
  for (const [src, task] of requests) {
    if (keep?.has(src)) continue;
    requests.delete(src);
    task.resolve(null);
  }
  queue = queue.filter(task => keep?.has(task.src));
  // 切组时保留在途下载供回选复用，销毁时全部取消。
  if (!keep) for (const cancel of active.values()) cancel();
}

// 默认取当前组首图，复用排队中、加载中或已完成的请求。
export function loadLevelImage(path = current[0]) {
  return requestImage(path);
}

// 详情直达也要加载本组关键图。背景先到先画，其他图失败时保留默认画面。
export function loadLevelImages() {
  const images = current.map(path => loadLevelImage(path));
  return { background: images[0] ?? Promise.resolve(null), ready: Promise.all(images) };
}

function imageSource(path) {
  if (!path) return;
  try {
    return dy.resolveAssetPath(path).replace(/^\.\//, '');
  } catch (error) {
    console.warn('[scene] 贴图路径无效', path, error);
  }
}

function requestImage(path, source) {
  const src = imageSource(path);
  if (!src) return Promise.resolve(null);
  // Feed 预取时按 SDK 远程标识区分随包图和 CDN 图。
  const remote = src.startsWith('dy-asset://');
  if ((source === 'remote' && !remote) || (source === 'local' && remote)) return;
  if (source === 'next' && !remote && !src.startsWith('detail/assets/')) return;
  let task = requests.get(src);
  if (!task) {
    task = { src };
    task.promise = new Promise(resolve => { task.resolve = resolve; });
    requests.set(src, task);
    if (!active.has(src)) queue.push(task);
  }
  if (!source) task.needed = true;
  pump();
  return task.promise;
}

function pump() {
  while (!paused && queue.length) {
    const index = queue.findIndex(item => item.needed);
    if (active.size >= 2) {
      // 仅为当前画面让位，不中断仍要用的图片。
      const stale = index >= 0 && [...active.keys()].find(src => !requests.has(src));
      if (!stale) return;
      active.get(stale)();
    }
    const [task] = queue.splice(Math.max(0, index), 1);
    readImage(task.src);
  }
}

function readImage(src) {
  let image;
  const cancel = () => finish(null, true);
  active.set(src, cancel);
  const timer = setTimeout(cancel, 30000);
  function finish(result, abort = false) {
    if (active.get(src) !== cancel) return;
    active.delete(src);
    clearTimeout(timer);
    if (image) {
      image.onload = image.onerror = null;
      if (abort) {
        try { image.src = ''; } catch {} // 部分宿主不支持清空 src。
      }
    }
    const task = requests.get(src);
    if (task) {
      if (!result) {
        requests.delete(src);
        console.warn('[scene] 贴图加载失败', src);
      }
      task.resolve(result);
    }
    Promise.resolve().then(pump);
  }
  try {
    image = dy.createImage();
    image.onload = () => finish(image);
    image.onerror = () => finish(null);
    image.src = src;
  } catch {
    finish(null);
  }
}
