// Fishing Life - World Simulation
// The game's rules and state: casting, fish spawning, biting, fighting, gear, time, weather, spots.
// step() advances one fixed step and returns what happened as bit flags.

import { FIELD, FISH, GEAR, ROD, PLAYER, POOL_SIZE, SAVE_KEY, SPOTS, STEP, TIME, WEATHER } from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_FIGHT = 'fight';
export const SCREEN_SHOP = 'shop';
export const SCREEN_LOG = 'log';
export const SCREEN_PAUSED = 'paused';

export const EVENT_CAST = 1;
export const EVENT_BITE = 2;
export const EVENT_HOOK = 4;
export const EVENT_CATCH = 8;
export const EVENT_LOST = 16;
export const EVENT_LEVEL_UP = 32;
export const EVENT_SPOT_UNLOCK = 64;
export const EVENT_GEAR_BOUGHT = 128;

const CAST_STATE_IDLE = 0;
const CAST_STATE_CHARGING = 1;
const CAST_STATE_FLYING = 2;
const CAST_STATE_WAITING = 3;
const CAST_STATE_REELING = 4;

const FIGHT_STATE_PULLING = 0;
const FIGHT_STATE_REELING = 1;
const FIGHT_STATE_RESTING = 2;

function pickWeighted(arr, rand, weightFn) {
  let total = 0;
  for (const item of arr) total += weightFn(item);
  let pick = rand() * total;
  for (const item of arr) {
    pick -= weightFn(item);
    if (pick <= 0) return item;
  }
  return arr[arr.length - 1];
}

function getTimeOfDay(hour) {
  for (const [key, period] of Object.entries(TIME)) {
    if (key === 'night') {
      if (hour >= period.start || hour < period.end) return { key, ...period };
    } else if (hour >= period.start && hour < period.end) {
      return { key, ...period };
    }
  }
  return TIME.morning;
}

export function createWorld(random) {
  // Persistent state
  let save = loadSave();

  // Current session state
  let screen = SCREEN_TITLE;
  let castState = CAST_STATE_IDLE;
  let castCharge = 0;
  let castDistance = 0;
  let castTargetX = 0;
  let lureX = 0;
  let lureY = 0;
  let lureDepth = 0;
  let bobberX = 0;
  let bobberY = 0;
  let biteTimer = 0;
  let biteWindow = 0;
  let fishOnHook = null;
  let fightState = FIGHT_STATE_PULLING;
  let fightTimer = 0;
  let fightDuration = 0;
  let tension = 0;
  let lineAngle = 0;
  let reelProgress = 0;
  let selectedSpot = save.currentSpot || 0;
  let selectedGear = { rod: save.rod || 0, line: save.line || 0, lure: save.lure || 0 };
  let shopCategory = 'rods';
  let shopSelection = 0;
  let logScroll = 0;
  let weather = 'clear';
  let weatherTimer = 0;
  let hour = 6;
  let hourTimer = 0;
  let day = save.day || 1;
  let money = save.money || 0;
  let xp = save.xp || 0;
  let level = save.level || 1;
  let xpToNext = 100;
  let totalCaught = save.totalCaught || 0;
  let speciesCaught = save.speciesCaught || {};
  let catchLog = save.catchLog || [];
  let unlockedSpots = save.unlockedSpots || [0];
  let notifications = [];
  let notificationTimer = 0;

  // Water particles for visual effect
  const waterParticles = [];
  for (let i = 0; i < 60; i++) {
    waterParticles.push({
      x: random() * FIELD.width,
      y: FIELD.waterY + random() * (FIELD.height - FIELD.waterY),
      speed: 0.5 + random() * 1.5,
      size: 1 + random() * 3,
      alpha: 0.1 + random() * 0.3,
    });
  }

  function loadSave() {
    try {
      const data = localStorage.getItem(SAVE_KEY);
      return data ? JSON.parse(data) : {};
    } catch {
      return {};
    }
  }

  function saveGame() {
    const data = {
      currentSpot: selectedSpot,
      rod: selectedGear.rod,
      line: selectedGear.line,
      lure: selectedGear.lure,
      day,
      money,
      xp,
      level,
      totalCaught,
      speciesCaught,
      catchLog: catchLog.slice(-50),
      unlockedSpots,
    };
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify(data));
    } catch {
      // Storage unavailable
    }
  }

  function addNotification(text, duration = 3) {
    notifications.push({ text, timer: duration, alpha: 1 });
    if (notifications.length > 5) notifications.shift();
  }

  function addXp(amount) {
    xp += amount;
    while (xp >= xpToNext) {
      xp -= xpToNext;
      level += 1;
      xpToNext = Math.floor(xpToNext * 1.5);
      addNotification(`Level Up! You are now level ${level}!`, 4);
    }
    saveGame();
  }

  function addMoney(amount) {
    money += amount;
    saveGame();
  }

  function recordCatch(fish) {
    totalCaught += 1;
    const key = fish.species.name;
    speciesCaught[key] = (speciesCaught[key] || 0) + 1;
    const entry = {
      species: key,
      size: Math.round(fish.size),
      weight: Math.round(fish.weight * 10) / 10,
      value: fish.value,
      spot: SPOTS[selectedSpot].name,
      time: `${String(Math.floor(hour)).padStart(2, '0')}:${String(Math.floor((hour % 1) * 60)).padStart(2, '0')}`,
      day,
    };
    catchLog.unshift(entry);
    if (catchLog.length > 100) catchLog.pop();
    addMoney(fish.value);
    addXp(Math.round(fish.value * 0.5));
    saveGame();
  }

  function unlockSpot(index) {
    if (!unlockedSpots.includes(index)) {
      unlockedSpots.push(index);
      addNotification(`New spot unlocked: ${SPOTS[index].name}!`, 4);
      saveGame();
    }
  }

  function buyGear(category, index) {
    const gearList = GEAR[category];
    const item = gearList[index];
    if (money >= item.price && !isGearOwned(category, index)) {
      money -= item.price;
      addNotification(`Purchased ${item.name}!`, 3);
      saveGame();
      return true;
    }
    return false;
  }

  function isGearOwned(category, index) {
    if (category === 'rods') return save.ownedRods?.includes(index) ?? index === 0;
    if (category === 'lines') return save.ownedLines?.includes(index) ?? index === 0;
    if (category === 'lures') return save.ownedLures?.includes(index) ?? index === 0;
    return false;
  }

  function getOwnedGear(category) {
    const list = GEAR[category];
    return list.filter((_, i) => isGearOwned(category, i));
  }

  function changeWeather() {
    const keys = Object.keys(WEATHER);
    weather = keys[Math.floor(random() * keys.length)];
    weatherTimer = 300 + random() * 600; // 5-15 minutes
  }

  function advanceHour() {
    hour = (hour + 1) % 24;
    if (hour === 0) {
      day += 1;
      addNotification(`Day ${day} begins`, 3);
    }
    hourTimer = 300; // 5 minutes per hour
    changeWeather();
  }

  function startCast(charge) {
    if (castState !== CAST_STATE_IDLE) return;
    const rod = GEAR.rods[selectedGear.rod];
    const spot = SPOTS[selectedSpot];
    castState = CAST_STATE_CHARGING;
    castCharge = Math.min(charge, 1);
    castDistance = castCharge * rod.castDist;
    castTargetX = spot.x + castDistance;
    lureX = PLAYER.x + ROD.tipX;
    lureY = PLAYER.y + ROD.tipY;
    bobberX = lureX;
    bobberY = lureY;
  }

  function releaseCast() {
    if (castState !== CAST_STATE_CHARGING) return;
    castState = CAST_STATE_FLYING;
    const rod = GEAR.rods[selectedGear.rod];
    const accuracy = rod.castDist > 0 ? 1 - (1 - castCharge) * 0.3 : 1;
    const variance = (random() - 0.5) * 50 * (2 - accuracy);
    castTargetX = Math.max(0, Math.min(FIELD.width, castTargetX + variance));
  }

  function updateCast(dt) {
    if (castState === CAST_STATE_FLYING) {
      const rod = GEAR.rods[selectedGear.rod];
      const dx = castTargetX - lureX;
      const dist = Math.abs(dx);
      const speed = rod.castSpeed * dt;
      if (dist <= speed) {
        lureX = castTargetX;
        lureY = FIELD.waterY - 20;
        castState = CAST_STATE_WAITING;
        bobberX = lureX;
        bobberY = FIELD.waterY - 10;
        const lure = GEAR.lures[selectedGear.lure];
        if (lure.depth === 'surface') lureDepth = 0;
        else if (lure.depth === 'mid') lureDepth = 80;
        else lureDepth = 180;
        biteTimer = 2 + random() * 5;
        biteWindow = FISH.biteWindow;
      } else {
        lureX += Math.sign(dx) * speed;
        const progress = 1 - dist / Math.abs(castTargetX - (PLAYER.x + ROD.tipX));
        lureY = PLAYER.y + ROD.tipY - Math.sin(progress * Math.PI) * 100;
      }
    } else if (castState === CAST_STATE_WAITING) {
      biteTimer -= dt;
      bobberY = FIELD.waterY - 10 + Math.sin(performance.now() / 200) * 5;
      if (biteTimer <= 0) {
        checkBite();
      }
    } else if (castState === CAST_STATE_REELING) {
      const line = GEAR.lines[selectedGear.line];
      const reelSpeed = ROD.reelSpeed * line.strength / 100 * dt;
      const dx = castTargetX - lureX;
      const dy = FIELD.waterY - lureY;
      const dist = Math.sqrt(dx * dx + dy * dy);
      if (dist <= reelSpeed) {
        lureX = PLAYER.x + ROD.tipX;
        lureY = PLAYER.y + ROD.tipY;
        castState = CAST_STATE_IDLE;
        castDistance = 0;
      } else {
        lureX += (dx / dist) * reelSpeed;
        lureY += (dy / dist) * reelSpeed;
      }
      bobberX = lureX;
      bobberY = lureY;
    }
  }

  function checkBite() {
    const spot = SPOTS[selectedSpot];
    const lure = GEAR.lures[selectedGear.lure];
    const timeOfDay = getTimeOfDay(hour);
    const weatherData = WEATHER[weather];

    let biteChance = FISH.biteChance * spot.fishDensity * lure.attract * timeOfDay.multiplier * weatherData.fishActivity;

    if (lure.depth === 'surface' && (timeOfDay.key === 'dawn' || timeOfDay.key === 'evening')) {
      biteChance *= 1.5;
    }
    if (lure.depth === 'bottom' && timeOfDay.key === 'noon') {
      biteChance *= 1.3;
    }

    if (random() < biteChance * STEP) {
      const species = pickWeighted(FISH.species, random, s => s.rarity);
      const size = species.minSize + random() * (species.maxSize - species.minSize);
      const weight = (size / 100) * (size / 100) * 2.5; // Rough weight formula
      fishOnHook = {
        species,
        size,
        weight,
        value: Math.round(species.value * (0.8 + size / species.maxSize * 0.4)),
        fightPower: species.fight,
        fightTimer: 0,
        direction: random() > 0.5 ? 1 : -1,
        stamina: 100,
        maxStamina: 100,
      };
      fightDuration = FISH.fightDuration.min + random() * (FISH.fightDuration.max - FISH.fightDuration.min);
      fightTimer = 0;
      tension = 0;
      reelProgress = 0;
      castState = CAST_STATE_IDLE;
      screen = SCREEN_FIGHT;
      fightState = FIGHT_STATE_PULLING;
      addNotification(`${species.name} bit!`, 2);
      return true;
    }
    biteTimer = 1 + random() * 3;
    return false;
  }

  function updateFight(dt) {
    if (!fishOnHook) return;

    fightTimer += dt;
    const fish = fishOnHook;
    const rod = GEAR.rods[selectedGear.rod];
    const line = GEAR.lines[selectedGear.line];

    // Fish behavior
    fish.fightTimer += dt;
    if (fish.fightTimer > 1 + random() * 2) {
      fish.fightTimer = 0;
      fish.direction = random() > 0.5 ? 1 : -1;
    }

    // Tension mechanics
    if (fightState === FIGHT_STATE_PULLING) {
      tension += fish.fightPower * 15 * dt;
      tension = Math.min(tension, ROD.tensionMax);
      fish.stamina = Math.max(0, fish.stamina - fish.fightPower * 8 * dt);
    } else if (fightState === FIGHT_STATE_REELING) {
      tension += ROD.tensionPerSecond * dt;
      tension -= rod.tensionCtrl * line.strength / 100 * 5 * dt;
      tension = Math.max(0, Math.min(tension, ROD.tensionMax));
      reelProgress += (ROD.reelSpeed * line.strength / 100 * dt) / (fightDuration * 30);
      fish.stamina = Math.max(0, fish.stamina - 3 * dt);
    } else if (fightState === FIGHT_STATE_RESTING) {
      tension = Math.max(0, tension - ROD.tensionPerSecond * 2 * dt);
      fish.stamina = Math.min(fish.maxStamina, fish.stamina + 5 * dt);
    }

    // Line angle visual
    lineAngle = fish.direction * (tension / ROD.tensionMax) * 0.5;

    // Check win/lose
    if (reelProgress >= 1) {
      // Caught!
      recordCatch(fish);
      fishOnHook = null;
      screen = SCREEN_PLAY;
      addNotification(`Caught ${fish.species.name} (${Math.round(fish.size)}cm, ${Math.round(fish.weight * 10) / 10}kg) - $${fish.value}!`, 5);
      checkUnlocks();
      return;
    }

    if (tension >= ROD.tensionMax) {
      // Line snapped
      fishOnHook = null;
      screen = SCREEN_PLAY;
      addNotification('Line snapped! The fish got away.', 4);
      return;
    }

    if (fish.stamina <= 0 && fightState !== FIGHT_STATE_REELING) {
      // Fish tired, easier to reel
      fightState = FIGHT_STATE_REELING;
    }
  }

  function checkUnlocks() {
    for (let i = 0; i < SPOTS.length; i++) {
      if (money >= SPOTS[i].unlockCost && !unlockedSpots.includes(i)) {
        unlockSpot(i);
      }
    }
    // Auto-save periodically
    if (totalCaught % 5 === 0) saveGame();
  }

  function reset() {
    screen = SCREEN_TITLE;
    castState = CAST_STATE_IDLE;
    castCharge = 0;
    castDistance = 0;
    fishOnHook = null;
    tension = 0;
    reelProgress = 0;
    notifications = [];
  }

  function step(dt, actions) {
    let events = 0;
    hourTimer -= dt;
    if (hourTimer <= 0) advanceHour();
    weatherTimer -= dt;
    if (weatherTimer <= 0) changeWeather();

    for (let i = notifications.length - 1; i >= 0; i--) {
      notifications[i].timer -= dt;
      notifications[i].alpha = Math.min(1, notifications[i].timer);
      if (notifications[i].timer <= 0) notifications.splice(i, 1);
    }

    updateCast(dt);

    if (screen === SCREEN_TITLE) {
      if (actions & ACTION_SELECT) {
        screen = SCREEN_PLAY;
      }
    } else if (screen === SCREEN_PLAY) {
      if (actions & ACTION_MENU) {
        screen = SCREEN_PAUSED;
      } else if (castState === CAST_STATE_IDLE) {
        if (actions & ACTION_CAST) {
          startCast(0.5);
        } else if (actions & ACTION_REEL) {
          castState = CAST_STATE_REELING;
        }
      } else if (castState === CAST_STATE_CHARGING) {
        castCharge = Math.min(1, castCharge + dt * 0.8);
        if (!(actions & ACTION_CAST)) {
          releaseCast();
        }
      } else if (castState === CAST_STATE_WAITING) {
        if (actions & ACTION_REEL) {
          castState = CAST_STATE_REELING;
        } else if (actions & ACTION_CAST) {
          // Re-cast
          castState = CAST_STATE_IDLE;
        }
      } else if (castState === CAST_STATE_REELING) {
        if (!(actions & ACTION_REEL)) {
          castState = CAST_STATE_IDLE;
        }
      }
    } else if (screen === SCREEN_FIGHT) {
      if (actions & ACTION_REEL) {
        fightState = FIGHT_STATE_REELING;
      } else {
        fightState = FIGHT_STATE_PULLING;
      }
      if (actions & ACTION_CAST) {
        fightState = FIGHT_STATE_RESTING;
      }
      updateFight(dt);
    } else if (screen === SCREEN_SHOP) {
      if (actions & ACTION_BACK) {
        screen = SCREEN_PLAY;
      } else if (actions & ACTION_UP) {
        shopSelection = Math.max(0, shopSelection - 1);
      } else if (actions & ACTION_DOWN) {
        const gear = getOwnedGear(shopCategory);
        shopSelection = Math.min(gear.length - 1, shopSelection + 1);
      } else if (actions & ACTION_LEFT) {
        const cats = ['rods', 'lines', 'lures'];
        const idx = cats.indexOf(shopCategory);
        shopCategory = cats[(idx - 1 + cats.length) % cats.length];
        shopSelection = 0;
      } else if (actions & ACTION_RIGHT) {
        const cats = ['rods', 'lines', 'lures'];
        const idx = cats.indexOf(shopCategory);
        shopCategory = cats[(idx + 1) % cats.length];
        shopSelection = 0;
      } else if (actions & ACTION_SELECT) {
        const gearList = GEAR[shopCategory];
        const owned = getOwnedGear(shopCategory);
        if (shopSelection < owned.length) {
          const item = owned[shopSelection];
          const idx = gearList.indexOf(item);
          if (shopCategory === 'rods') selectedGear.rod = idx;
          else if (shopCategory === 'lines') selectedGear.line = idx;
          else if (shopCategory === 'lures') selectedGear.lure = idx;
          addNotification(`Equipped ${item.name}`, 2);
          saveGame();
        }
      }
    } else if (screen === SCREEN_LOG) {
      if (actions & ACTION_BACK) {
        screen = SCREEN_PLAY;
      } else if (actions & ACTION_UP) {
        logScroll = Math.max(0, logScroll - 1);
      } else if (actions & ACTION_DOWN) {
        logScroll = Math.min(Math.max(0, catchLog.length - 8), logScroll + 1);
      }
    } else if (screen === SCREEN_PAUSED) {
      if (actions & (ACTION_MENU | ACTION_BACK | ACTION_SELECT)) {
        screen = SCREEN_PLAY;
      }
    }

    // Spot selection with number keys handled in main
    return events;
  }

  // Expose state getters for renderer
  const state = {
    get screen() { return screen; },
    set screen(v) { screen = v; },
    get castState() { return castState; },
    get castCharge() { return castCharge },
    get castDistance() { return castDistance; },
    get lureX() { return lureX; },
    get lureY() { return lureY; },
    get bobberX() { return bobberX; },
    get bobberY() { return bobberY; },
    get fishOnHook() { return fishOnHook; },
    get fightState() { return fightState; },
    get tension() { return tension; },
    get maxTension() { return ROD.tensionMax; },
    get reelProgress() { return reelProgress; },
    get lineAngle() { return lineAngle; },
    get selectedSpot() { return selectedSpot; },
    set selectedSpot(v) { selectedSpot = v; },
    get selectedGear() { return selectedGear; },
    get shopCategory() { return shopCategory; },
    get shopSelection() { return shopSelection; },
    get logScroll() { return logScroll; },
    get weather() { return weather; },
    get hour() { return hour; },
    get day() { return day; },
    get money() { return money; },
    get xp() { return xp; },
    get level() { return level; },
    get xpToNext() { return xpToNext; },
    get totalCaught() { return totalCaught; },
    get speciesCaught() { return speciesCaught; },
    get catchLog() { return catchLog; },
    get unlockedSpots() { return unlockedSpots; },
    get notifications() { return notifications; },
    get waterParticles() { return waterParticles; },
    saveGame,
    addMoney,
    addXp,
    buyGear,
    isGearOwned,
    getOwnedGear,
    getTimeOfDay: () => getTimeOfDay(hour),
  };

  return { state, step, reset };
}