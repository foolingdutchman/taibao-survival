// 地貌配置。修改这里可以调整地面、植被和岩石的分布。
window.SURVIVAL_BIOMES = {
  草甸: {
    palette: ['#91ac68','#96b16c','#9ab571','#8eaa65','#a0b875'],
    ground: 'env_grass_tile', groundOpacity: .88, panorama: 'env_grass', bushes: .10, trees: .045,
    treeKeys: ['tree_1','tree_2','tree_3'], treeScale: .88,
    rocks: .025, flowers: .26, groundCover: .42, horizonTrees: .35
  },
  森林: {
    palette: ['#617e50','#698658','#718b5b','#59774c','#758c5b'],
    ground: 'env_grass_tile', groundOpacity: .78, panorama: 'env_forest', bushes: .60, trees: .46,
    treeKeys: ['tree_4','tree_5','tree_5','tree_6','tree_1'], treeScale: 1.12,
    rocks: .07, flowers: .08, groundCover: .82, horizonTrees: 1
  },
  河岸: {
    palette: ['#8caa78','#93ae80','#9ab386','#85a374','#a0b58a'],
    ground: 'env_grass_tile', groundOpacity: .83, panorama: 'env_river', bushes: .27, trees: .12,
    treeKeys: ['tree_2','tree_3','tree_1'], treeScale: .92,
    rocks: .20, flowers: .10, groundCover: .55, horizonTrees: .55, river: true
  },
  山路: {
    palette: ['#99967d','#a09c83','#aaa28a','#908e77','#a6a18a'],
    ground: 'env_stone_tile', groundOpacity: .86, panorama: 'env_mountain', bushes: .08, trees: .11,
    treeKeys: ['tree_4','tree_5','tree_6'], treeScale: .85,
    rocks: .43, flowers: .025, groundCover: .19, horizonTrees: .18, mountain: true
  },
  丛林: {
    palette: ['#456b39','#527a42','#608449','#3c6036','#65894e'],
    ground: 'jungle_ground', panorama: 'jungle_panorama', groundOpacity: .9,
    trees: .55, treeKeys: ['jungle_tree','jungle_tree','tree_1'], treeScale: 1.18,
    rocks: .04, flowers: .12, bushes: .7, groundCover: .9, coverKey: 'jungle_cover',
    staminaRate: 1.22, waterRate: 1.12, dangerRate: 1.18, supply: tr('biomes.jungleSupply'), icon: '🌴'
  },
  沼泽: {
    palette: ['#647044','#71794a','#788052','#59683f','#81865a'],
    ground: 'swamp_ground', panorama: 'swamp_panorama', groundOpacity: .9,
    trees: .18, treeKeys: ['swamp_tree','swamp_tree','tree_6'], treeScale: .9,
    rocks: .04, flowers: .06, bushes: .35, groundCover: .85, coverKey: 'swamp_reeds',
    swamp: true, staminaRate: 1.35, dangerRate: 1.18, supply: tr('biomes.swampSupply'), icon: '🐸'
  },
  沙漠: {
    palette: ['#c5a06a','#cfab73','#d5b47c','#bd9863','#d9b77e'],
    ground: 'desert_ground', panorama: 'desert_panorama', road: 'desert_road',
    groundOpacity: .94, trees: .018, treeKeys: ['desert_cactus'], treeScale: .62,
    rocks: .17, flowers: 0, bushes: 0, groundCover: .12, coverKey: 'desert_cover',
    waterRate: 1.85, staminaRate: 1.13, dangerRate: .88, supply: tr('biomes.stoneSupply'), icon: '🏜️'
  },
  雪原: {
    palette: ['#d7e5e8','#e1ebed','#c9dade','#e7eff0','#d0dfe4'],
    ground: 'snow_ground', panorama: 'snowfield_panorama', road: 'snow_road',
    groundOpacity: .94, trees: .035, treeKeys: ['snow_tree_4','snow_tree_5'], treeScale: .8,
    rocks: .09, flowers: 0, bushes: 0, groundCover: .14, coverKey: 'snow_cover',
    staminaRate: 1.24, dangerRate: .95, supply: tr('biomes.snowfieldSupply'), icon: '❄️'
  },
  雪山: {
    palette: ['#b9cbd2','#c9d8df','#d3e0e5','#aebfc8','#dde7ea'],
    ground: 'snowrock_ground', panorama: 'snowmountain_panorama', road: 'snow_road',
    groundOpacity: .92, trees: .12, treeKeys: ['snow_tree_4','snow_tree_5','snow_tree_6'],
    treeScale: .82, rockKey: 'snow_rock', rocks: .46, flowers: 0, bushes: .02, groundCover: .12, coverKey: 'snow_cover',
    mountain: true, staminaRate: 1.5, dangerRate: 1.12, supply: tr('biomes.stoneSupply'), icon: '🏔️'
  }
};
