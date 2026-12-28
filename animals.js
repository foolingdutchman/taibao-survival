// 动物分布、遭遇权重与捕猎数值。素材字段引用 animals-art.js 内的键。
window.SURVIVAL_ANIMALS = {
  habitats: {
    森林: ['rabbit','wolf','boar','snake','scorpion'],
    草甸: ['rabbit','wolf','snake','scorpion'],
    河岸: ['rabbit','wolf','boar','snake','scorpion','crocodile'],
    山路: ['rabbit','wolf','boar'],
    丛林: ['wolf','snake','scorpion'],
    沼泽: ['snake','scorpion','crocodile'],
    沙漠: ['snake','scorpion'],
    雪原: ['rabbit','wolf'],
    雪山: ['rabbit','wolf']
  },
  // weight 控制该物种在允许地貌中的相对出现频率。
  species: {
    rabbit: {
      name: tr('animals.rabbit'), icon: '🐇', weight: 5, huntable: true,
      portraitKey: 'animal_rabbit', runFrames: ['rabbit_run_01','rabbit_run_02','rabbit_run_03','rabbit_run_04'],
      staminaCost: 18, meatChance: .72, yieldByStamina: [[0,1],[35,2],[75,3]]
    },
    snake: {
      name: tr('animals.snake'), icon: '🐍', weight: 3, huntable: true,
      portraitKey: 'animal_snake', runFrames: ['snake_run_01','snake_run_02','snake_run_03','snake_run_04'],
      staminaCost: 22, meatChance: .58, yieldByStamina: [[0,1],[55,2]]
    },
    scorpion: {
      name: tr('animals.scorpion'), icon: '🦂', weight: 2, huntable: true,
      portraitKey: 'animal_scorpion', runFrames: ['scorpion_run_01','scorpion_run_02','scorpion_run_03','scorpion_run_04'],
      staminaCost: 24, meatChance: .42, yieldByStamina: [[0,1],[70,2]]
    },
    wolf: {
      name: tr('animals.wolf'), icon: '🐺', weight: 2, huntable: false,
      portraitKey: 'animal_wolf', runFrames: ['wolf_run_01','wolf_run_02','wolf_run_03','wolf_run_04'],
      damageRate: 1.1
    },
    boar: {
      name: tr('animals.boar'), icon: '🐗', weight: 2, huntable: false,
      portraitKey: 'animal_boar', runFrames: ['boar_run_01','boar_run_02','boar_run_03','boar_run_04'],
      fallbackFrames: ['pig_1','pig_2','pig_3','pig_4'],
      damageRate: 1
    },
    crocodile: {
      name: tr('animals.crocodile'), icon: '🐊', weight: 2, huntable: false,
      portraitKey: 'animal_crocodile', runFrames: ['crocodile_run_01','crocodile_run_02','crocodile_run_03','crocodile_run_04'],
      damageRate: 1.3
    }
  },
  meatResource: 'raw_meat',
  huntTime: 1.5,
  runFrameMs: 160
};

window.SURVIVAL_ANIMAL_RULES = (() => {
  const config=window.SURVIVAL_ANIMALS;
  function pick(habitat,random=Math.random){
    let options=(config.habitats[habitat]||[]).filter(id=>config.species[id]?.weight>0);
    let total=options.reduce((n,id)=>n+config.species[id].weight,0);
    if(!total)return null;
    let roll=random()*total;
    for(const id of options){roll-=config.species[id].weight;if(roll<0)return id}
    return options[options.length-1];
  }
  function hunt(id,stamina,random=Math.random){
    let animal=config.species[id];
    if(!animal?.huntable||stamina<animal.staminaCost)return null;
    // 数量按攻击前体力档位计算，概率只由物种决定。
    let quantity=0;
    for(const [threshold,amount] of animal.yieldByStamina)if(stamina>=threshold)quantity=amount;
    return {cost:animal.staminaCost,quantity:random()<animal.meatChance?quantity:0};
  }
  return {pick,hunt};
})();
