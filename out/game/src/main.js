// Fishing Life - Main Entry Point
// Boot and the one loop: input is read every frame, the world advances in fixed 1/60 s steps
// (several in a slow frame, none in a fast one), and the renderer paints what is there.

import { FIELD, SPOTS, STEP } from './config.js';
import { createRandom } from './random.js';
import { createWorld } from './world.js';
import { createInput } from './input.js';
import { createRenderer, SCREEN_TITLE_RENDER, SCREEN_PLAY_RENDER, SCREEN_FIGHT_RENDER, SCREEN_SHOP_RENDER, SCREEN_LOG_RENDER, SCREEN_PAUSED_RENDER } from './render.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall (a hidden tab) is dropped, not replayed. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);

function runShot(name) {
  const scene = stageShot(name, world);
  let painted = 0;
  function paint() {
    renderer.draw(world.state, scene.screen, scene.best);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  let screen = SCREEN_TITLE_RENDER;
  let accumulator = 0;
  let last = performance.now();

  // Screen readers hear the screen changes and each event.
  function announce(message) {
    const status = document.getElementById('status');
    if (status) status.textContent = message;
  }

  function handleActions() {
    const actions = input.takeActions();
    const pointer = input.pointer();

    // Handle spot selection with number keys
    if (world.state.screen === 'play') {
      for (let i = 0; i < SPOTS.length; i++) {
        if (input.isHeld(`Digit${i + 1}`) || input.isHeld(`Numpad${i + 1}`)) {
          if (world.state.unlockedSpots.includes(i)) {
            world.state.selectedSpot = i;
            announce(`Moved to ${SPOTS[i].name}`);
          }
        }
      }

      // Shop and Log shortcuts
      if (input.isHeld('KeyB') || (pointer.down && pointer.x > FIELD.width - 100 && pointer.y < 100)) {
        // Could add shop button click
      }
    }

    return actions;
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;

    const actions = handleActions();

    if (world.state.screen === SCREEN_TITLE_RENDER || world.state.screen === SCREEN_PLAY_RENDER ||
        world.state.screen === SCREEN_FIGHT_RENDER || world.state.screen === SCREEN_SHOP_RENDER ||
        world.state.screen === SCREEN_LOG_RENDER || world.state.screen === SCREEN_PAUSED_RENDER) {
      while (accumulator >= STEP) {
        world.step(STEP, actions);
        accumulator -= STEP;
      }
    } else {
      accumulator = 0;
    }

    renderer.draw(world.state, world.state.screen, 0);
  }

  // Leaving the tab pauses a running game rather than letting time pass unseen.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && world.state.screen === SCREEN_PLAY_RENDER) {
      world.state.screen = SCREEN_PAUSED_RENDER;
      announce('Paused.');
    }
  });

  announce('Fishing Life. Press Space or click to start.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();