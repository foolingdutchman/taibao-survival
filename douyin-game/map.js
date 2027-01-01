/*
 * 关卡地图生成。每关由若干层节点组成，路线向终点推进并允许跨分支汇合。
 * 修改这里的参数可以调整关卡规模和连接复杂度。
 */
window.SURVIVAL_MAP_CONFIG = {
  firstMiddleLayers: 3,
  layersPerLevel: 2,
  firstWidth: 2,
  widthEveryLevels: 2,
  maxWidth: 5,
  maxConnections: 3,
  crossLinkChance: 0.25,
  crossLinkPerLevel: 0.08,
  segmentLength: 18
};

window.SURVIVAL_MAP = (() => {
  const config = window.SURVIVAL_MAP_CONFIG;
  const biomes = {
    '草甸': tr('map.names.meadow'),
    '森林': tr('map.names.forest'),
    '河岸': tr('map.names.river'),
    '山路': tr('map.names.mountain'),
    '丛林': tr('map.names.jungle'),
    '沼泽': tr('map.names.swamp'),
    '沙漠': tr('map.names.desert'),
    '雪原': tr('map.names.snowfield'),
    '雪山': tr('map.names.snowMountain')
  };
  const types = Object.keys(biomes);
  function random(seed) {
    let n = seed >>> 0;
    return () => {
      n = (n + 0x6D2B79F5) | 0;
      let t = Math.imul(n ^ n >>> 15, 1 | n);
      t ^= t + Math.imul(t ^ t >>> 7, 61 | t);
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }
  function generate(level, seed) {
    level = Math.max(1, Math.floor(level));
    const rng = random((seed ^ Math.imul(level, 0x9e3779b1)) >>> 0);
    const middle = config.firstMiddleLayers + (level - 1) * config.layersPerLevel;
    const width = Math.min(config.maxWidth, config.firstWidth + Math.floor((level - 1) / config.widthEveryLevels));
    const nodes = [], layers = [];
    for (let layer = 0; layer <= middle + 1; layer++) {
      const endpoint = layer === 0 || layer === middle + 1;
      const previousWidth = layer ? layers[layer-1].length : 1;
      const maxHere = Math.min(width, layer + 1, middle + 2 - layer, previousWidth + 1);
      // 固定每层规模，保证升级后节点数严格增长。
      const count = endpoint ? 1 : Math.max(1, maxHere, previousWidth - 1);
      const row = [];
      for (let lane = 0; lane < count; lane++) {
        const previousType=layer?nodes[layers[layer-1][Math.min(lane,layers[layer-1].length-1)]].type:null;
        const candidates=types.filter(t=>t!==previousType&&t!==nodes[row[lane-1]]?.type);
        const type = endpoint ? '草甸' : candidates[Math.floor(rng() * candidates.length)];
        const names = biomes[type];
        const riskRoll = rng() + Math.min(.25, (level - 1) * .025);
        const node = {
          id: nodes.length, layer, lane,
          y: count === 1 ? .5 : (lane + .5) / count,
          name: layer === 0 ? tr('map.startCamp') : layer === middle + 1 ? tr('map.valleyEnd') :
            names[Math.floor(rng() * names.length)] + ' ' + layer + '·' + (lane + 1),
          type, risk: endpoint ? 'low' : riskRoll > .78 ? 'high' : riskRoll > .35 ? 'medium' : 'low',
          next: []
        };
        row.push(node.id); nodes.push(node);
      }
      layers.push(row);
    }
    for (let layer = 0; layer < layers.length - 1; layer++) {
      const from = layers[layer], to = layers[layer + 1];
      const nearest = (id, candidates) => candidates.reduce((a,b) =>
        Math.abs(nodes[b].y - nodes[id].y) < Math.abs(nodes[a].y - nodes[id].y) ? b : a);
      const link = (a,b) => {
        if (!nodes[a].next.includes(b)) nodes[a].next.push(b);
      };
      // 每个节点都有出口，每个下一层节点都有入口。
      for (const a of from) link(a, nearest(a, to));
      for (const b of to) {
        if (!from.some(a => nodes[a].next.includes(b))) link(nearest(b, from), b);
      }
      const chance = Math.min(.85, config.crossLinkChance + (level - 1) * config.crossLinkPerLevel);
      for (const a of from) {
        const nearby = [...to].sort((b,c) => Math.abs(nodes[b].y-nodes[a].y)-Math.abs(nodes[c].y-nodes[a].y));
        for (const b of nearby) {
          if (nodes[a].next.length >= config.maxConnections) break;
          if (!nodes[a].next.includes(b) && Math.abs(nodes[b].y-nodes[a].y) < .65 && rng() < chance) link(a,b);
        }
        nodes[a].next.sort((b,c) => nodes[b].lane - nodes[c].lane);
      }
    }
    return { level, nodes, layers, start: 0, goal: nodes.length - 1 };
  }
  // 地图只公开当前位置、来路和附近一至两层。
  function neighborhood(nodes, current, previous, depth = 1) {
    const columns = [];
    if (previous !== null && previous !== undefined) columns.push([previous]);
    columns.push([current]);
    let frontier = [current];
    for (let d = 0; d < depth; d++) {
      frontier = [...new Set(frontier.flatMap(id => nodes[id].next))]
        .sort((a,b) => nodes[a].lane - nodes[b].lane);
      if (!frontier.length) break;
      columns.push(frontier);
    }
    return columns;
  }
  return { generate, neighborhood };
})();
