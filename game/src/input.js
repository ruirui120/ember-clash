const bindings = [
  ['KeyA', 'KeyD', 'KeyW', 'KeyS', 'KeyF', 'KeyG', 'KeyH'],
  ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'KeyK', 'KeyL', 'Semicolon']
];
const commands = { Enter: 'confirm', Space: 'confirm', KeyP: 'pause', Escape: 'pause', KeyM: 'mute' };
const gameKeys = new Set([...bindings.flat(), ...Object.keys(commands)]);

// Keys are split two ways: `held` is level (movement, block) and `pressed`
// is fresh presses, cleared at the end of each read. The world compares
// each read against the previous frame to edge-trigger attacks and jumps.
export function createInput() {
  const held = new Set();
  const pressed = new Set();
  const commandsPressed = [];
  function keyDown(code, repeat) {
    if (!gameKeys.has(code)) return false;
    if (!repeat && !held.has(code)) {
      pressed.add(code);
      if (commands[code]) commandsPressed.push(commands[code]);
    }
    held.add(code);
    return true;
  }
  function keyUp(code) {
    held.delete(code);
    return gameKeys.has(code);
  }
  function read() {
    const active = code => held.has(code) || pressed.has(code);
    const inputs = bindings.map(([left, right, jump, block, punch, kick, special]) => ({
      move: Number(active(right)) - Number(active(left)),
      jump: active(jump), block: active(block), punch: active(punch), kick: active(kick), special: active(special)
    }));
    pressed.clear();
    return inputs;
  }
  function clear() { held.clear(); pressed.clear(); commandsPressed.length = 0; }
  return { read, keyDown, keyUp, clear, confirm: () => commandsPressed.push('confirm'), actions: () => commandsPressed.splice(0) };
}
