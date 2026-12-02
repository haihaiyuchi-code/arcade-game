// NEON VOID — keyboard and mouse input. Held keys give a steering vector; one-shot
// presses (confirm, pause, restart, mute) are queued and taken once by the loop, so a
// press between two frames is never lost and never counted twice. The mouse steers the
// ship toward the pointer while it moves, and holding the button fires.

export function createInput(canvas) {
  const down = new Set();
  const pressed = new Set();
  const mouse = { x: 0, y: 0, active: false, down: false, moved: false };

  window.addEventListener('keydown', (event) => {
    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(event.code)) {
      event.preventDefault();
    }
    if (!event.repeat) pressed.add(event.code);
    down.add(event.code);
  });
  window.addEventListener('keyup', (event) => {
    down.delete(event.code);
  });
  window.addEventListener('blur', () => {
    down.clear();
    mouse.down = false;
  });
  canvas.addEventListener('pointermove', (event) => {
    const rect = canvas.getBoundingClientRect();
    mouse.x = ((event.clientX - rect.left) / rect.width) * 1280;
    mouse.y = ((event.clientY - rect.top) / rect.height) * 720;
    mouse.active = true;
    mouse.moved = true;
  });
  canvas.addEventListener('pointerdown', (event) => {
    const rect = canvas.getBoundingClientRect();
    mouse.x = ((event.clientX - rect.left) / rect.width) * 1280;
    mouse.y = ((event.clientY - rect.top) / rect.height) * 720;
    mouse.active = true;
    mouse.down = true;
    pressed.add('MouseClick');
  });
  window.addEventListener('pointerup', () => {
    mouse.down = false;
  });

  return {
    isDown(code) {
      return down.has(code);
    },
    /** True once for each physical press since the last frame. */
    wasPressed(code) {
      return pressed.has(code);
    },
    mouse,
    /** -1..1 steering from the held movement keys. */
    axes() {
      let x = 0;
      let y = 0;
      if (down.has('KeyA') || down.has('ArrowLeft')) x -= 1;
      if (down.has('KeyD') || down.has('ArrowRight')) x += 1;
      if (down.has('KeyW') || down.has('ArrowUp')) y -= 1;
      if (down.has('KeyS') || down.has('ArrowDown')) y += 1;
      return { x, y };
    },
    firing() {
      return down.has('Space') || down.has('KeyZ') || down.has('KeyJ') || mouse.down;
    },
    endFrame() {
      pressed.clear();
      mouse.moved = false;
    },
  };
}
