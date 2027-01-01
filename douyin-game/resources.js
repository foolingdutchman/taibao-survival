/*
 * 《太饱求生》物资配置
 *
 * 新增物资时，在 SURVIVAL_RESOURCES 中复制一项并修改唯一 ID，
 * 并在 game-text.json 的 resources 下添加对应文案。
 * ID 使用英文字母、数字或下划线，供配方和界面引用。
 * name / description 用于地图、拾取和背包。
 * icon 用于界面。image 可填写图片地址或 data URL，留空则使用 draw 绘制。
 * draw 在以物资脚底为原点的画布上绘制，坐标单位为游戏像素。
 * weight 为各地形的出现权重，设为 0 或省略即可禁用该地形。
 * initial 为开局背包数量。use.effects 修改角色属性，数值为增量。
 * 需要特殊消耗效果时可提供 onUse(state, api)，由该函数自行处理效果并返回日志文字。
 *
 * 新增示例（将下方内容作为一项加入物资对象）：
 * herb: {
 *   name: tr('resources.herb.name'), icon: '🌿', image: '', initial: 0,
 *   description: tr('resources.herb.description'),
 *   weight: { 森林: 3, 草甸: 1 },
 *   use: { type: 'consume', effects: { hp: 15 }, message: tr('resources.herb.message') }
 * }
 */
window.SURVIVAL_RESOURCES = {
  cookedMeat: {
    name:tr('resources.cookedMeat.name'), icon:'🍖', image:window.GAME_UPDATE_ART?.item_meat || '', initial:0,
    description:tr('resources.cookedMeat.description'),
    weight:{}, use:{type:'consume',effects:{food:45,st:35,hp:20},message:tr('resources.cookedMeat.message')}
  },
  fruitTea: {
    name:tr('resources.fruitTea.name'), icon:'🍵', image:window.GAME_UPDATE_ART?.item_fruit_tea || '', initial:0,
    description:tr('resources.fruitTea.description'),
    weight:{}, use:{type:'consume',effects:{water:40,st:10,hp:8},message:tr('resources.fruitTea.message')}
  },
  raw_meat: {
    name: tr('resources.rawMeat.name'), icon: '🥩', image: window.GAME_UPDATE_ART?.item_raw_meat || '', initial: 0,
    description: tr('resources.rawMeat.description'),
    weight: {},
    use: { type: 'consume', effects: { food: 18, hp: -12 }, message: tr('resources.rawMeat.message') },
    draw({ ellipse }) { ellipse(0,-8,13,8,'#a95e52');ellipse(-2,-10,9,5,'#d78b78'); }
  },
  cake: {
    name: tr('resources.cake.name'), icon: '🍰', image: 'assets/processed/properties/cake.webp', initial: 0,
    description: tr('resources.cake.description'), rare: true,
    weight: { 草甸: .12, 森林: .1, 河岸: .1, 山路: .08, 丛林: .1, 沼泽: .08, 沙漠: .06, 雪原: .1, 雪山: .08 },
    use: { type: 'consume', effects: { food: 42, st: 18, hp: 18 }, message: tr('resources.cake.message') }
  },
  cola: {
    name: tr('resources.cola.name'), icon: '🥤', image: 'assets/processed/properties/cola.webp', initial: 0,
    description: tr('resources.cola.description'), rare: true,
    weight: { 草甸: .14, 森林: .1, 河岸: .12, 山路: .1, 丛林: .1, 沼泽: .08, 沙漠: .18, 雪原: .1, 雪山: .08 },
    use: { type: 'consume', effects: { water: 38, st: 30, hp: 8 }, message: tr('resources.cola.message') }
  },
  hotpot: {
    name: tr('resources.hotpot.name'), icon: '🍲', image: 'assets/processed/properties/hotpot.webp', initial: 0,
    description: tr('resources.hotpot.description'), rare: true,
    weight: { 草甸: .08, 森林: .08, 河岸: .08, 山路: .06, 丛林: .06, 沼泽: .06, 沙漠: .04, 雪原: .14, 雪山: .16 },
    use: { type: 'consume', effects: { food: 70, water: 20, st: 28, hp: 32 }, message: tr('resources.hotpot.message') }
  },
  instantNoodles: {
    name: tr('resources.instantNoodles.name'), icon: '🍜', image: 'assets/processed/properties/instant_noddles.webp', initial: 0,
    description: tr('resources.instantNoodles.description'), rare: true,
    weight: { 草甸: .12, 森林: .14, 河岸: .12, 山路: .14, 丛林: .1, 沼泽: .08, 沙漠: .08, 雪原: .18, 雪山: .2 },
    use: { type: 'consume', effects: { food: 48, st: 24, hp: 18 }, message: tr('resources.instantNoodles.message') }
  },
  roastChicken: {
    name: tr('resources.roastChicken.name'), icon: '🍗', image: 'assets/processed/properties/roast_chicken.webp', initial: 0,
    description: tr('resources.roastChicken.description'), rare: true,
    weight: { 草甸: .08, 森林: .1, 河岸: .08, 山路: .06, 丛林: .1, 沼泽: .06, 沙漠: .05, 雪原: .08, 雪山: .08 },
    use: { type: 'consume', effects: { food: 60, st: 32, hp: 24 }, message: tr('resources.roastChicken.message') }
  },
  sausage: {
    name: tr('resources.sausage.name'), icon: '🌭', image: 'assets/processed/properties/sausage.webp', initial: 0,
    description: tr('resources.sausage.description'), rare: true,
    weight: { 草甸: .14, 森林: .12, 河岸: .1, 山路: .12, 丛林: .1, 沼泽: .08, 沙漠: .1, 雪原: .14, 雪山: .14 },
    use: { type: 'consume', effects: { food: 38, st: 20, hp: 12 }, message: tr('resources.sausage.message') }
  },
  soda: {
    name: tr('resources.soda.name'), icon: '🧃', image: 'assets/processed/properties/soda.webp', initial: 0,
    description: tr('resources.soda.description'), rare: true,
    weight: { 草甸: .12, 森林: .1, 河岸: .14, 山路: .1, 丛林: .12, 沼泽: .1, 沙漠: .2, 雪原: .1, 雪山: .08 },
    use: { type: 'consume', effects: { water: 32, st: 24, hp: 6 }, message: tr('resources.soda.message') }
  },
  fruit: {
    name: tr('resources.fruit.name'), icon: '🍓', image: window.GAME_ART?.item_fruit || '', imageHeight: 32, initial: 3,
    description: tr('resources.fruit.description'),
    weight: { 草甸: 5, 森林: 3, 河岸: 4, 山路: 2, 丛林: 7, 沼泽: 4, 沙漠: 1, 雪原: 1, 雪山: 1 },
    use: { type: 'consume', effects: { food: 12, water: 8, hp: 4 }, message: tr('resources.fruit.message') },
    draw({ ellipse }) {
      ellipse(-6,-9,6,7,'#b84f42'); ellipse(6,-9,6,7,'#d86a50'); ellipse(0,-4,6,7,'#e07c57');
      ellipse(-3,-17,6,3,'#4b783c'); ellipse(5,-17,5,3,'#679047'); ellipse(-8,-12,2,2,'#f1a67b');
    }
  },
  water: {
    name: tr('resources.water.name'), icon: '💧', image: window.GAME_ART?.item_water || '', imageHeight: 34, initial: 3,
    description: tr('resources.water.description'),
    weight: { 草甸: 2, 森林: 1, 河岸: 8, 山路: 0, 丛林: 4, 沼泽: 7, 沙漠: 1, 雪原: 1, 雪山: 1 },
    use: { type: 'consume', effects: { water: 35, hp: 6 }, message: tr('resources.water.message') },
    draw({ poly, ellipse, line }) {
      poly([[-10,-15],[10,-15],[8,0],[-8,0]],'#4c8491');
      ellipse(0,-15,10,4,'#a2d3d0'); ellipse(0,-15,7,2,'#68b8c6');
      line(-8,-8,8,-8,'#8bc0c1',2);
    }
  },
  wood: {
    name: tr('resources.wood.name'), icon: '🪵', image: window.GAME_ART?.item_wood || '', imageHeight: 32, initial: 4,
    description: tr('resources.wood.description'),
    weight: { 草甸: 2, 森林: 7, 河岸: 2, 山路: 3, 丛林: 8, 沼泽: 3, 沙漠: 0, 雪原: 1, 雪山: 1 },
    use: { type: 'material' },
    draw({ poly, ellipse }) {
      for (let j=0;j<2;j++) {
        let y=-j*8;
        poly([[-14,y-4],[6,y-15],[15,y-10],[-5,y+2]],'#825632');
        ellipse(-10,y-2,5,6,'#d3a36a'); ellipse(-10,y-2,2,3,'#95643e');
      }
    }
  },
  grass: {
    name: tr('resources.grass.name'), icon: '🌿', image: window.GAME_ART?.item_grass_leaves || '', imageHeight: 32, initial: 3,
    description: tr('resources.grass.description'),
    weight: { 草甸: 5, 森林: 4, 河岸: 3, 山路: 1, 丛林: 6, 沼泽: 6, 沙漠: 1, 雪原: 1, 雪山: 0 },
    use: { type: 'material' },
    draw({ poly }) {
      for (let j=-2;j<=2;j++) {
        poly([[j*3,0],[j*6,-17-Math.abs(j%2)*5],[j*3+4,-5]],j%2?'#a3c86a':'#69984b');
      }
    }
  },
  stone: {
    name: tr('resources.stone.name'), icon: '🪨', image: window.GAME_ART?.item_rock || '', imageHeight: 30, initial: 1,
    description: tr('resources.stone.description'),
    weight: { 草甸: 1, 森林: 2, 河岸: 1, 山路: 7, 丛林: 1, 沼泽: 1, 沙漠: 6, 雪原: 3, 雪山: 8 },
    use: { type: 'material' },
    draw({ rock }) { rock(0,-1,.8); }
  }
};

// 庇护所材料数量使用物资 ID。增加等级时复制一项即可。
window.SURVIVAL_REST = {
  openRest: { name:tr('shelters.open'), icon:'🌙', duration:3, cost:{}, stamina:40, health:4, risk:[.15,.60], boost:0 },
  tent: { name:tr('shelters.tent'), icon:'⛺', duration:6, cost:{wood:2,grass:2}, stamina:70, health:12, risk:[.05,.15], boost:12 },
  hut: { name:tr('shelters.hut'), icon:'🏡', duration:10, cost:{wood:3,grass:2,stone:1}, stamina:100, health:22, risk:[.01,.05], boost:12 }
};

// 探索停留点配置。概率为 0～1，危险与空手概率之和不得超过 1。
window.SURVIVAL_EXPLORATION = {
  staminaCost: 8,
  foodCost: 3,
  waterCost: 4,
  timeHours: 1,
  animationMs: 2000,
  dangerDay: .22,
  dangerNight: .42,
  emptyChance: .15,
  maxQuantity: 2,
  stops: [4.5, 10.5, 15.5]
};
