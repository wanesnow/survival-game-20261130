export class SurvivalInput {
  constructor(canvas) {
    this.keys = new Set();
    this.pressed = new Set();
    this.mouse = { x: 0, y: 0, active: false, down: false };
    this.actions = [];
    this.canvas = canvas;
    window.addEventListener('keydown', event => {
      if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Tab'].includes(event.code)) event.preventDefault();
      if (!this.keys.has(event.code)) this.pressed.add(event.code);
      this.keys.add(event.code);
    });
    window.addEventListener('keyup', event => this.keys.delete(event.code));
    window.addEventListener('blur', () => { this.keys.clear(); this.mouse.down = false; });
    canvas.addEventListener('pointermove', event => {
      const bounds = canvas.getBoundingClientRect();
      this.mouse.x = (event.clientX - bounds.left) * canvas.width / bounds.width;
      this.mouse.y = (event.clientY - bounds.top) * canvas.height / bounds.height;
      this.mouse.active = true;
    });
    canvas.addEventListener('pointerdown', event => { if (event.button === 0) this.mouse.down = true; });
    window.addEventListener('pointerup', () => this.mouse.down = false);
    canvas.addEventListener('contextmenu', event => event.preventDefault());
  }
  consume(code) { const present = this.pressed.has(code); this.pressed.delete(code); return present; }
  movement() {
    let horizontal = Number(this.keys.has('KeyD') || this.keys.has('ArrowRight')) - Number(this.keys.has('KeyA') || this.keys.has('ArrowLeft'));
    let vertical = Number(this.keys.has('KeyS') || this.keys.has('ArrowDown')) - Number(this.keys.has('KeyW') || this.keys.has('ArrowUp'));
    const length = Math.hypot(horizontal, vertical);
    if (length > 0) { horizontal /= length; vertical /= length; }
    return { x: horizontal, y: vertical, sprint: this.keys.has('ShiftLeft') || this.keys.has('ShiftRight') };
  }
  clearEdges() { this.pressed.clear(); }
}
