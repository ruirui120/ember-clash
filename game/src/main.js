import { STEP } from './config.js';
import { createWorld } from './world.js';
import { createRenderer } from './render.js';
import { createInput } from './input.js';
import { stageShot } from './shots.js';

const sounds = {
  punch: ['triangle', 164, 47, 0.11], kick: ['sine', 126, 32, 0.22],
  block: ['square', 830, 260, 0.055], jump: ['sine', 240, 580, 0.13],
  special: ['sawtooth', 460, 82, 0.32], ko: ['sine', 100, 24, 0.72],
  bell: ['sine', 990, 740, 0.43], vent: ['sawtooth', 118, 44, 0.36],
  rumble: ['triangle', 61, 34, 0.26]
};

function boot() {
  const params = new URLSearchParams(location.search);
  const seed = Number.parseInt(params.get('seed') ?? '1', 10);
  const world = createWorld(Number.isFinite(seed) ? seed : 1);
  const s = world.state;
  const canvas = document.getElementById('game');
  const status = document.getElementById('status');
  const renderer = createRenderer(canvas);

  if (params.has('shot')) {
    stageShot(params.get('shot'), world);
    window.__shotReady = false;
    const paint = () => renderer.draw(s);
    requestAnimationFrame(() => {
      paint();
      requestAnimationFrame(() => { paint(); window.__shotReady = true; });
    });
    window.addEventListener('resize', paint);
    return;
  }

  let audio, paused = false, muted = false;
  function unlock() {
    try {
      const Audio = window.AudioContext || window.webkitAudioContext;
      if (!audio && Audio) audio = new Audio();
      if (audio?.state === 'suspended') audio.resume().catch(() => {});
    } catch { /* Audio is optional on devices with no available output. */ }
  }
  function sound(type) {
    if (!audio || muted || !sounds[type]) return;
    try {
      const [wave, start, end, length] = sounds[type];
      const now = audio.currentTime;
      const osc = audio.createOscillator();
      const gain = audio.createGain();
      osc.type = wave;
      osc.frequency.setValueAtTime(start, now);
      osc.frequency.exponentialRampToValueAtTime(end, now + length);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(wave === 'sawtooth' || wave === 'square' ? 0.055 : 0.16, now + 0.007);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + length);
      osc.connect(gain);
      gain.connect(audio.destination);
      osc.onended = () => { osc.disconnect(); gain.disconnect(); };
      osc.start(now);
      osc.stop(now + length + 0.02);
    } catch { /* The browser can suspend or close its audio device at any time. */ }
  }

  const input = createInput();
  window.addEventListener('keydown', event => {
    if (input.keyDown(event.code, event.repeat)) { event.preventDefault(); unlock(); }
  });
  window.addEventListener('keyup', event => {
    if (input.keyUp(event.code)) event.preventDefault();
  });
  canvas.addEventListener('pointerdown', event => {
    if (event.button === 0) { event.preventDefault(); unlock(); input.confirm(); }
  });
  const canPause = () => s.phase !== 'title' && s.phase !== 'match';
  function loseFocus() { input.clear(); if (canPause()) paused = true; }
  window.addEventListener('blur', loseFocus);
  document.addEventListener('visibilitychange', () => { if (document.hidden) loseFocus(); });

  let last = performance.now(), accumulator = 0, previousStatus = '';
  // A fixed 1/60 s step with an accumulator keeps the bout identical on any
  // display: each rendered frame drains whole steps, and a long stall is
  // clamped to 0.2 s of catch-up instead of spiralling. In shot mode the game
  // stages one pose, paints twice, and reports ready for the screenshot.
  function frame(now) {
    for (const command of input.actions()) {
      if (command === 'mute') muted = !muted;
      if (command === 'pause' && canPause()) paused = !paused;
      if (command === 'confirm') {
        if (paused) paused = false;
        else if (s.phase === 'title' || s.phase === 'match') { world.start(); sound('bell'); }
        else world.advance();
      }
    }
    accumulator += Math.min((now - last) / 1000, 0.2);
    last = now;
    while (accumulator >= STEP) {
      const controls = input.read();
      if (!paused) for (const event of world.step(STEP, controls)) sound(event);
      accumulator -= STEP;
    }
    const key = [s.round, s.phase, paused, muted].join('/');
    if (key !== previousStatus) {
      previousStatus = key;
      const message = paused ? 'Paused. Press P to resume.'
        : s.phase === 'title' ? 'Ember Clash. Press Enter to start.'
        : s.phase === 'match' ? s.fighters[s.winner].name + ' wins. Press Enter for a rematch.'
        : 'Round ' + s.round + '. ' + s.phase + '.';
      status.textContent = message + (muted ? ' Sound muted.' : '');
    }
    renderer.draw(s, paused, muted);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

boot();
