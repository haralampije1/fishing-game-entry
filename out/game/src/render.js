// Fishing Life - Renderer
// Drawing only: the world's state and the current screen in, pixels out.
// The 1280x720 playfield is scaled to fit the window and centred.

import { FIELD, FONT, PALETTE, SPOTS, STEP, GEAR, WEATHER } from './config.js';
import { SCREEN_TITLE, SCREEN_PLAY, SCREEN_FIGHT, SCREEN_SHOP, SCREEN_LOG, SCREEN_PAUSED } from './world.js';

export const SCREEN_TITLE_RENDER = SCREEN_TITLE;
export const SCREEN_PLAY_RENDER = SCREEN_PLAY;
export const SCREEN_FIGHT_RENDER = SCREEN_FIGHT;
export const SCREEN_SHOP_RENDER = SCREEN_SHOP;
export const SCREEN_LOG_RENDER = SCREEN_LOG;
export const SCREEN_PAUSED_RENDER = SCREEN_PAUSED;

const PANEL = { width: 520, top: 120, line: 30, bottom: 60 };
const LIFE_SIZE = 18;
const LIFE_GAP = 6;

function cachedLabel(prefix) {
  let value = null;
  let text = '';
  return function label(next) {
    if (next !== value) {
      value = next;
      text = prefix + next;
    }
    return text;
  };
}

function lerpColor(c1, c2, t) {
  const r1 = parseInt(c1.slice(1, 3), 16), g1 = parseInt(c1.slice(3, 5), 16), b1 = parseInt(c1.slice(5, 7), 16);
  const r2 = parseInt(c2.slice(1, 3), 16), g2 = parseInt(c2.slice(3, 5), 16), b2 = parseInt(c2.slice(5, 7), 16);
  const r = Math.round(r1 + (r2 - r1) * t);
  const g = Math.round(g1 + (g2 - g1) * t);
  const b = Math.round(b1 + (b2 - b1) * t);
  return `#${r.toString(16).padStart(2, '0')}${g.toString(16).padStart(2, '0')}${b.toString(16).padStart(2, '0')}`;
}

export function createRenderer(canvas) {
  const context = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };
  const fonts = new Map();
  const moneyLabel = cachedLabel('$');
  const xpLabel = cachedLabel('XP: ');
  const levelLabel = cachedLabel('Lv. ');
  const dayLabel = cachedLabel('Day ');
  const caughtLabel = cachedLabel('Caught: ');
  const timeLabel = cachedLabel('');
  const weatherLabel = cachedLabel('');
  const spotLabel = cachedLabel('');
  const tensionLabel = cachedLabel('Tension: ');
  const fishNameLabel = cachedLabel('');
  const fishSizeLabel = cachedLabel('');
  const fishWeightLabel = cachedLabel('');
  const progressLabel = cachedLabel('');

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    const width = Math.round(window.innerWidth * ratio);
    const height = Math.round(window.innerHeight * ratio);
    canvas.width = width;
    canvas.height = height;
    view.scale = Math.min(width / FIELD.width, height / FIELD.height);
    view.x = (width - FIELD.width * view.scale) / 2;
    view.y = (height - FIELD.height * view.scale) / 2;
  }

  function text(value, x, y, size, color, align = 'left', baseline = 'top') {
    if (!fonts.has(size)) fonts.set(size, `${size}px ${FONT}`);
    context.font = fonts.get(size);
    context.fillStyle = color;
    context.textAlign = align;
    context.textBaseline = baseline;
    context.fillText(value, x, y);
  }

  function drawSky(state) {
    const hour = state.hour;
    const weather = state.weather;
    const weatherData = WEATHER[weather];
    const timeOfDay = state.getTimeOfDay();

    let skyTop, skyBottom;
    if (timeOfDay.key === 'dawn') {
      skyTop = PALETTE.skyDawn;
      skyBottom = lerpColor(PALETTE.skyDawn, PALETTE.skyDay, 0.3);
    } else if (timeOfDay.key === 'morning') {
      skyTop = PALETTE.skyDay;
      skyBottom = PALETTE.skyDay;
    } else if (timeOfDay.key === 'noon') {
      skyTop = PALETTE.skyDay;
      skyBottom = lerpColor(PALETTE.skyDay, PALETTE.skyDusk, 0.2);
    } else if (timeOfDay.key === 'evening') {
      skyTop = PALETTE.skyDusk;
      skyBottom = lerpColor(PALETTE.skyDusk, PALETTE.skyNight, 0.4);
    } else {
      skyTop = PALETTE.skyNight;
      skyBottom = PALETTE.skyNight;
    }

    // Weather tint
    if (weather !== 'clear') {
      skyTop = lerpColor(skyTop, weatherData.color, 0.4);
      skyBottom = lerpColor(skyBottom, weatherData.color, 0.4);
    }

    const grad = context.createLinearGradient(0, 0, 0, FIELD.waterY);
    grad.addColorStop(0, skyTop);
    grad.addColorStop(1, skyBottom);
    context.fillStyle = grad;
    context.fillRect(0, 0, FIELD.width, FIELD.waterY);

    // Sun/moon
    const sunX = FIELD.width - 150;
    const sunY = 120 + Math.sin((hour % 12) / 12 * Math.PI) * 80;
    if (hour >= 6 && hour < 20) {
      context.fillStyle = '#fff8d0';
      context.beginPath();
      context.arc(sunX, sunY, 40, 0, Math.PI * 2);
      context.fill();
      // Glow
      const glow = context.createRadialGradient(sunX, sunY, 0, sunX, sunY, 80);
      glow.addColorStop(0, 'rgba(255, 248, 208, 0.3)');
      glow.addColorStop(1, 'rgba(255, 248, 208, 0)');
      context.fillStyle = glow;
      context.fillRect(0, 0, FIELD.width, FIELD.waterY);
    } else {
      context.fillStyle = '#e8e8f0';
      context.beginPath();
      context.arc(sunX, sunY, 30, 0, Math.PI * 2);
      context.fill();
    }

    // Clouds (simple)
    context.fillStyle = weather === 'storm' ? 'rgba(60, 70, 90, 0.8)' :
                        weather === 'rain' ? 'rgba(100, 120, 140, 0.6)' :
                        weather === 'overcast' ? 'rgba(150, 170, 190, 0.5)' :
                        'rgba(255, 255, 255, 0.3)';
    for (let i = 0; i < 5; i++) {
      const cx = (i * 280 + hour * 10) % (FIELD.width + 200) - 100;
      const cy = 60 + i * 40;
      context.beginPath();
      context.ellipse(cx, cy, 80, 30, 0, 0, Math.PI * 2);
      context.fill();
    }
  }

  function drawWater(state) {
    const timeOfDay = state.getTimeOfDay();
    const weather = state.weather;

    let waterColorDeep, waterColorMid, waterColorShallow;
    if (timeOfDay.key === 'night') {
      waterColorDeep = '#051020';
      waterColorMid = '#0a1a35';
      waterColorShallow = '#102545';
    } else if (timeOfDay.key === 'dawn' || timeOfDay.key === 'evening') {
      waterColorDeep = '#1a3a5a';
      waterColorMid = '#2a5a7a';
      waterColorShallow = '#3a7a9a';
    } else {
      waterColorDeep = PALETTE.waterDeep;
      waterColorMid = PALETTE.waterMid;
      waterColorShallow = PALETTE.waterShallow;
    }

    if (weather === 'storm') {
      waterColorDeep = lerpColor(waterColorDeep, '#1a1a2a', 0.5);
      waterColorMid = lerpColor(waterColorMid, '#2a2a3a', 0.5);
    }

    // Deep water
    const deepGrad = context.createLinearGradient(0, FIELD.waterY, 0, FIELD.height);
    deepGrad.addColorStop(0, waterColorShallow);
    deepGrad.addColorStop(0.5, waterColorMid);
    deepGrad.addColorStop(1, waterColorDeep);
    context.fillStyle = deepGrad;
    context.fillRect(0, FIELD.waterY, FIELD.width, FIELD.height - FIELD.waterY);

    // Water surface reflection line
    context.strokeStyle = lerpColor(waterColorShallow, PALETTE.waterSurface, 0.3);
    context.lineWidth = 2;
    context.beginPath();
    context.moveTo(0, FIELD.waterY);
    context.lineTo(FIELD.width, FIELD.waterY);
    context.stroke();

    // Animated water surface ripples
    const time = performance.now() / 1000;
    context.strokeStyle = 'rgba(255, 255, 255, 0.08)';
    context.lineWidth = 1;
    for (let i = 0; i < 8; i++) {
      const y = FIELD.waterY + 20 + i * 30 + Math.sin(time * 2 + i) * 5;
      context.beginPath();
      context.moveTo(0, y);
      for (let x = 0; x < FIELD.width; x += 20) {
        context.lineTo(x, y + Math.sin(time * 3 + x * 0.02 + i) * 3);
      }
      context.stroke();
    }

    // Water particles
    for (const p of state.waterParticles) {
      context.fillStyle = `rgba(100, 180, 255, ${p.alpha})`;
      context.beginPath();
      context.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      context.fill();
      p.x += p.speed * STEP * 60;
      if (p.x > FIELD.width) p.x = 0;
    }

    // Caustics (light patterns on bottom)
    if (hour >= 8 && hour < 18 && weather !== 'storm') {
      context.fillStyle = 'rgba(255, 255, 200, 0.03)';
      for (let i = 0; i < 15; i++) {
        const x = (i * 100 + time * 20) % (FIELD.width + 100) - 50;
        const y = FIELD.waterY + 50 + (i % 3) * 60;
        context.beginPath();
        context.ellipse(x, y, 60 + Math.sin(time + i) * 20, 20, 0, 0, Math.PI * 2);
        context.fill();
      }
    }
  }

  function drawShore(state) {
    // Shore line
    context.fillStyle = PALETTE.shore;
    context.fillRect(0, FIELD.waterY - 5, FIELD.width, 10);

    // Grass
    context.fillStyle = PALETTE.grass;
    context.fillRect(0, FIELD.waterY - 25, FIELD.width, 20);

    // Trees
    for (let i = 0; i < 12; i++) {
      const x = i * 110 + 30;
      const treeHeight = 80 + (i % 3) * 30;
      const trunkX = x + 15;

      // Trunk
      context.fillStyle = PALETTE.treeDark;
      context.fillRect(trunkX, FIELD.waterY - 25 - treeHeight, 10, treeHeight * 0.4);

      // Foliage layers
      context.fillStyle = PALETTE.treeDark;
      context.beginPath();
      context.moveTo(x, FIELD.waterY - 25 - treeHeight * 0.3);
      context.lineTo(x + 30, FIELD.waterY - 25 - treeHeight);
      context.lineTo(x + 60, FIELD.waterY - 25 - treeHeight * 0.3);
      context.fill();

      context.fillStyle = PALETTE.treeMid;
      context.beginPath();
      context.moveTo(x + 5, FIELD.waterY - 25 - treeHeight * 0.4);
      context.lineTo(x + 30, FIELD.waterY - 25 - treeHeight * 0.7);
      context.lineTo(x + 55, FIELD.waterY - 25 - treeHeight * 0.4);
      context.fill();

      context.fillStyle = PALETTE.treeLight;
      context.beginPath();
      context.moveTo(x + 10, FIELD.waterY - 25 - treeHeight * 0.5);
      context.lineTo(x + 30, FIELD.waterY - 25 - treeHeight * 0.85);
      context.lineTo(x + 50, FIELD.waterY - 25 - treeHeight * 0.5);
      context.fill();
    }
  }

  function drawPlayer(state) {
    const p = { x: PLAYER.x, y: PLAYER.y, width: PLAYER.width, height: PLAYER.height };

    // Body
    context.fillStyle = PALETTE.playerShirt;
    context.fillRect(p.x + 8, p.y + 10, p.width - 16, p.height - 20);

    // Pants
    context.fillStyle = PALETTE.playerPants;
    context.fillRect(p.x + 6, p.y + p.height - 18, p.width - 12, 18);

    // Head
    context.fillStyle = '#e8c4a0';
    context.beginPath();
    context.arc(p.x + p.width / 2, p.y + 8, 12, 0, Math.PI * 2);
    context.fill();

    // Hat
    context.fillStyle = '#2d2318';
    context.beginPath();
    context.arc(p.x + p.width / 2, p.y + 4, 14, Math.PI, 0);
    context.fill();
    context.fillRect(p.x + p.width / 2 - 14, p.y - 2, 28, 6);

    // Arms (animated when casting/reeling)
    const armSwing = state.castState === 1 ? Math.sin(performance.now() / 100) * 0.5 : 0;
    context.fillStyle = '#e8c4a0';
    context.fillRect(p.x - 8, p.y + 15 + armSwing * 10, 10, 25);
    context.fillRect(p.x + p.width - 2, p.y + 15 - armSwing * 10, 10, 25);
  }

  function drawRod(state) {
    const rod = { x: PLAYER.x + 35, y: PLAYER.y + 15 };
    const tipX = rod.x;
    const tipY = rod.y - 20;

    // Rod
    context.strokeStyle = PALETTE.rod;
    context.lineWidth = 4;
    context.lineCap = 'round';
    context.beginPath();
    context.moveTo(rod.x, rod.y);
    context.quadraticCurveTo(rod.x - 30, rod.y - 100, tipX, tipY);
    context.stroke();

    // Reel
    context.fillStyle = '#555';
    context.beginPath();
    context.arc(rod.x + 5, rod.y + 5, 8, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = '#888';
    context.beginPath();
    context.arc(rod.x + 5, rod.y + 5, 4, 0, Math.PI * 2);
    context.fill();

    // Guides
    context.strokeStyle = '#aaa';
    context.lineWidth = 1.5;
    for (let i = 1; i <= 5; i++) {
      const t = i / 6;
      const gx = rod.x + (tipX - rod.x) * t;
      const gy = rod.y + (tipY - rod.y) * t - Math.sin(t * Math.PI) * 30;
      context.beginPath();
      context.arc(gx, gy, 3, 0, Math.PI * 2);
      context.stroke();
    }

    return { tipX, tipY };
  }

  function drawLine(state, rodTip) {
    if (state.castState === 0 && !state.fishOnHook) return;

    const line = GEAR.lines[state.selectedGear.line];
    const visibility = line.visibility;
    const alpha = visibility * 0.8;

    context.strokeStyle = `rgba(255, 255, 255, ${alpha})`;
    context.lineWidth = 2;
    context.lineCap = 'round';
    context.setLineDash([8, 4]);

    if (state.fishOnHook) {
      // Line during fight
      context.beginPath();
      context.moveTo(rodTip.tipX, rodTip.tipY);
      const curveX = rodTip.tipX + Math.sin(state.lineAngle) * 150;
      const curveY = rodTip.tipY + 100;
      context.quadraticCurveTo(curveX, curveY, FIELD.width / 2, FIELD.waterY + 50);
      context.stroke();
    } else if (state.castState === 2) {
      // Flying
      context.beginPath();
      context.moveTo(rodTip.tipX, rodTip.tipY);
      context.lineTo(state.lureX, state.lureY);
      context.stroke();
    } else if (state.castState === 3 || state.castState === 4) {
      // In water or reeling
      context.beginPath();
      context.moveTo(rodTip.tipX, rodTip.tipY);
      const waterEntryX = rodTip.tipX + (state.bobberX - rodTip.tipX) * 0.3;
      context.quadraticCurveTo(waterEntryX, FIELD.waterY - 20, state.bobberX, state.bobberY);
      context.stroke();
    }

    context.setLineDash([]);
  }

  function drawBobber(state) {
    if (state.castState !== 3 && state.castState !== 4) return;

    const bobX = state.bobberX;
    const bobY = state.bobberY;

    // Bobber
    context.fillStyle = PALETTE.bobber;
    context.beginPath();
    context.arc(bobX, bobY, 8, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = '#fff';
    context.beginPath();
    context.arc(bobX, bobY - 2, 3, 0, Math.PI * 2);
    context.fill();

    // Bite indicator
    if (state.castState === 3) {
      const pulse = Math.sin(performance.now() / 100) * 0.5 + 0.5;
      context.strokeStyle = `rgba(255, 50, 50, ${pulse})`;
      context.lineWidth = 2;
      context.beginPath();
      context.arc(bobX, bobY, 15 + pulse * 5, 0, Math.PI * 2);
      context.stroke();
    }
  }

  function drawLure(state) {
    if (state.castState !== 2) return;

    const lure = GEAR.lures[state.selectedGear.lure];
    context.fillStyle = PALETTE.lure;
    context.beginPath();
    context.arc(state.lureX, state.lureY, 6, 0, Math.PI * 2);
    context.fill();

    // Lure detail
    context.fillStyle = '#fff';
    context.beginPath();
    context.arc(state.lureX - 2, state.lureY - 2, 2, 0, Math.PI * 2);
    context.fill();
  }

  function drawFishOnHook(state, rodTip) {
    if (!state.fishOnHook) return;

    const fish = state.fishOnHook;
    const x = FIELD.width / 2;
    const y = FIELD.waterY + 50 + Math.sin(performance.now() / 200) * 20 + state.lineAngle * 100;

    // Fish shadow
    context.fillStyle = PALETTE.fishShadow;
    context.beginPath();
    context.ellipse(x, FIELD.height - 20, fish.size * 0.8, 8, 0, 0, Math.PI * 2);
    context.fill();

    // Fish body
    context.fillStyle = fish.species.color;
    context.beginPath();
    context.ellipse(x, y, fish.size, fish.size * 0.4, 0, 0, Math.PI * 2);
    context.fill();

    // Tail
    const tailAngle = Math.sin(performance.now() / 50) * 0.5;
    context.beginPath();
    context.moveTo(x + fish.size, y);
    context.lineTo(x + fish.size + 15, y - 10);
    context.lineTo(x + fish.size + 15, y + 10);
    context.fill();

    // Eye
    context.fillStyle = '#fff';
    context.beginPath();
    context.arc(x - fish.size * 0.3, y - fish.size * 0.1, 4, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = '#000';
    context.beginPath();
    context.arc(x - fish.size * 0.3, y - fish.size * 0.1, 2, 0, Math.PI * 2);
    context.fill();

    // Fins
    context.fillStyle = lerpColor(fish.species.color, '#000', 0.3);
    context.beginPath();
    context.moveTo(x, y - fish.size * 0.4);
    context.lineTo(x - 10, y - fish.size * 0.8);
    context.lineTo(x + 5, y - fish.size * 0.2);
    context.fill();
  }

  function drawHud(state) {
    // Top bar
    context.fillStyle = PALETTE.uiPanel;
    context.fillRect(0, 0, FIELD.width, 50);
    context.strokeStyle = PALETTE.uiBorder;
    context.lineWidth = 1;
    context.beginPath();
    context.moveTo(0, 50);
    context.lineTo(FIELD.width, 50);
    context.stroke();

    // Money
    text(moneyLabel(state.money), 20, 10, 24, PALETTE.uiGold, 'left');

    // Level & XP
    text(levelLabel(state.level), 180, 10, 20, PALETTE.uiText, 'left');
    text(xpLabel(`${state.xp}/${state.xpToNext}`), 240, 10, 18, PALETTE.uiMuted, 'left');

    // XP bar
    const xpBarW = 150;
    const xpBarX = 330;
    context.fillStyle = '#1a2a3a';
    context.fillRect(xpBarX, 16, xpBarW, 8);
    context.fillStyle = PALETTE.uiGold;
    context.fillRect(xpBarX, 16, xpBarW * (state.xp / state.xpToNext), 8);

    // Day & Time
    text(dayLabel(state.day), 520, 10, 20, PALETTE.uiText, 'left');
    const hour = Math.floor(state.hour);
    const min = Math.floor((state.hour % 1) * 60);
    text(timeLabel(`${String(hour).padStart(2, '0')}:${String(min).padStart(2, '0')} ${state.getTimeOfDay().name}`), 580, 10, 18, PALETTE.uiMuted, 'left');

    // Weather
    const weatherData = WEATHER[state.weather];
    text(weatherLabel(weatherData.name), 780, 10, 18, PALETTE.uiMuted, 'left');

    // Spot
    const spot = SPOTS[state.selectedSpot];
    const unlocked = state.unlockedSpots.includes(state.selectedSpot);
    text(spotLabel(`${unlocked ? '' : '🔒 '}${spot.name}`), 950, 10, 18, unlocked ? PALETTE.uiText : PALETTE.uiMuted, 'left');

    // Gear indicator
    const rod = GEAR.rods[state.selectedGear.rod];
    const line = GEAR.lines[state.selectedGear.line];
    const lure = GEAR.lures[state.selectedGear.lure];
    text(`${rod.name} | ${line.name} | ${lure.name}`, FIELD.width - 20, 10, 14, PALETTE.uiMuted, 'right');

    // Total caught
    text(caughtLabel(state.totalCaught), FIELD.width - 20, 30, 14, PALETTE.uiMuted, 'right');
  }

  function drawCastUI(state) {
    if (state.castState === 1) {
      // Charging
      const barW = 200;
      const barX = (FIELD.width - barW) / 2;
      const barY = FIELD.height - 100;
      context.fillStyle = '#1a2a3a';
      context.fillRect(barX, barY, barW, 20);
      context.fillStyle = PALETTE.uiGold;
      context.fillRect(barX, barY, barW * state.castCharge, 20);
      context.strokeStyle = PALETTE.uiBorder;
      context.lineWidth = 2;
      context.strokeRect(barX, barY, barW, 20);
      text('HOLD TO CHARGE CAST', FIELD.width / 2, barY - 25, 18, PALETTE.uiText, 'center');
      text('RELEASE TO CAST', FIELD.width / 2, barY + 30, 14, PALETTE.uiMuted, 'center');
    } else if (state.castState === 3) {
      // Waiting for bite
      text('WAITING FOR BITE...', FIELD.width / 2, FIELD.height - 80, 18, PALETTE.uiText, 'center');
      text('PRESS R TO REEL IN', FIELD.width / 2, FIELD.height - 50, 14, PALETTE.uiMuted, 'center');
    } else if (state.castState === 0) {
      text('PRESS SPACE TO CAST | R TO REEL | M FOR MENU', FIELD.width / 2, FIELD.height - 30, 14, PALETTE.uiMuted, 'center');
    }
  }

  function drawFightUI(state) {
    if (!state.fishOnHook) return;

    const fish = state.fishOnHook;
    const rod = GEAR.rods[state.selectedGear.rod];

    // Fight panel
    const panelW = 400;
    const panelH = 180;
    const panelX = (FIELD.width - panelW) / 2;
    const panelY = 60;

    context.fillStyle = PALETTE.uiPanel;
    context.fillRect(panelX, panelY, panelW, panelH);
    context.strokeStyle = PALETTE.uiBorder;
    context.lineWidth = 2;
    context.strokeRect(panelX, panelY, panelW, panelH);

    // Fish info
    text(fishNameLabel(fish.species.name), panelX + 20, panelY + 20, 28, PALETTE.uiText, 'left');
    text(fishSizeLabel(`${Math.round(fish.size)}cm  •  ${Math.round(fish.weight * 10) / 10}kg`), panelX + 20, panelY + 50, 18, PALETTE.uiMuted, 'left');
    text(fishWeightLabel(`Value: $${fish.value}`), panelX + 20, panelY + 70, 18, PALETTE.uiGold, 'left');

    // Tension bar
    const tensionW = panelW - 40;
    const tensionX = panelX + 20;
    const tensionY = panelY + 110;
    context.fillStyle = '#1a2a3a';
    context.fillRect(tensionX, tensionY, tensionW, 24);

    const tensionPct = state.tension / state.maxTension;
    let tensionColor = PALETTE.tensionLow;
    if (tensionPct > 0.7) tensionColor = PALETTE.tensionHigh;
    else if (tensionPct > 0.4) tensionColor = PALETTE.tensionMed;

    context.fillStyle = tensionColor;
    context.fillRect(tensionX, tensionY, tensionW * tensionPct, 24);

    // Tension zones
    context.strokeStyle = PALETLE.uiBorder;
    context.lineWidth = 1;
    context.beginPath();
    context.moveTo(tensionX + tensionW * 0.4, tensionY);
    context.lineTo(tensionX + tensionW * 0.4, tensionY + 24);
    context.moveTo(tensionX + tensionW * 0.7, tensionY);
    context.lineTo(tensionX + tensionW * 0.7, tensionY + 24);
    context.stroke();

    text(tensionLabel(`${Math.round(tensionPct * 100)}%`), tensionX, tensionY - 22, 16, PALETTE.uiText, 'left');
    text('SAFE', tensionX, tensionY + 36, 12, PALETTE.tensionLow, 'left');
    text('CAUTION', tensionX + tensionW * 0.4 - 30, tensionY + 36, 12, PALETTE.tensionMed, 'left');
    text('DANGER', tensionX + tensionW * 0.7 - 30, tensionY + 36, 12, PALETTE.tensionHigh, 'left');

    // Progress bar
    const progW = panelW - 40;
    const progX = panelX + 20;
    const progY = panelY + 150;
    context.fillStyle = '#1a2a3a';
    context.fillRect(progX, progY, progW, 12);
    context.fillStyle = PALETTE.uiGreen;
    context.fillRect(progX, progY, progW * state.reelProgress, 12);
    text(progressLabel(`${Math.round(state.reelProgress * 100)}%`), progX, progY - 18, 14, PALETTE.uiText, 'left');

    // Controls hint
    text('HOLD R: REEL  •  TAP SPACE: REST  •  RELEASE: LET RUN', FIELD.width / 2, panelY + panelH + 30, 14, PALETTE.uiMuted, 'center');
  }

  function drawNotifications(state) {
    let y = 70;
    for (const n of state.notifications) {
      context.fillStyle = `rgba(13, 20, 35, ${n.alpha * 0.95})`;
      context.fillRect(20, y, FIELD.width - 40, 36);
      context.strokeStyle = `rgba(58, 90, 122, ${n.alpha})`;
      context.lineWidth = 1;
      context.strokeRect(20, y, FIELD.width - 40, 36);
      text(n.text, FIELD.width / 2, y + 20, 16, PALETTE.uiText, 'center', 'middle');
      y += 42;
    }
  }

  function drawPanel(title, lines, prompt, selectedIndex = -1) {
    const height = PANEL.top + lines.length * PANEL.line + PANEL.bottom;
    const x = (FIELD.width - PANEL.width) / 2;
    const y = (FIELD.height - height) / 2;
    context.fillStyle = PALETTE.uiPanel;
    context.fillRect(x, y, PANEL.width, height);
    context.strokeStyle = PALETTE.uiBorder;
    context.lineWidth = 2;
    context.strokeRect(x, y, PANEL.width, height);
    context.textBaseline = 'alphabetic';
    text(title, FIELD.width / 2, y + 60, 36, PALETTE.uiText, 'center');
    for (let index = 0; index < lines.length; index += 1) {
      const lineY = y + PANEL.top + index * PANEL.line;
      if (index === selectedIndex) {
        context.fillStyle = 'rgba(255, 215, 0, 0.2)';
        context.fillRect(x + 10, lineY - 20, PANEL.width - 20, PANEL.line);
        text('► ' + lines[index], FIELD.width / 2, lineY + 4, 20, PALETTE.uiGold, 'center');
      } else {
        text(lines[index], FIELD.width / 2, lineY + 4, 20, PALETTE.uiMuted, 'center');
      }
    }
    text(prompt, FIELD.width / 2, y + height - 30, 20, PALETTE.uiGold, 'center');
  }

  function drawShop(state) {
    const categories = ['rods', 'lines', 'lures'];
    const catNames = ['RODS', 'LINES', 'LURES'];
    const gear = GEAR[state.shopCategory];
    const owned = state.getOwnedGear(state.shopCategory);

    const lines = [
      `MONEY: $${state.money}`,
      `CATEGORY: ${catNames[categories.indexOf(state.shopCategory)]} (← → to switch)`,
      '',
      ...owned.map((item, i) => {
        const equipped = (state.shopCategory === 'rods' && state.selectedGear.rod === gear.indexOf(item)) ||
                        (state.shopCategory === 'lines' && state.selectedGear.line === gear.indexOf(item)) ||
                        (state.shopCategory === 'lures' && state.selectedGear.lure === gear.indexOf(item));
        return `${equipped ? '✓ ' : '  '}${item.name} - ${item.price > 0 ? '$' + item.price : 'FREE'} ${equipped ? '(EQUIPPED)' : ''}`;
      }),
      '',
      ...gear.filter(g => !state.isGearOwned(state.shopCategory, gear.indexOf(g))).map(item =>
        `  ${item.name} - $${item.price} ${state.money >= item.price ? '' : '(CAN\'T AFFORD)'}`
      ),
    ];

    drawPanel('TACKLE SHOP', lines, '↑/↓ NAVIGATE  •  ENTER: BUY/EQUIP  •  ESC: BACK', state.shopSelection);
  }

  function drawLog(state) {
    const log = state.catchLog;
    const start = state.logScroll;
    const end = Math.min(log.length, start + 8);

    const lines = log.length === 0
      ? ['No catches yet. Cast your line!']
      : log.slice(start, end).map(entry =>
          `${entry.day} ${entry.time} | ${entry.species} ${entry.size}cm ${entry.weight}kg | ${entry.spot} | $${entry.value}`
        );

    if (log.length > 8) {
      lines.push(`... ${log.length} total entries (↑/↓ to scroll)`);
    }

    drawPanel('CATCH LOG', lines, 'ESC: BACK  •  ↑/↓: SCROLL');
  }

  function drawTitleScreen(state) {
    const lines = [
      'A relaxing fishing simulation with depth',
      'Cast, wait, hook, fight, and land your catch',
      'Upgrade gear, unlock spots, discover rare fish',
      '',
      `Total Caught: ${state.totalCaught}  •  Level: ${state.level}  •  Money: $${state.money}`,
      '',
      'Press SPACE or CLICK to start',
    ];
    drawPanel('FISHING LIFE', lines, '');

    // Version
    text('v1.0.0', FIELD.width - 20, FIELD.height - 20, 12, PALETTE.uiMuted, 'right');
  }

  function drawPaused(state) {
    drawPanel('PAUSED', ['Game is paused'], 'PRESS ESC, M, OR SPACE TO RESUME');
  }

  /** Paint one frame: sky, water, shore, game objects, HUD, and screen-specific UI. */
  function draw(state) {
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.fillStyle = '#0d141b';
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);

    drawSky(state);
    drawWater(state);
    drawShore(state);

    // Spots indicators
    for (let i = 0; i < SPOTS.length; i++) {
      const spot = SPOTS[i];
      const unlocked = state.unlockedSpots.includes(i);
      const selected = i === state.selectedSpot;
      if (unlocked || selected) {
        context.fillStyle = selected ? PALETTE.uiGold : (unlocked ? PALETTE.uiGreen : PALETTE.uiMuted);
        context.globalAlpha = selected ? 1 : 0.5;
        context.beginPath();
        context.arc(spot.x, FIELD.waterY - 30, selected ? 12 : 8, 0, Math.PI * 2);
        context.fill();
        context.globalAlpha = 1;
        if (selected) {
          context.strokeStyle = PALETTE.uiGold;
          context.lineWidth = 2;
          context.stroke();
        }
      }
    }

    const rodTip = drawPlayer(state);
    drawRod(state);
    drawLine(state, rodTip);
    drawBobber(state);
    drawLure(state);
    drawFishOnHook(state, rodTip);

    drawHud(state);
    drawNotifications(state);
    drawCastUI(state);

    if (state.screen === SCREEN_FIGHT) drawFightUI(state);
    else if (state.screen === SCREEN_SHOP) drawShop(state);
    else if (state.screen === SCREEN_LOG) drawLog(state);
    else if (state.screen === SCREEN_TITLE) drawTitleScreen(state);
    else if (state.screen === SCREEN_PAUSED) drawPaused(state);
  }

  resize();
  window.addEventListener('resize', resize);
  return { draw };
}