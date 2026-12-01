// Ember Isles — keyboard and mouse. The game reads this, never the DOM
// events directly, so a scripted shot can drive the same inputs.
export function createInput(canvas) {
  const input = {
    keys: new Set(),
    mouse: { x: 0, y: 0, down: false, clicked: false },
    clickQueue: [], // {x, y} in canvas pixels, consumed once
    consumeClick() {
      return input.clickQueue.shift() ?? null;
    },
  };
  const keyName = (e) => e.key.toLowerCase();
  window.addEventListener('keydown', (e) => {
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(keyName(e))) e.preventDefault();
    input.keys.add(keyName(e));
  });
  window.addEventListener('keyup', (e) => input.keys.delete(keyName(e)));
  window.addEventListener('blur', () => input.keys.clear());
  const toCanvas = (e) => {
    const r = canvas.getBoundingClientRect();
    return { x: (e.clientX - r.left) * (canvas.width / r.width), y: (e.clientY - r.top) * (canvas.height / r.height) };
  };
  canvas.addEventListener('mousemove', (e) => {
    const p = toCanvas(e);
    input.mouse.x = p.x; input.mouse.y = p.y;
  });
  canvas.addEventListener('mousedown', (e) => {
    const p = toCanvas(e);
    input.mouse.x = p.x; input.mouse.y = p.y; input.mouse.down = true;
  });
  window.addEventListener('mouseup', () => { input.mouse.down = false; });
  canvas.addEventListener('click', (e) => {
    const p = toCanvas(e);
    input.clickQueue.push(p);
  });
  return input;
}

/** The movement vector from WASD / arrow keys, normalised. */
export function moveVector(input) {
  let x = 0, y = 0;
  if (input.keys.has('a') || input.keys.has('arrowleft')) x -= 1;
  if (input.keys.has('d') || input.keys.has('arrowright')) x += 1;
  if (input.keys.has('w') || input.keys.has('arrowup')) y -= 1;
  if (input.keys.has('s') || input.keys.has('arrowdown')) y += 1;
  const len = Math.hypot(x, y);
  return len > 0 ? { x: x / len, y: y / len } : { x: 0, y: 0 };
}
