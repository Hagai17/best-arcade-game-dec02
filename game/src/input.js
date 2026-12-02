// Keyboard + pointer input. The moth follows either: arrow/WASD keys give a
// direction, the mouse (or a touch) gives a target point to steer toward.

export class Input {
  constructor(canvas) {
    this.keys = new Set();
    this.pointer = { x: null, y: null, down: false, active: false };
    this.pressed = new Set(); // edge-triggered keys, consumed once per frame
    this.canvas = canvas;

    window.addEventListener('keydown', (e) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) {
        e.preventDefault();
      }
      if (!e.repeat) this.pressed.add(e.key.length === 1 ? e.key.toLowerCase() : e.key);
      this.keys.add(e.key.length === 1 ? e.key.toLowerCase() : e.key);
    });
    window.addEventListener('keyup', (e) => {
      this.keys.delete(e.key.length === 1 ? e.key.toLowerCase() : e.key);
    });
    window.addEventListener('blur', () => {
      this.keys.clear();
      this.pointer.down = false;
    });

    const toLocal = (clientX, clientY) => {
      const rect = canvas.getBoundingClientRect();
      return {
        x: (clientX - rect.left) * (canvas.width / rect.width),
        y: (clientY - rect.top) * (canvas.height / rect.height),
      };
    };
    canvas.addEventListener('pointermove', (e) => {
      const p = toLocal(e.clientX, e.clientY);
      this.pointer.x = p.x;
      this.pointer.y = p.y;
      this.pointer.active = true;
    });
    canvas.addEventListener('pointerdown', (e) => {
      const p = toLocal(e.clientX, e.clientY);
      this.pointer.x = p.x;
      this.pointer.y = p.y;
      this.pointer.down = true;
      this.pointer.active = true;
      this.pressed.add('pointer');
    });
    window.addEventListener('pointerup', () => {
      this.pointer.down = false;
    });
    canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  }

  // -1/0/1 on each axis from the held movement keys.
  axis() {
    let x = 0;
    let y = 0;
    if (this.keys.has('ArrowLeft') || this.keys.has('a')) x -= 1;
    if (this.keys.has('ArrowRight') || this.keys.has('d')) x += 1;
    if (this.keys.has('ArrowUp') || this.keys.has('w')) y -= 1;
    if (this.keys.has('ArrowDown') || this.keys.has('s')) y += 1;
    return { x, y };
  }

  // True once for a key pressed since the last frame (dash, pause, restart).
  wasPressed(name) {
    return this.pressed.has(name);
  }

  dashRequested() {
    return this.wasPressed(' ') || this.wasPressed('Shift') || this.wasPressed('pointer');
  }

  endFrame() {
    this.pressed.clear();
  }
}
