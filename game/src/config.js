export const STEP = 1 / 60;
export const FIELD = { width: 1280, height: 720, groundY: 664, minX: 40, maxX: 1240 };

export const ROSTER = [
  { name: 'KAI', speed: 265, color: '#ff6553', title: 'Crimson striker', description: 'Quick steps and faster fists.', wave: 'Ember Wave' },
  { name: 'REN', speed: 245, color: '#69d6f3', title: 'Azure striker', description: 'Long reach and heavy kicks.', wave: 'Frost Wave' }
];

// Frame data, in 60 fps frames: startup is the wait before a hit can land,
// active is the window it connects in, recovery is the wait before acting again.
// Punch is the fast poke (5 startup, 3 active, 8 recovery, 6 damage, 70 range);
// kick is slower, longer, heavier (9 / 4 / 14, 10 damage, 95 range); a special
// takes 12 frames to cast and fires a projectile. The hit test adds 26 to the
// range, and REN's kick reaches 15 further and hits 2 harder, while her punch
// recovers 2 frames slower. A blocked hit still chips: 1 / 2 / 3.
export const MOVES = {
  punch: { startup: 5, active: 3, recovery: 8, damage: 6, range: 70, stun: 12, push: 116, chip: 1 },
  kick: { startup: 9, active: 4, recovery: 14, damage: 10, range: 95, stun: 18, push: 216, chip: 2 },
  special: { startup: 12, active: 1, recovery: 18 }
};

export const FLASH_DURATION = 0.17;
