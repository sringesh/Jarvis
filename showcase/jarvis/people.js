// Character looks for the sidekick: HAL 9000, Ultren, TARS, CHITTI and Rita X.
// Provides both crisp vector Retina 2D rendering (`renderCanvas` — zero bitmap RAM overhead) with signature
// animations (HAL 9000 optic lens, TARS 4-block Interstellar walk, Chitti solo blaster aim & Ball-of-Guns swarm)
// AND legacy indexed LED pixel grids (`body` / `cursor`) for compatibility.
(() => {
  const R = window.Jarvis;
  const TAU = Math.PI * 2;
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const LV = { h: 1, H: 2, s: 3, S: 4, z: 2, c: 2, C: 1, k: 3, w: 4, t: 1, T: 2, 0: 0, 1: 1, 2: 2, 3: 3, 4: 4 };
  const SWING = new Set(['t', 'T']);

  // Pre-computed Fibonacci directions for Chitti's 22-clone Ball-of-Guns 3D sphere (zero per-frame GC).
  const CHITTI_SPHERE = (() => {
    const n = 22, pts = [], ga = Math.PI * (3 - Math.sqrt(5));
    for (let i = 0; i < n; i++) {
      const y = 1 - (i / (n - 1)) * 2, r = Math.sqrt(Math.max(0, 1 - y * y)), th = ga * i;
      pts.push([Math.cos(th) * r, y, Math.sin(th) * r]);
    }
    return pts;
  })();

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
    // CHITTI: Rajinikanth Enthiran look — swept pompadour hair, wraparound sunglasses, silver trench coat & cyber arm.
    chitti: {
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
    chitti: {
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
      if (size !== 'X' && !a.oneEye && (brow || who === 'chitti' || who === 'ken')) {
        const by = ey - (size === 'L' ? 2 : 1) - (brow === 'raised' ? 1 : 0), bw = size === 'L' ? 4 : 2;
        for (const s of [1, -1]) for (let i = 0; i < bw; i++) {
          const bx = x + s * (ex + i) + lx;
          const yy = by + ((brow === 'angry' || brow === 'determined') && i === 0 ? 1 : brow === 'sad' && i === bw - 1 ? 1 : 0);
          if (get(G, bx, yy) < 2) continue;
          set(G, bx, yy, who === 'chitti' || who === 'ken' ? 1 : 2 - (brow ? 1 : 0));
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

  // --- 3. CHITTI Detailed Realistic Humanoid Robot + Glowing Hologram + Ball of Guns (Enthiran) ---
  function drawChittiHero(ctx, r, t, lvl, st, aimAng, aimAmt, opts) {
    const breath = 1 + 0.015 * Math.sin(t * 2.1);
    const gx = (st.look?.[0] ?? 0) * r * 0.08, gy = (st.look?.[1] ?? 0) * r * 0.05;
    ctx.save();
    ctx.scale(breath, 2 - breath * 0.99);

    // Metallic silver leather trench coat shoulders, torso & lower coat (matching Enthiran Image 5)
    ctx.save();
    if (!opts.noGlow) { ctx.shadowColor = 'rgba(56, 189, 248, 0.42)'; ctx.shadowBlur = r * 0.14; }
    const coatG = ctx.createLinearGradient(-r * 0.62, -r * 0.10, r * 0.68, r * 0.95);
    coatG.addColorStop(0, '#161b24'); coatG.addColorStop(0.26, '#8492a8'); coatG.addColorStop(0.48, '#f1f5f9');
    coatG.addColorStop(0.72, '#546072'); coatG.addColorStop(1, '#12161e');
    ctx.fillStyle = coatG;
    ctx.beginPath();
    ctx.moveTo(-r * 0.48, -r * 0.08);
    ctx.bezierCurveTo(-r * 0.56, r * 0.18, -r * 0.58, r * 0.55, -r * 0.64, r * 0.98);
    ctx.lineTo(r * 0.64, r * 0.98);
    ctx.bezierCurveTo(r * 0.58, r * 0.55, r * 0.56, r * 0.18, r * 0.48, -r * 0.08);
    ctx.quadraticCurveTo(0, -r * 0.18, -r * 0.48, -r * 0.08);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = 'rgba(241, 245, 249, 0.55)'; ctx.lineWidth = Math.max(0.8, r * 0.022); ctx.stroke();

    // Ribbed shoulder armour paneling & collar lapels
    ctx.fillStyle = '#0f131b';
    ctx.beginPath(); ctx.moveTo(-r * 0.22, -r * 0.12); ctx.lineTo(0, r * 0.26); ctx.lineTo(r * 0.22, -r * 0.12); ctx.closePath(); ctx.fill();
    const lapelG = ctx.createLinearGradient(-r * 0.35, -r * 0.12, r * 0.35, r * 0.28);
    lapelG.addColorStop(0, '#cbd5e1'); lapelG.addColorStop(0.5, '#64748b'); lapelG.addColorStop(1, '#e2e8f0');
    ctx.fillStyle = lapelG;
    ctx.beginPath(); ctx.moveTo(-r * 0.34, -r * 0.10); ctx.lineTo(-r * 0.03, r * 0.26); ctx.lineTo(-r * 0.18, r * 0.26); ctx.lineTo(-r * 0.42, -r * 0.02); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(r * 0.34, -r * 0.10); ctx.lineTo(r * 0.03, r * 0.26); ctx.lineTo(r * 0.18, r * 0.26); ctx.lineTo(r * 0.42, -r * 0.02); ctx.closePath(); ctx.fill();
    // Chrome waist belt + metallic buckle clasp + glowing android chest core accent
    ctx.fillStyle = '#0c0f15'; ctx.fillRect(-r * 0.48, r * 0.38, r * 0.96, r * 0.11);
    ctx.fillStyle = '#e2e8f0'; ctx.fillRect(-r * 0.12, r * 0.37, r * 0.24, r * 0.13);
    ctx.fillStyle = '#1e293b'; ctx.fillRect(-r * 0.05, r * 0.40, r * 0.10, r * 0.07);
    if (!opts.noGlow) {
      ctx.fillStyle = aimAmt > 0.1 ? '#ff2a55' : '#38bdf8';
      ctx.shadowColor = ctx.fillStyle; ctx.shadowBlur = 8;
      ctx.beginPath(); ctx.arc(0, r * 0.24, Math.max(1.2, r * 0.032), 0, TAU); ctx.fill();
      ctx.shadowBlur = 0;
    }
    ctx.restore();

    // Left forearm & glove
    ctx.fillStyle = '#141822'; ctx.strokeStyle = 'rgba(203,213,225,0.4)'; ctx.lineWidth = Math.max(0.7, r * 0.018);
    ctx.beginPath(); ctx.ellipse(-r * 0.48, r * 0.30, r * 0.12, r * 0.34, 0.18, 0, TAU); ctx.fill(); ctx.stroke();

    // Neck + chin shadow + realistic sculpted anatomical human head
    const headY = -r * 0.48, headW = r * 0.255, headH = r * 0.32;
    ctx.fillStyle = '#683b28';
    ctx.fillRect(-headW * 0.36, -r * 0.24, headW * 0.72, r * 0.18);
    ctx.fillStyle = 'rgba(0,0,0,0.38)';
    ctx.beginPath(); ctx.ellipse(0, -r * 0.18, headW * 0.40, r * 0.06, 0, 0, TAU); ctx.fill();

    // Ears beside temples
    ctx.fillStyle = '#925a3e';
    for (const s of [-1, 1]) { ctx.beginPath(); ctx.ellipse(s * headW * 0.96, headY + headH * 0.06, headW * 0.14, headH * 0.24, s * 0.1, 0, TAU); ctx.fill(); }

    // Sculpted head silhouette (strong cheekbones, square Rajinikanth jaw, rounded crown)
    const jawDrop = lvl * headH * 0.10;
    const faceG = ctx.createRadialGradient(-headW * 0.2 + gx * 0.4, headY - headH * 0.2, headW * 0.12, gx * 0.2, headY + headH * 0.1, headH * 1.15);
    faceG.addColorStop(0, '#dca582'); faceG.addColorStop(0.55, '#b27554'); faceG.addColorStop(1, '#5e3422');
    ctx.fillStyle = faceG;
    ctx.beginPath();
    ctx.moveTo(-headW * 0.92, headY - headH * 0.25);
    ctx.quadraticCurveTo(-headW * 0.96, headY + headH * 0.35, -headW * 0.68, headY + headH * 0.68 + jawDrop);
    ctx.quadraticCurveTo(0, headY + headH * 1.06 + jawDrop, headW * 0.68, headY + headH * 0.68 + jawDrop);
    ctx.quadraticCurveTo(headW * 0.96, headY + headH * 0.35, headW * 0.92, headY - headH * 0.25);
    ctx.arc(0, headY - headH * 0.25, headW * 0.92, 0, Math.PI, true);
    ctx.fill();

    // Sculpted nose bridge + tip shadow (gives genuine 3D facial dimension!)
    ctx.save(); ctx.translate(gx * 0.55, gy * 0.4);
    const noseG = ctx.createLinearGradient(-headW * 0.14, headY - headH * 0.1, headW * 0.14, headY + headH * 0.28);
    noseG.addColorStop(0, 'rgba(245, 204, 176, 0.48)'); noseG.addColorStop(1, 'rgba(84, 42, 26, 0.42)');
    ctx.fillStyle = noseG;
    ctx.beginPath(); ctx.moveTo(-headW * 0.08, headY - headH * 0.08); ctx.lineTo(headW * 0.08, headY - headH * 0.08);
    ctx.lineTo(headW * 0.14, headY + headH * 0.24); ctx.quadraticCurveTo(0, headY + headH * 0.31, -headW * 0.14, headY + headH * 0.24);
    ctx.closePath(); ctx.fill();

    // Realistic animated speaking mouth (teeth glint + parted lips synced directly to voice!)
    const my = headY + headH * 0.52 + jawDrop * 0.45, mw = headW * (0.34 + lvl * 0.06), mh = headH * (0.04 + lvl * 0.14);
    ctx.fillStyle = lvl > 0.12 ? '#23090a' : '#6b3324';
    ctx.beginPath();
    if (lvl > 0.12) {
      ctx.ellipse(0, my, mw, mh, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = '#f8fafc'; ctx.fillRect(-mw * 0.62, my - mh * 0.62, mw * 1.24, Math.max(0.8, mh * 0.38)); // upper teeth highlight
      ctx.strokeStyle = '#9b5542'; ctx.lineWidth = Math.max(0.8, r * 0.018); ctx.stroke();
    } else {
      ctx.moveTo(-mw, my); ctx.quadraticCurveTo(0, my + headH * 0.08, mw * 1.05, my - headH * 0.04);
      ctx.lineWidth = Math.max(1.1, r * 0.025); ctx.strokeStyle = '#4e2217'; ctx.stroke();
    }

    // Swept jet-black pompadour hair + metallic silver temple accents
    const hairG = ctx.createLinearGradient(-headW, headY - headH * 1.15, headW, headY - headH * 0.1);
    hairG.addColorStop(0, '#090b10'); hairG.addColorStop(0.55, '#1e2430'); hairG.addColorStop(1, '#090b10');
    ctx.fillStyle = hairG;
    ctx.beginPath();
    ctx.moveTo(-headW * 0.96, headY - headH * 0.18);
    ctx.quadraticCurveTo(-headW * 1.05, headY - headH * 0.98, 0, headY - headH * 1.16);
    ctx.quadraticCurveTo(headW * 1.05, headY - headH * 0.98, headW * 0.96, headY - headH * 0.18);
    ctx.quadraticCurveTo(headW * 0.48, headY - headH * 0.56, 0, headY - headH * 0.48);
    ctx.quadraticCurveTo(-headW * 0.48, headY - headH * 0.56, -headW * 0.96, headY - headH * 0.18);
    ctx.fill();
    ctx.strokeStyle = '#94a3b8'; ctx.lineWidth = Math.max(0.9, r * 0.022);
    ctx.beginPath(); ctx.moveTo(-headW * 0.36, headY - headH * 0.84); ctx.quadraticCurveTo(0, headY - headH * 0.96, headW * 0.42, headY - headH * 0.80); ctx.stroke();

    // Iconic Chrome-Rim Dark Aviator Sunglasses + Specular Studio Reflections + Chitti 2.0 Eye LED
    const ey = headY - headH * 0.05;
    ctx.fillStyle = '#04060b'; ctx.strokeStyle = '#e2e8f0'; ctx.lineWidth = Math.max(0.9, r * 0.022);
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(s * headW * 0.08, ey - headH * 0.06);
      ctx.lineTo(s * headW * 0.86, ey - headH * 0.14);
      ctx.quadraticCurveTo(s * headW * 0.92, ey + headH * 0.32, s * headW * 0.46, ey + headH * 0.34);
      ctx.quadraticCurveTo(s * headW * 0.10, ey + headH * 0.28, s * headW * 0.08, ey - headH * 0.06);
      ctx.fill(); ctx.stroke();
    }
    ctx.beginPath(); ctx.moveTo(-headW * 0.10, ey - headH * 0.04); ctx.lineTo(headW * 0.10, ey - headH * 0.04); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.78)'; ctx.lineWidth = Math.max(0.8, r * 0.018);
    ctx.beginPath(); ctx.moveTo(-headW * 0.62, ey - headH * 0.02); ctx.lineTo(-headW * 0.34, ey + headH * 0.24);
    ctx.moveTo(headW * 0.24, ey - headH * 0.02); ctx.lineTo(headW * 0.52, ey + headH * 0.24); ctx.stroke();
    if (aimAmt > 0.1 || st.act === 'upset') {
      ctx.fillStyle = '#ff2a55'; ctx.shadowColor = '#ff2a55'; ctx.shadowBlur = 8;
      ctx.beginPath(); ctx.arc(headW * 0.45, ey + headH * 0.10, Math.max(1.3, r * 0.028), 0, TAU); ctx.fill();
      ctx.shadowBlur = 0;
    }
    ctx.restore();

    // Detailed Exposed Cybernetic Right Bionic Endoskeleton Arm + Hydraulic Piston + Plasma Blaster!
    ctx.save();
    ctx.translate(r * 0.44, r * 0.02);
    ctx.rotate(aimAmt > 0.05 ? aimAng : 0.24 + 0.04 * Math.sin(t * 2.4));
    // Mechanical chrome shoulder actuator & piston tubes
    ctx.fillStyle = '#1b202a'; ctx.strokeStyle = '#94a3b8'; ctx.lineWidth = Math.max(0.8, r * 0.020);
    ctx.beginPath(); ctx.roundRect ? ctx.roundRect(0, -r * 0.095, r * 0.52, r * 0.19, r * 0.06) : ctx.rect(0, -r * 0.095, r * 0.52, r * 0.19);
    ctx.fill(); ctx.stroke();
    for (const seg of [0.12, 0.26, 0.40]) {
      ctx.fillStyle = '#64748b'; ctx.fillRect(r * seg, -r * 0.09, r * 0.045, r * 0.18);
    }
    // Luminous cyan/red neural conduit inside open cybernetic arm
    ctx.fillStyle = aimAmt > 0.1 ? '#ff2a55' : '#38bdf8';
    ctx.shadowColor = ctx.fillStyle; ctx.shadowBlur = 6;
    ctx.fillRect(r * 0.08, -r * 0.022, r * 0.34, r * 0.044);
    ctx.shadowBlur = 0;

    if (aimAmt > 0.08) {
      // Detailed silver blaster + red laser targeting dot
      ctx.fillStyle = '#e2e8f0'; ctx.fillRect(r * 0.46, -r * 0.09, r * 0.38, r * 0.11);
      ctx.fillStyle = '#0f172a'; ctx.fillRect(r * 0.48, r * 0.01, r * 0.14, r * 0.12);
      ctx.save();
      ctx.strokeStyle = `rgba(255, 42, 85, ${0.52 * aimAmt})`; ctx.lineWidth = Math.max(1.1, r * 0.025);
      ctx.setLineDash([5, 4]); ctx.beginPath(); ctx.moveTo(r * 0.86, -r * 0.04); ctx.lineTo(r * 1.98, -r * 0.04); ctx.stroke();
      ctx.setLineDash([]); ctx.fillStyle = '#ff2a55'; ctx.shadowColor = '#ff2a55'; ctx.shadowBlur = 8;
      ctx.beginPath(); ctx.arc(r * 1.98, -r * 0.04, Math.max(2, r * 0.045), 0, TAU); ctx.fill();
      ctx.restore();
    }
    ctx.restore();
    ctx.restore();
  }

  function drawChittiBall(ctx, r, t, swarm, opts) {
    ctx.save();
    ctx.scale(0.86 + 0.14 * swarm, 0.86 + 0.14 * swarm);
    const yaw = t * 1.55, pitch = Math.sin(t * 0.9) * 0.45;
    const cyw = Math.cos(yaw), syw = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);

    const coreG = ctx.createRadialGradient(-r * 0.2, -r * 0.2, r * 0.1, 0, 0, r * 0.90);
    coreG.addColorStop(0, '#6e7c91'); coreG.addColorStop(0.58, '#232834'); coreG.addColorStop(1, '#090b10');
    ctx.fillStyle = coreG; if (!opts.noGlow) { ctx.shadowColor = 'rgba(56,189,248,0.35)'; ctx.shadowBlur = r * 0.18; }
    ctx.beginPath(); ctx.arc(0, 0, r * 0.86, 0, TAU); ctx.fill(); ctx.shadowBlur = 0;

    const projected = [];
    for (let i = 0; i < CHITTI_SPHERE.length; i++) {
      const p = CHITTI_SPHERE[i];
      const rx = p[0] * cyw + p[2] * syw, rz0 = -p[0] * syw + p[2] * cyw;
      const ry = p[1] * cp - rz0 * sp, rz = p[1] * sp + rz0 * cp;
      projected.push([i, rx, ry, rz]);
    }
    projected.sort((a, b) => a[3] - b[3]);

    for (const [i, rx, ry, rz] of projected) {
      const px = rx * r * 0.80, py = ry * r * 0.80, depth = clamp((rz + 1) * 0.5, 0.15, 1), ang = Math.atan2(ry, rx);
      if (rz > -0.35) {
        ctx.save(); ctx.translate(px, py); ctx.rotate(ang);
        ctx.fillStyle = rz > 0.2 ? '#e2e8f0' : '#717d90'; ctx.fillRect(0, -r * 0.032, r * (0.28 + 0.14 * depth), r * 0.064);
        ctx.fillStyle = '#0f172a'; ctx.fillRect(r * 0.08, -r * 0.044, r * 0.12, r * 0.088);
        if (depth > 0.70 && Math.sin(t * 20 + i * 2.1) > 0.90) {
          ctx.fillStyle = '#fde047'; ctx.shadowColor = '#f59e0b'; ctx.shadowBlur = 8;
          ctx.beginPath(); ctx.arc(r * 0.44, 0, Math.max(2, r * 0.075), 0, TAU); ctx.fill();
        }
        ctx.restore();
      }
      const uR = r * (0.14 + 0.08 * depth);
      ctx.save(); ctx.translate(px, py);
      ctx.fillStyle = rz > 0 ? '#9aa8bd' : '#3a4252'; ctx.strokeStyle = 'rgba(255,255,255,0.32)'; ctx.lineWidth = Math.max(0.5, uR * 0.12);
      ctx.beginPath(); ctx.arc(0, uR * 0.35, uR * 0.95, Math.PI, TAU); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#b27554'; ctx.beginPath(); ctx.arc(0, -uR * 0.25, uR * 0.52, 0, TAU); ctx.fill();
      ctx.fillStyle = '#090b10'; ctx.fillRect(-uR * 0.45, -uR * 0.78, uR * 0.90, uR * 0.32);
      ctx.fillStyle = '#05060b'; ctx.fillRect(-uR * 0.44, -uR * 0.34, uR * 0.88, uR * 0.22);
      ctx.fillStyle = '#f8fafc'; ctx.fillRect(-uR * 0.32, -uR * 0.32, uR * 0.20, uR * 0.08);
      ctx.restore();
    }
    ctx.restore();
  }

  function drawChitti(ctx, cx, cy, rad, st, opts = {}) {
    const t = st.t ?? 0, lvl = talkLvl(st, t), isCursor = opts.form === 'cursor';
    const r = isCursor ? Math.max(9, rad * 0.42) : rad * 0.92;
    const bx = isCursor ? (opts.hx ?? cx) + r * 1.25 : cx, by = isCursor ? (opts.hy ?? cy) + r * 0.95 : cy;
    const dx = st.mx ?? 120, dy = st.my ?? -20;
    const aimAng = Math.atan2(dy, dx), aimAmt = isCursor ? 0 : st.act === 'remind' ? 1 : clamp(st.aim ?? 0, 0, 1);
    const wantSwarm = !isCursor && (st.act === 'hype' || st.act === 'motivate' || (st.swarm ?? 0) > 0.5);
    st.swarmLevel = (st.swarmLevel ?? 0) + ((wantSwarm ? 1 : 0) - (st.swarmLevel ?? 0)) * Math.min(1, (st.dt ?? 0.016) * 5.5);

    ctx.save(); ctx.translate(bx, by);
    if (!isCursor) {
      drawBackdrop(ctx, r, st.swarmLevel > 0.45 ? 'rgba(56, 189, 248, 0.28)' : 'rgba(56, 189, 248, 0.20)', opts);
      if (!opts.noGlow) drawAuraSparks(ctx, r, t, '#38bdf8', '#f1f5f9', lvl, 26);
    }
    if (st.swarmLevel > 0.45) drawChittiBall(ctx, r, t, st.swarmLevel, opts);
    else drawChittiHero(ctx, r, t, lvl, st, aimAng, aimAmt, opts);
    ctx.restore();
    if (isCursor) drawCursorArrow(ctx, opts.hx ?? cx, opts.hy ?? cy, '#e2e8f0');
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

  const RENDERERS = { hal: drawHal, tars: drawTars, chitti: drawChitti, ultren: drawUltren, rita: drawRita };
  const withVector = (who) => {
    const p = person(who);
    if (RENDERERS[who]) p.renderCanvas = RENDERERS[who];
    return p;
  };

  R.people = {
    tars: withVector('tars'),
    chitti: withVector('chitti'),
    rita: withVector('rita'),
    ultren: withVector('ultren'),
    hal: withVector('hal'),
    ken: person('ken'),
  };
})();
