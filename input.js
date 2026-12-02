// Keyboard and mouse input, reduced to one small state the world reads each step:
// a steering direction (-1, 0, 1 on each axis), a pointer target, and edge-triggered
// actions (start, pause, mute, restart).
export const ACTION_START = 'start';
export const ACTION_PAUSE = 'pause';
export const ACTION_MUTE = 'mute';

export function makeInput(canvas) {
  const keys = new Set();
  const actions = [];
  const pointer = { x: null, y: null, active: false };

  function toLocal(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * 960,
      y: ((event.clientY - rect.top) / rect.height) * 540,
    };
  }

  function onKeyDown(event) {
    if (event.repeat) return;
    keys.add(event.code);
    if (event.code === 'Space' || event.code === 'Enter') {
      actions.push(ACTION_START);
      event.preventDefault();
    } else if (event.code === 'KeyP' || event.code === 'Escape') {
      actions.push(ACTION_PAUSE);
    } else if (event.code === 'KeyM') {
      actions.push(ACTION_MUTE);
    }
  }

  function onKeyUp(event) {
    keys.delete(event.code);
  }

  function onPointerMove(event) {
    const point = toLocal(event);
    pointer.x = point.x;
    pointer.y = point.y;
    pointer.active = true;
  }

  function onPointerDown(event) {
    const point = toLocal(event);
    pointer.x = point.x;
    pointer.y = point.y;
    pointer.active = true;
    actions.push(ACTION_START);
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('pointermove', onPointerMove);
  canvas.addEventListener('pointerdown', onPointerDown);

  return {
    /** -1, 0 or 1 on each axis from the arrow keys / WASD. */
    steer() {
      const left = keys.has('ArrowLeft') || keys.has('KeyA');
      const right = keys.has('ArrowRight') || keys.has('KeyD');
      const up = keys.has('ArrowUp') || keys.has('KeyW');
      const down = keys.has('ArrowDown') || keys.has('KeyS');
      return {
        x: (right ? 1 : 0) - (left ? 1 : 0),
        y: (down ? 1 : 0) - (up ? 1 : 0),
      };
    },
    pointerTarget() {
      return pointer.active ? { x: pointer.x, y: pointer.y } : null;
    },
    /** Actions pressed since the last call, in order. */
    takeActions() {
      return actions.splice(0, actions.length);
    },
  };
}
