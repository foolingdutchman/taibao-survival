/*
 * 玩家操作数值与状态结算集中配置。
 * UI 文件只负责检查前置条件、播放动画和调用这里的方法。
 */
window.SURVIVAL_ACTIONS = (() => {
  const config = {
    travel: {
      speed: 1.7,
      boostSpeed: 2.5
    },
    explore: {
      quantityMin: 1,
      quantityMaxExtra: 1
    },
    victory: {
      rewardMin: 2,
      rewardMax: 4
    },
    sleep: {
      staminaPerHour: 15,
      healthPerHour: 5,
      foodPerHour: 2,
      waterPerHour: 3,
      hours: { open: 2, simple: 4, solid: 6 }
    },
    camp: {
      activityDuration: 1.8,
      sleepDuration: 2.4,
      openApproachDuration: 1.1,
      buildDuration: { simple: 2.4, solid: 3.2 },
      activityTimeHours: .5,
      buildTimeHours: { simple: 1, solid: 2 },
      actions: {
        lightFire: { cost: { wood: 1 }, setsFire: true },
        cookMeat: { cost: { raw_meat: 1 }, result: { cookedMeat: 1 } },
        brewTea: { cost: { fruit: 1, water: 1 }, result: { fruitTea: 1 } }
      }
    }
  };

  const rules = () => window.SURVIVAL_RULES;
  const clampBag = state => {
    for (const key of Object.keys(state.bag)) state.bag[key] = Math.max(0, state.bag[key]);
  };
  const applyEffects = (state, effects) => {
    Object.assign(state, rules().apply(state, effects));
    return state;
  };
  const spend = (state, cost) => {
    for (const [key, quantity] of Object.entries(cost)) state.bag[key] = (state.bag[key] || 0) - quantity;
    clampBag(state);
    return state;
  };
  const add = (state, items) => {
    for (const [key, quantity] of Object.entries(items)) state.bag[key] = (state.bag[key] || 0) + quantity;
    return state;
  };
  const canAfford = (state, cost) => Object.entries(cost).every(([key, quantity]) => (state.bag[key] || 0) >= quantity);

  function advance(state, seconds, activity, terrain = {}) {
    Object.assign(state, rules().advance(state, seconds, activity, terrain));
    return state;
  }

  function explore(state, exploration) {
    applyEffects(state, {
      st: -exploration.staminaCost,
      food: -(exploration.foodCost || 0),
      water: -(exploration.waterCost || 0)
    });
    return state;
  }

  function exploreQuantity(maxQuantity, random = Math.random) {
    return config.explore.quantityMin + Math.floor(random() * Math.max(config.explore.quantityMaxExtra, maxQuantity));
  }

  function loot(state, resource, quantity) {
    add(state, { [resource]: quantity });
    return state;
  }

  function completeLevel(state, resources, random = Math.random) {
    state.hp = window.SURVIVAL_BALANCE.max;
    state.st = window.SURVIVAL_BALANCE.max;
    state.food = window.SURVIVAL_BALANCE.max;
    state.water = window.SURVIVAL_BALANCE.max;
    const pool = Object.entries(resources).filter(([, resource]) => resource.rare);
    const count = config.victory.rewardMin + Math.floor(random() * (config.victory.rewardMax - config.victory.rewardMin + 1));
    const rewards = {};
    for (let index = 0; index < count; index++) {
      const [id] = pool[Math.floor(random() * pool.length)];
      rewards[id] = (rewards[id] || 0) + 1;
    }
    add(state, rewards);
    return rewards;
  }

  function useItem(state, itemId, item) {
    if (!state.bag[itemId] || item.use?.type !== 'consume') return false;
    state.bag[itemId]--;
    if (typeof item.onUse !== 'function') applyEffects(state, item.use.effects);
    return true;
  }

  function hunt(state, animalId) {
    const result = window.SURVIVAL_ANIMAL_RULES.hunt(animalId, state.st);
    if (!result) return null;
    applyEffects(state, { st: -result.cost });
    return result;
  }

  function encounter(state, choice, damageRate = 1) {
    const rule = window.SURVIVAL_BALANCE.encounters[choice];
    if (!rule) return null;
    applyEffects(state, { st: -rule.stamina, hp: -rule.health });
    if (rule.health && damageRate !== 1) {
      applyEffects(state, { hp: -rule.health * (damageRate - 1) });
    }
    return rule;
  }

  function travelDistance(seconds, boosted, isNight, nightMultiplier) {
    const speed = boosted ? config.travel.boostSpeed : config.travel.speed;
    return seconds * speed * (isNight ? nightMultiplier : 1);
  }

  function startRest(state, shelter) {
    if (!canAfford(state, shelter.cost)) return false;
    spend(state, shelter.cost);
    return true;
  }

  function sleep(state, campType) {
    const hours = config.sleep.hours[campType];
    const food = state.food - hours * config.sleep.foodPerHour;
    const water = state.water - hours * config.sleep.waterPerHour;
    const seconds = hours * 60 / window.SURVIVAL_BALANCE.clock.minutesPerSecond;
    const healthLoss = Object.entries(window.SURVIVAL_BALANCE.healthLossPerSecond)
      .reduce((total, [key, rate]) => {
        if (key === 'st') return total;
        const needs = { food, water };
        return total + (rules().low(needs[key]) ? rate : 0);
      }, 0) * seconds;
    applyEffects(state, {
      hp: hours * config.sleep.healthPerHour - healthLoss,
      st: hours * config.sleep.staminaPerHour,
      food: -hours * config.sleep.foodPerHour,
      water: -hours * config.sleep.waterPerHour
    });
    state.rest++;
    return hours;
  }

  function startCampAction(state, action) {
    const rule = config.camp.actions[action];
    if (!rule || !canAfford(state, rule.cost)) return false;
    spend(state, rule.cost);
    return true;
  }

  function finishCampAction(state, action) {
    const rule = config.camp.actions[action];
    if (!rule) return false;
    if (rule.result) add(state, rule.result);
    return true;
  }

  return {
    config,
    applyEffects,
    advance,
    explore,
    exploreQuantity,
    loot,
    completeLevel,
    useItem,
    hunt,
    encounter,
    startRest,
    sleep,
    startCampAction,
    finishCampAction,
    travelDistance,
    canAfford
  };
})();
