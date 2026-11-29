import { STEP } from './config.js';

export function autopilot(world, frame) {
  return world.state.fighters.map((f, i) => {
    const opponent = world.state.fighters[1 - i];
    const distance = Math.abs(f.x - opponent.x);
    const toward = Math.sign(opponent.x - f.x);
    const beat = (frame + i * 47) % 211;
    const retreat = beat > 144 && beat < 177;
    const nearEruption = world.state.vents.some(v => v.phase !== 'idle' && Math.abs(v.x - f.x) < 65);
    const kickRange = i ? 133 : 120;
    return {
      move: retreat ? -toward : distance > (i ? 90 : 83) ? toward : 0,
      jump: (nearEruption && frame % 11 === 0) || (retreat && frame % 79 === i * 13),
      block: (beat > 95 && beat < 127) || (opponent.attack?.kind === 'kick' && beat < 24),
      punch: distance < 99 && (frame + i * 7) % (i ? 37 : 29) === 0,
      kick: distance < kickRange + 10 && (frame + i * 11) % (i ? 36 : 49) === 0,
      special: f.meter >= 50 && distance > 137 && (frame + i * 17) % 31 === 0
    };
  });
}

function stagePlay(world) {
  let frame = 0;
  for (; frame < 1090; frame++) world.step(STEP, autopilot(world, frame));
  // Select a contact frame near the twenty-second mark. A new round can start inside this window.
  for (; frame < 2140; frame++) {
    world.step(STEP, autopilot(world, frame));
    const s = world.state;
    if (s.phase !== 'fight' || !s.fighters.every(f => f.hp > 0 && f.hp < 100)) continue;
    if (s.impacts.some(p => !p.blocked && p.kind === 'kick' && p.life > 0.19)) return;
  }
}

function stageClash(world) {
  let cast = false;
  let ready = false;
  for (let frame = 0; frame < 3600; frame++) {
    const s = world.state;
    const [a, b] = s.fighters;
    const distance = Math.abs(a.x - b.x);
    let inputs = [{}, {}];
    if (s.phase === 'fight') {
      if (!ready) {
        // A mirrored sparring drill earns both Overdrives through actual light-strike trades.
        const jab = distance < 94 && frame % 27 === 0 && !a.stun && !b.stun;
        inputs = [a, b].map(f => ({ move: distance > 78 ? f.face : 0, punch: jab }));
        ready = a.meter === 100 && b.meter === 100;
      } else if (!cast) {
        const marks = [386, 894];
        const set = [a, b].every((f, i) => Math.abs(marks[i] - f.x) <= 4 && !f.stun && !f.attack);
        const warning = s.vents.some(v => v.phase === 'warning' && v.timer >= 0.47 && v.timer <= 0.55);
        cast = set && warning;
        inputs = [a, b].map((f, i) => ({
          move: Math.abs(marks[i] - f.x) > 4 ? Math.sign(marks[i] - f.x) : 0,
          special: cast
        }));
      }
    }
    world.step(STEP, inputs);
    const [ember, frost] = s.projectiles;
    if (ember && frost && frost.x - ember.x < 83) return;
  }
}

// Staging drives the game to a pose without playing it: start shows the
// title after 222 idle frames, play fights a seeded autopilot bout to a
// fresh kick impact, clash drills both fighters to full meter and fires
// both specials at once, end runs a bout to its finish. The seeded random
// makes every staged frame the same on every machine.
export function stageShot(name, world) {
  if (name === 'start') {
    world.reset();
    for (let i = 0; i < 222; i++) world.step(STEP);
    return;
  }
  world.start();
  if (name === 'play') return stagePlay(world);
  if (name === 'clash') return stageClash(world);

  for (let frame = 0; frame < 18000 && world.state.phase !== 'match'; frame++) {
    // Backstop for an unusually defensive seed. The finishing blow still has to connect.
    if (frame > 9600 && frame % 600 === 0 && world.state.phase === 'fight') {
      world.state.fighters[1].hp = 1;
    }
    world.step(STEP, autopilot(world, frame));
  }
  for (let frame = 0; frame < 45; frame++) world.step(STEP);
}
