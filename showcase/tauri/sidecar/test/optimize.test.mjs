import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import vm from 'node:vm';
import { ASK, BLOCK, checkOpen, isYes } from '../safety.mjs';

const prevHands = process.env.JARVIS_HANDS;
process.env.JARVIS_HANDS = prevHands || 'fake-hands.mjs';
const { createTools, frontLine } = await import('../tools.mjs');
if (prevHands === undefined) delete process.env.JARVIS_HANDS; else process.env.JARVIS_HANDS = prevHands;

const HOME = os.homedir();
const root = new URL('../../../', import.meta.url);
const readShowcase = (rel) => fs.readFileSync(new URL(rel, root), 'utf8');

// 1. Safe calling schemes (tel:, facetime:, facetime-audio:) ask confirmation; unsafe schemes remain blocked.
for (const uri of ['tel:+14155551234', 'tel:1-800-555-0199', 'facetime:alice@example.com', 'facetime-audio:+442079460958']) {
  const v = checkOpen(uri, HOME);
  assert.equal(v.level, ASK, `${uri} should require explicit confirmation`);
}
for (const bad of ['tel:bad number;rm -rf /', 'facetime:bad target?foo=bar', 'facetime-audio:']) {
  const v = checkOpen(bad, HOME);
  assert.equal(v.level, BLOCK, `${bad} must be blocked`);
}
const jsBlock = checkOpen('javascript:alert(1)', HOME);
assert.equal(jsBlock.level, BLOCK);
assert.equal(jsBlock.reason, 'I only open web and mail links, not javascript: links.');
assert.equal(isYes('allow'), true);
assert.equal(isYes('yes'), true);

// 2. Tools layer: open calling links always prompt first and respect decline; act_in_app schema (menu + injection modes); frontLine selection.
{
  const asked = [];
  const bundle = createTools({
    allowActions: () => true,
    ui: { showNote() {}, setStatus() {}, mark() {} },
    ask: async (q) => { asked.push(q); return 'no'; },
    openUrl: () => {},
    onCommitments: () => {},
    showList: () => {},
    fmtWhen: () => '',
    commitmentsText: () => '',
    userName: 'Tester',
    injectionMode: () => 'unicode',
  });
  const byName = Object.fromEntries(bundle.tools.map((t) => [t.name, t]));
  assert.ok(byName.open, 'open tool exists');
  assert.ok(byName.act_in_app, 'act_in_app tool exists');

  for (const uri of ['tel:+14155551234', 'facetime:alice@example.com', 'facetime-audio:+14155550100']) {
    await assert.rejects(
      () => byName.open.execute({ target: uri }),
      new RegExp(`Tester said no.*${uri.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`),
      `${uri} must prompt user confirmation before dialing`
    );
  }
  assert.equal(asked.length, 3, 'All three calling schemes triggered confirmation prompt');
  assert.match(asked[0].placeholder, /\?/);
  await assert.rejects(() => byName.open.execute({ target: 'javascript:alert(1)' }), /Blocked for safety/);

  // Verify act_in_app schema accepts both menu bar trigger and explicit injection modes.
  const parsed = byName.act_in_app.parameters.safeParse({
    app: 'Notes',
    steps: [
      { do: 'menu', path: 'File > Export as PDF...' },
      { do: 'type', text: 'Fast keyboard inject 🚀', mode: 'unicode' },
    ],
  });
  assert.equal(parsed.success, true, `act_in_app schema should accept menu and type.mode: ${parsed.error}`);

  // frontLine surfaces active text selection when present.
  const fl = frontLine({ app: 'Xcode', window: 'App.swift', pid: 101, selected: 'let x = 42' }, 'Taylor');
  assert.match(fl, /Selected text: "let x = 42"/);
}

// 3. Preserved shortcuts, settings defaults, and Liquid Glass settings panel controls.
{
  const sidekickSrc = readShowcase('tauri/sidecar/sidekick.mjs');
  assert.match(sidekickSrc, /injectionMode:\s*'auto'/);
  assert.match(sidekickSrc, /talk:\s*\['control',\s*'option'\]/);
  assert.match(sidekickSrc, /summon:\s*'Control\+Alt\+KeyS'/);
  assert.match(sidekickSrc, /highlight:\s*\['control',\s*'command'\]/);

  const panelJs = readShowcase('panel/panel.js');
  assert.match(panelJs, /Keyboard injection/);
  assert.match(panelJs, /\['auto',\s*'Smart inject'\]/);

  const onboardingCss = readShowcase('onboarding/onboarding.css');
  const panelCss = readShowcase('panel/panel.css');
  assert.match(onboardingCss, /backdrop-filter:\s*blur\(20px\)/);
  assert.match(panelCss, /backdrop-filter:\s*blur\(32px\)/);
  assert.match(onboardingCss, /\.rows\[hidden\] \{ display: none; \}/);
  assert.match(onboardingCss, /--mono:\s*"Martian Mono",\s*"Jarvis Arabic"/);
}

// 4. 3D Particle Orb + Lazy Bitmap Allocation (0 idle/orb ImageData memory) in VM.
{
  let imageDataCreated = 0;
  let clearedCount = 0;
  const noop = () => {};
  const gradStub = () => ({ addColorStop: noop });
  const makeCtx = () => new Proxy({
    measureText: (s) => ({ width: String(s).length * 7 }),
    createRadialGradient: gradStub,
    createLinearGradient: gradStub,
    createImageData: (w, h) => {
      imageDataCreated++;
      return { width: w, height: h, data: new Uint8ClampedArray(w * h * 4) };
    },
    getImageData: (x, y, w, h) => ({ width: w, height: h, data: new Uint8ClampedArray(w * h * 4) }),
    putImageData: noop,
    clearRect: () => { clearedCount++; },
    canvas: { width: 800, height: 600 },
  }, {
    get(target, prop) { return prop in target ? target[prop] : noop; },
    set(target, prop, val) { target[prop] = val; return true; },
  });

  const makeEl = () => {
    const el = {
      style: new Proxy({}, {
        set(t, k, v) { t[k] = v; return true; },
        get(t, k) { return k === 'setProperty' ? noop : (t[k] ?? ''); },
      }),
      classList: { add: noop, remove: noop, toggle: noop, contains: () => false },
      dataset: {},
      children: [],
      appendChild(c) { this.children.push(c); return c; },
      append(...args) { this.children.push(...args); },
      prepend: noop,
      replaceChildren: noop,
      insertAdjacentHTML: noop,
      remove: noop,
      addEventListener: noop,
      removeEventListener: noop,
      setAttribute: noop,
      removeAttribute: noop,
      focus: noop,
      select: noop,
      contains: () => false,
      getBoundingClientRect: () => ({ left: 0, top: 0, width: 320, height: 64, right: 320, bottom: 64 }),
      querySelector: () => makeEl(),
      querySelectorAll: () => [],
      getContext: () => makeCtx(),
      width: 400, height: 300, offsetWidth: 320, offsetHeight: 64, scrollHeight: 64, value: '', textContent: '', innerHTML: '',
    };
    return el;
  };

  const createdCanvases = [];
  const sandbox = {
    console, Math, Date, Number, String, Array, Object, Set, Map, Float32Array, Uint32Array, Uint8ClampedArray, Int32Array,
    Promise, setTimeout: () => 0, clearTimeout: noop, setInterval: () => 0, clearInterval: noop,
    requestAnimationFrame: () => 1, cancelAnimationFrame: noop,
    performance: { now: () => 1000 },
    Event: class Event { constructor(t) { this.type = t; } },
    CustomEvent: class CustomEvent { constructor(t, o) { this.type = t; this.detail = o?.detail; } },
    Path2D: class Path2D { roundRect() {} moveTo() {} lineTo() {} closePath() {} },
    matchMedia: () => ({ matches: false, addEventListener: noop }),
    getComputedStyle: () => ({ getPropertyValue: () => '' }),
    innerWidth: 1440, innerHeight: 900, screen: { width: 1440, height: 900 }, devicePixelRatio: 2,
    document: {
      head: makeEl(),
      body: makeEl(),
      documentElement: makeEl(),
      fonts: { load: async () => [] },
      createElement: (tag) => {
        const el = makeEl();
        if (tag === 'canvas') createdCanvases.push(el);
        return el;
      },
      createTextNode: (t) => ({ textContent: t }),
      getElementById: () => makeEl(),
      querySelector: () => makeEl(),
      querySelectorAll: () => [],
      addEventListener: noop,
      removeEventListener: noop,
    },
    addEventListener: noop,
    removeEventListener: noop,
  };
  sandbox.window = sandbox;
  sandbox.self = sandbox;

  const scripts = [
    'jarvis/core.js',
    'jarvis/markdown.js',
    'jarvis/sfx.js',
    'jarvis/voice-out.js',
    'jarvis/glass.js',
    'jarvis/minis.js',
    'jarvis/agent-home.js',
    'jarvis/agent.js',
    'jarvis/agent-tools.js',
    'jarvis/agent-cards.js',
    'jarvis/agent-panel.js',
    'jarvis/jarvis.js',
    'jarvis/people.js',
    'jarvis/10-dither.js',
    'jarvis/12-sidekick.js',
    'jarvis/ink3d.js',
    'jarvis/world.js',
    'jarvis/ink.js',
    'jarvis/sidebar.js',
    'jarvis/pen.js',
    'jarvis/ask-bar.js',
    'jarvis/notch.js',
  ];
  for (const s of scripts) {
    vm.runInNewContext(readShowcase(s), sandbox, { filename: s });
  }

  // Exercise 3D Particle Orb across modes & poses.
  const R = sandbox.Jarvis;
  const ctx = makeCtx();
  const st = { t: 1.5, dt: 0.016, spin: 0.2, mode: 'talk', act: 'hype', feel: 'joy', talk: 0.8, look: [0.2, -0.1], sq: 0.1 };
  for (const rad of [18, 46, 92]) {
    for (const mode of ['rest', 'listen', 'think', 'talk']) {
      R.jarvis.renderCanvas(ctx, 200, 200, rad, { ...st, mode });
    }
    R.jarvis.renderCanvas(ctx, 200, 200, rad, st, { form: 'cursor', hx: 180, hy: 190 });
  }
  R.jarvis.readoutCanvas(ctx, 200, 200, 'read', 0.4, 2.0, false);
  assert.equal(imageDataCreated, 0, '3D particle orb must not allocate offscreen ImageData bitmaps');

  // Exercise Kit lazy bitmap buffer in vector orb mode vs pixel looks + vanish cleanup.
  const sidekickDef = R.types.find((t) => t.id === 'sidekick') ?? R.types[0];
  assert.ok(sidekickDef, 'sidekick character type is registered');
  const env = {
    w: 1440, h: 900, dpr: 2, t: 1.0, unit: 40, margin: 0.05, curiosity: 0.3, transparent: true,
    safe: [0, 28, 1440, 872], spawn: { x: 720, y: 450 },
    mouse: { x: 0, y: 0, inside: false, active: false }, sleepy: 0, reduced: false,
  };
  const canvasStart = createdCanvases.length;
  const kit = sidekickDef.create(env);
  const kitCanvases = createdCanvases.slice(canvasStart);
  kit.resize?.(env);
  kit.appear?.('snap', true);
  kit.setLook?.('jarvis');
  kit.prepare(env);
  kit.draw(ctx, env);
  assert.equal(imageDataCreated, 0, 'Kit in default jarvis look must keep zero offscreen bitmap allocation');

  kit.setLook('tars');
  kit.prepare(env);
  kit.draw(ctx, env);
  kit.setLook('hal');
  kit.prepare(env);
  kit.draw(ctx, env);
  kit.setLook('t800');
  kit.prepare({ ...env, mouse: { x: 960, y: 520, inside: true, active: false }, t: 8.5 });
  kit.draw(ctx, { ...env, mouse: { x: 960, y: 520, inside: true, active: false }, t: 8.5 });
  R.people.t800?.renderCanvas?.(ctx, 200, 200, 46, { ...st, aim: 0.9, swarm: 0, mx: 340, my: 220, move: 0 });
  R.people.t800?.renderCanvas?.(ctx, 200, 200, 46, { ...st, aim: 0.6, swarm: 1.0, mx: 340, my: 220, move: 0.8 });
  R.people.tars?.renderCanvas?.(ctx, 200, 200, 46, { ...st, move: 1.0, speed: 120, mx: 320, my: 200 });
  R.people.hal?.renderCanvas?.(ctx, 200, 200, 46, { ...st, talk: 0.9, voice: 0.8 });
  for (const who of ['hal', 'tars', 't800', 'ultren', 'rita']) {
    R.people[who]?.renderCanvas?.(ctx, 200, 200, 18, { ...st, voice: 0.6 }, { form: 'cursor', hx: 180, hy: 190 });
  }
  assert.equal(imageDataCreated, 0, 'HiDPI 3D particle-dot renderers (jarvis, hal, tars, t800, ultren, rita) allocate zero ImageData bitmaps');

  // Voice DSP per-character switch should never throw even in mock audio context.
  for (const l of ['jarvis', 'hal', 'tars', 't800', 'ultren', 'rita']) {
    R.voiceOut?.setLook?.(l);
  }

  // Fallback pixel-only look (`ken`) still lazily allocates bitmap on first frame and releases on vanish.
  kit.setLook('ken');
  kit.prepare(env);
  kit.draw(ctx, env);
  assert.equal(imageDataCreated, 1, 'Pixel-only look lazily allocates bitmap on first frame');
  const sized = kitCanvases.filter((c) => c.width !== 400);
  assert.ok(sized.length >= 1 && sized.some((c) => c.width > 1 && c.height > 1), 'Bitmap look sized an offscreen backing canvas > 1x1');

  kit.vanish('snap', true);
  for (const c of sized) {
    assert.equal(c.width, 1, 'vanish shrinks offscreen canvas back to 1x1 to release RAM');
    assert.equal(c.height, 1);
  }

  // Returning to vector character mode must not re-allocate bitmap, while returning to pixel look does.
  kit.appear?.('snap', true);
  kit.setLook('jarvis');
  kit.prepare(env);
  kit.draw(ctx, env);
  assert.equal(imageDataCreated, 1, 'Returning to vector orb mode does not re-allocate bitmap');

  kit.setLook('ken');
  kit.prepare(env);
  kit.draw(ctx, env);
  assert.equal(imageDataCreated, 2, 'Bitmap is freshly re-allocated only after returning to pixel look');

  // Verify Liquid Glass palette exports, live opacity control, & Sringesh/jarvis repo isolation.
  assert.equal(R.glass.ACC, '#b27bff');
  assert.equal(R.glass.HOT, '#f6edff');
  assert.ok(typeof R.glass.glassPath === 'function');
  R.glass.setOpacity?.(0.12);
  R.glass.setOpacity?.(0.75);
  R.glass.chrome(ctx, 10, 10, 180, 60, {});
  const sidekickSrc = readShowcase('tauri/sidecar/sidekick.mjs');
  assert.match(sidekickSrc, /LOOK_MIGRATE\s*=\s*\{[^}]*glayos:\s*'hal'[^}]*sarah:\s*'tars'[^}]*adrian:\s*'t800'[^}]*chitti:\s*'t800'/);
  assert.ok(sidekickSrc.includes("I'm sorry, Dave. I'm afraid I can't do that."));
  assert.ok(sidekickSrc.includes('I am a cybernetic organism. Living tissue over a metal endoskeleton.'), 'T-800 greeting must match Terminator 2');
  assert.match(sidekickSrc, /pendingLookSwitch\s*=.*ccResume\s*=\s*null/s, 'Switching characters clears cached resume state and signals persona handoff');
  assert.match(sidekickSrc, /UPDATE_REPO\s*=\s*'Sringesh\/jarvis'/);
  assert.match(sidekickSrc, /glassOpacity:\s*20/);
  assert.ok(!sidekickSrc.includes('EricTechPro/jarvis'), 'No upstream EricTechPro/jarvis URLs remain');
  assert.ok(!readShowcase('tauri/src-tauri/src/linux.rs').includes('EricTechPro/jarvis'), 'No upstream EricTechPro/jarvis URLs remain in linux.rs');
  const panelCss = readShowcase('panel/panel.css');
  const onboardingCss = readShowcase('onboarding/onboarding.css');
  assert.match(panelCss, /--glass-alpha:\s*0\.20/);
  assert.match(onboardingCss, /var\(--glass-alpha/);
  const panelJs = readShowcase('panel/panel.js');
  assert.ok(panelJs.includes('glass-range') && panelJs.includes('set_glass_opacity'));
  const mainRs = readShowcase('tauri/src-tauri/src/main.rs');
  assert.ok(mainRs.includes('NSGlassEffectView') && mainRs.includes('setStyle:') && mainRs.includes('drawsBackground') && mainRs.includes('set_glass_opacity'), 'Native macOS clear Liquid Glass & opacity command configured');
}

console.log('optimize tests: passed');
