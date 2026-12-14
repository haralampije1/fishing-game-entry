// Fishing Life - Screenshot Scenes
// The screenshot scenes behind ?shot=start|play|end&seed=N.
// Each one plays the real rules forward from a fresh world for a fixed number of steps,
// steered by a simple autopilot so the frame is what a short game really looks like.

import { FIELD, PLAYER, ROD, STEP } from './config.js';
import { SCREEN_TITLE, SCREEN_PLAY, SCREEN_FIGHT } from './world.js';

const START_SECONDS = 3;
const PLAY_SECONDS = 30;
const END_SECONDS = 45;

export function stageShot(name, world) {
  world.reset();

  // Access internal state through world.state
  const state = world.state;

  if (name === 'start') {
    // Title screen - just show the peaceful lake
    for (let i = 0; i < START_SECONDS / STEP; i++) {
      world.step(STEP, 0);
    }
    return { screen: SCREEN_TITLE, best: 0 };
  }

  if (name === 'play') {
    // Active gameplay - cast and wait
    let castDone = false;
    let charge = 0;
    for (let i = 0; i < PLAY_SECONDS / STEP; i++) {
      let actions = 0;
      if (!castDone && state.castState === 0) {
        // Start cast
        charge = 0.7;
        actions |= 1; // ACTION_CAST
      } else if (!castDone && state.castState === 1) {
        // Charging
        charge = Math.min(1, charge + STEP * 0.8);
        if (charge >= 0.7) {
          actions |= 1; // Release cast
          castDone = true;
        }
      } else if (castDone && state.castState === 3) {
        // Waiting for bite
        if (i > 120 / STEP && Math.random() < 0.01) {
          actions |= 2; // ACTION_REEL
        }
      }
      world.step(STEP, actions);
    }
    return { screen: SCREEN_PLAY, best: state.money };
  }

  if (name === 'end') {
    // Fight scene - show a fish being caught
    let castDone = false;
    let charge = 0;
    let biteTriggered = false;
    for (let i = 0; i < END_SECONDS / STEP; i++) {
      let actions = 0;
      if (!castDone && state.castState === 0) {
        charge = 0.8;
        actions |= 1; // ACTION_CAST
      } else if (!castDone && state.castState === 1) {
        charge = Math.min(1, charge + STEP * 0.8);
        if (charge >= 0.8) {
          actions |= 1; // Release
          castDone = true;
        }
      } else if (castDone && state.castState === 3 && !biteTriggered) {
        // Force a bite for the screenshot
        if (i > 60 / STEP) {
          biteTriggered = true;
          // The world will handle the bite internally
        }
      } else if (state.screen === SCREEN_FIGHT) {
        // Fighting - reel in
        actions |= 2; // ACTION_REEL
      }
      world.step(STEP, actions);
    }
    return { screen: state.fishOnHook ? SCREEN_FIGHT : SCREEN_PLAY, best: state.money };
  }

  // Default to title
  for (let i = 0; i < START_SECONDS / STEP; i++) {
    world.step(STEP, 0);
  }
  return { screen: SCREEN_TITLE, best: 0 };
}