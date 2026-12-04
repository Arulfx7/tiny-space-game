// STARFALL SURVEY — keyboard and mouse input.
// Arrow keys / WASD fly the ship, E (or Space) scans, click sets a waypoint
// on the star map, P pauses, R restarts, M mutes. Exposes one input object
// the survey step consumes each frame.
export function createInput() {
  return {
    keys: new Set(),
    thrust: false,
    turnLeft: false,
    turnRight: false,
    brake: false,
    scan: false,
    paused: false,
    muted: false,
    clickWorld: null,
    restartRequested: false,
    startRequested: false,
  };
}

const KEY_ACTIONS = {
  ArrowUp: 'thrust',
  KeyW: 'thrust',
  ArrowLeft: 'turnLeft',
  KeyA: 'turnLeft',
  ArrowRight: 'turnRight',
  KeyD: 'turnRight',
  ArrowDown: 'brake',
  KeyS: 'brake',
  KeyE: 'scan',
  Space: 'scan',
};

/** Attach keyboard + mouse listeners; returns a detach function. */
export function attachInput(input, canvas, toWorld) {
  function onKeyDown(event) {
    if (event.repeat) return;
    input.keys.add(event.code);
    const action = KEY_ACTIONS[event.code];
    if (action) {
      input[action] = true;
      event.preventDefault();
    }
    if (event.code === 'KeyP') input.paused = !input.paused;
    if (event.code === 'KeyM') input.muted = !input.muted;
    if (event.code === 'KeyR') input.restartRequested = true;
    if (event.code === 'Enter') input.startRequested = true;
  }
  function onKeyUp(event) {
    input.keys.delete(event.code);
    const action = KEY_ACTIONS[event.code];
    if (action) input[action] = false;
  }
  function onClick(event) {
    const rect = canvas.getBoundingClientRect();
    const x = ((event.clientX - rect.left) / rect.width) * canvas.width;
    const y = ((event.clientY - rect.top) / rect.height) * canvas.height;
    input.clickWorld = toWorld(x, y);
  }
  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('click', onClick);
  return function detachInput() {
    window.removeEventListener('keydown', onKeyDown);
    window.removeEventListener('keyup', onKeyUp);
    canvas.removeEventListener('click', onClick);
  };
}
