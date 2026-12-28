/*
 * 生存数值与计算规则。
 * 每秒速率以游戏时间为单位。修改下方系数即可调整难度。
 * 数值范围、警戒阈值和遭遇选项由同一份配置驱动。
 */
window.SURVIVAL_BALANCE = {
  // 每秒现实时间对应的游戏分钟数。开始时间以小时计。
  clock: { minutesPerSecond: 10, startHour: 8, dawn: 5, dusk: 19, warning: 18 },
  nightMovementMultiplier: .65,
  nightAttackChance: .70,
  dayAttackChance: .22,
  min: 0,
  max: 100,
  warningThreshold: 30,
  // 行走时的基础体力消耗及生命不足带来的额外消耗。
  staminaPerSecond: 0.95,
  lowHealthStaminaMultiplier: 1.15,
  // 游戏时间每秒消耗的饱腹度和饮水度。
  foodPerSecond: 0.32,
  waterPerSecond: 0.44,
  // 各项低于警戒值时，每秒扣除的生命，可叠加。
  healthLossPerSecond: { st: 0.65, food: 0.65, water: 1.1 },
  restAttackHealthLoss: 15,
  // 遭遇选项的即时体力和生命损失。
  encounters: {
    dodge:  { name: tr('encounters.dodge'), icon: '↝', stamina: 12, health: 0 },
    guard:  { name: tr('encounters.guard'), icon: '◇', stamina: 6, health: 5 },
    escape: { name: tr('encounters.escape'), icon: '➜', stamina: 3, health: 20 }
  }
};

window.SURVIVAL_RULES = (() => {
  const config = window.SURVIVAL_BALANCE;
  const keys = ['hp', 'st', 'food', 'water'];
  const clamp = value => Math.max(config.min, Math.min(config.max, value));
  const low = value => value < config.warningThreshold;

  // 所有即时增减统一限制在配置范围内。
  function apply(state, effects = {}) {
    const next = {};
    for (const key of keys) {
      if (Number.isFinite(effects[key])) next[key] = clamp(state[key] + effects[key]);
    }
    return next;
  }

  // walk 消耗行走体力，rest 和 search 仅推进时间与生存状态。
  function advance(state, seconds, activity = 'walk', terrain = {}) {
    const dt = Math.max(0, Number.isFinite(seconds) ? seconds : 0);
    const fatigue = 1 + (config.max - state.hp) / (config.max - config.min) * config.lowHealthStaminaMultiplier;
    const next = {
      ...state,
      t: state.t + dt,
      st: clamp(state.st - (activity === 'walk' ? dt * config.staminaPerSecond * fatigue * (terrain.staminaRate || 1) : 0)),
      food: clamp(state.food - dt * config.foodPerSecond),
      water: clamp(state.water - dt * config.waterPerSecond * (terrain.waterRate || 1))
    };
    const loss = Object.entries(config.healthLossPerSecond)
      .reduce((total, [key, rate]) => total + (low(next[key]) ? rate : 0), 0);
    next.hp = clamp(state.hp - dt * loss);
    return { hp: next.hp, st: next.st, food: next.food, water: next.water, t: next.t };
  }

  function encounter(state, choice) {
    const rule = config.encounters[choice];
    if (!rule) return {};
    return apply(state, { st: -rule.stamina, hp: -rule.health });
  }
  return { clamp, low, apply, advance, encounter };
})();
