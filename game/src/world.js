import { FIELD, FLASH_DURATION, MOVES, ROSTER, STEP } from './config.js';
import { createRandom } from './random.js';

const clamp = (value, low, high) => Math.min(high, Math.max(low, value));
const boundedX = x => clamp(x, FIELD.minX, FIELD.maxX);
const ground = FIELD.groundY;

function makeFighter(id) {
  return {
    id, name: ROSTER[id].name, x: id ? 930 : 350, y: ground, face: id ? -1 : 1,
    vx: 0, vy: 0, hp: 100, trail: 100, meter: 0, pose: 'idle', walk: 0,
    attack: null, buffer: null, last: {}, stun: 0, block: false, fall: 0
  };
}

export function createWorld(seed = 1) {
  const random = typeof seed === 'function' ? seed : createRandom(seed);
  const state = {};

  function prepareRound() {
    Object.assign(state, {
      phase: 'intro', phaseTime: 0, time: 60, fighters: [makeFighter(0), makeFighter(1)],
      roundWinner: -1, finishReason: '', projectiles: [], particles: [], numbers: [],
      impacts: [], flash: 0, shake: 0, hitstop: 0,
      vents: [380, 900].map(x => ({ x, phase: 'idle', timer: 0, hit: [] })),
      nextVent: random() < 0.5 ? 0 : 1, ventWait: 6.45 + random() * 0.8
    });
  }

  function reset() {
    Object.assign(state, { round: 1, wins: [0, 0], winner: -1, koCount: 0, elapsed: 0, events: [] });
    prepareRound();
    state.phase = 'title';
  }

  function start() {
    reset();
    state.phase = 'intro';
  }

  function advance() {
    if (state.phase !== 'roundEnd') return;
    if (Math.max(...state.wins) === 2) {
      state.winner = state.roundWinner;
      state.phase = 'match';
      state.phaseTime = 0;
      return;
    }
    if (state.roundWinner !== -1) state.round++;
    prepareRound();
  }

  function addMeter(fighter, amount) {
    fighter.meter = clamp(fighter.meter + amount, 0, 100);
  }

  function damage(target, source, amount, chip, stun, push, kind, direction) {
    if (target.hp === 0) return;
    const blocked = target.block && target.y === ground;
    const dealt = blocked ? chip : amount;
    target.hp = Math.max(0, target.hp - dealt);
    target.stun = blocked ? (kind === 'punch' ? 8 : 12) : stun;
    target.vx = direction * push * (blocked ? 0.38 : 1);
    target.pose = blocked ? 'block' : 'hit';
    if (!blocked) target.attack = null;
    addMeter(target, blocked ? 2 : 4);
    if (source) addMeter(source, blocked ? 2 : 6);

    const x = target.x - direction * 25;
    const y = target.y - (kind === 'vent' ? 28 : kind === 'kick' ? 104 : 128);
    const color = blocked ? '#bbf3ff' : kind === 'vent' ? '#ff9a48' : '#ffe2a3';
    state.impacts.push({ x, y, kind, blocked, angle: random() * Math.PI, life: 0.22, color });
    for (let i = 0; i < (blocked ? 10 : 22); i++) {
      const angle = random() * Math.PI * 2;
      const speed = 90 + random() * 350;
      state.particles.push({ x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed,
        life: 0.24 + random() * 0.31, color, size: 1.5 + random() * 3 });
    }
    state.numbers.push({ x: target.x + direction * 30, y: target.y - 223,
      text: (blocked ? 'GUARD −' : '−') + dealt, life: 0.72, blocked });
    state.hitstop = Math.max(state.hitstop, kind === 'punch' ? 2 : 4);
    state.shake = Math.max(state.shake, kind === 'punch' ? 2.8 : 7.5);
    state.events.push(blocked ? 'block' : kind);
  }

  function finishRound() {
    const [a, b] = state.fighters;
    state.roundWinner = a.hp === b.hp ? -1 : Number(b.hp > a.hp);
    state.finishReason = Math.min(a.hp, b.hp) === 0 ? 'ko' : 'time';
    if (state.roundWinner !== -1) state.wins[state.roundWinner]++;
    state.phase = 'ko';
    state.phaseTime = 0;
    state.projectiles = [];
    if (state.finishReason === 'ko') {
      state.koCount++;
      state.shake = 16;
      state.events.push('ko');
    } else {
      state.events.push('bell');
    }
  }

  function animate(dt) {
    state.elapsed += dt;
    state.shake = Math.max(0, state.shake * 0.84 - 0.035);
    for (const p of state.particles) {
      p.life -= dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 410 * dt;
    }
    state.particles = state.particles.filter(p => p.life > 0);
    for (const n of state.numbers) { n.life -= dt; n.y -= 33 * dt; }
    state.numbers = state.numbers.filter(n => n.life > 0);
    for (const effect of state.impacts) effect.life -= dt;
    state.impacts = state.impacts.filter(effect => effect.life > 0);
    for (const f of state.fighters) f.trail = Math.max(f.hp, f.trail - 21 * dt);
  }

  // Input, per frame: an attack edge-fires — the request is the first of
  // special, kick, punch that is newly pressed this frame — and is held in a
  // 5-frame buffer, so a press just before recovery still lands. A special
  // needs 50 meter and grounded feet; a jump is edge-fired the same way.
  function readInput(f, input) {
    const request = ['special', 'kick', 'punch'].find(kind => input[kind] && !f.last[kind]);
    if (request && (request !== 'special' || (f.meter >= 50 && f.y === ground))) {
      f.buffer = { kind: request, frames: 5 };
    }
    const jump = input.jump && !f.last.jump;
    f.last = { ...input };
    return jump;
  }

  // Walking runs at the fighter's own speed (KAI 265, REN 245) and stops at the
  // arena walls; a jump leaves at 742 px/s and falls back at 1850 px/s squared.
  // Stun and attack both lock movement out, and a block only holds on the ground.
  function moveFighter(f, input, jump, dt) {
    const fighter = ROSTER[f.id];
    f.x = boundedX(f.x + f.vx * dt);
    f.vx *= 0.81;
    if (f.y < ground || f.vy < 0) {
      f.vy += 1850 * dt;
      f.y = Math.min(ground, f.y + f.vy * dt);
      if (f.y === ground) f.vy = 0;
    }

    if (f.stun > 0) {
      f.stun--;
      f.block = f.pose === 'block';
    } else if (f.attack) {
      f.block = false;
    } else {
      f.block = !!input.block && f.y === ground;
      const move = clamp(input.move || 0, -1, 1);
      if (!f.block) {
        f.x = boundedX(f.x + move * fighter.speed * dt);
        f.walk += Math.abs(move) * dt * 12;
        if (jump && f.y === ground) {
          f.vy = -742;
          f.y -= 1;
          state.events.push('jump');
        }
      }
      f.pose = f.block ? 'block' : f.y < ground ? 'jump' : move ? 'walk' : 'idle';
      if (!f.block && f.buffer) {
        const kind = f.buffer.kind;
        if (kind !== 'special' || (f.y === ground && f.meter >= 50)) {
          f.attack = { kind, frame: 0, hit: false, over: kind === 'special' && f.meter === 100 };
          if (kind === 'special') f.meter -= 50;
          f.pose = kind;
        }
        f.buffer = null;
      }
    }
    if (f.buffer && --f.buffer.frames <= 0) f.buffer = null;
  }

  function separateFighters() {
    const [a, b] = state.fighters;
    if (Math.abs(a.y - b.y) < 108) {
      const left = a.x < b.x || (a.x === b.x && a.face === 1) ? a : b;
      const right = left === a ? b : a;
      if (right.x - left.x < 62) {
        left.x = clamp((left.x + right.x - 62) / 2, FIELD.minX, FIELD.maxX - 62);
        right.x = left.x + 62;
      }
    }
    if (a.x !== b.x) {
      a.face = a.x < b.x ? 1 : -1;
      b.face = -a.face;
    }
  }

  // A hit connects once per swing per target, inside the attack's active window:
  // the target must be in front, within range, and near the same height. A special
  // instead spawns a projectile at 520 px/s — 720 and 18 damage as an OVERDRIVE.
  function attackFrame(f, other, contacts) {
    const attack = f.attack;
    if (!attack) return;
    const { kind } = attack;
    const move = MOVES[kind];
    const active = ++attack.frame - move.startup;
    if (active > 0 && active <= move.active && !attack.hit) {
      if (kind === 'special') {
        attack.hit = true;
        state.projectiles.push({ x: f.x + f.face * 68, y: f.y - 126, dir: f.face, owner: f.id,
          speed: attack.over ? 720 : 520, damage: attack.over ? 18 : 12, over: attack.over, life: 3 });
        state.events.push('special');
        if (attack.over) state.flash = FLASH_DURATION;
      } else {
        const longKick = kind === 'kick' && f.id === 1;
        const distance = (other.x - f.x) * f.face;
        if (distance > 0 && distance <= move.range + 26 + (longKick ? 15 : 0) && Math.abs(other.y - f.y) < 104) {
          attack.hit = true;
          contacts.push([other, f, move.damage + (longKick ? 2 : 0), move.chip, move.stun, move.push, kind, f.face]);
        }
      }
    }
    const recovery = move.recovery + (f.id === 1 && kind === 'punch' ? 2 : 0);
    if (attack.frame >= move.startup + move.active + recovery) f.attack = null;
  }

  function moveProjectiles(dt) {
    for (const p of state.projectiles) {
      p.x += p.dir * p.speed * dt;
      p.life -= dt;
      const target = state.fighters[1 - p.owner];
      if (Math.abs(p.x - target.x) < (p.over ? 50 : 40) && Math.abs(p.y - (target.y - 106)) < 69) {
        damage(target, state.fighters[p.owner], p.damage, 3, 18, 226, 'special', p.dir);
        p.life = 0;
      }
    }
    state.projectiles = state.projectiles.filter(p => p.life > 0 && p.x > -80 && p.x < FIELD.width + 80);
  }

  // The vents trade blows on a clock: about every 7 s one vent fires, alternating
  // left and right, with a 0.7 s telegraph before a 1 s jet. A caught fighter
  // takes 8, a blocking one 2, and each fighter is hit once per jet; a fighter
  // high in the air is out of the jet's reach.
  function updateVents(dt) {
    state.ventWait -= dt;
    if (state.ventWait <= 0) {
      const next = state.vents[state.nextVent];
      Object.assign(next, { phase: 'warning', timer: 0.7, hit: [] });
      state.nextVent = 1 - state.nextVent;
      state.ventWait += 6.75 + random() * 0.65;
      state.events.push('rumble');
    }
    for (const v of state.vents) {
      if (v.phase === 'idle') continue;
      v.timer -= dt;
      if (v.timer <= 0) {
        if (v.phase === 'warning') {
          v.phase = 'fire';
          v.timer = 1;
          state.shake = Math.max(state.shake, 3);
          state.events.push('vent');
        } else {
          v.phase = 'idle';
          continue;
        }
      }
      if (v.phase === 'fire') {
        for (const f of state.fighters) {
          if (!v.hit.includes(f.id) && Math.abs(f.x - v.x) < 49 && f.y > ground - 68) {
            v.hit.push(f.id);
            damage(f, null, 8, 2, 16, 190, 'vent', f.x < v.x ? -1 : 1);
          }
        }
      }
    }
  }

  // The phase machine: title waits for a start, intro counts 1.65 s, fight runs
  // the 60 s round clock, a KO freezes the loser for 1.2 s, round-end waits 2.3 s,
  // match-end waits for rematch. A KO drops the clock to quarter speed, and a hit
  // freezes both fighters for 2 frames (punch) or 4 (anything else).
  function step(dt = STEP, inputs = []) {
    state.events = [];
    const slow = state.phase === 'ko' && state.finishReason === 'ko';
    const motion = slow ? dt * 0.25 : dt;
    animate(motion);
    state.flash = Math.max(0, state.flash - dt);
    if (state.phase === 'title' || state.phase === 'match') return state.events;

    const jumps = state.phase === 'fight' ? state.fighters.map((f, i) => readInput(f, inputs[i] || {})) : [];
    if (state.hitstop > 0) { state.hitstop--; return state.events; }
    state.phaseTime += dt;
    if (state.phase === 'ko') {
      for (const f of state.fighters) {
        if (f.hp > 0) continue;
        f.fall = Math.min(1, f.fall + motion * 4);
        f.x = boundedX(f.x + f.vx * motion);
        f.vx *= 0.96;
        f.y = Math.min(ground, f.y + Math.max(140, f.vy += 1200 * motion) * motion);
      }
      if (state.phaseTime >= 1.2) {
        for (const f of state.fighters) {
          if (f.hp === 0) { f.fall = 1; f.y = ground; }
          if (f.id === state.roundWinner) f.pose = 'win';
        }
        state.phase = 'roundEnd';
        state.phaseTime = 0;
      }
      return state.events;
    }
    if (state.phase === 'roundEnd') {
      if (state.phaseTime >= 2.3) advance();
      return state.events;
    }
    if (state.phase === 'intro') {
      if (state.phaseTime >= 1.65) {
        state.phase = 'fight';
        state.phaseTime = 0;
        state.events.push('bell');
      }
      return state.events;
    }

    state.time = Math.max(0, state.time - dt);
    const [a, b] = state.fighters;
    for (const f of state.fighters) moveFighter(f, inputs[f.id] || {}, jumps[f.id], dt);
    separateFighters();
    // Collect contacts before applying stun, so two active strikes can trade on the same tick.
    const contacts = [];
    attackFrame(a, b, contacts);
    attackFrame(b, a, contacts);
    for (const contact of contacts) damage(...contact);
    moveProjectiles(dt);
    updateVents(dt);
    if (a.hp === 0 || b.hp === 0 || state.time <= 0) finishRound();
    return state.events;
  }

  reset();
  return { state, random, reset, start, advance, step };
}
