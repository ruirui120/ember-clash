import { FIELD, FLASH_DURATION, MOVES, ROSTER } from './config.js';
import { createRandom } from './random.js';

const INK = '#111d29', PAPER = '#fff1cf', GOLD = '#f5be69';
const COLORS = ROSTER.map(f => f.color);
const MONO = '"IBM Plex Mono","Liberation Mono",monospace';
const SANS = '"Barlow",Arial,sans-serif';
const TAU = Math.PI * 2;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const mix = (a, b, t) => a + (b - a) * t;
const point = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t)];

// Hand-cut display lettering. The inner contours are punched out with the even-odd fill rule.
const LETTERS = {
  ' ': [21, ''],
  A: [55, 'M0 70 15 0H45L55 70H38L36 55H19L16 70ZM21 40H34L29 13H26Z'],
  B: [53, 'M0 0H41L51 9V28L44 34 53 42V60L42 70H0ZM16 13V28H33L36 25V16L33 13ZM16 41V57H34L37 54V44L33 41Z'],
  C: [51, 'M12 0H51L48 15H20L16 19V51L20 55H51L46 70H12L0 58V12Z'],
  D: [55, 'M0 0H40L54 13V57L40 70H0ZM16 14V56H32L38 50V20L32 14Z'],
  E: [49, 'M0 0H49L45 14H16V27H42L38 41H16V55H49L45 70H0Z'],
  F: [48, 'M0 0H48L44 15H16V30H41L37 45H16V70H0Z'],
  G: [55, 'M13 0H55L51 14H21L16 19V51L21 56H38V43H28L31 30H54V59L43 70H12L0 58V13Z'],
  H: [55, 'M0 0H16V27H38V0H54V70H38V43H16V70H0Z'],
  I: [23, 'M4 0H21V70H4Z'],
  K: [55, 'M0 0H16V28L36 0H55L30 34 55 70H35L16 42V70H0Z'],
  L: [46, 'M0 0H17V55H46L42 70H0Z'],
  M: [69, 'M0 70V0H19L34 30 49 0H68V70H52V26L37 55H31L16 26V70Z'],
  N: [55, 'M0 0H16L39 41 38 0H54V70H38L15 30 16 70H0Z'],
  O: [56, 'M13 0H43L55 12V58L43 70H13L0 58V12ZM21 14 16 19V51L21 56H34L39 51V19L34 14Z'],
  P: [51, 'M0 0H40L51 11V35L40 46H16V70H0ZM16 14V32H31L35 28V18L31 14Z'],
  R: [55, 'M0 0H40L51 10V33L40 44 55 70H36L23 46H16V70H0ZM16 14V32H31L35 28V18L31 14Z'],
  S: [51, 'M12 0H51L47 14H20L16 18V24L20 27 40 31 50 40V58L38 70H0L4 55H31L35 51V46L31 43 10 39 0 30V12Z'],
  T: [51, 'M3 0H52L48 15H33V70H17V15H0Z'],
  U: [55, 'M0 0H16V51L21 56H34L39 51V0H55V58L43 70H12L0 58Z'],
  W: [72, 'M0 0H16L20 46 29 17H42L51 46 56 0H72L62 70H46L35 40 25 70H9Z'],
  Y: [55, 'M0 0H18L28 25 39 0H57L36 43V70H19V43Z'],
  '!': [21, 'M3 0H21L15 48H5ZM3 54H17V70H2Z'],
  '.': [13, 'M1 56H13V70H0Z']
};

export function createRenderer(canvas) {
  let c = canvas.getContext('2d');
  const paths = new Map();
  const staticRng = createRandom(0xe3b3);
  const motes = Array.from({ length: 52 }, () => ({
    x: staticRng() * 1370, y: staticRng() * 550, speed: 14 + staticRng() * 26,
    wind: 9 + staticRng() * 20, radius: 0.65 + staticRng() * 1.4
  }));

  function path(d) {
    if (!paths.has(d)) paths.set(d, new Path2D(d));
    return paths.get(d);
  }
  function shape(d, fill, stroke, width = 2) {
    const p = path(d);
    if (fill) { c.fillStyle = fill; c.fill(p, 'evenodd'); }
    if (stroke) { c.strokeStyle = stroke; c.lineWidth = width; c.lineJoin = 'round'; c.stroke(p); }
  }
  function rect(x, y, w, h, color) { c.fillStyle = color; c.fillRect(x, y, w, h); }
  function poly(points, color, edge, width = 1) {
    c.beginPath(); c.moveTo(...points[0]);
    for (let i = 1; i < points.length; i++) c.lineTo(...points[i]);
    c.closePath(); c.fillStyle = color; c.fill();
    if (edge) { c.strokeStyle = edge; c.lineWidth = width; c.lineJoin = 'round'; c.stroke(); }
  }
  function line(points, color, width = 1) {
    c.beginPath(); c.moveTo(...points[0]);
    for (let i = 1; i < points.length; i++) c.lineTo(...points[i]);
    c.strokeStyle = color; c.lineWidth = width; c.lineJoin = 'round'; c.lineCap = 'round'; c.stroke();
  }
  function oval(x, y, rx, ry, color, stroke, width = 1) {
    c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, TAU);
    if (color) { c.fillStyle = color; c.fill(); }
    if (stroke) { c.strokeStyle = stroke; c.lineWidth = width; c.stroke(); }
  }
  function arc(x, y, r, a, b, color, width = 1) {
    c.beginPath(); c.arc(x, y, r, a, b); c.lineWidth = width; c.strokeStyle = color; c.stroke();
  }
  function gradient(x1, y1, x2, y2, stops) {
    const g = c.createLinearGradient(x1, y1, x2, y2);
    for (const [at, color] of stops) g.addColorStop(at, color);
    return g;
  }
  function glow(x, y, radius, color) {
    const g = c.createRadialGradient(x, y, 0, x, y, radius);
    g.addColorStop(0, color); g.addColorStop(1, 'transparent');
    rect(x - radius, y - radius, radius * 2, radius * 2, g);
  }
  function text(value, x, y, size, color = PAPER, align = 'left', weight = 600, family = SANS, tracking = 0) {
    c.font = weight + ' ' + size + 'px ' + family; c.textAlign = align; c.textBaseline = 'alphabetic';
    c.letterSpacing = tracking + 'px'; c.fillStyle = color; c.fillText(value, x, y);
  }
  function label(value, x, y, size, color = GOLD, align = 'left', tracking = 1) {
    text(value, x, y, size, color, align, 700, MONO, tracking);
  }
  function display(value, x, y, height, color = PAPER, options = {}) {
    const glyphs = [...value].map(ch => LETTERS[ch]);
    const units = glyphs.reduce((sum, glyph) => sum + glyph[0] + 4, 6);
    const sy = height / 70, sx = Math.min(sy, (options.max ?? Infinity) / units);
    const offset = options.align === 'left' ? 0 : options.align === 'right' ? units : units / 2;
    c.save(); c.translate(x - offset * sx, y); c.scale(sx, sy); c.transform(1, 0, -0.145, 1, 10, 0);
    for (let i = 0; i < glyphs.length; i++) {
      const [width, d] = glyphs[i];
      if (options.ink) {
        c.save(); c.translate(-2, 3.5); shape(d, INK, INK, 3); c.restore();
      }
      shape(d, color);
      if (options.cut && (i === 0 || i === glyphs.length - 2)) {
        c.save(); c.clip(path(d), 'evenodd');
        poly([[-1, 56], [width * 0.55, 39], [-1, 51]], options.cut);
        c.restore();
      }
      c.translate(width + 4, 0);
    }
    c.restore();
  }
  function crest(id, x, y, size, color, disc = false) {
    c.save(); c.translate(x, y); c.scale(size / 40, size / 40);
    if (disc) { arc(0, 0, 24, 0.2, 2.95, color, 1.15); arc(0, 0, 24, 3.34, 6.08, color, 1.15); }
    if (!id) {
      shape('M-14 9Q-19 1 -9 -9L-10 -1Q-1 -9 1 -22Q13 -15 10 -5L16 -11Q24 3 13 13L4 18Q12 9 6 3Q5 11 -1 13L-2 6Q-9 13 -5 18Z', color);
    } else {
      shape('M0 -22 7 -9 3 0 0 5 -4 -3 -7 -9ZM-3 10 -18 -1 -15 -13 -7 -4ZM3 10 7 -4 17 -14 19 -2ZM-13 6 0 16 14 6 11 13 0 21 -11 14Z', color);
    }
    c.restore();
  }
  function bake(top, bottom, drawLayer) {
    const parent = c;
    const buffer = canvas.ownerDocument.createElement('canvas');
    const density = 1.25;
    buffer.width = Math.ceil(1440 * density); buffer.height = Math.ceil((bottom - top) * density);
    c = buffer.getContext('2d');
    c.scale(density, density); c.translate(80, -top);
    drawLayer();
    c = parent;
    return () => c.drawImage(buffer, -80, top, 1440, bottom - top);
  }

  function pagoda(x, base, scale, tiers, distant) {
    const timber = distant ? '#344651' : '#233746';
    const roof = distant ? '#2b414f' : '#1c3241';
    const rim = distant ? '#7c7775' : '#9d8273';
    c.save(); c.translate(x, base); c.scale(scale, scale);
    rect(-37, -70, 74, 75, timber);
    for (let k = 0; k < tiers; k++) {
      const y = -44 - k * 45, w = 84 - k * 11;
      rect(-w * 0.44, y - 42, w * 0.88, 40, timber);
      for (let j = -2; j <= 2; j++) {
        rect(j * w * 0.145 - 3, y - 35, 6, 13, distant ? '#b3917573' : '#e6ac70a0');
        rect(j * w * 0.145, y - 35, 1, 13, timber);
      }
      c.save(); c.translate(0, y); c.scale(w / 88, 1);
      shape('M-99 -13Q-85 0 -63 -5Q-27 -12 0 -39Q28 -12 64 -5Q85 0 99 -13L89 0Q69 10 0 10Q-68 10 -89 0Z', roof);
      shape('M-97 -10Q-82 2 -62 -2Q-28 -7 0 -34Q30 -7 62 -2Q83 2 97 -10', null, rim, 1.8);
      for (let j = -5; j <= 5; j++) line([[j * 8, -22 + Math.abs(j) * 3], [j * 15, 3]], '#62707962', 1);
      rect(-39, 8, 78, 3, '#111f2c');
      c.restore();
    }
    const top = -44 - (tiers - 1) * 45 - 36;
    line([[0, top + 4], [0, top - 36]], roof, 3);
    for (let i = 0; i < 3; i++) oval(0, top - 5 - i * 7, 7 - i, 2.5, rim);
    c.restore();
  }

  function paintSky() {
    rect(-80, -104, 1440, 925, gradient(0, -85, 0, 650, [
      [0, '#071823'], [0.30, '#142e43'], [0.58, '#476074'], [0.82, '#b08077'], [1, '#e1aa7f']
    ]));
    const rng = createRandom(8421);
    for (let i = 0; i < 115; i++) {
      const x = rng() * 1400 - 60, y = rng() * 390 - 70, r = 0.45 + rng() * 0.85;
      oval(x, y, r, r, '#c8e6da8a');
      if (i % 23 === 0) { line([[x - 3, y], [x + 3, y]], '#d6e8d564'); line([[x, y - 3], [x, y + 3]], '#d6e8d564'); }
    }
    const mx = 803, my = 217, r = 98;
    glow(mx, my, 235, '#ffbc7356');
    arc(mx, my, 107, -1.48, 3.9, '#efdbab2a', 1);
    oval(mx, my, r, r, gradient(mx, my - r, mx, my + r, [[0, '#fff2cc'], [0.6, '#f6d19d'], [1, '#e8ac83']]));
    c.save(); c.beginPath(); c.arc(mx, my, r, 0, TAU); c.clip(); c.translate(mx, my);
    shape('M-97 -24Q-74 -60 -53 -43L-50 -59 -29 -64 -10 -48 -22 -33 -7 -21 -16 -5 -48 -7 -61 20 -75 18 -70 36 -94 33Z', '#d5a57e55');
    shape('M3 -72 15 -86 34 -77 38 -57 66 -56 77 -39 65 -28 36 -38 21 -29 8 -41 17 -55Z', '#d6a78447');
    shape('M12 19 32 12 52 25 78 16 103 37 96 56 62 57 49 71 27 60 29 42 7 37Z', '#cd977956');
    for (let i = 0; i < 53; i++) {
      const x = rng() * 196 - 98, y = rng() * 196 - 98;
      line([[x, y], [x + 2 + rng() * 16, y]], '#c7916a46', 1);
    }
    for (let i = 0; i < 6; i++) rect(-100, 64 + i * 5, 200, 1 + i * 0.14, '#b7867840');
    c.restore();

    // Long, level cloud banks keep the edges of the moon visible through the mist.
    function cloud(x, y, scale, fill) {
      c.save(); c.translate(x, y); c.scale(scale, scale);
      shape('M-144 6Q-133 1 -84 1Q-76 -6 -50 -4Q-35 -20 -14 -15Q7 -29 29 -16Q61 -19 71 -5Q96 -5 102 0L148 5Q96 10 58 8L-17 10Z', fill);
      shape('M-85 16Q-44 10 -2 13L57 13 82 16Z', fill);
      c.restore();
    }
    cloud(248, 192, 0.9, '#a6a5a634'); cloud(945, 246, 1.05, '#607784a8');
    cloud(685, 284, 0.7, '#92949b93'); cloud(516, 141, 0.64, '#9fa8ae42'); cloud(1140, 159, 0.6, '#a1a7ac37');
    const farRidge = [[-90,403],[32,345],[98,360],[181,312],[241,335],[311,299],[408,343],[492,298],[532,310],[630,248],[665,270],[702,292],[751,282],[835,337],[903,301],[997,339],[1072,283],[1162,334],[1246,293],[1370,341]];
    poly([...farRidge,[1370,600],[-90,600]], '#677482');
    poly([[508,324],[630,248],[665,270],[702,292],[662,277],[644,280],[627,264],[605,289],[589,287],[567,311],[550,308]], '#c2a79b9e');
    poly([[66,382],[181,312],[241,335],[201,329],[177,326],[146,355],[139,348]], '#aa99957d');
    poly([[1008,333],[1072,283],[1162,334],[1102,309],[1076,297],[1055,313],[1050,308]], '#b99e9480');
    poly([[-90,431],[28,381],[97,397],[203,346],[272,375],[347,341],[435,385],[526,348],[601,364],[666,319],[747,362],[804,337],[908,389],[1012,341],[1103,384],[1197,347],[1370,400],[1370,650],[-90,650]], '#435767');
    poly([[-85,468],[66,412],[115,429],[218,387],[317,418],[406,402],[514,433],[635,377],[716,404],[835,379],[962,431],[1105,390],[1216,418],[1370,376],[1370,630],[-85,630]], '#354957');
    rect(-80, 340, 1440, 203, gradient(0, 340, 0, 543, [[0, '#c5968000'], [0.82, '#ce958452'], [1, '#8c7a7900']]));

    function house(x, y, w, h, near) {
      const roof = near ? '#233747' : '#344753', wall = near ? '#304551' : '#465962';
      rect(x - w * 0.38, y, w * 0.76, h, wall);
      const lift = w * 0.14;
      poly([[x-w*.53,y-3],[x-w*.39,y-2],[x-w*.12,y-lift],[x+w*.15,y-lift],[x+w*.41,y-3],[x+w*.54,y-6],[x+w*.47,y+5],[x-w*.45,y+7]], roof);
      line([[x-w*.49,y+2],[x,y+3],[x+w*.49,y]], near ? '#a38771' : '#827c73', 1.2);
      for (let j = 0; j < 4; j++) {
        if (rng() > 0.27) {
          const wx = x - w * 0.29 + j * w * 0.16;
          rect(wx, y + 16, w * 0.083, 7, near ? '#e1ae75a8' : '#cba17c91');
          rect(wx + w * 0.043, y + 16, 1, 7, wall);
        }
      }
    }
    pagoda(988, 487, 0.64, 3, true); pagoda(101, 501, 0.56, 3, true);
    for (let i = -1; i < 19; i++) house(i * 78, 461 + rng() * 32, 89 + rng() * 53, 108, false);
    pagoda(321, 523, 1.0, 4, false); pagoda(1110, 534, 0.86, 3, false);
    for (let i = -1; i < 12; i++) house(i * 133 + 56, 517 + rng() * 21, 130 + rng() * 64, 90, true);
    rect(-80, 499, 1440, 120, gradient(0,499,0,619,[[0,'#152d3800'],[1,'#172d39']]));
    // Dry ink and paper grain are baked into the scenery once.
    for (let i = 0; i < 12500; i++) {
      const x = rng() * 1440 - 80, y = rng() * 720 - 85;
      rect(x, y, 0.55 + rng() * 1.8, 0.8, i % 2 ? '#071b2723' : '#e6dab416');
    }
  }

  function silkBanner(x, id) {
    c.save(); c.translate(x, 82); c.scale(id ? -1 : 1, 1);
    line([[-51, -36], [-43, 0], [43, 0], [53, -36]], '#9d8060', 2);
    rect(-53, -3, 107, 6, '#332d32'); rect(-55, -4, 110, 2, '#d4a36c');
    shape('M-43 4 42 4 40 207 34 200 27 211 24 201 10 215 5 208 -13 220 -16 213 -43 223Z',
      gradient(-44,0,44,15,[[0,id ? '#355260' : '#763f41'],[0.3,id ? '#284451' : '#5d3339'],[0.74,id ? '#23404e' : '#573039'],[1,id ? '#365460' : '#713d40']]), '#23323d', 2);
    for (const sign of [-1, 1]) {
      rect(sign * 35, 5, 1.8, 191, '#cca7799c');
      rect(sign * 31, 6, 1, 183, '#b4936f66');
    }
    for (let i = 0; i < 6; i++) line([[-27, 17 + i * 7], [-15, 24 + i * 7], [-20, 28 + i * 7]], '#edbb8c31', 0.9);
    crest(id, 0, 98, 46, '#ddbe90', true);
    line([[-18,141],[0,150],[18,141]],'#cca77b95',1.5);
    line([[-10,150],[0,155],[10,150]],'#cca77b75');
    for (let i = -3; i <= 3; i++) line([[i*10,172],[i*10-1,200 + (i+3)%3*4]], '#0d253c3e', 0.9);
    c.restore();
  }

  function paintDeck() {
    const rng = createRandom(9401);
    for (const x of [19,1261]) {
      rect(x-12, -94, 24, 676, '#142b35'); rect(x-9, -85, 4, 665, '#61484b');
      rect(x+8, -82, 3, 662, '#967057'); rect(x-15, 459, 30, 9, '#553e40');
      rect(x-16, 554, 32, 25, '#333d41');
    }
    rect(-80, 26, 1440, 27, '#152a34'); rect(-80, 49, 1440, 4, '#724a45'); rect(-80, 54, 1440, 2, '#a58063');
    for (const side of [0,1]) {
      c.save(); c.translate(side ? 1280 : 0, 52); c.scale(side ? -1 : 1, 1);
      shape('M0 -2H108Q82 4 71 20L67 29 47 33Q26 43 23 66H0Z', '#23343a');
      shape('M0 2H85L65 15 45 20 26 38 17 59H12L19 31 39 14Z', '#764f47');
      c.restore();
    }
    silkBanner(152, 0); silkBanner(1128, 1);
    for (let x = -58; x < 1410; x += 102) {
      rect(x-3, 513, 8, 66, '#20313a');
      rect(x-2, 514, 2, 64, '#96715e'); rect(x-5, 511, 12, 6, '#4c4141');
    }
    rect(-80, 515, 1440, 8, '#24343b'); rect(-80, 514, 1440, 2, '#c09978');
    rect(-80, 550, 1440, 5, '#202e38'); rect(-80, 550, 1440, 1, '#897166');
    for (let x = -12; x < 1410; x += 205) {
      rect(x-7, 499, 14, 80, '#26343a'); rect(x-5, 499, 3, 77, '#735448');
      rect(x-8, 500, 16, 4, '#b38966');
      poly([[x-10,497],[x,491],[x+10,497],[x+9,500],[x-9,500]], '#93806a');
    }
    rect(-80, 574, 1440, 260, '#42383d');
    const rows = [577, 590, 608, 635, 671, 720, 787, 841];
    for (let row = 0; row < rows.length - 1; row++) {
      const y = rows[row], bottom = rows[row+1], h = bottom - y;
      rect(-80,y,1440,h,gradient(0,y,0,bottom,[[0,'#96705d'],[0.12,'#78584e'],[1, row < 3 ? '#684f4b' : '#514348']]));
      const width = 161 + row * 42;
      for (let x = -370 + (row % 2) * 108; x < 1560; x += width) {
        const dx = (x - 640) * h / 670;
        line([[x,y],[x+dx,bottom]],'#302e36',2);
        line([[x+2.7,y+1],[x+dx+2.7,bottom-1]],'#bd8b6966',1.4);
        for (let j = 0; j < 4 + row; j++) {
          const gx = x + rng()*width*.85, gy = y+2+rng()*(h-4);
          const length = 9 + rng()*width*.37;
          line([[gx,gy],[gx+length*.4,gy-0.9],[gx+length,gy+0.45]], j % 2 ? '#422f3590' : '#d8a17846', 0.8 + rng()*0.7);
        }
        if (row > 1) { oval(x+dx+8,bottom-5,2.3,1.3,'#312d33'); oval(x+dx+8,bottom-5.5,1,0.5,'#d0a589'); }
      }
      rect(-80,bottom-2,1440,2.5,'#373039'); rect(-80,y,1440,1.2,'#c79978');
    }
    rect(-80,574,1440,3,'#e0b38c');
    rect(-80,577,1440,4,'#44393c');
  }

  // The night scenery never moves, so sky and deck are painted once into
  // offscreen buffers at 1.25 density and blitted whole each frame; only the
  // fighters, waves, particles and warnings are redrawn live.
  const sky = bake(-105, 815, paintSky);
  const deck = bake(-105, 838, paintDeck);

  function torch(x, t) {
    c.save(); c.translate(x, 578);
    oval(0,0,18,4,'#28283099');
    shape('M-13 0 -10 -6 -5 -8 -4 -79 4 -79 6 -8 11 -6 14 0Z', '#302f35', '#212c32', 1.6);
    line([[-2,-8],[-1,-74]], '#a37857', 2);
    glow(0,-124,93,'#ff8c3c50'); glow(0,-113,47,'#ffb44969');
    const flicker = Math.sin(t*10+x)*3;
    c.save(); c.translate(0,-82); c.scale(1,1+flicker*.018);
    shape('M-13 4Q-26 -13 -13 -34Q-14 -22 -6 -24Q-1 -39 -7 -55Q8 -47 11 -30L17 -39Q21 -23 13 -16Q24 -19 25 -29Q29 -3 13 5Z','#ed6344');
    shape('M-6 5Q-17 -6 -10 -22L-7 -14Q2 -25 1 -40Q13 -29 7 -16L14 -21Q17 -6 8 4Z','#ffba59');
    shape('M-3 5Q-9 -4 0 -15L2 -23Q12 -9 6 4Z','#fff0b0'); c.restore();
    shape('M-19 -81H20L14 -67 5 -61H-5L-15 -68Z','#5d4941','#252b32',2);
    rect(-20,-84,41,5,'#d0a374'); rect(-15,-77,30,2,'#aa7754');
    for(let j=0;j<4;j++){
      const age=(t*(0.6+j*.06)+j*.26)%1;
      const ex=Math.sin(age*4+j)*9+age*8, ey=-124-age*55;
      oval(ex,ey,1.7*(1-age)+.4,2.1*(1-age)+.3,'#ffca7c');
    }
    c.restore();
  }

  function vent(v, t) {
    c.save(); c.translate(v.x, FIELD.groundY-3);
    const lit = v.phase !== 'idle';
    if(lit) {
      c.save(); c.scale(1,0.3); glow(0,0,105,v.phase === 'fire' ? '#ff8d4092' : '#ff9c3869'); c.restore();
    }
    oval(0,0,53,12,'#312b32','#bc8865',1.8);
    oval(0,-1,46,8.5,lit?'#f2994e':'#302e35','#1c2630',2);
    c.save(); c.beginPath(); c.ellipse(0,-1,46,8,0,0,TAU); c.clip();
    for (let i=-5;i<=5;i++) {line([[i*10-5,-13],[i*10+3,12]],'#423940',4);line([[i*10-3,-13],[i*10+5,12]],lit?'#ffd18a':'#a17663',1.5);}
    c.restore();
    for (const x of [-49,49]) oval(x,0,1.7,1.3,'#f0b889');
    if(v.phase==='warning') {
      for(let i=0;i<7;i++){
        const age=(t*(0.52+i*.02)+i*.13)%1;
        const x=Math.sin(age*3+i)*24, y=-15-age*94;
        oval(x,y,4+age*8,6+age*10,'rgba(234,190,151,'+(1-age)*.18+')');
        if(i%2===0)line([[x+8,y+3],[x+10,y-3]],'#ffd28a',1.5);
      }
    } else if(v.phase==='fire') {
      const strength=clamp(Math.min((1-v.timer)*10,v.timer*6),0.15,1);
      c.scale(1,strength); glow(0,-67,121,'#ff7f3d90');
      for(let i=0;i<9;i++){
        const x=-38+i*9.5, h=88+Math.sin(t*15+i*2)*28+(1-Math.abs(i-4)/4)*58;
        c.save();c.translate(x,0);c.scale(0.66,h/122);
        shape('M-16 0Q-25 -26 -10 -62Q-13 -38 -3 -39Q8 -68 -3 -122Q20 -101 17 -71Q14 -53 20 -60L26 -79Q36 -41 14 0Z',i%2?'#f9763d':'#f1a44e');
        shape('M-5 0Q-13 -22 0 -45L4 -73Q15 -44 8 -30L15 -38Q19 -17 7 0Z','#ffe69b');c.restore();
      }
    }
    c.restore();
  }

  function air(t) {
    for (const m of motes) {
      const x=(m.x+t*m.wind)%1370-45, y=578-(m.y+t*m.speed)%558;
      const alpha=.24+.48*(1+Math.sin(t*2+m.x))*.5;
      line([[x,y],[x+m.radius*1.2,y-m.radius*1.45]],'rgba(255,191,107,'+alpha+')',m.radius);
    }
  }

  const skins = [
    { gi:'#c94a40', bright:'#f56a4e', light:'#ff986c', shade:'#88323b', dark:'#552d3c', pants:'#3d3846', fold:'#5b4650', deep:'#282c39', belt:'#323344', wrap:'#e45b4c',
      skin:'#dfa080', sun:'#fac6a0', shadow:'#aa6b5a', hair:'#202936', hairLit:'#41424c' },
    { gi:'#2c789c', bright:'#51acc2', light:'#9adee2', shade:'#235574', dark:'#23394e', pants:'#304759', fold:'#456474', deep:'#243447', belt:'#27394b', wrap:'#56adc3',
      skin:'#dfae89', sun:'#f7cda6', shadow:'#ac7763', hair:'#1e2b3a', hairLit:'#3b5060' }
  ];

  function head(id, t) {
    const p=skins[id];
    // Tails, swept hair and the band are separate silhouettes even at HUD-portrait size.
    c.save(); c.translate(-13,-8); c.rotate(Math.sin(t*4+id)*.045);
    if(id) {
      shape('M-4 -10Q-21 -28 -28 -13Q-42 0 -32 22Q-26 36 -38 54Q-18 47 -15 31Q-19 43 -11 39Q-7 19 -18 2L-8 -4Z',p.hair,'#122231',2.5);
      shape('M-25 -14Q-37 -3 -28 18Q-22 29 -29 39Q-14 26 -24 8Q-31 -3 -21 -11Z',p.hairLit);
      shape('M-25 -12 -18 -20 -10 -15 -16 -6Z',p.bright);
    }
    shape('M0 2Q-17 0 -34 8Q-51 17 -68 8L-60 17 -72 22Q-45 28 -28 15Q-14 8 0 9Z',p.bright,'#1b2934',1.4);
    shape('M-7 5Q-24 8 -29 24L-37 36 -25 31 -27 40Q-11 28 -12 17L-1 10Z',p.gi);
    line([[-12,5],[-32,11],[-50,15]],p.light,1.3);
    c.restore();
    shape('M-10 10 10 11 12 26 3 34 -13 26Z',p.skin,INK,2.4);
    shape('M-9 14 12 12 10 20 0 25 -11 22Z',p.shadow);
    shape('M-17 -23Q-7 -33 9 -27L24 -18 25 -6 23 -1 29 8 24 10 22 19 12 26 0 23 -9 16 -14 5 -20 4 -22 -8Z',p.skin,INK,2.7);
    shape('M-3 -17Q10 -22 21 -15L23 -5 20 2 25 7 21 9 20 15 13 18 6 14 2 4Z',p.sun);
    shape('M-15 -9 -8 -6 -7 7 1 18 13 22 19 19 13 25 -1 22 -10 14Z',p.shadow);
    shape('M-20 -5Q-23 -12 -16 -12L-10 -7 -11 2 -15 5 -18 1Z',p.skin,INK,1.5);
    line([[-18,-6],[-15,-7],[-14,-2]],p.shadow,1.3);
    if(!id) {
      shape('M-15 0 -23 -10 -27 -23 -20 -20 -26 -36 -10 -31 -10 -44 0 -36 9 -48 14 -34 30 -40 23 -26 34 -25 24 -12 12 -13 1 -8 -5 3 -7 -7Z',p.hair,INK,2.4);
      shape('M-22 -31 -8 -27 -6 -36 1 -30 10 -40 7 -29 -4 -18 -2 -28 -12 -23Z',p.hairLit);
      line([[3,-36],[9,-45],[12,-36]],'#898179',1.3);
    } else {
      shape('M-17 5Q-29 -7 -25 -23Q-20 -39 -3 -38Q12 -40 24 -29L31 -20 26 -14Q16 -21 9 -15L4 -6 -2 3 -1 -10Q-10 -5 -14 10Z',p.hair,INK,2.5);
      shape('M-22 -18Q-14 -36 4 -34L17 -29Q-3 -30 -15 -19Z',p.hairLit);
      line([[-19,-25],[-9,-33],[1,-35],[11,-33]],'#70818a',1.3);
    }
    shape('M-21 -16Q0 -21 25 -21L25 -14Q9 -15 -10 -10L-20 -8Z',p.bright,INK,1.2);
    line([[-17,-15],[2,-18],[18,-19]],p.light,1.3);
    if(!id)shape('M-2 -16 9 -25 7 -16 0 -9Z',p.hair);
    else shape('M-7 -15 4 -24 2 -14 -8 -2Z',p.hair);
    shape('M6 -5 21 -8 19 -4 10 -1Z','#f9ead1');
    shape('M6 -8 20 -9 21 -7 10 -4 5 -4Z',p.hair);
    rect(16,-6,2.6,3.2,INK);
    line([[20,4],[23,7],[21,8]],p.shadow,1.25);
    line([[14,14],[21,13]],'#774f49',1.5);
    if(!id){line([[0,6],[5,9]],'#af6f5d',1.1);line([[0,9],[4,11]],'#af6f5d',1);}
    else {oval(-15,5,2.3,2.8,GOLD,INK,0.8);}
  }

  function along(a,b,draw) {
    const dx=b[0]-a[0],dy=b[1]-a[1];
    c.save();c.translate(...a);c.rotate(Math.atan2(dy,dx));draw(Math.hypot(dx,dy));c.restore();
  }
  function leg(hip,knee,ankle,id,front,bootAngle) {
    const p=skins[id], main=front?p.pants:p.deep, light=front?p.fold:p.pants;
    along(hip,knee,len=>{
      poly([[-4,-15],[len*.47,-19],[len+6,-12],[len+10,1],[len+3,13],[len*.45,17],[-4,13],[-8,3]],main,INK,2.7);
      poly([[-1,-12],[len*.52,-16],[len+3,-10],[len-9,-4],[len*.34,-5]],light);
      line([[len*.43,-10],[len-6,-4],[len-1,-2]],p.deep,2);
    });
    along(knee,ankle,len=>{
      poly([[-6,-10],[5,-15],[len*.66,-12],[len+1,-7],[len+5,4],[len-1,10],[len*.55,12],[0,13],[-7,6]],main,INK,2.5);
      poly([[0,-11],[len*.55,-10],[len*.82,-6],[len*.4,-4]],light);
      line([[0,8],[len*.38,5],[len*.2,9]],p.deep,1.5);
      for(let j=0;j<3;j++){
        const x=len*.54+j*len*.12;
        poly([[x,-11],[x+5,-10],[x+3,10],[x-3,11]],j%2? '#a69783':'#c4b5a0');
      }
    });
    c.save();c.translate(...ankle);c.rotate(bootAngle);
    shape('M-10 -7 -1 -10 6 -7 12 -4 23 -2 28 2 27 6 18 8 -10 8 -14 5Z',front?'#303842':'#242d39',INK,2.4);
    shape('M-12 4 7 5 24 2 26 5 17 7 -10 7Z','#b6987a');
    line([[4,-5],[9,-3],[13,-2]],'#93a09b',1.4);c.restore();
  }

  function arm(shoulder,elbow,hand,id,front,open=false) {
    const p=skins[id];
    const skin=front?p.skin:p.shadow, lit=front?p.sun:p.skin;
    along(shoulder,elbow,len=>{
      poly([[-5,-8],[3,-13],[len*.43,-12],[len*.8,-8],[len+4,-6],[len+5,5],[len*.63,10],[len*.28,13],[-4,9]],id?p.gi:skin,INK,2.5);
      poly([[0,-9],[len*.43,-10],[len*.7,-6],[len*.3,-3]],id?p.bright:lit);
      if(id) {
        poly([[len*.55,-10],[len*.7,-9],[len*.61,10],[len*.45,11]],p.dark);
        line([[len*.5,7],[len*.7,2]],p.light,1);
      } else line([[len*.44,8],[len*.68,4],[len*.75,0]],p.shadow,1.2);
    });
    along(elbow,hand,len=>{
      poly([[-5,-7],[len*.27,-10],[len*.64,-8],[len,-7],[len+2,6],[len*.65,8],[len*.25,10],[-4,5]],skin,INK,2.3);
      poly([[0,-6],[len*.28,-8],[len*.54,-6],[len*.22,-3]],lit);
      poly([[len*.45,-8],[len*.84,-9],[len+2,-8],[len+3,7],[len*.58,9],[len*.42,7]],p.wrap,INK,1.4);
      for(let j=0;j<3;j++){
        const x=len*(.51+.14*j);
        line([[x,-7],[x+4,6]],j===1?p.light:p.shade,j===1?2:1.2);
      }
      c.translate(len,0);
      if(open) {
        shape('M-3 -6 2 -12 4 -24 8 -26 9 -22 7 -13 11 -20 14 -19 12 -8 17 -14 20 -12 16 -1 11 6 4 9 -3 6Z',lit,INK,2);
        line([[6,-5],[9,-10]],p.shadow,1.3);
      } else {
        shape('M-4 -7 1 -12 6 -13 8 -11 12 -11 16 -7 16 0 12 6 5 9 -3 6Z',lit,INK,2);
        shape('M-2 -1 3 -5 8 -5 9 -1 4 4 -1 6Z',skin);
        line([[5,-10],[6,-6]],p.shadow,1.15);line([[10,-9],[11,-6]],p.shadow,1.15);
        line([[2,4],[7,0],[11,0]],p.shadow,1.1);
      }
    });
  }

  function jacket(id,t,action) {
    const p=skins[id],wind=Math.sin(t*5+id)*3;
    c.save();c.translate(-15,-86);c.rotate((wind-action*7)*.012);
    shape('M0 1Q-16 5 -29 18L-48 28 -34 27 -39 33Q-15 29 5 11Z',p.bright,INK,1.8);
    shape('M7 2 -3 19 -22 39 -11 18 -20 21 -8 2Z',p.shade,INK,1.3);c.restore();
    if(id) {
      shape('M-19 -99 -1 -90 -26 -32 -38 -40 -46 -36 -35 -65Z',p.gi,INK,2.5);
      line([[-18,-87],[-26,-57],[-35,-40]],p.bright,2.5);
    }
    shape('M-31 -154 -15 -164 -6 -166 13 -165 25 -157 30 -143 23 -126 21 -103 27 -88 17 -74 -3 -82 -20 -76 -28 -89 -23 -110 -31 -133Z',p.gi,INK,3);
    shape('M-29 -151 -16 -162 -5 -162 -11 -143 -17 -122 -23 -127Z',p.bright);
    shape('M-25 -135 -11 -122 1 -109 -10 -115 -2 -101 -19 -111 -23 -102Z',p.shade);
    shape('M24 -144 21 -120 11 -105 19 -108 16 -98 3 -95 10 -117Z',p.shade);
    shape('M-16 -160 -5 -167 11 -166 15 -159 3 -140 -7 -119 -11 -141Z',id?p.dark:p.skin,INK,1.5);
    if(!id) {
      shape('M-6 -159 9 -160 2 -147 -5 -139Z',p.sun);
      line([[-5,-145],[-1,-147],[4,-147]],p.shadow,1.5);
      shape('M11 -165 19 -163 11 -143 -5 -119 -11 -97 -19 -102 -11 -124Z',p.bright,INK,1.5);
      line([[14,-160],[6,-143],[-8,-122],[-14,-104]],p.light,1.8);
    } else {
      shape('M11 -167 19 -163 7 -137 -16 -102 -23 -109 -5 -139Z',p.bright,INK,1.5);
      line([[14,-161],[0,-137],[-17,-110]],p.light,2);
      shape('M-17 -165 6 -168 17 -163 14 -155 -1 -151 -16 -156Z',p.dark,INK,2);
      line([[-13,-160],[0,-156],[11,-158]],p.light,1.4);
    }
    shape('M-23 -101 -10 -96 17 -100 23 -104 24 -88 6 -83 -23 -87Z',p.belt,INK,2);
    line([[-21,-96],[-9,-92],[8,-93],[22,-98]],'#dcad72',2);
    line([[-18,-89],[-1,-87],[9,-89]],'#858071',1);
    shape('M11 -94 19 -96 23 -91 16 -85 11 -86Z','#d8a367',INK,1.3);
    shape('M16 -87 26 -82 32 -62 22 -69 16 -80Z',p.wrap,INK,1.5);
    crest(id,-17,-143,12,id?'#dce5c6':'#ffd593');
    line([[-20,-110],[-13,-107]],p.light,1);
  }

  function attackMotion(attack) {
    if(!attack)return {wind:0,extension:0};
    const {startup,active,recovery}=MOVES[attack.kind], frame=attack.frame;
    if(frame<=startup) return {wind:Math.sin(frame/startup*Math.PI*.75),extension:0};
    const release=frame-startup-active;
    return {wind:0,extension:release<=1?1:Math.max(0,1-(release-1)/recovery)};
  }

  // A fighter is drawn from its pose, not a sprite sheet: legs, arms, jacket
  // and head are posed per state — idle breathes, walk cycles the stride, a
  // punch or kick extends on the attack's wind-up and release, block crouches,
  // a hit flinches, KO lies flat. The attack motion is timed from the same
  // frame data the world uses: wind-up through startup, full extension at
  // the first active frame, easing back over recovery.
  function fighter(f,s,x=f.x,y=f.y,scale=1,face=f.face,pose=f.pose) {
    const t=s.elapsed,id=f.id, p=skins[id];
    if(f.hp<=0)pose='ko';
    const attack=f.attack, {wind,extension}=attackMotion(attack);
    const crouching=pose==='block', jumping=pose==='jump'||(f.y<FIELD.groundY-2&&pose!=='ko');
    const walking=pose==='walk',win=pose==='win',hurt=pose==='hit',kick=pose==='kick',jab=pose==='punch',cast=pose==='special';
    const stride=walking?Math.sin(f.walk):0, breath=Math.sin(t*3.1+id)*2;
    const down=crouching?31:jumping?5:hurt?10:walking?Math.abs(stride)*5:win?0:breath;
    const hips=[0,-85+down],leadHip=[12,hips[1]],rearHip=[-13,hips[1]+1];
    let rearKnee=[-39+stride*10,-52+down*.52],rearAnkle=[-53+stride*27,-7-Math.max(0,stride)*11];
    let leadKnee=[35-stride*12,-57+down*.52],leadAnkle=[45-stride*27,-7-Math.max(0,-stride)*11];
    if(crouching){rearKnee=[-47,-40];leadKnee=[49,-38];rearAnkle=[-57,-7];leadAnkle=[43,-7];}
    if(jumping){rearKnee=[-43,-81];rearAnkle=[-53,-48];leadKnee=[43,-104];leadAnkle=[29,-61];}
    if(win){rearAnkle=[-43,-7];leadAnkle=[38,-7];}
    if(kick) {
      const chamber=wind||extension;
      leadKnee=point(leadKnee,[40,-124],chamber);
      leadAnkle=point(leadAnkle,[17,-96],chamber);
      leadKnee=point(leadKnee,[53,-108],extension);
      leadAnkle=point(leadAnkle,[id?122:109,-111],extension);
      rearKnee=point(rearKnee,[-28,-49],extension);
    }
    c.save();c.translate(x,y);c.scale(face*scale,scale);
    if(pose==='ko'){c.translate(-7*(f.fall||0),-9*(f.fall||0));c.rotate(-(f.fall||0)*1.51);}
    if(kick&&extension>.48){
      c.save();c.globalAlpha=extension*.55;
      shape('M20 -43Q69 -45 113 -98Q92 -57 42 -41Z',p.bright);
      shape('M43 -38Q93 -52 127 -98',null,p.light,2);c.restore();
    }
    leg(rearHip,rearKnee,rearAnkle,id,false,jumping?.25:-.04);
    leg(leadHip,leadKnee,leadAnkle,id,true,kick?-extension*.35:jumping?.25:0);

    let lean=crouching?.12:walking?stride*.045+.045:hurt?-.26:kick?-.27*extension:jab?.16*extension-.15*wind:cast?.1*extension-.12*wind:win?-.05:.025;
    c.translate(0,down);c.translate(0,-88);c.rotate(lean);c.translate(0,88);
    let farElbow=[-42,-125],farHand=[-17,-148],elbow=[39,-119],hand=[52,-147];
    if(crouching){farElbow=[-15,-119];farHand=[9,-157];elbow=[44,-126];hand=[31,-164];}
    if(jumping){farElbow=[-43,-126];farHand=[-41,-150];}
    if(walking){elbow[0]+=stride*4;hand[1]+=stride*7;farHand[0]-=stride*7;}
    if(jab){
      elbow=point(point(elbow,[12,-117],wind),[55,-143],extension);
      hand=point(point(hand,[18,-141],wind),[96,-148],extension);
      farHand=point(farHand,[-6,-151],extension);
    }
    if(kick){elbow=point(elbow,[29,-143],extension);hand=point(hand,[19,-167],extension);farElbow=point(farElbow,[-47,-144],extension);}
    if(cast){
      const reach=attack&&attack.frame>MOVES.special.startup?1:0;
      farElbow=point([-36,-119],[24,-125],reach);farHand=point([-5,-114],[59,-131],reach);
      elbow=point([19,-105],[41,-123],reach);hand=point([16,-115],[68,-129],reach);
      if(!reach){glow(16,-119,25+wind*9,id?'#8af1ffb8':'#ffb968bd');}
    }
    if(hurt){farElbow=[-53,-132];farHand=[-58,-155];elbow=[32,-119];hand=[24,-104];}
    if(win){farElbow=[-36,-118];farHand=[-19,-103];elbow=[31,-184];hand=[29,-221+breath];}
    arm([-21,-149],farElbow,farHand,id,false,cast&&!!extension);
    jacket(id,t,jab||cast?extension:0);
    c.save();c.translate(crouching?4:0,-184+(hurt?-1:0));c.rotate(hurt?-.13:win?-.07:lean*-.4);head(id,t);c.restore();
    arm([18,-150],elbow,hand,id,true,cast&&attack?.frame>MOVES.special.startup);
    if(jab&&extension>.7){
      line([[34,-156],[77,-155],[87,-153]],p.light,1.8);line([[48,-139],[78,-141]],p.light,1.2);
    }
    c.restore();
  }

  function shadow(x,y,altitude,scale=1) {
    const factor=clamp(1-altitude/290,.38,1)*scale;
    oval(x,y+1,53*factor,8*factor,'#17222b58');
    oval(x,y+1,35*factor,4*factor,'#17222b4a');
  }

  function projectile(p,t) {
    const id=p.owner, scale=p.over?1.12:.78, angle=t*16;
    const bright=id?'#a5f1ff':'#ffe09a', mid=id?'#58cfea':'#ff9851', deep=id?'#367daf':'#ed5141';
    c.save();c.translate(p.x,p.y);c.scale(scale*p.dir,scale);
    glow(1,0,89,id?'#66d9ff60':'#ff965363');
    for(let i=0;i<6;i++){
      const age=(t*2.8+i/6)%1,x=-42-age*102,y=Math.sin(i*5.7+angle*.35)*(9+age*18);
      line([[x,y],[x-9-11*age,y+Math.sin(i)*3]],i%2?mid:bright,1.1+(1-age)*2);
    }
    if(!id){
      shape('M-137 13Q-94 5 -76 -8L-115 -13Q-72 -13 -52 -21L-89 -36Q-56 -29 -27 -31Q2 -42 26 -22Q44 -10 37 9Q32 32 2 34Q-23 34 -47 21Q-18 24 -20 14Q-48 12 -77 23L-60 10Z',deep);
      shape('M-95 4Q-71 1 -48 -11Q-27 -22 -52 -24Q-25 -27 -7 -22Q19 -29 29 -12Q43 11 18 25Q4 33 -20 23Q7 22 2 13Q-14 4 -39 8L-73 14Z',mid);
      shape('M-49 -2Q-27 -6 -13 -15Q9 -28 24 -13Q39 0 25 15Q12 27 -7 18Q8 18 6 10Q0 1 -20 3Z','#ffe9a8');
      shape('M-6 -8Q11 -19 21 -10Q30 -2 21 6Q13 13 1 6L10 4Q15 -3 -6 -8Z','#fff7d1');
      shape('M-32 -35Q14 -46 36 -13M23 27Q9 42 -18 36',null,bright,1.8);
    }else{
      shape('M-138 -11 -57 -20 -81 -34 -32 -26 -6 -35 19 -25 41 -1 24 21 2 31 -39 25 -79 34 -61 17 -131 19 -87 3Z',deep);
      shape('M-96 -13 -35 -16 -54 -28 -12 -22 4 -29 31 -5 21 15 -4 26 -40 18 -62 20 -43 6 -85 9 -62 0Z',mid);
      shape('M-42 -9 -13 -17 7 -24 29 -4 17 11 -3 20 -31 13 -15 5 -53 4Z',bright);
      shape('M-11 -16 7 -21 25 -4 3 -9ZM-1 -6 24 -3 11 10 -19 11Z','#f2ffef');
      line([[-15,-29],[5,-36],[23,-23],[37,-9]],bright,1.7);line([[26,19],[5,34],[-17,32]],bright,1.8);
      for(let i=0;i<3;i++){const x=-65-i*16,y=i%2?24:-26;poly([[x-7,y+3],[x+5,y-3],[x+10,y-2],[x-1,y+4]],bright);}
    }
    c.restore();
  }

  function hitEffects(s) {
    for(const hit of s.impacts) {
      const k=hit.life/.22;
      c.save();c.translate(hit.x,hit.y);c.rotate(hit.angle);c.globalAlpha=Math.min(1,k*1.7);
      if(hit.blocked){
        oval(0,0,19+(1-k)*14,19+(1-k)*14,null,'#a8e9f6',2.8*k);
      }else{
        c.scale(k,k);
        shape('M0 -37 4 -10 29 -22 10 -4 45 4 9 7 23 28 2 13 -9 35 -7 10 -38 18 -12 1 -34 -14 -6 -7Z','#f7b565');
        shape('M0 -23 4 -5 18 -10 7 1 25 5 5 6 8 18 -1 8 -16 15 -7 4 -20 -5 -3 -3Z','#fff6cb');
      }
      c.restore();
    }
    for(const p of s.particles){
      c.save();c.globalAlpha=Math.min(1,p.life*4);
      line([[p.x,p.y],[p.x-p.vx*.027,p.y-p.vy*.027]],p.color,p.size);c.restore();
    }
    for(const n of s.numbers){
      c.save();c.globalAlpha=Math.min(1,n.life*4);
      const color=n.blocked?'#c4edf1':'#ffe4a7';
      text(n.text,n.x+1,n.y+2,n.blocked?16:25,INK,'center',900);
      text(n.text,n.x,n.y,n.blocked?16:25,color,'center',900);c.restore();
    }
  }

  function ventWarning(v) {
    const x=v.x,y=614,w=151;
    poly([[x-w/2+6,y-16],[x+w/2,y-16],[x+w/2-3,y+7],[x-w/2,y+7]],'#231f2a','#f4b35e',1.4);
    const left=x-59;
    poly([[left,y-10],[left-6,y+1],[left+6,y+1]],'#ffc46a');
    rect(left-.75,y-7,1.5,4,'#292832');rect(left-.75,y-2,1.5,1.5,'#292832');
    label('VENT RISING',x+9,y+1,13,'#ffdc93','center',.7);
    rect(x-w/2+4,y+6,(w-9)*(1-clamp(v.timer/.7,0,1)),2,'#ffe4a2');
  }

  function portrait(id,x,y) {
    c.save();c.translate(x,y);
    const box=path('M-31 -35H34V23L24 34H-35V-29Z');
    c.save();c.clip(box);
    rect(-35,-35,70,70,id?'#35576a':'#834740');
    for(let k=0;k<6;k++)line([[-52+k*18,35],[-10+k*18,-35]],id?'#578295':'#ae6851',2);
    c.scale(id?-1:1,1);c.translate(-1,4);c.scale(.97,.97);
    shape('M-45 36Q-27 14 -9 17L16 20 34 36Z',skins[id].gi,INK,2);head(id,0);
    c.restore();
    shape('M-31 -35H34V23L24 34H-35V-29Z',null,COLORS[id],1.7);
    c.restore();
  }
  function pip(x,y,on) {
    poly([[x,y-6],[x+6,y],[x,y+6],[x-6,y]],on?GOLD:'#2a3642',on?'#fddca0':'#7d8589',1.2);
    if(on)line([[x-2,y],[x,y-2]],'#fff0c6',1.2);
  }

  function hud(s,top) {
    const y=top+16;
    rect(0,top,1280,146,gradient(0,top,0,top+146,[[0,'#0b1c27f5'],[.74,'#0b1c27bc'],[1,'#0b1c2700']]));
    for (let i=0;i<2;i++) {
      const f=s.fighters[i],color=COLORS[i],side=x=>i?1280-x:x,align=i?'right':'left';
      c.save();c.translate(i?1280:0,y);c.scale(i?-1:1,1);
      const a=116,b=539,w=b-a;
      poly([[28,0],[95,0],[110,15],[b+14,15],[b+5,55],[111,55],[96,74],[28,74]],'#14232df2');
      poly([[a-5,31],[b+4,31],[b-2,56],[a-5,56]],'#0d1b26','#a79b834f',1);
      c.save();
      c.beginPath();c.moveTo(a,34);c.lineTo(b,34);c.lineTo(b-4,53);c.lineTo(a,53);c.closePath();c.clip();
      rect(a,34,w,19,'#3a3942');
      for(let stripe=a-20;stripe<b;stripe+=11) line([[stripe,54],[stripe+13,33]],'#574a4b',1.6);
      rect(b-w*f.trail/100,34,w*f.trail/100,19,'#eec68a');
      const bar=gradient(a,34,b,53,[[0,i?'#3985ad':'#dc4d45'],[.77,i?'#66ccdf':'#f77855'],[1,i?'#a2e6e7':'#ffac70']]);
      rect(b-w*f.hp/100,34,w*f.hp/100,19,bar);rect(b-w*f.hp/100,34,w*f.hp/100,3,'#ffedc54d');
      for(let j=1;j<10;j++) rect(a+w*j/10,34,1.5,19,'#13222e54');
      c.restore();
      const meterWidth=254;
      rect(a,62,meterWidth,6,'#263540');rect(a,62,meterWidth*f.meter/100,6,f.meter===100&&Math.sin(s.elapsed*14)>.1?PAPER:GOLD);
      rect(a+meterWidth/2-1,61,2,8,'#111f2a');
      c.restore();
      portrait(i,side(67),y+35);
      const chipX=side(67);
      rect(chipX-16,y+58,32,14,INK);label('P'+(i+1),chipX,y+69,10.5,color,'center',.8);
      display(f.name,side(116),y+1,24,PAPER,{align});
      label(f.hp+' HP',side(536),y+26,13,'#dddcc8',i?'left':'right',.6);
      const charge=f.meter===100?'OVERDRIVE':f.meter>=50?'WAVE READY':'METER';
      label(charge+'  '+f.meter,side(116),y+85,11,f.meter>=50?GOLD:'#c0c6c2',align,.65);
      label('ROUNDS',side(428),y+71,10.5,'#b9bfba',align,.5);
      pip(side(497),y+67,s.wins[i]>=1);pip(side(518),y+67,s.wins[i]>=2);
    }
    c.save();c.translate(640,y-3);
    shape('M-66 0H66L58 49 47 69 0 83 -47 69 -58 49Z','#14232e','#b59464',1.5);
    shape('M-59 4H59M-49 51 -40 64 0 76 40 64 49 51',null,'#b798713f',1);
    text(String(Math.ceil(s.time)).padStart(2,'0'),0,50,49,s.time<=10?'#ff8c71':PAPER,'center',900,MONO,-3);
    label('ROUND '+s.round,0,68,11.5,GOLD,'center',1.1);
    c.restore();
  }

  function keycap(key,x,y,w=27,color='#d6d9d0') {
    poly([[x+2,y-15],[x+w,y-15],[x+w,y+3],[x+w-2,y+5],[x,y+5],[x,y-12]],'#23313c','#75818a',1);
    text(key,x+w/2,y+.3,13.5,color,'center',700,SANS);
  }
  function bottomBar(bottom,muted) {
    const y=bottom-37;
    rect(0,y,1280,38,'#11202bed');rect(0,y,1280,1,'#ab8f695d');
    function moves(x,id) {
      label('P'+(id+1),x,y+24,14,COLORS[id],'left',.5);
      const keys=id?['K','L',';']:['F','G','H'];
      for(let i=0;i<3;i++){
        const dx=x+40+i*96;
        keycap(keys[i],dx,y+22,23);text(['Punch','Kick','Wave'][i],dx+31,y+24,14,'#d8dbd1');
      }
    }
    moves(35,0);moves(935,1);
    label('P   PAUSE     M   SOUND '+(muted?'OFF':'ON'),640,y+24,12.5,'#d6c8a8','center',.35);
  }

  function roofMark(x,y) {
    c.save();c.translate(x,y);
    shape('M-17 -8Q0 -2 17 -8L15 -3 6 -1 6 2 13 1 12 5 6 6 7 15H3L2 6 -3 6 -4 15H-8L-7 6 -13 5 -14 1 -7 2 -7 -1 -16 -3Z',GOLD);
    c.restore();
  }
  function masthead(top,right) {
    const y=top+33;
    rect(0,top,1280,69,gradient(0,top,0,top+69,[[0,'#081a24ea'],[1,'#102330a1']]));
    roofMark(51,y-2);label('ROOFTOP DOJO',82,y+4,14,PAPER,'left',2.3);
    label(right,1240,y+4,13,'#ddd1b5','right',1.3);
    rect(37,y+23,1206,1,'#d6bd8b5c');
  }

  function button(x,y,w,words) {
    poly([[x+6,y+5],[x+w+2,y+5],[x+w-8,y+56],[x-1,y+56]],INK);
    poly([[x+8,y],[x+w,y],[x+w-8,y+51],[x,y+51]],'#f5c47c','#ffe3a8',1.5);
    line([[x+15,y+5],[x+w-8,y+5]],'#ffe1a1',1.3);
    const mark=x+31;
    line([[mark+8,y+17],[mark+8,y+27],[mark-6,y+27],[mark-1,y+21]],INK,2.6);
    line([[mark-6,y+27],[mark,y+32]],INK,2.6);
    text(words,x+w/2+10,y+33,20,'#182731','center',800,SANS,.35);
  }

  function rivalCard(x,id,s) {
    const y=91,w=319,h=553,color=COLORS[id],p=skins[id];
    c.save();c.translate(x,y);
    const contour=path('M0 9 9 0H304L319 15V543L309 553H0Z');
    c.save();c.clip(contour);
    rect(0,0,w,h,gradient(0,0,w,337,id?[[0,'#284856'],[.62,'#496f7b'],[1,'#233a4a']]:[[0,'#57303a'],[.62,'#945447'],[1,'#442c35']]));
    c.save();c.translate(w/2,146);c.rotate(id?-.20:.20);
    for(let i=-11;i<12;i++)poly([[i*27-3,165],[i*21-2,22],[i*17,-110],[i*22+4,23],[i*27+6,165]],'#f6d5a80b');
    c.restore();
    oval(161,158,91,91,null,'#e6c99f48',1.6);oval(161,158,97,97,null,'#e6c99f24',1);
    c.save();c.globalAlpha=.13;crest(id,161,150,139,PAPER);c.restore();
    for(let i=0;i<16;i++)line([[13+(i*71)%284,56+(i*23)%241],[30+(i*71)%284,54+(i*23)%241]],'#e4d1a92c',1.2);
    label(ROSTER[id].title.toUpperCase(),w-16,30,12.5,PAPER,'right',1);
    poly([[0,0],[62,0],[56,39],[0,39]],color);label('P'+(id+1),28,26,19,INK,'center',.65);
    shadow(161,321,0,1.2);fighter(s.fighters[id],s,163+(id?-2:0),323,1.23,id?-1:1,'idle');

    poly([[0,324],[w,295],[w,h],[0,h]],'#14232e');
    poly([[0,323],[w,294],[w,298],[0,327]],p.bright);
    display(ROSTER[id].name,20,329,39,PAPER,{align:'left'});
    text(ROSTER[id].description,21,393,16.5,'#e3d5bc','left',500);
    rect(20,407,w-40,1,'#a4aaa64e');
    const controls=id?['← →','↑','↓','K','L',';']:['A D','W','S','F','G','H'];
    const captions=['Move','Jump','Guard','Punch','Kick','Wave'];
    for(let row=0;row<3;row++)for(let col=0;col<2;col++){
      const j=row*2+col,dx=20+col*149,dy=437+row*38;
      keycap(controls[j],dx,dy,40,PAPER);text(captions[j],dx+51,dy+2,16,'#e6e1d2','left',600);
    }
    rect(0,h-4,w,4,color);c.restore();
    c.strokeStyle=id?'#7499a6':'#b98270';c.lineWidth=1.35;c.stroke(contour);
    c.restore();
  }

  function title(s,top,bottom,muted) {
    rect(0,top,1280,bottom-top,'#0a1a2642');
    masthead(top,'LOCAL VERSUS   /   TWO PLAYERS');
    rivalCard(36,0,s);rivalCard(925,1,s);

    // The two slashes behind the wordmark keep the letterforms clear over moonlit scenery.
    c.save();c.translate(640,293);
    shape('M-259 -76 -209 -86 -229 -89 214 -110 242 -101 209 -88 255 -91 224 -55 236 -56 191 -25 -237 -6 -213 -28 -252 -23 -235 -51Z','#182b34f2');
    shape('M-245 24 -215 13 226 -10 255 -3 228 16 254 12 233 36 245 39 210 55 222 58 179 84 -242 103 -220 80 -253 84 -233 60 -253 59 -221 34Z','#192831f0');
    shape('M-248 107 233 82 208 92 -196 113Z','#e57453');c.restore();
    const logoY=199;
    crest(0,640,140,42,GOLD,true);
    label('ROOFTOP TOURNAMENT',640,182,13,'#ffdda3','center',2.4);
    display('EMBER',641,logoY,88,PAPER,{max:467,ink:true,cut:'#925545'});
    display('CLASH',640,logoY+104,96,'#ffd189',{max:480,ink:true,cut:'#aa5947'});
    label('BEST OF THREE   /   SHARED KEYBOARD',640,452,12.5,PAPER,'center',.85);
    button(480,491,320,'PRESS ENTER');
    text('or click to start',640,569,16,PAPER,'center',600);
    const y=608;
    rect(466,y,348,1,'#dfc39b8c');
    label('50 METER',548,y+25,11.5,GOLD,'center',1.05);
    label('100 METER',733,y+25,11.5,GOLD,'center',1.05);
    text('Special wave',548,y+46,16,PAPER,'center',700);text('Overdrive',733,y+46,16,PAPER,'center',700);
    rect(639,y+14,1,35,'#c7b69c78');
    const fy=bottom-25;
    rect(0,fy-24,1280,49,'#13232de0');rect(35,fy-24,1210,1,'#be9e7260');
    label('P / ESC   PAUSE',39,fy+5,12.5,'#d8c9ad','left',.8);
    label('M   SOUND '+(muted?'OFF':'ON'),1240,fy+5,12.5,'#d8c9ad','right',.8);
  }

  function banner(topline,word,bottomline,color=GOLD) {
    c.save();c.translate(640,319);
    shape('M-320 -78 -281 -85 302 -79 292 -69 330 -66 303 -51 322 -50 294 -29 288 32 302 40 273 54 299 55 266 76 -317 82 -298 66 -323 68 -304 48 -315 49 -295 19 -286 -33 -314 -38 -291 -54 -331 -52Z','#14232df2');
    line([[-238,-73],[240,-73]],color,1.5);line([[-239,73],[237,73]],color,1);
    label(topline,0,-47,13,color,'center',2);
    display(word,0,-32,64,PAPER,{max:450,ink:true,cut:'#805c49'});
    text(bottomline,0,58,16,'#edd9b7','center',650);
    c.restore();
  }

  function matchResult(s,top,bottom) {
    const f=s.fighters[s.winner],id=f.id,color=COLORS[id];
    rect(0,top,1280,bottom-top,gradient(0,0,1280,120,[[0,'#10232cec'],[.47,'#142b36bf'],[.78,'#1a34452f'],[1,'#172c3682']]));
    masthead(top,'MATCH RESULT   /   BEST OF THREE');
    c.save();c.translate(916,399);c.rotate(-.14);
    for(let i=0;i<8;i++) {
      const x=-145+i*45;
      poly([[x-21,205],[x+31,-228+(i%3)*27],[x+48,-252+(i%4)*32],[x-2,206]],id?'#49839b55':'#b65e4b55');
    }
    c.restore();
    shadow(926,664,0,1.8);fighter(f,s,926,665,1.91,-1,'win');
    c.save();c.translate(95,139);
    shape('M0 14 16 0H492L541 19 517 28 536 29 512 46 501 289 512 300 495 310 507 312 481 329H0Z','#14242ff5');
    shape('M0 15 16 0H267L259 4H18L4 18V54H0Z',color);
    crest(id,43,50,25,color,true);label('ROOFTOP CHAMPION',73,56,15,color,'left',1.9);
    display(f.name,30,85,83,PAPER,{align:'left',max:450,ink:true});
    display('WINS',29,183,74,color,{align:'left',ink:true,cut:INK});
    rect(31,282,418,1,'#b7af9268');
    label(ROSTER[id].title.toUpperCase(),32,308,14,'#ddc9a7','left',1.4);
    c.restore();
    const scoreY=506;
    label('KAI',135,scoreY,16,COLORS[0]);pip(198,scoreY-6,s.wins[0]>=1);pip(219,scoreY-6,s.wins[0]>=2);
    text(s.wins.join('  –  '),334,scoreY+5,29,PAPER,'center',800,MONO);
    pip(450,scoreY-6,s.wins[1]>=1);pip(471,scoreY-6,s.wins[1]>=2);label('REN',537,scoreY,16,COLORS[1],'right');
    button(121,550,429,'PRESS ENTER FOR REMATCH');
    text('or click to rematch',334,628,15,'#ebdec2','center',600);
  }

  function waveTag(f) {
    const over=f.attack.over,y=f.y-265,color=COLORS[f.id];
    c.save();c.translate(f.x,y);
    poly([[-73,-19],[76,-19],[68,19],[-78,19]],'#11232def');
    line([[-71,-19],[74,-19]],over?GOLD:color,1.5);
    label(over?'OVERDRIVE':'SPECIAL',0,-5,10.5,over?GOLD:color,'center',1.3);
    text(ROSTER[f.id].wave.toUpperCase(),0,12,15,color,'center',800,SANS,.6);
    c.restore();
  }

  function stage(s) {
    deck();
    torch(74,s.elapsed);torch(1206,s.elapsed+.32);
    for(const v of s.vents)vent(v,s.elapsed);
    air(s.elapsed);
  }

  function draw(s,paused=false,muted=false) {
    const dpr=Math.min(window.devicePixelRatio||1,2), w=canvas.clientWidth, h=canvas.clientHeight;
    if(!w||!h)return;
    const width=Math.round(w*dpr),height=Math.round(h*dpr);
    if(canvas.width!==width||canvas.height!==height){canvas.width=width;canvas.height=height;}
    c.setTransform(dpr,0,0,dpr,0,0);rect(0,0,w,h,'#101e28');
    const fit=Math.min(w/FIELD.width,h/FIELD.height);
    c.translate((w-FIELD.width*fit)/2,(h-FIELD.height*fit)/2);c.scale(fit,fit);
    const top=-Math.min(78,(h/fit-FIELD.height)/2),bottom=720-top;
    c.save();c.beginPath();c.rect(0,top,1280,bottom-top);c.clip();
    sky();
    if(s.phase==='title'||s.phase==='match') {
      stage(s);
      if(s.phase==='title')title(s,top,bottom,muted);else matchResult(s,top,bottom);
      c.restore();return;
    }

    const [a,b]=s.fighters;
    // The camera zooms in as the fighters close (up to 1.31x) and settles back
    // to 1x as they separate, tracking their midpoint but clamped so the view
    // never shows past the arena's walls on either side.
    const zoom=1+.31*clamp(1-Math.abs(a.x-b.x)/890,0,1);
    const half=640/zoom,center=clamp((a.x+b.x)/2,half,1280-half);
    const shakeX=Math.sin(s.elapsed*111)*s.shake,shakeY=Math.cos(s.elapsed*91)*s.shake*.44;
    c.save();c.translate(640+shakeX,FIELD.groundY+shakeY);c.scale(zoom,zoom);c.translate(-center,-FIELD.groundY);
    stage(s);
    for(const f of s.fighters)shadow(f.x,FIELD.groundY,FIELD.groundY-f.y);
    // Keep the active limb in front when two bodies overlap.
    const front=a.attack&&!b.attack?a:b;
    for(const f of [front===a?b:a,front])fighter(f,s);
    for(const p of s.projectiles)projectile(p,s.elapsed);
    hitEffects(s);
    if(s.flash>0) {
      c.save();
      c.globalAlpha=Math.min(1,s.flash/FLASH_DURATION)*0.45;
      rect(-80,-105,1440,960,'#fff4d5');
      c.restore();
    }
    for(const f of s.fighters)if(f.attack?.kind==='special'&&s.phase==='fight')waveTag(f);
    // Warnings are the final world-space layer, above fighters, waves, particles and flash.
    for(const v of s.vents)if(v.phase==='warning'&&s.phase==='fight')ventWarning(v);
    c.restore();
    hud(s,top);bottomBar(bottom,muted);
    if(paused) {
      rect(0,top,1280,bottom-top,'#101e2b8a');
      banner('ROUND '+s.round,'PAUSED','Press P, Esc or Enter to resume');
    } else if(s.phase==='intro') {
      banner('ROUND '+s.round,s.phaseTime<.86?'READY':'FIGHT!','First to two rounds');
    } else if(s.phase==='ko') {
      banner(s.finishReason==='time'?'TIME EXPIRED':'KNOCKOUT',s.finishReason==='time'?'TIME!':'K.O.!',
        s.roundWinner<0?'Draw · replay the round':s.fighters[s.roundWinner].name+' takes the round');
    } else if(s.phase==='roundEnd') {
      banner('ROUND '+s.round+' COMPLETE',s.roundWinner<0?'DRAW':s.fighters[s.roundWinner].name+' WINS',
        s.wins.join('  –  ')+'     ·     Press Enter to advance');
    }
    c.restore();
  }
  return {draw};
}
