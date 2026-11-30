// Character looks for the sidekick: HAL 9000, Ultren, TARS, T-800 (Terminator 2) and Rita X.
// Provides both crisp vector Retina 2D rendering (`renderCanvas` — zero bitmap RAM overhead) with signature
// animations (HAL 9000 optic lens, TARS 4-block Interstellar walk, 3D Matrix Arnold T-800 bust & HUD target scan)
// AND legacy indexed LED pixel grids (`body` / `cursor`) for compatibility.
(() => {
  const R = window.Jarvis;
  const TAU = Math.PI * 2;
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const LV = { h: 1, H: 2, s: 3, S: 4, z: 2, c: 2, C: 1, k: 3, w: 4, t: 1, T: 2, 0: 0, 1: 1, 2: 2, 3: 3, 4: 4 };
  const SWING = new Set(['t', 'T']);

  // Pre-computed Cyberdyne orbital reticle nodes for T-800 overdrive mode (zero per-frame GC).
  const T800_RING_NODES = Array.from({ length: 16 }, (_, i) => (i / 16) * TAU);

  // eye: the viewer's-right eye's inner column (from the centre) and top row; mouth: its row; cy: the row of the
  // body point; fade: rows at the bottom that fade out.
  const ART = {
    // TARS: articulated 4-slab titanium monolith with dark collar band & glowing amber matrix readout.
    tars: {
      L: {
        w: 19, cy: 14, fade: 3, eye: [2, 10], mouth: 14,
        rows: [
          '...................','....kk.kk.kk.kk....','....ss.ss.ss.ss....','....ss.ss.ss.ss....','....ss.ss.ss.ss....',
          '....00.00.00.00....','....00.00.00.00....','....kk.kk.k4.k4....','....ss.ss.4s.4s....','....ss.ss.s4.ss....',
          '....cc.cc.cc.cc....','....cc.cc.cc.cc....','....cc.cc.cc.cc....','....CC.CC.CC.CC....','....CC.CC.CC.CC....',
          '....CC.CC.CC.CC....','....CC.CC.CC.CC....','....CC.CC.CC.CC....','....CC.CC.CC.CC....','....zz.zz.zz.zz....',
          '....zz.zz.zz.zz....','....zz.zz.zz.zz....','...................','...................','...................'
        ],
      },
      S: {
        w: 13, cy: 8, fade: 2, eye: [1, 5], mouth: 8,
        rows: ['.............','..kk.kk.kk.k.','..ss.ss.s4.s.','..00.00.00.0.','..cc.cc.4c.c.','..CC.CC.CC.C.','..CC.CC.CC.C.','..zz.zz.zz.z.','.............'],
      },
      X: {
        w: 9, cy: 4, fade: 1, eye: [1, 3], mouth: 5,
        rows: ['..k.k.k..','..s.s.4..','..0.0.0..','..c.c.c..','..C.C.C..','..z.z.z..'],
      },
    },
    // T-800 (Arnold Terminator 2): flat-top buzz cut, Gargoyles biker shades, square jaw, battle-damaged crimson optic & biker leather.
    t800: {
      L: {
        w: 29, cy: 14, fade: 5, eye: [2, 11], mouth: 18,
        patch: [[0, 10, 'hhHHhhh'], [1, 9, 'hhHHHhh'], [10, 9, '4444.4444'], [11, 9, '0000.0000'], [12, 9, '0000.0000']],
        over: [[10, 8, '0444444', true], [11, 8, '0000000', true], [12, 8, '0000000', true]],
        rows: [
          '...............', '..........hhhhh', '........hhhHHHH', '.......hhhhhhhh', '......hhhhhhhhh', '......hhhhhhhhh',
          '......hhhhsssss', '......hhsssssss', '......hssssssss', '......sssssssss', '.....zsssssssss', '.....zsssssssss',
          '.....zsssssssss', '......sssssssss', '......sssssssss', '......sssssssss', '.......ssssssss', '........sssssss',
          '.........ssssss', '..........sssss', '...........zsss', '...........zsss', '......kkkssskkk', '....kkkkkkkkkkk',
          '...kkSSkkcckkk0', '..kkSSSkkcckkk0', '.kkSSSSkccc00k0', 'kkSSSSSkccc00k0', 'kkkkkkkc0cc00k0', 'kkkkkkkc0cc00k0',
        ],
      },
      S: {
        w: 17, cy: 8, fade: 3, eye: [2, 7], mouth: 11,
        over: [[6, 4, '0444', true], [7, 4, '0000', true]],
        rows: ['....hhhhh', '...hhHHhh', '..hhhhhhh', '..hhsssss', '..hssssss', '.zsssssss', '.zsssssss', '..sssssss', '..sssssss', '...ssssss', '....sssss', '.....ssss', '......sss', '...kksssk', '..kSSkkc0', '.kSSSkcc0', 'kkkkkcc00'],
      },
      X: {
        w: 11, cy: 4, fade: 1, eye: [1, 3], mouth: 5,
        over: [[3, 2, '044', true]],
        rows: ['..hhhh', '.hhHHh', '.hssss', 'zsssss', '.sssss', '..ssss', '..kksk', '.kSSkc'],
      },
    },
    // Rita X: long waves swept over her right shoulder, bright cat-eye glasses, a drop earring on the bare side, a
    // beauty mark, a narrow jaw and fuller lips; a blazer over an open blouse.
    rita: {
      L: {
        w: 29, cy: 14, fade: 5, eye: [2, 12], mouth: 18, blush: [6, 16], tail: [11, 29],
        patch: [[15, 5, 'w'], [16, 5, 'w'], [17, 20, '0']],
        over: [[11, 6, '4444444', true], [10, 5, '4', true], [12, 6, '4', true], [12, 13, '4', true], [12, 14, '4']],
        mouths: {
          closed: ['.1.1.', '00000', '.111.'], talk1: ['.111.', '.000.', '.111.'], talk2: ['.111.', '00000', '01110', '00000', '.111.'],
          shout: ['.111.', '00000', '01110', '01110', '00000'], o: ['.1.', '0.0', '.0.'], frown: ['.111.', '00000', '0...0'],
          grin: ['1.....1', '0000000', '0444440', '.00000.'], flat: ['.111.', '00000'],
        },
        rows: [
          '.............................', '...........hhhhhhh...........', '.........hhhHHHHHhhh.........', '.......hhhHhhhhhhhhhhh.......', '......hhhhhhhhhhhhhhhhhh.....', '.....hhhhhhhhhhhhhhhhhhhh....',
          '.....hhhhhhhhhhhhhhhhhhhhh...', '....hhhhhhhhhhhhhhhhhhhhhh...', '....hhhhhhhhhhhhhhhhhhhhhhh..', '....hhhhhhhhhhhhhhhhhhhhhhh..', '....hhhhssssssssshhhhhhhhhhh.', '....hhhsssssssssssshhhhhhhhht',
          '....hhssssssssssssssssshhhhtt', '....hsssssssssssssssssshhhhtt', '.....sssssssssssssssssshhhhtt', '......ssssssssssssssssshhhTtt', '......ssssssssssssssssshhhTtt', '.......sssssssssssssss.hhTtt.',
          '........sssssssssssss..hhTtt.', '.........sssssssssss..hhhTtt.', '..........sssssssss..hhhhTtt.', '............sssss...hhhhhTtt.', '.............zsz...hhhhhTtt..', '.............zsz..hhhhhTtt...',
          '......CCCCkwzssswkhhhhTtt....', '....CCCCCCkwsssswkhhhTtt.....', '..CCCCCCCCCkwssswkCChTttCC...', '.CCCCCCCCCCkwszswkCCCtttCCCC.', 'CCCCCCCCCCCkwwzwwkCCCCttCCCCC', 'CCCCCCCCCCCCkwwwkCCCCCCCCCCCC',
        ],
      },
      S: {
        w: 17, cy: 8, fade: 3, eye: [2, 8], mouth: 11, blush: [4, 10], tail: [7, 16],
        over: [[7, 4, '4444', true], [7, 8, '4'], [6, 3, '4', true], [8, 4, '4', true]],
        rows: ['.................', '......hhhhh......', '....hhhHHHhhh....', '...hhhhhhhhhhh...', '...hhhhhhhhhhhh..', '..hhhhhhhhhhhhhh.', '..hhhssssshhhhhh.', '..hssssssssssshht', '..hssssssssssshtt', '..sssssssssssshtt', '..w.ssssssssshTt.', '....sssssssss.hTt', '.....sssssss.hhTt', '.......zsz..hhTt.', '....CCkwswkhhTt..', '..CCCCCkwkCCTtCC.', 'CCCCCCCkwkCCCtCCC'],
      },
      X: {
        w: 11, cy: 4, fade: 1, eye: [1, 3], mouth: 5, tail: [3, 8],
        over: [[2, 3, '44', true], [2, 5, '4']],
        rows: ['...hhhhh...', '..hhhhhhhh.', '.hhhssshhhh', '.hssssssshT', '.sssssssshT', '..ssssssshT', '...ssssshTt', '....zszhTt.', '..CCkwkCtCC'],
      },
    },
    // Ultren: a chrome war machine, front on. A segmented skull with a crest down the middle, an angry brow
    // over deep sockets with glowing slit eyes, hooks sweeping down from the temples, a long narrow jaw, a cabled neck
    // and heavy armoured shoulders.
    ultren: {
      L: {
        w: 29, cy: 14, fade: 5, eye: [2, 9], mouth: 17,
        mouths: {
          closed: ['00000'], talk1: ['00000', '03330', '.000.'], talk2: ['00000', '03430', '03430', '.000.'],
          shout: ['0000000', '0344430', '0344430', '.00000.'], o: ['.000.', '03330', '.000.'], frown: ['.000.', '0...0'],
          grin: ['0.....0', '.00000.', '..333..'], flat: ['00000'],
        },
        rows: [
          '...........zssS', '.........zsshzS', '........zsshszS', '.......zsshsszS', '.......zshssszS', '.....h.zhsssszS',
          '....zh.zssssszS', '....zh.z00ssszS', '....zh.z00000zS', '....z..z00000zS', '....z..zs0000zs', '....z..zss000zs',
          '....z..zsSsszss', '....z...zhhzsss', '....z....zhzsss', '.....z...zhzsss', '.....z....zzsss', '......z...zssss',
          '.......z...zsss', '........z...zss', '.............zs', '............hsh', '.........CCchsh', '.....kkkCCcchsh',
          '...kccckCCcchsh', '..kcccckCCcchsh', '.kccccckCCccchk', 'kccccckCCcccchk', 'cccccckCCcccchk', 'cccccckCCcccchk',
        ],
      },
      S: {
        w: 17, cy: 8, fade: 3, eye: [2, 5], mouth: 11,
        mouths: { closed: ['000'], talk1: ['000', '030'], talk2: ['000', '343', '000'], shout: ['000', '343', '343', '000'], o: ['0'], frown: ['.0.', '0.0'], grin: ['0.0', '030'], flat: ['000'] },
        rows: ['......zsS', '....zshzS', '...zshszS', '...zhsszS', '.h.zssszS', '.z.z00szS', '.z.z000zs', '.z.zs00zs', '.z.zsszss', '..z.zhzss', '...z.zhss', '.....zsss', '.......zs', '......hsh', '..kkCchsh', 'kcckCCchk', 'kcckCCcck'],
      },
      X: {
        w: 11, cy: 4, fade: 1, eye: [2, 3], mouth: 6,
        mouths: { closed: ['000'], talk1: ['030'], talk2: ['333'], shout: ['333'], o: ['0'], frown: ['0'], grin: ['000'], flat: ['000'] },
        rows: ['...zsS', '.zshzS', '.zsszS', '.z00zS', '.zsszs', '..zsss', '...zss', '....hs', '.kCChs'],
      },
    },
    // HAL 9000: iconic circular metallic bezel surrounding an obsidian dome with glowing crimson & amber optical iris.
    hal: {
      L: {
        w: 29, cy: 12, fade: 2, eye: [0, 12], mouth: null, oneEye: true,
        rows: [
          '.......ssssssss', '.....ssSSSSSSss', '....sSS000000Ss', '...sS00000000Ss', '..sS0000110000S',
          '.sS00011221100S', '.sS00112332110S', 'sS001233443210S', 'sS001234444320S', 'sS001234444320S',
          'sS001233443210S', '.sS00112332110S', '.sS00011221100S', '..sS0000110000S', '...sS00000000Ss',
          '....sSS000000Ss', '.....ssSSSSSSss', '.......ssssssss',
        ],
      },
      S: {
        w: 17, cy: 7, fade: 1, eye: [0, 7], mouth: null, oneEye: true,
        rows: ['....sssss', '..ssSSSSS', '.sS001100', 'sS0124421', 'sS0124421', '.sS001100', '..ssSSSSS', '....sssss'],
      },
      X: {
        w: 11, cy: 4, fade: 1, eye: [0, 4], mouth: null, oneEye: true,
        rows: ['..ssss', '.sS00S', 'sS044S', '.sS00S', '..ssss'],
      },
    },
    // Ken Kai, who made Roamies (not a look; no page shows him since the About page went): a textured dark fringe over faded sides,
    // and a hoodie with its drawstrings.
    ken: {
      L: {
        w: 29, cy: 14, fade: 5, eye: [2, 12], mouth: 18,
        patch: [[0, 10, 'hh.h'], [0, 16, 'h.hh'], [1, 9, 'hhhHhhh'], [7, 15, 'shh'], [8, 16, 'h']],
        rows: [
          '...............', '.........hhhhhh', '.......hhhhhhhh', '......hhhhHHhhh', '.....hhhhhhhhhh', '.....Hhhhhhhhhh',
          '.....HHhhhhhhhh', '.....HHhshhshhh', '.....HHssshssss', '.....Hsssssssss', '.....zsssssssss', '....zzsssssssss',
          '....zzsssssssss', '....zzsssssssss', '.....zsssssssss', '......sssssssss', '......sssssssss', '.......ssssssss',
          '.......ssssssss', '........sssssss', '..........sssss', '............sss', '............zss', '............zss',
          '........cccccCz', '.....CCCCCcccCc', '...CCCCCCCCCwCC', '..CCCCCCCCCCwCC', '.CCCCCCCCCCCwCC', 'CCCCCCCCCCCCkCC',
        ],
      },
      S: {
        w: 17, cy: 8, fade: 3, eye: [2, 8], mouth: 11,
        patch: [[0, 5, 'h.h'], [0, 10, 'h'], [4, 9, 'sh']],
        rows: ['.........', '....hhhhh', '...hhhHhh', '..Hhhhhhh', '..Hhhshhs', '..Hssssss', '..sssssss', '.zsssssss', '.zsssssss', '..sssssss', '..sssssss', '...ssssss', '....sssss', '......sss', '.......zs', '...CCcccz', 'CCCCCCCwC'],
      },
      X: {
        w: 11, cy: 4, fade: 1, eye: [1, 3], mouth: 5,
        patch: [[0, 3, 'h.hh']],
        rows: ['......', '.hhhhh', '.Hhshh', '.sssss', 'zsssss', '.sssss', '..ssss', '...zss', '..CCwC'],
      },
    },
  };
  // Mirror the half rows once. w is the whole width (odd, so there's a centre column).
  for (const who in ART) for (const sz in ART[who]) {
    const a = ART[who][sz], half = (a.w + 1) / 2;
    a.rows = a.rows.map((r) => (r.length === a.w ? r : r.length === half ? r + [...r.slice(0, -1)].reverse().join('') : (console.warn(`people.js: ${who} ${sz} row "${r}" is ${r.length} wide, not ${half} or ${a.w}`), r)));
    a.cx = half - 1;
    for (const [j, i, str] of a.patch ?? []) a.rows[j] = a.rows[j].slice(0, i) + str + a.rows[j].slice(i + str.length);
  }

  // Eyes, drawn for the viewer's-right eye and mirrored for the left. Each: open, wide, shut, happy, dizzy, sleepy.
  const EYES = {
    tars: {
      L: { open: ['44', '44'], wide: ['44', '44', '44'], shut: ['22', '..'], happy: ['44', '4.'], dizzy: ['4.', '.4'], sleepy: ['22'] },
      S: { open: ['4'], wide: ['4'], shut: ['2'], happy: ['4'], dizzy: ['4'], sleepy: ['2'] },
      X: { open: ['4'], wide: ['4'], shut: ['2'], happy: ['4'], dizzy: ['4'], sleepy: ['2'] },
    },
    rita: {
      L: { open: ['.22200', '00000.', '04110.', '01110.', '.222..'], wide: ['.22200', '00000.', '04110.', '01110.', '01110.', '.222..'], shut: ['......', '......', '....00', '00000.', '.0.0..'], happy: ['......', '......', '.000.0', '0...0.'], dizzy: ['0...0', '.0.0.', '..0..', '.0.0.', '0...0'], sleepy: ['......', '......', '......', '00000.', '....00'] },
      S: { open: ['00', '40'], wide: ['00', '40', '00'], shut: ['..', '00'], happy: ['.0.', '0.0'], dizzy: ['0.0', '.0.'], sleepy: ['..', '00'] },
      X: { open: ['0', '0'], wide: ['0', '0'], shut: ['.', '0'], happy: ['0'], dizzy: ['0'], sleepy: ['.', '0'] },
    },
    // Glowing slits in deep sockets, angled down to the middle.
    ultren: {
      L: { open: ['...44', '.4444', '4443.'], wide: ['..344', '44444', '44444', '.443.'], shut: ['...33', '333..'], happy: ['.....', '34444'], dizzy: ['3.3', '.4.', '3.3'], sleepy: ['.....', '33333'] },
      S: { open: ['.4', '44'], wide: ['44', '44'], shut: ['..', '33'], happy: ['..', '44'], dizzy: ['3.', '.3'], sleepy: ['..', '33'] },
      X: { open: ['4'], wide: ['4'], shut: ['3'], happy: ['4'], dizzy: ['4'], sleepy: ['3'] },
    },
    // One central HAL optic eye in dark crimson bezel.
    hal: {
      L: { open: ['44', '44', '33'], wide: ['44', '44', '44', '33'], shut: ['..', '22'], happy: ['44', '43'], dizzy: ['4.', '.4'], sleepy: ['..', '11'], angry: ['44', '44'], sad: ['22', '11'] },
      S: { open: ['4', '4'], wide: ['4', '4', '3'], shut: ['2'], happy: ['4'], dizzy: ['4'], sleepy: ['1'], angry: ['4'], sad: ['2'] },
      X: { open: ['4'], wide: ['4'], shut: ['2'], happy: ['4'], dizzy: ['4'], sleepy: ['1'], angry: ['4'], sad: ['2'] },
    },
    ken: {
      L: { open: ['000', '040'], wide: ['000', '040', '000'], shut: ['...', '000'], happy: ['.0.', '0.0'], dizzy: ['0.0', '.0.', '0.0'], sleepy: ['...', '000'] },
      S: { open: ['0', '0'], wide: ['0', '0', '0'], shut: ['.', '0'], happy: ['0'], dizzy: ['0'], sleepy: ['.', '0'] },
      X: { open: ['0', '0'], wide: ['0', '0'], shut: ['.', '0'], happy: ['0'], dizzy: ['0'], sleepy: ['.', '0'] },
    },
    t800: {
      L: { open: ['000', '040'], wide: ['000', '040', '000'], shut: ['000', '000'], happy: ['040', '000'], dizzy: ['404', '040'], sleepy: ['000', '000'] },
      S: { open: ['0', '4'], wide: ['0', '4'], shut: ['0'], happy: ['4'], dizzy: ['4'], sleepy: ['0'] },
      X: { open: ['0'], wide: ['4'], shut: ['0'], happy: ['4'], dizzy: ['4'], sleepy: ['0'] },
    },
  };
  // Mouths, centred: closed (a small smile), talk1, talk2 (open wider), shout, o, frown, grin, flat.
  const MOUTHS = {
    L: { closed: ['0..0', '.00.'], talk1: ['.00.', '.00.'], talk2: ['.00.', '0110', '0110', '.00.'], shout: ['.00.', '0110', '0110', '0110', '.00.'], o: ['.0.', '0.0', '.0.'], frown: ['.00.', '0..0'], grin: ['000000', '044440', '.0000.'], flat: ['000'] },
    S: { closed: ['0'], talk1: ['0', '0'], talk2: ['.0.', '000', '.0.'], shout: ['.0.', '000', '000', '.0.'], o: ['0'], frown: ['.0.', '0.0'], grin: ['0.0', '.0.'], flat: ['000'] },
    X: { closed: ['0'], talk1: ['0'], talk2: ['00'], shout: ['00'], o: ['0'], frown: ['0'], grin: ['00'], flat: ['0'] },
  };

  // A grid of levels around the figure. -1 is empty; fig marks the figure itself (outlined).
  const grid = (x0, y0, w, h) => ({ x0, y0, w, h, lv: new Int8Array(w * h).fill(-1), fig: new Uint8Array(w * h) });
  const at = (G, gx, gy) => { const x = gx - G.x0, y = gy - G.y0; return x < 0 || y < 0 || x >= G.w || y >= G.h ? -1 : y * G.w + x; };
  const set = (G, gx, gy, l, fig = 0) => { const i = at(G, gx, gy); if (i >= 0) { G.lv[i] = l; if (fig) G.fig[i] = 1; } };
  const get = (G, gx, gy) => { const i = at(G, gx, gy); return i < 0 ? -1 : G.lv[i]; };
  // Stamps rows of '0'-'4' ('.' leaves the cell) with their top-left at (gx, gy), or mirrored with their top-right there.
  const stamp = (G, rows, gx, gy, mirror = false) => rows.forEach((row, j) => {
    for (let i = 0; i < row.length; i++) if (row[i] !== '.') set(G, mirror ? gx - i : gx + i, gy + j, +row[i]);
  });
  // Dark cells all round the figure: anything empty next to a figure cell (not along the faded bottom).
  function outline(G, ok) {
    const out = [];
    for (let y = 0; y < G.h; y++) for (let x = 0; x < G.w; x++) {
      const i = y * G.w + x;
      if (G.lv[i] >= 0) continue;
      const n = (dx, dy) => { const xx = x + dx, yy = y + dy; return xx >= 0 && yy >= 0 && xx < G.w && yy < G.h && G.fig[yy * G.w + xx]; };
      if ((n(1, 0) || n(-1, 0) || n(0, 1) || n(0, -1)) && ok(G.y0 + y)) out.push(i);
    }
    for (const i of out) G.lv[i] = 0;
  }
  const flush = (k, G) => { for (let y = 0; y < G.h; y++) for (let x = 0; x < G.w; x++) { const l = G.lv[y * G.w + x]; if (l >= 0) k.put(G.x0 + x, G.y0 + y, l); } };
  const spring = (st, want, k, c) => {
    const s = (st.swing ??= { x: 0, v: 0 }), dt = Math.min(0.05, st.dt ?? 0.016);
    s.v += ((want - s.x) * k - s.v * c) * dt; s.x += s.v * dt;
    return s.x;
  };

  const person = (who) => ({
    // Talking: the real voice when it's playing, else a made-up level while it talks.
    level(st) {
      if (st.mode === 'talk' && st.voice != null) return clamp(st.voice * 1.4, 0, 1);
      if (st.mode === 'talk') return clamp(0.5 + 0.5 * Math.sin(st.t * 13) * Math.abs(Math.sin(st.t * 3.1 + 1)), 0, 1);
      return 0;
    },
    // The body: cx, cy (cells) the body point, rad its radius in cells. k: { put, L, th }.
    body(k, cx, cy, rad, st) { flush(k, this.draw(k, Math.round(cx), Math.round(cy), st, rad >= 9 ? 'L' : 'S')); },
    // Pointer form: a pixel arrow tip at the hotspot (hx, hy), the head beside it.
    cursor(k, cx, cy, hx, hy, st) {
      const G = this.draw(k, cx + 2, cy + 2, st, 'X');
      const ARROW = ['4', '44', '444', '4444', '44', '.4'];
      ARROW.forEach((row, j) => { for (let i = 0; i < row.length; i++) if (row[i] !== '.') set(G, hx + i, hy + j, 4, 1); });
      outline(G, () => true);
      flush(k, G);
    },

    draw(k, cx, cy, st, size) {
      const a = ART[who][size], t = st.t, lvl = this.level(st), A = st.act;
      // Body motion: a shake when upset, a droop asleep (the hop on hype is the kit's: by already has it, and a second
      // hop of our own at another rate made it stutter). Talking moves only the mouth, so the head and the speech
      // bubble beside it hold still while it speaks.
      const shake = A === 'upset' && st.actA % 0.9 < 0.32 ? Math.round(Math.sin(t * 48)) : 0;
      const droop = st.sleepy > 0.5 ? 1 : 0;
      const x0 = cx - a.cx + shake, y0 = cy - a.cy + droop;
      const G = grid(x0 - 3, y0 - 4, a.w + 6, a.rows.length + 8);
      // Swinging hair: against the way it moves, a little sway at rest, a toss on hype.
      const swing = spring(st, clamp(-(st.vx ?? 0) / 260, -2.5, 2.5) + Math.sin(t * 1.6) * 0.35 + (A === 'hype' ? Math.sin(st.actA * 6.5) * 1.2 : 0), 30, 6);
      const [tTop, tEnd] = a.tail ?? [0, 1];
      const fadeAt = a.rows.length - a.fade;
      a.rows.forEach((row, j) => {
        for (let i = 0; i < row.length; i++) {
          const ch = row[i];
          if (ch === '.' || ch === ' ') continue;
          // The bottom rows dissolve, more each row, like a projection fading out.
          if (j >= fadeAt && (j - fadeAt + 1) / (a.fade + 1) > (size === 'L' ? k.th(x0 + i, y0 + j) : ((i + j) & 1 ? 0.3 : 0.65))) continue;
          let dx = 0;
          if (SWING.has(ch)) { const u = clamp((j - tTop) / (tEnd - tTop), 0, 1); dx = Math.round(swing * u * u); }
          set(G, x0 + i + dx, y0 + j, LV[ch], 1);
        }
      });
      const c = { G, a, x: x0 + a.cx, y: y0, st, t, size, lvl };
      this.face(c);
      this.extra(c);
      outline(G, (gy) => gy < y0 + fadeAt);
      return G;
    },

    face(c) {
      const { G, a, x, y, st, size, lvl } = c;
      const lx = Math.round(clamp(st.look[0], -1, 1) * (size === 'L' ? 1.2 : 0.6)), ly = Math.round(clamp(st.look[1], -1, 1) * (size === 'L' ? 0.8 : 0.4));
      // With no mouth, the eye talks: it opens wide on the loud parts of the voice.
      const talks = a.mouth == null && st.mode === 'talk' && lvl > 0.45;
      const state = st.dizzy > 0.5 ? 'dizzy' : st.sleepy > 0.5 ? 'sleepy' : st.happy > 0.5 ? 'happy' : st.open < 0.35 && !talks ? 'shut' : st.wide > 0.5 || talks ? 'wide' : 'open';
      // With no brows (the one-eyed head), the eye itself narrows when angry and dims when sad.
      const E = (state === 'open' && a.oneEye && EYES[who][size][st.brow]) || EYES[who][size][state];
      const ex = a.eye[0], ey = y + a.eye[1] + ly - (state === 'wide' ? 1 : 0);
      stamp(G, E, x + ex + lx, ey);
      stamp(G, E, x - ex + lx, ey, true);
      // Brows (where no hair covers them), from the agent's pose or the act.
      const brow = st.brow;
      if (size !== 'X' && !a.oneEye && (brow || who === 't800' || who === 'ken')) {
        const by = ey - (size === 'L' ? 2 : 1) - (brow === 'raised' ? 1 : 0), bw = size === 'L' ? 4 : 2;
        for (const s of [1, -1]) for (let i = 0; i < bw; i++) {
          const bx = x + s * (ex + i) + lx;
          const yy = by + ((brow === 'angry' || brow === 'determined') && i === 0 ? 1 : brow === 'sad' && i === bw - 1 ? 1 : 0);
          if (get(G, bx, yy) < 2) continue;
          set(G, bx, yy, who === 't800' || who === 'ken' ? 1 : 2 - (brow ? 1 : 0));
        }
      }
      // Blush: when happy (Sarah).
      if (a.blush && st.happy > 0.5) for (const s of [1, -1]) {
        const bx = x + s * a.blush[0] + lx, by = y + a.blush[1] + ly;
        if (size === 'L') { set(G, bx, by, 2); set(G, bx - s, by, 2); } else set(G, bx, by, 2);
      }
      // No mouth (the one-eyed head): nothing more to draw; its eye opens wide on the loud parts instead (see eyeState).
      if (a.mouth == null) return;
      // Mouth: from the voice while it talks, else the pose or act.
      let mouth = st.mouth;
      // Between words, the voice's feeling shows (a frown when it's sad, an o when surprised…).
      if (st.mode === 'talk') mouth = lvl > 0.62 ? 'talk2' : lvl > 0.22 ? 'talk1' : st.rest && MOUTHS[size][st.rest] ? st.rest : 'closed';
      if (!mouth || !MOUTHS[size][mouth]) mouth = st.happy > 0.5 ? 'grin' : 'closed';
      if (st.sleepy > 0.5) mouth = size === 'L' ? 'o' : 'flat';
      const M = a.mouths?.[mouth] ?? MOUTHS[size][mouth];
      stamp(G, M, x + lx - Math.floor((M[0].length - 1) / 2), y + a.mouth + Math.max(0, ly));
    },

    extra(c) {
      const { G, a, x, y, st, t, size } = c;
      for (const [j, i, str, both] of a.over ?? []) for (let n = 0; n < str.length; n++) {
        set(G, x - a.cx + i + n, y + j, +str[n]);
        if (both) set(G, x + a.cx - i - n, y + j, +str[n]);
      }
      if (a.earring) { set(G, x + a.earring[0], y + a.earring[1], 4); }
      if (st.sleepy > 0.5 && size !== 'X') {
        const zx = x + (size === 'L' ? 12 : 7), zy = y + (size === 'L' ? 2 : 0) - (Math.floor(t * 1.5) % 2);
        stamp(G, size === 'L' ? ['444', '..4', '.4.', '4..', '444'] : ['44', '.4', '44'], zx, zy);
      }
    },
  });

  // ---------- High-DPI Vector Renderers (Retina sharp, zero bitmap overhead) ----------
  const drawCursorArrow = (ctx, hx, hy, color = '#e2e8f0') => {
    ctx.save();
    ctx.translate(hx, hy);
    ctx.beginPath();
    ctx.moveTo(0, 0); ctx.lineTo(0, 14); ctx.lineTo(3.8, 10.6); ctx.lineTo(6.5, 16.5);
    ctx.lineTo(9.1, 15.3); ctx.lineTo(6.4, 9.5); ctx.lineTo(11.2, 9.5); ctx.closePath();
    ctx.fillStyle = color; ctx.strokeStyle = 'rgba(8,6,18,0.9)'; ctx.lineWidth = 1.4; ctx.lineJoin = 'round';
    ctx.fill(); ctx.stroke();
    ctx.restore();
  };

  // ---------- 3D Volumetric Dot-Matrix Hologram Engine (matching jarvis.js style) ----------
  const STRIDE = 8; // x, y, z, nx, ny, nz, col, role
  const MAX_PTS = 2600;
  const PX = new Float32Array(MAX_PTS), PY = new Float32Array(MAX_PTS), PZ = new Float32Array(MAX_PTS);
  const PS = new Float32Array(MAX_PTS), PC = new Uint8Array(MAX_PTS), PO = new Int32Array(MAX_PTS);
  const BUCKET_COUNT = 28;
  const B_X = Array.from({ length: BUCKET_COUNT }, () => []), B_Y = Array.from({ length: BUCKET_COUNT }, () => []);
  const B_S = Array.from({ length: BUCKET_COUNT }, () => []), B_C = Array.from({ length: BUCKET_COUNT }, () => []);

  const talkLvl = (st, t) => (st.voice != null ? clamp(st.voice * 1.45, 0, 1) : st.mode === 'talk' ? clamp(0.48 + 0.42 * Math.sin(t * 13.5) * Math.cos(t * 5.2), 0, 1) : 0);

  const finalizeCloud = (arr) => new Float32Array(arr);
  const pushPt = (out, x, y, z, nx, ny, nz, col, role = 0) => {
    const l = Math.hypot(nx, ny, nz) || 1;
    out.push(x, y, z, nx / l, ny / l, nz / l, col, role);
  };

  // Shared 3D Particle Projection Renderer for HAL 9000 (depth-bucketed, glowing circular beads, zero GC)
  const renderCloud = (ctx, r, cloud, pal, st, opts = {}) => {
    const t = st.t ?? 0, lvl = talkLvl(st, t);
    const n = (cloud.length / STRIDE) | 0;
    const yaw = (opts.yaw ?? 0) + (st.look?.[0] ?? 0) * (opts.lookX ?? 0.42);
    const pitch = (opts.pitch ?? 0) + (st.look?.[1] ?? 0) * (opts.lookY ?? 0.22);
    const cyw = Math.cos(yaw), syw = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
    const waveAmt = opts.wave ?? (lvl > 0.1 ? 0.018 + lvl * 0.025 : st.mode === 'think' ? 0.022 : 0.010);

    for (let b = 0; b < BUCKET_COUNT; b++) { B_X[b].length = 0; B_Y[b].length = 0; B_S[b].length = 0; B_C[b].length = 0; }
    const dotBase = clamp(r * (r < 24 ? 0.048 : 0.030), 0.85, 2.35);

    for (let i = 0; i < n; i++) {
      const j = i * STRIDE;
      let ox = cloud[j], oy = cloud[j + 1], oz = cloud[j + 2];
      const nx = cloud[j + 3], ny = cloud[j + 4], nz = cloud[j + 5];
      let col = cloud[j + 6];
      const role = cloud[j + 7];

      const ripple = waveAmt ? Math.sin(oy * 6.5 - t * 4.2 + ox * 4.0) * waveAmt : 0;
      ox += nx * ripple; oy += ny * ripple; oz += nz * ripple;

      const rx = ox * cyw + oz * syw;
      const rz0 = -ox * syw + oz * cyw;
      const ry = oy * cp - rz0 * sp;
      const rz = oy * sp + rz0 * cp;

      if (rz < -0.58 && (i & 1)) continue;
      if (role === 1 && lvl > 0.15) col = Math.min(pal.length - 1, col + 1);

      const nzRot = (ny * sp + (-nx * syw + nz * cyw) * cp);
      const lum = clamp(0.45 + nzRot * 0.45 + (rz + 0.6) * 0.25, 0.25, 1.25);
      const bi = clamp(Math.floor(((rz + 0.85) / 1.75) * BUCKET_COUNT), 0, BUCKET_COUNT - 1);
      B_X[bi].push(rx * r);
      B_Y[bi].push(ry * r);
      B_S[bi].push(dotBase * (0.58 + 0.52 * clamp((rz + 1) * 0.5, 0, 1)) * (role === 1 ? 1.15 : 1) * clamp(lum, 0.8, 1.15));
      B_C[bi].push(col);
    }

    const glowFrom = opts.glowFrom ?? pal.length - 1;
    for (let b = 0; b < BUCKET_COUNT; b++) {
      const xs = B_X[b];
      if (!xs.length) continue;
      const ys = B_Y[b], ssArr = B_S[b], csArr = B_C[b];
      ctx.globalAlpha = b < 6 ? 0.36 : b < 14 ? 0.76 : 0.98;
      for (let c = 0; c < pal.length; c++) {
        let started = false;
        const doGlow = c >= glowFrom && !opts.noGlow;
        for (let k = 0; k < xs.length; k++) {
          if (csArr[k] !== c) continue;
          if (!started) {
            ctx.fillStyle = pal[c];
            if (doGlow) { ctx.shadowColor = pal[c]; ctx.shadowBlur = clamp(r * 0.16, 4, 14); }
            else ctx.shadowBlur = 0;
            ctx.beginPath(); started = true;
          }
          const x = xs[k], y = ys[k], sz = ssArr[k];
          ctx.moveTo(x + sz, y); ctx.arc(x, y, sz, 0, TAU);
        }
        if (started) ctx.fill();
      }
    }
    ctx.shadowBlur = 0;
    ctx.globalAlpha = 1;
  };

  // Subtle orbiting luminous JARVIS-style hologram energy particles around any hero sculpture
  const drawAuraSparks = (ctx, r, t, colA, colB, lvl, n = 28) => {
    ctx.save();
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU + t * (i % 2 ? 0.42 : -0.34);
      const radOrb = r * (0.94 + 0.16 * Math.sin(i * 1.9 + t * 2.1) + lvl * 0.08);
      const px = Math.cos(a) * radOrb * 0.96, py = Math.sin(a) * radOrb * (i % 3 === 0 ? 1.05 : 0.88);
      const sz = clamp(r * (0.016 + 0.012 * Math.sin(t * 3 + i)), 0.8, 2.1);
      ctx.globalAlpha = 0.25 + 0.45 * Math.abs(Math.sin(t * 1.8 + i * 0.9));
      ctx.fillStyle = i % 3 === 0 ? colB : colA;
      ctx.shadowColor = ctx.fillStyle; ctx.shadowBlur = sz * 4;
      ctx.beginPath(); ctx.arc(px, py, sz, 0, TAU); ctx.fill();
    }
    ctx.restore();
  };

  const drawBackdrop = (ctx, r, glowCol, opts) => {
    const aura = ctx.createRadialGradient(0, -r * 0.08, r * 0.18, 0, 0, r * 1.35);
    aura.addColorStop(0, 'rgba(10, 12, 18, 0.82)');
    aura.addColorStop(0.60, 'rgba(12, 14, 22, 0.54)');
    aura.addColorStop(0.84, glowCol);
    aura.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = aura; ctx.beginPath(); ctx.arc(0, 0, r * 1.35, 0, TAU); ctx.fill();
    if (!opts.noShadow && r >= 20) {
      const sh = ctx.createRadialGradient(0, r * 1.14, 0, 0, r * 1.14, r * 0.90);
      sh.addColorStop(0, glowCol); sh.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.save(); ctx.scale(1, 0.28); ctx.fillStyle = sh;
      ctx.beginPath(); ctx.arc(0, (r * 1.14) / 0.28, r * 0.90, 0, TAU); ctx.fill(); ctx.restore();
    }
  };

  // --- 1. HAL 9000 Glowing 3D Optical Lens ---
  const HAL_PAL = ['#1c212b', '#6b7585', '#e2e8f0', '#4a0404', '#dc2626', '#f97316', '#fff8b8', '#ffffff'];
  const HAL_CLOUD = (() => {
    const out = [];
    for (let i = 0; i < 420; i++) {
      const a = (i / 420) * TAU * 7, ringR = 0.83 + (i % 7) * 0.025, z = Math.sin(((i % 7) / 6) * Math.PI) * 0.16;
      const spec = (Math.cos(a + 0.7) > 0.2) ? 2 : (Math.cos(a) > -0.3) ? 1 : 0;
      pushPt(out, Math.cos(a) * ringR, Math.sin(a) * ringR, z, Math.cos(a) * 0.4, Math.sin(a) * 0.4, 0.9, spec, 0);
    }
    for (let i = 0; i < 960; i++) {
      const rr = Math.sqrt((i + 0.5) / 960) * 0.81, a = i * 2.39996323;
      const px = Math.cos(a) * rr, py = Math.sin(a) * rr, pz = Math.sqrt(Math.max(0.01, 0.85 * 0.85 - rr * rr)) * 0.52;
      const glare = py < -0.15 && Math.abs(Math.atan2(py, px) + Math.PI * 0.5) < 0.95 && ((rr > 0.50 && rr < 0.62) || (rr > 0.28 && rr < 0.36));
      const c = rr < 0.11 ? 6 : rr < 0.25 ? 5 : rr < 0.56 ? 4 : rr < 0.74 ? 3 : 0;
      pushPt(out, px, py, pz, px, py, pz + 0.35, glare ? 7 : c, rr < 0.28 ? 1 : 0);
    }
    return finalizeCloud(out);
  })();

  function drawHal(ctx, cx, cy, rad, st, opts = {}) {
    const t = st.t ?? 0, lvl = talkLvl(st, t), isCursor = opts.form === 'cursor';
    const r = isCursor ? Math.max(9, rad * 0.42) : rad * 0.94;
    const bx = isCursor ? (opts.hx ?? cx) + r * 1.25 : cx, by = isCursor ? (opts.hy ?? cy) + r * 0.95 : cy;
    ctx.save(); ctx.translate(bx, by);
    if (!isCursor) {
      drawBackdrop(ctx, r, st.act === 'upset' ? 'rgba(239,68,68,0.34)' : 'rgba(220,38,38,0.24)', opts);
      if (!opts.noGlow) drawAuraSparks(ctx, r, t, '#ff6b4a', '#ffffff', lvl, 18);
    }
    renderCloud(ctx, r, HAL_CLOUD, HAL_PAL, st, { yaw: Math.sin(t * 0.7) * 0.08, lookX: 0.36, lookY: 0.24, wave: 0.014 + lvl * 0.048, glowFrom: 5, noGlow: !!opts.noGlow });
    ctx.save();
    ctx.shadowColor = st.act === 'upset' ? '#ff2a2a' : '#ff9800';
    ctx.shadowBlur = r * (0.32 + lvl * 0.42);
    ctx.fillStyle = '#fff9c4';
    ctx.beginPath(); ctx.arc((st.look?.[0] ?? 0) * r * 0.14, (st.look?.[1] ?? 0) * r * 0.10, Math.max(2, r * (0.075 + lvl * 0.045)), 0, TAU); ctx.fill();
    ctx.restore();
    ctx.restore();
    if (isCursor) drawCursorArrow(ctx, opts.hx ?? cx, opts.hy ?? cy, '#f8fafc');
  }

  // --- 2. TARS Realistic 3D Articulated Titanium Monolith + Glow Halo ---
  const proj3D = (x, y, z, cyw, syw, cp, sp, sc) => {
    const rx = x * cyw + z * syw, rz0 = -x * syw + z * cyw;
    const ry = y * cp - rz0 * sp, rz = y * sp + rz0 * cp;
    const persp = 1 / (1 - rz * 0.24);
    return [rx * sc * persp, ry * sc * persp, rz];
  };
  const quad = (ctx, a, b, c, d, fill, stroke, lw = 0.8) => {
    ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.lineTo(c[0], c[1]); ctx.lineTo(d[0], d[1]); ctx.closePath();
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.stroke(); }
  };

  function drawTars(ctx, cx, cy, rad, st, opts = {}) {
    const t = st.t ?? 0, lvl = talkLvl(st, t), isCursor = opts.form === 'cursor';
    const spd = st.speed ?? 0, walking = spd > 14;
    st.tarsWalk = (st.tarsWalk ?? 0) + (walking ? Math.min(260, spd) * 0.085 * (st.dt ?? 0.016) : (st.dt ?? 0.016) * 0.65);
    const r = isCursor ? Math.max(10, rad * 0.44) : rad * 0.90;
    const walkBob = walking ? -Math.abs(Math.sin(st.tarsWalk)) * r * 0.14 : Math.sin(t * 1.5) * r * 0.018;
    const bx = isCursor ? (opts.hx ?? cx) + r * 1.15 : cx, by = (isCursor ? (opts.hy ?? cy) + r * 0.95 : cy) + walkBob;
    const yaw = 0.30 + (st.look?.[0] ?? 0) * 0.28 + clamp((st.vx ?? 0) / 480, -0.35, 0.35) + Math.sin(t * 0.65) * 0.10;
    const pitch = -0.10 + (st.look?.[1] ?? 0) * 0.14;
    const cyw = Math.cos(yaw), syw = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
    const stride = walking ? Math.sin(st.tarsWalk) * 0.46 : st.act === 'hype' ? Math.sin(t * 9) * 0.40 : st.act === 'wave' ? Math.sin(t * 6) * 0.30 : Math.sin(t * 1.0) * 0.04;

    ctx.save(); ctx.translate(bx, by);
    if (!isCursor) {
      drawBackdrop(ctx, r, 'rgba(245, 158, 11, 0.24)', opts);
      if (!opts.noGlow) drawAuraSparks(ctx, r, t, '#f59e0b', '#e2e8f0', lvl, 22);
    }

    const slabW = 0.245, halfH = 0.80, halfD = 0.135, centers = [-0.465, -0.155, 0.155, 0.465];
    const order = centers.map((x0, id) => {
      const [, , cz] = proj3D(x0, 0, 0, cyw, syw, cp, sp, r);
      return { id, x0, cz };
    }).sort((a, b) => a.cz - b.cz);

    for (const { id, x0 } of order) {
      const outer = id === 0 || id === 3;
      const rotX = outer ? stride : -stride * 0.82;
      const cs = Math.cos(rotX), ss = Math.sin(rotX);
      const liftY = outer ? Math.min(0, Math.sin(st.tarsWalk) * 0.08) : 0;
      const pt = (lx, ly, lz) => {
        const py = ly + 0.12, ny1 = py * cs + lz * ss - 0.12 + liftY, nz1 = lz * cs - py * ss;
        return proj3D(x0 + lx, ny1, nz1, cyw, syw, cp, sp, r);
      };
      const hw = slabW / 2;
      const ftl = pt(-hw, -halfH, halfD), ftr = pt(hw, -halfH, halfD), fbl = pt(-hw, halfH, halfD), fbr = pt(hw, halfH, halfD);
      const btl = pt(-hw, -halfH, -halfD), btr = pt(hw, -halfH, -halfD), bbl = pt(-hw, halfH, -halfD), bbr = pt(hw, halfH, -halfD);

      // Visible side face & top bevel cap
      if (syw >= 0) {
        quad(ctx, btl, ftl, fbl, bbl, outer ? '#2a303b' : '#323946', 'rgba(255,255,255,0.18)', 0.7);
      } else {
        quad(ctx, ftr, btr, bbr, fbr, outer ? '#232832' : '#2b313d', 'rgba(255,255,255,0.18)', 0.7);
      }
      quad(ctx, btl, btr, ftr, ftl, '#727e90', 'rgba(255,255,255,0.38)', 0.8);

      // Front titanium face with cylindrical specular gradient & machined bevel
      const fg = ctx.createLinearGradient(ftl[0], ftl[1], fbr[0], fbr[1]);
      fg.addColorStop(0, outer ? '#727d8e' : '#8591a4');
      fg.addColorStop(0.45, '#465060');
      fg.addColorStop(1, '#1e242e');
      if (!opts.noGlow && !outer && lvl > 0.1) { ctx.shadowColor = 'rgba(245, 158, 11, 0.35)'; ctx.shadowBlur = r * 0.14; }
      quad(ctx, ftl, ftr, fbr, fbl, fg, 'rgba(226, 232, 240, 0.44)', Math.max(0.8, r * 0.022));
      ctx.shadowBlur = 0;

      // Interpolate points cleanly across front face (u: 0..1 across width, v: 0..1 top..bottom)
      const fPt = (u, v) => [
        ftl[0] + (ftr[0] - ftl[0]) * u + (fbl[0] - ftl[0]) * v,
        ftl[1] + (ftr[1] - ftl[1]) * u + (fbl[1] - ftl[1]) * v,
      ];

      // Interstellar machined horizontal segment seams
      ctx.strokeStyle = 'rgba(8, 10, 15, 0.78)'; ctx.lineWidth = Math.max(0.8, r * 0.024);
      for (const s of [0.16, 0.34, 0.66, 0.84]) {
        const s0 = fPt(0.03, s), s1 = fPt(0.97, s);
        ctx.beginPath(); ctx.moveTo(s0[0], s0[1]); ctx.lineTo(s1[0], s1[1]); ctx.stroke();
      }

      // Dark optical visor telemetry screen on blocks 1 & 2 (upper section)
      if (id === 1 || id === 2) {
        quad(ctx, fPt(0.05, 0.175), fPt(0.95, 0.175), fPt(0.95, 0.33), fPt(0.05, 0.33), '#07090e', 'rgba(245, 158, 11, 0.35)', 0.7);
        const s0 = fPt(0.14, 0.25), s1 = fPt(0.86, 0.25);
        ctx.save();
        ctx.strokeStyle = `rgba(251, 191, 36, ${0.55 + lvl * 0.45})`; ctx.lineWidth = Math.max(1.2, r * 0.034);
        ctx.shadowColor = '#f59e0b'; ctx.shadowBlur = r * 0.12;
        ctx.beginPath(); ctx.moveTo(s0[0], s0[1]); ctx.lineTo(s1[0], s1[1]); ctx.stroke();
        ctx.restore();
      }

      // Crisp 3D affine transform for engraved amber "TARS" nameplate (block 1) & live telemetry dots (block 2)
      if (!isCursor && r >= 16) {
        const dxU = (ftr[0] - ftl[0]), dyU = (ftr[1] - ftl[1]);
        const dxV = (fbl[0] - ftl[0]), dyV = (fbl[1] - ftl[1]);
        ctx.save();
        ctx.transform(dxU, dyU, dxV, dyV, ftl[0], ftl[1]);
        if (id === 1) {
          ctx.fillStyle = '#f59e0b'; ctx.shadowColor = '#f59e0b'; ctx.shadowBlur = 4;
          ctx.font = '800 0.20px "Martian Mono", Menlo, monospace';
          ctx.save(); ctx.translate(0.68, 0.63); ctx.rotate(-Math.PI / 2); ctx.fillText('TARS', 0, 0); ctx.restore();
        } else if (id === 2) {
          ctx.fillStyle = lvl > 0.12 ? '#fde047' : '#f59e0b'; ctx.shadowColor = '#f59e0b'; ctx.shadowBlur = 3;
          for (let row = 0; row < 5; row++) for (let col = 0; col < 2; col++) {
            if (((row * 3 + col + Math.floor(t * (lvl > 0.1 ? 9 : 2))) % 3) === 0) continue;
            ctx.beginPath(); ctx.arc(0.32 + col * 0.36, 0.38 + row * 0.048, 0.085, 0, TAU); ctx.fill();
          }
        }
        ctx.restore();
      }
    }
    ctx.restore();
    if (isCursor) drawCursorArrow(ctx, opts.hx ?? cx, opts.hy ?? cy, '#f59e0b');
  }

  // --- 3. T-800 (Arnold Terminator 2: Judgment Day) Realistic 3D Volumetric Matrix Sculpture ---
  const T800_PAL = [
    '#05080f', // 0: jet black Gargoyles lens / orbital shadow / biker leather core
    '#141c28', // 1: dark hair / deep shaded tissue / biker leather
    '#334155', // 2: mid gunmetal titanium / shaded cheekbone / frame rim
    '#64748b', // 3: living tissue matrix base / brushed endoskeleton steel
    '#94a3b8', // 4: sculpted brow / cheek / lapel matrix mid-highlight
    '#e2e8f0', // 5: sharp chrome highlight / teeth / nose dorsum / lens glint
    '#10b981', // 6: Cyberdyne Matrix emerald telemetry highlight
    '#dc2626', // 7: T-800 crimson circuitry & scar accent
    '#ff2438', // 8: glowing red Cyberdyne optic flare
  ];

  // Parametric anatomical Arnold T-800 3D point-cloud sculpture (head+torso static, mandible jaw articulated).
  const T800_MODEL = (() => {
    const head = [], jaw = [];
    // Authentic T2 battle-damage tear mask across right eye/cheek/jaw (keeps Arnold's likeness & hair crown!).
    const endoTear = (x, y) => {
      const wobble = 0.018 * Math.sin(y * 28.0) + 0.012 * Math.cos(y * 47.0);
      if (x < 0.015 + wobble) return false;
      const dEye = Math.hypot((x - 0.165) / 0.165, (y + 0.345) / 0.15);
      const dCheek = Math.hypot((x - 0.145) / 0.16, (y + 0.06) / 0.165);
      const dTemple = Math.hypot((x - 0.25) / 0.115, (y + 0.56) / 0.13);
      return dEye < 1 || dCheek < 1 || dTemple < 1;
    };
    const tearEdge = (x, y) => !endoTear(x, y) && (endoTear(x + 0.028, y) || endoTear(x, y + 0.028) || endoTear(x, y - 0.028));

    // 1. Anatomically Tapered Arnold Cranium, Flat-Top Hair, Forehead, Cheekbones, Nose & Torn Endoskeleton
    const ySteps = 32, thSteps = 44;
    for (let iy = 0; iy < ySteps; iy++) {
      const v = iy / (ySteps - 1);
      const y = -0.90 + v * 1.06; // -0.90 dome crown -> +0.16 chin base
      // Rounded dome top curving smoothly into broad masculine temples & wide cheekbones, tapering to jawline
      let rxBase = 0.345, rzBase = 0.385;
      if (y < -0.62) {
        const u = clamp((-0.62 - y) / 0.28, 0, 0.96);
        const cap = Math.sqrt(Math.max(0.08, 1 - u * u * 0.86));
        rxBase *= cap; rzBase *= cap;
      } else if (y > -0.22) {
        const u = clamp((y + 0.22) / 0.38, 0, 1);
        rxBase *= 1 - u * 0.26;
        rzBase *= 1 - u * 0.14;
      }
      const cheekFlare = Math.exp(-Math.pow((y + 0.30) / 0.20, 2)) * 0.048;
      rxBase += cheekFlare; rzBase += cheekFlare * 0.45;

      for (let it = 0; it < thSteps; it++) {
        const th = -0.65 * Math.PI + (it / (thSteps - 1)) * 1.30 * Math.PI;
        const st = Math.sin(th), ct = Math.cos(th);
        const x = st * rxBase;
        let z = ct * rzBase;
        if (y > -0.15 && Math.abs(x) < 0.27 && z > 0.03) continue; // articulated T800_JAW occupies lower face

        // Facial relief: sculpted brow ridge, hollow under cheekbones, straight masculine nose bridge
        const browBump = Math.exp(-Math.pow((y + 0.44) / 0.065, 2)) * clamp(1 - Math.abs(x) / 0.31, 0, 1) * 0.048;
        const hollowCheek = (y > -0.26 && y < -0.02 && Math.abs(x) > 0.14 && ct > 0.2) ? -0.028 : 0;
        const noseZone = y > -0.44 && y < -0.13 && Math.abs(x) < 0.072 && ct > 0.45;
        const noseH = noseZone ? (1 - Math.abs(x) / 0.072) * Math.sin(clamp((y + 0.44) / 0.31, 0, 1) * Math.PI * 0.74) * 0.12 : 0;
        z += browBump + hollowCheek + noseH;

        const isEndo = ct > 0.10 && endoTear(x, y);
        const onScar = !isEndo && ct > 0.20 && tearEdge(x, y);
        const isHair = !isEndo && (y < -0.64 || (Math.abs(x) > 0.28 && y < -0.34));

        // Recessed titanium orbital socket cavity around right eye (centered at +0.16, -0.345)
        const dEyeR = Math.hypot((x - 0.16) / 0.095, (y + 0.345) / 0.072);
        const inSocket = isEndo && ct > 0.25 && dEyeR < 1.15;
        if (inSocket) {
          if (dEyeR < 0.72) continue; // deep dark socket cavity so glowing crimson optic sits visibly inside!
          z -= 0.045 * (1.15 - dEyeR);
        } else if (isEndo) {
          z *= 0.91;
        }

        // Left eye shielded behind Gargoyles sunglasses
        if (!isEndo && y > -0.42 && y < -0.24 && x > -0.34 && x < 0.01 && z > 0.18) continue;

        let nx = st / (rxBase || 1), ny = (y + 0.34) * 0.35, nz = ct / (rzBase || 1);
        if (noseZone) nx += x > 0 ? 0.38 : -0.38;
        const shade = clamp(-nx * 0.34 - ny * 0.25 + nz * 0.80, 0, 1);

        let col = 2, role = 0;
        if (onScar) { col = 7; role = 2; }
        else if (isHair) { col = shade > 0.72 && y < -0.78 ? 2 : 1; }
        else if (isEndo) {
          col = inSocket ? 5 : shade > 0.65 ? 5 : shade > 0.36 ? 4 : 3;
          role = 2;
        } else {
          col = shade > 0.78 ? 5 : shade > 0.56 ? 4 : shade > 0.32 ? 3 : 2;
        }
        pushPt(head, x, y, z, nx, ny, nz, col, role);
      }
    }

    // 2. Sleek T2 Black Rimless Gargoyles Sunglasses (matte dark shield + diagonal specular glass glint)
    for (let r = 0; r < 8; r++) {
      const rv = r / 7;
      const gy = -0.415 + rv * 0.175;
      const xMax = 0.025 - rv * 0.03; // jagged battle cut near bridge
      for (let c = 0; c < 16; c++) {
        const cv = c / 15;
        const gx = -0.35 + cv * (xMax + 0.35);
        const wrapZ = 0.435 - Math.pow((gx + 0.11) * 1.45, 2) * 0.26;
        const isEdge = r === 0 || (c === 15 && gy > -0.36);
        const isGlint = Math.abs((cv * 0.82 - rv * 0.78) - 0.14) < 0.085 && r > 0 && r < 6;
        const col = isGlint ? 5 : isEdge ? 2 : 0;
        pushPt(head, gx, gy, wrapZ, gx * 0.28, -0.18, 0.94, col, 1);
      }
    }

    // 3. Intact Arnold Upper Lip Rim + Exposed Upper Titanium Teeth & Cheek Hydraulic Strut
    for (let u = 0; u < 6; u++) {
      const lx = -0.14 + u * 0.030;
      pushPt(head, lx, -0.148, 0.335 - Math.abs(lx) * 0.12, lx, 0.1, 1, 2, 0);
    }
    for (let i = 0; i < 6; i++) {
      const tx = 0.02 + i * 0.032;
      pushPt(head, tx, -0.145, 0.315 - i * 0.015, 0.2, 0, 1, 5, 2);
      pushPt(head, tx, -0.112, 0.312 - i * 0.015, 0.2, 0, 1, 4, 2);
    }
    for (let s = 0; s < 5; s++) {
      const u = s / 4;
      pushPt(head, 0.24 + u * 0.04, -0.25 + u * 0.16, 0.22 - u * 0.07, 0.7, 0, 0.7, s % 2 ? 5 : 4, 2);
    }

    // 4. Sculpted Square Arnold Chin, Mouth & Exposed Right Titanium Mandible (in JAW buffer for live speech!)
    for (let r = 0; r < 11; r++) {
      const rv = r / 10;
      const jy = -0.135 + rv * 0.295; // -0.135 upper/lower lip junction -> +0.16 square cleft chin
      const jw = 0.265 * (1 - rv * 0.42); // tapered square Arnold jaw
      for (let c = 0; c < 23; c++) {
        const cv = (c / 22) * 2 - 1;
        const jx = cv * jw;
        const jz = Math.sqrt(Math.max(0.01, 1 - cv * cv * 0.72)) * (0.31 - rv * 0.06);
        if (endoTear(jx, jy) && rv < 0.78) {
          const toothGap = rv < 0.26 && (c % 2 === 1);
          if (rv < 0.26 && !toothGap) pushPt(jaw, jx, jy, jz, jx, 0.1, jz, 5, 2);
          else if (rv >= 0.26) pushPt(jaw, jx, jy, jz * 0.91, jx, 0.2, jz, (rv > 0.68 || Math.abs(cv) > 0.75) ? 4 : 3, 2);
        } else {
          const lipCrease = rv < 0.18 && Math.abs(jx) < 0.12;
          const chinCleft = rv > 0.58 && Math.abs(jx) < 0.03;
          const col = lipCrease || chinCleft ? 2 : rv > 0.52 && Math.abs(jx) < 0.10 ? 5 : Math.abs(cv) < 0.65 ? 4 : 3;
          pushPt(jaw, jx, jy, jz, jx, 0.15, jz, col, 0);
        }
      }
    }

    // 5. Muscular Neck + Neck Hydraulic Pistons + Broad T2 Black Biker Leather Jacket & Popped Collar Lapels
    for (let r = 0; r < 9; r++) {
      const rv = r / 8;
      const ny = 0.16 + rv * 0.22;
      for (let c = 0; c < 20; c++) {
        const th = -0.58 * Math.PI + (c / 19) * 1.16 * Math.PI;
        const nx0 = Math.sin(th) * 0.21, nz0 = Math.cos(th) * 0.21;
        const endoNeck = nx0 > 0.03 && nx0 < 0.17 && nz0 > 0.04;
        const col = endoNeck ? (r % 2 === 0 ? 4 : 2) : (nz0 > 0.14 ? 3 : 2);
        pushPt(head, nx0, ny, nz0, nx0, 0, nz0, col, endoNeck && r === 4 ? 3 : 0);
      }
    }
    for (let r = 0; r < 16; r++) {
      const rv = r / 15;
      const cy = 0.35 + rv * 0.55;
      const spanX = 0.28 + Math.sin(Math.min(1, rv * 1.40) * Math.PI * 0.5) * 0.50;
      for (let c = 0; c < 30; c++) {
        const cv = (c / 29) * 2 - 1;
        const cx = cv * spanX;
        const cz = (1 - cv * cv * 0.85) * 0.26 - rv * 0.04;
        if (cz < -0.10) continue;
        const inTee = Math.abs(cx) < (0.13 - rv * 0.10) && rv < 0.56;
        const onLapel = Math.abs(Math.abs(cx) - (0.15 + rv * 0.16)) < 0.038 && rv < 0.65;
        const onZip = Math.abs(cx + 0.09 - rv * 0.18) < 0.025 && rv > 0.30;
        const onEdge = Math.abs(cv) > 0.88 || r === 0;
        let col = 1;
        if (inTee) col = 0;
        else if (onZip || (onLapel && rv < 0.42)) col = 4;
        else if (onLapel || onEdge) col = 2;
        else if (cx < 0 && cv > -0.5 && rv < 0.42) col = 2;
        pushPt(head, cx, cy, cz, cv * 0.6, -0.15, 0.85, col, 0);
      }
    }

    return { head: finalizeCloud(head), jaw: finalizeCloud(jaw) };
  })();

  function drawT800(ctx, cx, cy, rad, st, opts = {}) {
    const t = st.t ?? 0, lvl = talkLvl(st, t), isCursor = opts.form === 'cursor';
    const r = isCursor ? Math.max(9.5, rad * 0.44) : rad * 0.93;
    const bx = isCursor ? (opts.hx ?? cx) + r * 1.2 : cx, by = isCursor ? (opts.hy ?? cy) + r * 0.92 : cy;
    const dx = st.mx ?? 120, dy = st.my ?? -20;
    const aimAmt = isCursor ? 0 : st.act === 'remind' ? 1 : clamp(st.aim ?? 0, 0, 1);
    const overdrive = !isCursor && (st.act === 'hype' || st.act === 'motivate' || (st.swarm ?? 0) > 0.5);
    const yaw = (st.look?.[0] ?? 0) * 0.44 + clamp((st.vx ?? 0) / 520, -0.25, 0.25) + Math.sin(t * 0.55) * 0.075;
    const pitch = (st.look?.[1] ?? 0) * 0.22 - 0.03;
    const cyw = Math.cos(yaw), syw = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);

    ctx.save(); ctx.translate(bx, by);
    if (!isCursor) {
      drawBackdrop(ctx, r, overdrive ? 'rgba(220, 38, 38, 0.30)' : 'rgba(16, 185, 129, 0.14)', opts);
      if (!opts.noGlow) drawAuraSparks(ctx, r, t, '#ef4444', '#10b981', lvl, overdrive ? 28 : 18);
    }

    // Subtle dark silhouette backing under high-radius hero so Matrix dots pop crisply over bright wallpaper
    if (!isCursor && r >= 18) {
      const shG = ctx.createRadialGradient(0, -r * 0.18, r * 0.05, 0, 0.1 * r, r * 0.92);
      shG.addColorStop(0, 'rgba(6, 9, 14, 0.72)');
      shG.addColorStop(0.70, 'rgba(6, 9, 14, 0.42)');
      shG.addColorStop(1, 'rgba(6, 9, 14, 0)');
      ctx.fillStyle = shG; ctx.beginPath(); ctx.arc(0, 0, r * 0.92, 0, TAU); ctx.fill();
    }

    // Cyberdyne Overdrive 3D HUD rings when hyped/active scan
    if (!isCursor && (overdrive || st.mode === 'think')) {
      ctx.save();
      ctx.strokeStyle = overdrive ? 'rgba(239, 68, 68, 0.45)' : 'rgba(16, 185, 129, 0.34)';
      ctx.lineWidth = Math.max(0.8, r * 0.018);
      for (const tilt of [0.35, -0.35]) {
        ctx.save(); ctx.rotate(tilt + t * (tilt > 0 ? 0.5 : -0.45)); ctx.scale(1, 0.34);
        ctx.beginPath(); ctx.arc(0, 0, r * 0.96, 0, TAU); ctx.stroke();
        ctx.restore();
      }
      for (let i = 0; i < T800_RING_NODES.length; i++) {
        const a = T800_RING_NODES[i] + t * 0.7;
        ctx.fillStyle = i % 4 === 0 ? '#ef4444' : '#10b981';
        ctx.fillRect(Math.cos(a) * r * 0.95 - 1, Math.sin(a) * r * 0.95 - 1, 2, 2);
      }
      ctx.restore();
    }

    // Clear 28 depth buckets & project BOTH static head/torso AND real-time articulated jaw
    for (let b = 0; b < BUCKET_COUNT; b++) { B_X[b].length = 0; B_Y[b].length = 0; B_S[b].length = 0; B_C[b].length = 0; }
    const dotBase = clamp(r * (r < 24 ? 0.036 : 0.0155), 0.65, 1.38);
    const scanY = ((t * 0.68) % 2.1) - 1.05;
    const jawDrop = lvl * 0.048, jawAng = lvl * 0.14, cjw = Math.cos(jawAng), sjw = Math.sin(jawAng);

    const projectSet = (cloud, isJaw) => {
      const n = (cloud.length / STRIDE) | 0;
      for (let i = 0; i < n; i++) {
        const j = i * STRIDE;
        let ox = cloud[j], oy = cloud[j + 1], oz = cloud[j + 2];
        const nx = cloud[j + 3], ny = cloud[j + 4], nz = cloud[j + 5];
        let col = cloud[j + 6];
        const role = cloud[j + 7];

        if (isJaw && (jawDrop > 0.002)) {
          const py = oy + 0.22, pz = oz + 0.04;
          oy = -0.22 + (py * cjw + pz * sjw) + jawDrop;
          oz = -0.04 + (pz * cjw - py * sjw);
        }

        const [rx, ry, rz] = proj3D(ox, oy, oz, cyw, syw, cp, sp, r);
        if (rz < -0.52 && (i & 1)) continue;
        const rnZ = rz;
        const scanHit = !isCursor && Math.abs(oy - scanY) < 0.032 && (i & 1);
        if (scanHit && role !== 1) col = ox > 0 ? 7 : 6;
        else if (role === 3 && (lvl > 0.15 || overdrive)) col = 8;

        const nzRot = (ny * sp + (-nx * syw + nz * cyw) * cp);
        const lum = clamp(0.45 + nzRot * 0.40 + (rnZ + 0.5) * 0.22, 0.30, 1.25);
        const depthNorm = clamp((rnZ + 0.85) / 1.70, 0, 0.999);
        const bi = Math.floor(depthNorm * BUCKET_COUNT);
        const scaleRole = role === 1 ? 0.94 : role === 2 ? 1.08 : 0.98;
        B_X[bi].push(rx); B_Y[bi].push(ry);
        B_S[bi].push(dotBase * (0.64 + 0.46 * depthNorm) * scaleRole * clamp(lum, 0.84, 1.10));
        B_C[bi].push(col);
      }
    };

    projectSet(T800_MODEL.head, false);
    projectSet(T800_MODEL.jaw, true);

    // Precompute exact 3D socket coordinate for the iconic glowing crimson T-800 eye sensor!
    const eyeOx = 0.16 + (st.look?.[0] ?? 0) * 0.022, eyeOy = -0.345 + (st.look?.[1] ?? 0) * 0.016, eyeOz = 0.345;
    const [ex3, ey3, ez3] = proj3D(eyeOx, eyeOy, eyeOz, cyw, syw, cp, sp, r);
    const eyeBucket = clamp(Math.floor(clamp((ez3 + 0.85) / 1.70, 0, 0.999) * BUCKET_COUNT), 0, BUCKET_COUNT - 1);
    let eyeDrawn = false;

    const drawRedOptic = () => {
      if (eyeDrawn) return;
      eyeDrawn = true;
      ctx.save();
      ctx.globalAlpha = 1;
      const er = Math.max(2.1, r * (0.068 + lvl * 0.018));
      const og = ctx.createRadialGradient(ex3, ey3, er * 0.12, ex3, ey3, er * 2.9);
      og.addColorStop(0, '#ffffff');
      og.addColorStop(0.22, '#ff1e2e');
      og.addColorStop(0.52, 'rgba(220, 38, 38, 0.65)');
      og.addColorStop(1, 'rgba(220, 38, 38, 0)');
      ctx.fillStyle = og;
      ctx.beginPath(); ctx.arc(ex3, ey3, er * 2.9, 0, TAU); ctx.fill();
      // Multi-ring solid crimson lens so it shines unmistakably even at low glow or small card size
      ctx.fillStyle = 'rgba(153, 27, 27, 0.85)';
      ctx.beginPath(); ctx.arc(ex3, ey3, er * 1.15, 0, TAU); ctx.fill();
      if (!opts.noGlow) { ctx.shadowColor = '#ff1a24'; ctx.shadowBlur = clamp(r * 0.26, 5, 18); }
      ctx.fillStyle = '#ff2438';
      ctx.beginPath(); ctx.arc(ex3, ey3, er * 0.72, 0, TAU); ctx.fill();
      ctx.shadowBlur = 0;
      ctx.fillStyle = '#fff1f2';
      ctx.beginPath(); ctx.arc(ex3, ey3, er * 0.34, 0, TAU); ctx.fill();
      ctx.restore();
    };

    for (let b = 0; b < BUCKET_COUNT; b++) {
      if (b === eyeBucket) drawRedOptic();
      const xs = B_X[b];
      if (!xs.length) continue;
      const ys = B_Y[b], ssArr = B_S[b], csArr = B_C[b];
      ctx.globalAlpha = b < 6 ? 0.34 : b < 14 ? 0.78 : 0.98;
      for (let c = 0; c < T800_PAL.length; c++) {
        let started = false;
        const doGlow = c >= 6 && !opts.noGlow;
        for (let k = 0; k < xs.length; k++) {
          if (csArr[k] !== c) continue;
          if (!started) {
            ctx.fillStyle = T800_PAL[c];
            if (doGlow) { ctx.shadowColor = T800_PAL[c]; ctx.shadowBlur = clamp(r * 0.16, 4, 14); }
            else ctx.shadowBlur = 0;
            ctx.beginPath(); started = true;
          }
          const x = xs[k], y = ys[k], sz = ssArr[k];
          ctx.moveTo(x + sz, y); ctx.arc(x, y, sz, 0, TAU);
        }
        if (started) ctx.fill();
      }
    }
    drawRedOptic();
    ctx.shadowBlur = 0;
    ctx.globalAlpha = 1;

    // Matrix digital rain side accents & Cyberdyne HUD targeting beam on idle cursor
    if (!isCursor && r >= 22) {
      ctx.save();
      ctx.font = `700 ${Math.max(6, Math.round(r * 0.11))}px "Martian Mono", Menlo, monospace`;
      for (let col = 0; col < 4; col++) {
        const mx = (col < 2 ? -0.94 - col * 0.14 : 0.80 + (col - 2) * 0.14) * r;
        const phase = (t * (1.8 + col * 0.35) + col * 1.7) % 1.4;
        const my = (-0.75 + phase) * r;
        ctx.fillStyle = col === 3 ? 'rgba(239, 68, 68, 0.58)' : 'rgba(16, 185, 129, 0.52)';
        ctx.fillText(((Math.floor(t * 6 + col * 7) % 2) ? '1' : '0'), mx, my);
      }
      ctx.restore();
    }
    if (aimAmt > 0.08 && !isCursor) {
      const tx = clamp(dx, -r * 2.2, r * 2.2), ty = clamp(dy, -r * 2.0, r * 2.0);
      ctx.save();
      ctx.strokeStyle = `rgba(239, 68, 68, ${0.48 * aimAmt})`;
      ctx.lineWidth = Math.max(1.0, r * 0.022);
      ctx.setLineDash([4, 4]);
      ctx.beginPath(); ctx.moveTo(ex3, ey3); ctx.lineTo(tx, ty); ctx.stroke();
      ctx.setLineDash([]);
      const rr = Math.max(5, r * 0.16);
      ctx.strokeStyle = `rgba(255, 42, 60, ${0.78 * aimAmt})`;
      ctx.beginPath(); ctx.arc(tx, ty, rr, 0, TAU); ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(tx - rr * 1.35, ty); ctx.lineTo(tx - rr * 0.55, ty);
      ctx.moveTo(tx + rr * 0.55, ty); ctx.lineTo(tx + rr * 1.35, ty);
      ctx.moveTo(tx, ty - rr * 1.35); ctx.lineTo(tx, ty - rr * 0.55);
      ctx.moveTo(tx, ty + rr * 0.55); ctx.lineTo(tx, ty + rr * 1.35);
      ctx.stroke();
      ctx.restore();
    }

    ctx.restore();
    if (isCursor) drawCursorArrow(ctx, opts.hx ?? cx, opts.hy ?? cy, '#ef4444');
  }

  // --- 4. ULTREN Sculpted Chrome Robot + Crimson Glow + Particle Halo ---
  function drawUltren(ctx, cx, cy, rad, st, opts = {}) {
    const t = st.t ?? 0, lvl = talkLvl(st, t), isCursor = opts.form === 'cursor';
    const r = isCursor ? Math.max(9, rad * 0.42) : rad * 0.90;
    const bx = isCursor ? (opts.hx ?? cx) + r * 1.2 : cx, by = isCursor ? (opts.hy ?? cy) + r * 0.9 : cy;
    ctx.save(); ctx.translate(bx, by);
    if (!isCursor) {
      drawBackdrop(ctx, r, 'rgba(244, 63, 94, 0.24)', opts);
      if (!opts.noGlow) drawAuraSparks(ctx, r, t, '#fb7185', '#e2e8f0', lvl, 22);
    }
    const metal = ctx.createLinearGradient(-r, -r, r, r);
    metal.addColorStop(0, '#eef2ff'); metal.addColorStop(0.45, '#6e7687'); metal.addColorStop(1, '#181d26');
    ctx.fillStyle = metal; ctx.strokeStyle = 'rgba(255,255,255,0.42)'; ctx.lineWidth = Math.max(1, r * 0.028);
    ctx.beginPath();
    ctx.moveTo(0, -r * 0.92); ctx.bezierCurveTo(r * 0.85, -r * 0.9, r * 0.78, -r * 0.05, r * 0.46, r * 0.56);
    ctx.lineTo(0, r * 0.78 + lvl * r * 0.14); ctx.lineTo(-r * 0.46, r * 0.56);
    ctx.bezierCurveTo(-r * 0.78, -r * 0.05, -r * 0.85, -r * 0.9, 0, -r * 0.92); ctx.fill(); ctx.stroke();
    const lx = (st.look?.[0] ?? 0) * r * 0.09, ly = (st.look?.[1] ?? 0) * r * 0.06;
    ctx.save(); ctx.translate(lx, ly);
    ctx.shadowColor = '#f43f5e'; ctx.shadowBlur = r * (0.28 + lvl * 0.25); ctx.fillStyle = '#fb7185';
    for (const s of [-1, 1]) {
      ctx.beginPath(); ctx.moveTo(s * r * 0.14, -r * 0.14); ctx.lineTo(s * r * 0.48, -r * 0.28);
      ctx.lineTo(s * r * 0.42, -r * 0.10); ctx.lineTo(s * r * 0.16, -r * 0.02); ctx.closePath(); ctx.fill();
    }
    // Articulating titanium speaking mouth slit
    ctx.fillStyle = '#fda4af';
    ctx.beginPath(); ctx.ellipse(0, r * 0.34 + lvl * r * 0.04, r * 0.24, r * (0.05 + lvl * 0.14), 0, 0, TAU); ctx.fill();
    ctx.restore(); ctx.restore();
    if (isCursor) drawCursorArrow(ctx, opts.hx ?? cx, opts.hy ?? cy, '#fda4af');
  }

  // --- 5. RITA X Sculpted Holographic Bust + Luminous Violet Particle Halo ---
  function drawRita(ctx, cx, cy, rad, st, opts = {}) {
    const t = st.t ?? 0, lvl = talkLvl(st, t), isCursor = opts.form === 'cursor';
    const r = isCursor ? Math.max(9, rad * 0.42) : rad * 0.90;
    const bx = isCursor ? (opts.hx ?? cx) + r * 1.2 : cx, by = isCursor ? (opts.hy ?? cy) + r * 0.9 : cy;
    ctx.save(); ctx.translate(bx, by);
    if (!isCursor) {
      drawBackdrop(ctx, r, 'rgba(192, 132, 252, 0.24)', opts);
      if (!opts.noGlow) drawAuraSparks(ctx, r, t, '#c084fc', '#f5d0fe', lvl, 22);
    }
    const hair = ctx.createLinearGradient(-r, -r, r, r);
    hair.addColorStop(0, '#d8b4fe'); hair.addColorStop(0.55, '#6b21a8'); hair.addColorStop(1, '#241242');
    ctx.fillStyle = hair;
    ctx.beginPath(); ctx.arc(0, -r * 0.12, r * 0.72, Math.PI * 0.85, Math.PI * 2.15);
    ctx.quadraticCurveTo(r * 0.78, r * 0.65, r * 0.45, r * 0.86); ctx.lineTo(-r * 0.45, r * 0.86);
    ctx.quadraticCurveTo(-r * 0.78, r * 0.65, -r * 0.72, -r * 0.12); ctx.fill();
    const skin = ctx.createRadialGradient(-r * 0.1, -r * 0.12, r * 0.05, 0, -r * 0.04, r * 0.5);
    skin.addColorStop(0, '#f5e1ff'); skin.addColorStop(1, '#d8b4fe');
    ctx.fillStyle = skin;
    ctx.beginPath(); ctx.ellipse(0, -r * 0.04, r * 0.42, r * (0.48 + lvl * 0.03), 0, 0, TAU); ctx.fill();
    const lx = (st.look?.[0] ?? 0) * r * 0.1, ly = (st.look?.[1] ?? 0) * r * 0.08;
    ctx.strokeStyle = '#e879f9'; ctx.fillStyle = 'rgba(20, 10, 42, 0.82)'; ctx.lineWidth = Math.max(1.2, r * 0.04);
    for (const s of [-1, 1]) {
      ctx.beginPath(); ctx.moveTo(lx + s * r * 0.04, ly - r * 0.10); ctx.lineTo(lx + s * r * 0.44, ly - r * 0.18);
      ctx.lineTo(lx + s * r * 0.36, ly + r * 0.04); ctx.quadraticCurveTo(lx + s * r * 0.10, ly + r * 0.06, lx + s * r * 0.04, ly - r * 0.10);
      ctx.fill(); ctx.stroke();
    }
    ctx.fillStyle = '#f472b6'; ctx.shadowColor = '#f472b6'; ctx.shadowBlur = lvl > 0.1 ? 6 : 0;
    ctx.beginPath(); ctx.ellipse(lx, ly + r * 0.24, r * 0.12, r * (0.04 + lvl * 0.10), 0, 0, TAU); ctx.fill();
    ctx.restore();
    if (isCursor) drawCursorArrow(ctx, opts.hx ?? cx, opts.hy ?? cy, '#f5d0fe');
  }

  const RENDERERS = { hal: drawHal, tars: drawTars, t800: drawT800, ultren: drawUltren, rita: drawRita };
  const withVector = (who) => {
    const p = person(who);
    if (RENDERERS[who]) p.renderCanvas = RENDERERS[who];
    return p;
  };

  R.people = {
    tars: withVector('tars'),
    t800: withVector('t800'),
    rita: withVector('rita'),
    ultren: withVector('ultren'),
    hal: withVector('hal'),
    ken: person('ken'),
  };
})();
