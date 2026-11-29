export const STEP = 1 / 60;
export const FIELD = { width: 1280, height: 720, groundY: 664, minX: 40, maxX: 1240 };

export const ROSTER = [
  { name: 'KAI', speed: 265, color: '#ff6553', title: 'Crimson striker', description: 'Quick steps and faster fists.', wave: 'Ember Wave' },
  { name: 'REN', speed: 245, color: '#69d6f3', title: 'Azure striker', description: 'Long reach and heavy kicks.', wave: 'Frost Wave' }
];

export const MOVES = {
  punch: { startup: 5, active: 3, recovery: 8, damage: 6, range: 70, stun: 12, push: 116, chip: 1 },
  kick: { startup: 9, active: 4, recovery: 14, damage: 10, range: 95, stun: 18, push: 216, chip: 2 },
  special: { startup: 12, active: 1, recovery: 18 }
};

export const FLASH_DURATION = 0.17;
