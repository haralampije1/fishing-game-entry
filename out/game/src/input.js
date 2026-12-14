// Keyboard, pointer and touch input for the fishing game.
// Handles casting, reeling, menu navigation, and UI interactions.

export const ACTION_CAST = 1;
export const ACTION_REEL = 2;
export const ACTION_MENU = 4;
export const ACTION_SELECT = 8;
export const ACTION_BACK = 16;
export const ACTION_UP = 32;
export const ACTION_DOWN = 64;
export const ACTION_LEFT = 128;
export const ACTION_RIGHT = 256;

const CAST_KEYS = new Set(['Space', 'KeyC']);
const REEL_KEYS = new Set(['KeyR', 'ShiftLeft', 'ShiftRight']);
const MENU_KEYS = new Set(['Escape', 'KeyM', 'Tab']);
const SELECT_KEYS = new Set(['Enter', 'Space']);
const BACK_KEYS = new Set(['Escape', 'Backspace']);
const UP_KEYS = new Set(['ArrowUp', 'KeyW']);
const DOWN_KEYS = new Set(['ArrowDown', 'KeyS']);
const LEFT_KEYS = new Set(['ArrowLeft', 'KeyA']);
const RIGHT_KEYS = new Set(['ArrowRight', 'KeyD']);

export function createInput(canvas) {
  let actions = 0;
  let held = new Set();
  let pointer = { x: 0, y: 0, down: false, downTime: 0 };
  let lastTap = 0;

  function getCanvasPos(event) {
    const rect = canvas.getBoundingClientRect();
    const clientX = event.touches ? event.touches[0].clientX : event.clientX;
    const clientY = event.touches ? event.touches[0].clientY : event.clientY;
    return {
      x: (clientX - rect.left) / rect.width * canvas.width,
      y: (clientY - rect.top) / rect.height * canvas.height,
    };
  }

  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    held.add(event.code);
    if (CAST_KEYS.has(event.code)) actions |= ACTION_CAST;
    else if (REEL_KEYS.has(event.code)) actions |= ACTION_REEL;
    else if (MENU_KEYS.has(event.code)) actions |= ACTION_MENU;
    else if (SELECT_KEYS.has(event.code)) actions |= ACTION_SELECT;
    else if (BACK_KEYS.has(event.code)) actions |= ACTION_BACK;
    else if (UP_KEYS.has(event.code)) actions |= ACTION_UP;
    else if (DOWN_KEYS.has(event.code)) actions |= ACTION_DOWN;
    else if (LEFT_KEYS.has(event.code)) actions |= ACTION_LEFT;
    else if (RIGHT_KEYS.has(event.code)) actions |= ACTION_RIGHT;
    else return;
    event.preventDefault();
  });

  window.addEventListener('keyup', (event) => {
    held.delete(event.code);
  });

  window.addEventListener('blur', () => {
    held.clear();
  });

  canvas.addEventListener('pointerdown', (event) => {
    const pos = getCanvasPos(event);
    pointer.x = pos.x;
    pointer.y = pos.y;
    pointer.down = true;
    pointer.downTime = performance.now();
    actions |= ACTION_SELECT;
    event.preventDefault();
  });

  canvas.addEventListener('pointermove', (event) => {
    const pos = getCanvasPos(event);
    pointer.x = pos.x;
    pointer.y = pos.y;
  });

  canvas.addEventListener('pointerup', (event) => {
    const now = performance.now();
    const wasLongPress = now - pointer.downTime > 300;
    pointer.down = false;
    if (!wasLongPress && now - lastTap < 300) {
      // Double tap
      actions |= ACTION_CAST;
    }
    lastTap = now;
  });

  canvas.addEventListener('touchstart', (event) => {
    const pos = getCanvasPos(event);
    pointer.x = pos.x;
    pointer.y = pos.y;
    pointer.down = true;
    pointer.downTime = performance.now();
    actions |= ACTION_SELECT;
    event.preventDefault();
  }, { passive: false });

  canvas.addEventListener('touchmove', (event) => {
    const pos = getCanvasPos(event);
    pointer.x = pos.x;
    pointer.y = pos.y;
    event.preventDefault();
  }, { passive: false });

  canvas.addEventListener('touchend', (event) => {
    const now = performance.now();
    const wasLongPress = now - pointer.downTime > 300;
    pointer.down = false;
    if (!wasLongPress && now - lastTap < 300) {
      actions |= ACTION_CAST;
    }
    lastTap = now;
    event.preventDefault();
  }, { passive: false });

  return {
    /** Current pointer position in canvas coordinates (CSS pixels). */
    pointer() {
      return { x: pointer.x, y: pointer.y, down: pointer.down };
    },
    /** Whether a key is currently held. */
    isHeld(code) {
      return held.has(code);
    },
    /** The one-shot presses since the last call, as ACTION_* flags. */
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
  };
}