/* Conde Avisa · abertura: o interruptor de vidro (lens-switch v1.1.0).
   A parte 1 é a do prompt, sem mudanças, exceto achar o palco dentro de #abertura.
   A lua é o boletim da véspera (20h); o sol, o boletim da manhã. Acender a luz abre o site:
   a esfera de vidro voa e vira o círculo amarelo do mostrador do herói. */
(function () {
const ROOT = document.getElementById("abertura");
if (!ROOT) return;
if (document.documentElement.classList.contains("sem-abertura")) {
  ROOT.remove();
  return;
}

// ---- Constants ----
// The switch's geometry in design px of the 1080 x 1080 stage (the tokens hold the same numbers for the CSS side).
const TRACK_X = 260;
const TRACK_W = 560;
// The knob, a glass sphere: its diameter and its gap to the ends of the track.
const KNOB_D = 196;
const KNOB_GAP = 12;
// The knob's left edge on the stage, off and on.
const KNOB_X_OFF = TRACK_X + KNOB_GAP;
const KNOB_X_ON = TRACK_X + TRACK_W - KNOB_GAP - KNOB_D;
// The sphere's radius: the lens shows the track from LENS_R left to LENS_R right of the knob's centre.
const LENS_R = KNOB_D / 2;
// Where the filament starts (track px from the track's left edge).
const FILAMENT_X = 64;
// The track's height and the line the filament, the ticks and the glyphs sit on (track px).
const TRACK_H = 220;
const MID_Y = TRACK_H / 2;
// The rig's enlargement (tokens --rig-scale): the canvases are drawn at this many device px per CSS px more.
const RIG_SCALE = 1.32;
// The engraved pixel glyphs sit where the knob rests: the moon at the off end, the sun at the on end (track px).
// Each is a 17 x 17 grid of 3.2 px squares every 4 px.
const MOON_X = KNOB_GAP + LENS_R;
const SUN_X = TRACK_W - KNOB_GAP - LENS_R;
const GRID = 17;
const CELL = 4;
const DOT = 3.2;
const DOT_RADIUS = 0.6;
// The rim light: an arc this far outside the sphere's edge, sweeping this many degrees round it (the markup draws it).
const RIM_OFFSET = 9;
const RIM_SWEEP = 130;
// Engraved ticks, every 9 px from 172 to 388 (track px), between the glyphs; every fourth one is tall.
const TICK_H = 20;
const TICK_TALL_H = 36;
const TICKS = Array.from({ length: 25 }, (_, i) => ({ x: 172 + 9 * i, tall: i % 4 === 0 }));

// Every motion number. Times in seconds, rates per second.
// Left alone, the switch plays a loop: on from LOOP_ON to LOOP_OFF of every LOOP seconds.
const LOOP = 5.2;
const LOOP_ON = 1.2;
const LOOP_OFF = 3.8;
// After a click or a key press, the loop takes over again once there has been none for this long.
const HAND_BACK = 4;
// The knob's spring (position 0 = off, 1 = on): stiffness and damping. MAX_DT is the longest step per frame.
const SPRING_K = 170;
const SPRING_C = 17;
const MAX_DT = 0.05;
// The filament's glow follows the switch at these rates: warming up, cooling down.
const WARM_RATE = 3.2;
const COOL_RATE = 5.5;
// The warm-up flicker: its depth, its speed, and how soon it dies (gone once the glow passes 1 / FLICKER_END).
const FLICKER = 0.06;
const FLICKER_SPEED = 37;
const FLICKER_END = 1.4;
// How fast the tilt follows the pointer, and the idle sway added to it: amplitude and speed on each axis.
const FOLLOW_RATE = 4;
const SWAY_X = 0.25;
const SWAY_X_SPEED = 0.5;
const SWAY_Y = 0.2;
const SWAY_Y_SPEED = 0.4;
// Stretch at speed: the knob's speed (positions per second) divided by SQUASH_SPEED, at most SQUASH_MAX wider; it
// thins by --squash-y of that (tokens).
const SQUASH_SPEED = 9;
const SQUASH_MAX = 0.14;
// The lens's power (1 is flat glass).
const LENS_POWER = 1.65;
// The rim light orbits the sphere: at the top when on, at the bottom when off (degrees, 0 right, 90 down). Every
// switch turns it half a turn anticlockwise, on a slower spring than the knob's.
const RIM_ON = -90;
const RIM_TURN = -180;
const RIM_K = 40;
const RIM_C = 11;
// The glyph's pixels flying to the other glyph: each flies for MORPH seconds, starting up to MORPH_STAGGER late,
// bursting up to SCATTER px off its path at mid-flight and shrinking to 1 - SHRINK there.
const MORPH = 0.62;
const MORPH_STAGGER = 0.16;
const SCATTER = 26;
const SHRINK = 0.35;
// Light on the ticks left of the knob: base alpha + gain x light x falloff with distance from the knob (px).
const TICK_LIT = 0.12;
const TICK_GAIN = 0.5;
const LENS_TICK_LIT = 0.25;
const LENS_TICK_GAIN = 0.6;
const LIGHT_FALLOFF = 260;
// The glyph's pixels: alpha engraved on the track and seen through the lens, cold and fully lit.
const PIXEL_TRACK = 0.3;
const PIXEL_TRACK_LIT = 0.7;
const PIXEL_LENS = 0.6;
const PIXEL_LENS_LIT = 1;
// Below this light level the ticks stay cold.
const LIT_MIN = 0.01;

// ---- The lens ----
// The glass sphere as a magnifying lens. u runs from -1 to 1 across the sphere (0 = its centre); p is the lens
// power (1 = flat glass, LENS_POWER at rest). Barrel distortion: magnified in the middle, squeezed towards the rim
// and continuous with the track at the edge, never flipped.
// Where a point at u lands in the lens, -1 ... 1.
const warp = (u, p) => Math.sign(u) * (1 - Math.pow(1 - Math.min(1, Math.abs(u)), p));
// How much wider a thin line at u looks (the slope of warp).
const stretch = (u, p) => p * Math.pow(1 - Math.min(0.999, Math.abs(u)), p - 1);
// How much taller a line at u looks: magnified in the middle, foreshortened towards the rim.
const swell = (u, p) => (1 + (p - 1) * (1 - u * u)) * (0.72 + 0.28 * Math.sqrt(Math.max(0, 1 - u * u)));
// Lines fade out over the outer 12% of the lens.
const RIM_FADE = 0.12;
const rimFade = (u) => Math.min(1, Math.max(0, (1 - Math.abs(u)) / RIM_FADE));

// ---- The glyphs ----
// The two pixel glyphs on the 17 x 17 grid. Each pixel has a cell (x, y) and an alpha a.
// The glyphs' colours: cold (r, g, b) while the light is off, warm once it's on.
const PIXEL_COLD = [214, 222, 255];
const PIXEL_WARM = [255, 238, 218];

// The sun: a 7 x 7 disc with clipped corners and eight rays, two cells off it. # is the disc, + a ray.
const SUN = [
  "........+........",
  "........+........",
  "........+........",
  "...+.........+...",
  "....+.......+....",
  "......#####......",
  ".....#######.....",
  ".....#######.....",
  "+++..#######..+++",
  ".....#######.....",
  ".....#######.....",
  "......#####......",
  "....+.......+....",
  "...+.........+...",
  "........+........",
  "........+........",
  "........+........",
];
const SUN_PIXELS = [];
SUN.forEach((row, y) => {
  [...row].forEach((ch, x) => {
    if (ch === "#") SUN_PIXELS.push({ x, y, a: 1 });
    if (ch === "+") SUN_PIXELS.push({ x, y, a: 0.72 });
  });
});

// The moon: a disc of radius 6.3 with a disc of radius 5.4 cut from its upper right; the cut part shows as a dim
// checkerboard. A four-point star and two specks sit up and to the right.
const MOON_PIXELS = [];
for (let y = 0; y < GRID; y++) {
  for (let x = 0; x < GRID; x++) {
    if (Math.hypot(x - 7, y - 9) > 6.3) continue;
    if (Math.hypot(x - 10.4, y - 6.2) > 5.4) MOON_PIXELS.push({ x, y, a: 1 });
    else if ((x + y) % 2 === 0) MOON_PIXELS.push({ x, y, a: 0.22 });
  }
}
for (const [x, y, a] of [[14, 1, 0.95], [13, 1, 0.55], [15, 1, 0.55], [14, 0, 0.55], [14, 2, 0.55], [11, 0, 0.6], [16, 5, 0.45]]) {
  MOON_PIXELS.push({ x, y, a });
}

// ---- The morph ----
// The glyph's pixels flying to the other glyph. Every pixel of the old glyph is paired at random with a pixel of the
// new one and flies to it on an eased path that bursts outwards at mid-flight; leftovers fade in or out in place.
// A switch during a flight starts the next one from wherever the pixels are. Positions are track px.
// A pixel as drawn: its centre x, y, alpha a and size s (1 = DOT). A flight: from, to, delay, and the burst dx, dy.
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const lerp = (a, b, u) => a + (b - a) * u;
const ease = (u) => (u < 0.5 ? 4 * u * u * u : 1 - (-2 * u + 2) ** 3 / 2);
// Below this alpha a pixel is gone and isn't carried into the next flight.
const GONE = 0.01;

const place = (p, cx) => ({
  x: cx + (p.x - (GRID - 1) / 2) * CELL,
  y: MID_Y + (p.y - (GRID - 1) / 2) * CELL,
  a: p.a,
  s: 1,
});

const pick = (list) => list[Math.floor(Math.random() * list.length)];

function shuffle(list) {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

// A glyph at rest, centred at cx: { flights, start }.
function createMorph(glyph, cx) {
  const flights = glyph.map((p) => place(p, cx)).map((d) => ({ from: d, to: d, delay: 0, dx: 0, dy: 0 }));
  return { flights, start: -Infinity };
}

// The pixels at time `now` (seconds). With `reduced`, they fade out and the new glyph fades in, without moving.
function sample(m, now, reduced) {
  return m.flights.map((f) => {
    const k = clamp((now - m.start - f.delay) / MORPH);
    if (reduced) return k < 0.5 ? { ...f.from, a: f.from.a * (1 - 2 * k) } : { ...f.to, a: f.to.a * (2 * k - 1) };
    const e = ease(k);
    const burst = Math.sin(Math.PI * k);
    return {
      x: lerp(f.from.x, f.to.x, e) + f.dx * burst,
      y: lerp(f.from.y, f.to.y, e) + f.dy * burst,
      a: lerp(f.from.a, f.to.a, e),
      s: 1 - SHRINK * burst,
    };
  });
}

// Start a flight from wherever the pixels are at `now` to `glyph`, centred at cx.
function retarget(m, glyph, cx, now, reduced) {
  const current = shuffle(sample(m, now, reduced).filter((d) => d.a > GONE));
  const targets = glyph.map((p) => place(p, cx));
  const n = Math.max(current.length, targets.length);
  const flights = [];
  for (let i = 0; i < n; i++) {
    const from = i < current.length ? current[i] : { ...pick(current), a: 0 };
    const to = i < targets.length ? targets[i] : { ...pick(targets), a: 0 };
    // burst up or down, away from the track's middle line, give or take a quarter turn
    const side = (from.y + to.y) / 2 - MID_Y;
    const angle = (side < 0 ? -Math.PI / 2 : Math.PI / 2) + (Math.random() - 0.5) * Math.PI * 0.9;
    const reach = SCATTER * (0.35 + 0.65 * Math.random());
    flights.push({ from, to, delay: Math.random() * MORPH_STAGGER, dx: Math.cos(angle) * reach, dy: Math.sin(angle) * reach });
  }
  return { flights, start: now };
}

// ---- The switch ----
// The switch as a small simulation, stepped once per animation frame. t is the frame timestamp in seconds.
// Keep the order of every expression: the numbers must come out the same, frame for frame.
// on: where the switch is going (1 on, 0 off). pos, vel: the knob's spring (pos 0 off ... 1 on, overshoots a little).
// glow: the filament's glow, 0 ... 1, before the flicker. mx, my: the tilt input, eased towards the pointer's target
// (tmx, tmy), each -1 ... 1 across the window. user: true from a click or key press until HAND_BACK seconds without
// one; lastUser is when it was. start, last: the first and the last frame's time, null before the first frame.
// angle, spin, rimTarget: the rim light's angle round the sphere (degrees, 0 right, 90 down), its speed and where
// it's going. morph: the glyph's pixels. shown: the state they last flew to.
const s = {
  on: 0, pos: 0, vel: 0, glow: 0, mx: 0, my: 0, tmx: 0, tmy: 0, user: false, lastUser: -9, start: null, last: null,
  angle: RIM_ON - RIM_TURN, spin: 0, rimTarget: RIM_ON - RIM_TURN, morph: createMorph(MOON_PIXELS, MOON_X), shown: 0,
};

// A click or key press at time `now` (seconds): flip the switch and hold off the loop.
function press(now) {
  s.user = true;
  s.lastUser = now;
  s.on = s.on ? 0 : 1;
}

// The pointer's position as a fraction of the window (0 ... 1 on each axis).
function aim(fx, fy) {
  s.tmx = (fx - 0.5) * 2;
  s.tmy = (fy - 0.5) * 2;
}

// One frame at time t. With `reduced` (prefers-reduced-motion) there's no loop, sway, flicker or pointer tilt, the
// knob and the rim light jump instead of springing and the glyphs cross-fade; the light still fades. Returns the
// frame to draw.
function step(t, reduced) {
  if (s.start === null) s.start = t;
  const dt = s.last === null ? 1 / 60 : Math.min(MAX_DT, t - s.last);
  s.last = t;

  if (!reduced && (!s.user || t - s.lastUser > HAND_BACK)) {
    s.user = false;
    const k = (t - s.start) % LOOP;
    s.on = k > LOOP_ON && k < LOOP_OFF ? 1 : 0;
  }

  // a new state: the rim light turns half a turn and the glyph's pixels fly to the other glyph
  if (s.on !== s.shown) {
    s.shown = s.on;
    s.rimTarget += RIM_TURN;
    s.morph = retarget(s.morph, s.on ? SUN_PIXELS : MOON_PIXELS, s.on ? SUN_X : MOON_X, t, reduced);
  }

  if (reduced) {
    s.pos = s.on;
    s.vel = 0;
    s.angle = s.rimTarget;
    s.spin = 0;
  } else {
    s.spin += (RIM_K * (s.rimTarget - s.angle) - RIM_C * s.spin) * dt;
    s.angle += s.spin * dt;
    const a = SPRING_K * (s.on - s.pos) - SPRING_C * s.vel;
    s.vel += a * dt;
    s.pos += s.vel * dt;
  }
  s.glow += ((s.on ? 1 : 0) - s.glow) * Math.min(1, dt * (s.on ? WARM_RATE : COOL_RATE));
  const fl = reduced
    ? s.glow
    : s.glow * (1 - FLICKER * Math.max(0, Math.sin(t * FLICKER_SPEED)) * Math.max(0, 1 - s.glow * FLICKER_END));

  if (reduced) {
    s.tmx = 0;
    s.tmy = 0;
  }
  s.mx += (s.tmx - s.mx) * Math.min(1, dt * FOLLOW_RATE);
  s.my += (s.tmy - s.my) * Math.min(1, dt * FOLLOW_RATE);
  const ix = reduced ? s.mx : s.mx + Math.sin(t * SWAY_X_SPEED) * SWAY_X;
  const iy = reduced ? s.my : s.my + Math.cos(t * SWAY_Y_SPEED) * SWAY_Y;

  // kx: the knob's left edge on the stage; kc: its centre in track px; sq: stretch.
  const kx = lerp(KNOB_X_OFF, KNOB_X_ON, s.pos);
  const kc = kx - TRACK_X + KNOB_D / 2;
  const sq = clamp(Math.abs(s.vel) / SQUASH_SPEED, 0, SQUASH_MAX);

  return { on: s.on, pos: s.pos, fl, kx, kc, sq, angle: s.angle, dots: sample(s.morph, t, reduced), ix, iy };
}

// ---- Drawing ----
// Runs on the rendered page: writes a frame to the DOM. CSS custom properties on the page drive every layer that
// follows the light, the knob, the rim light or the tilt; the lens's SVG shapes get their geometry as attributes, and
// the glyph's pixels are drawn on two canvases: engraved on the track and magnified in the lens.
const stage = ROOT.querySelector(".stage");
const page = stage.parentElement;
const $ = (q) => stage.querySelector(q);
$(".ticks").innerHTML = TICKS.map((t) => `<div class="tick"${t.tall ? " data-tall" : ""} style="--x:${t.x}"></div>`).join("");
$(".lens-ticks").innerHTML = TICKS.map(() => '<rect class="lens-tick" width="2" rx="1"/>').join("");
const ticks = [...$(".ticks").children].map((el, i) => ({ el, ...TICKS[i] }));
const lensTicks = [...$(".lens-ticks").children].map((el, i) => ({ el, ...TICKS[i] }));
const trackPixels = $(".track-pixels");
const lensPixels = $(".lens-pixels");
const refractionGlow = $(".glow");
const refractionCore = $(".core");
const query = matchMedia("(prefers-reduced-motion: reduce)");
let checked = -1;

// Size a canvas for its CSS box (enlarged by the rig) and return its context with one track px = one unit.
function prepare(canvas, width, height) {
  const ctx = canvas.getContext("2d");
  if (!ctx || canvas.clientWidth === 0) return null;
  const k = (canvas.clientWidth * (devicePixelRatio || 1) * RIG_SCALE) / width;
  const w = Math.round(width * k);
  const h = Math.round(height * k);
  if (canvas.width !== w || canvas.height !== h) {
    canvas.width = w;
    canvas.height = h;
  }
  ctx.setTransform(k, 0, 0, k, 0, 0);
  ctx.clearRect(0, 0, width, height);
  return ctx;
}

function pixel(ctx, x, y, side, a, fl) {
  const c = PIXEL_COLD.map((v, i) => Math.round(v + (PIXEL_WARM[i] - v) * fl));
  ctx.fillStyle = `rgba(${c[0]}, ${c[1]}, ${c[2]}, ${a})`;
  ctx.beginPath();
  ctx.roundRect(x - side / 2, y - side / 2, side, side, DOT_RADIUS * (side / DOT));
  ctx.fill();
}

// the glyph engraved on the track: the knob hides the pixels under it
function drawTrackPixels(dots, fl) {
  const ctx = prepare(trackPixels, TRACK_W, TRACK_H);
  if (!ctx) return;
  const shade = PIXEL_TRACK + (PIXEL_TRACK_LIT - PIXEL_TRACK) * fl;
  for (const d of dots) if (d.a > 0) pixel(ctx, d.x, d.y, DOT * d.s, d.a * shade, fl);
}

// the glyph seen through the sphere: pushed out from its centre and enlarged like everything under it
function drawLensPixels(dots, kc, fl) {
  const size = 2 * LENS_R;
  const ctx = prepare(lensPixels, size, size);
  if (!ctx) return;
  const shade = PIXEL_LENS + (PIXEL_LENS_LIT - PIXEL_LENS) * fl;
  for (const d of dots) {
    if (d.a <= 0) continue;
    const u = (d.x - kc) / LENS_R;
    const v = (d.y - MID_Y) / LENS_R;
    const r = Math.hypot(u, v);
    if (r >= 1) continue;
    const out = r < 1e-6 ? LENS_POWER : warp(r, LENS_POWER) / r;
    pixel(ctx, LENS_R + u * out * LENS_R, LENS_R + v * out * LENS_R, DOT * d.s * swell(r, LENS_POWER), d.a * shade * rimFade(r), fl);
  }
}

function draw(f) {
  const set = (name, value) => page.style.setProperty(name, String(value));
  set("--fl", f.fl);
  set("--pos", f.pos);
  set("--kx", f.kx);
  set("--kc", f.kc);
  set("--sq", f.sq);
  set("--ix", f.ix);
  set("--iy", f.iy);
  set("--ra", f.angle);
  set("--gx", Math.cos((f.angle * Math.PI) / 180));
  set("--gy", Math.sin((f.angle * Math.PI) / 180));
  if (f.on !== checked) {
    checked = f.on;
    stage.setAttribute("aria-checked", f.on ? "true" : "false");
  }

  // engraved ticks left of the knob catch the light, fading with distance
  for (const tick of ticks) {
    const lit = tick.x < f.kc && f.fl > LIT_MIN;
    tick.el.toggleAttribute("data-lit", lit);
    if (lit) tick.el.style.setProperty("--a", String(TICK_LIT + TICK_GAIN * f.fl * Math.exp(-(f.kc - tick.x) / LIGHT_FALLOFF)));
  }

  // the sphere magnifies what's under it
  const p = LENS_POWER;
  for (const tick of lensTicks) {
    const u = (tick.x - f.kc) / LENS_R;
    if (Math.abs(u) >= 1) {
      tick.el.setAttribute("opacity", "0");
      continue;
    }
    const lx = LENS_R + LENS_R * warp(u, p);
    const h = (tick.tall ? TICK_TALL_H : TICK_H) * swell(u, p);
    const w = Math.max(0.8, 2 * Math.min(1.6, stretch(u, p)));
    tick.el.setAttribute("x", String(lx - w / 2));
    tick.el.setAttribute("width", String(w));
    tick.el.setAttribute("y", String(LENS_R - h / 2));
    tick.el.setAttribute("height", String(h));
    const lit = tick.x < f.kc && f.fl > LIT_MIN;
    tick.el.toggleAttribute("data-lit", lit);
    if (lit) tick.el.style.setProperty("--a", String(LENS_TICK_LIT + LENS_TICK_GAIN * f.fl * Math.exp(-(f.kc - tick.x) / LIGHT_FALLOFF)));
    tick.el.setAttribute("opacity", String(rimFade(u)));
  }

  // the filament seen through the sphere: from where it enters the lens to the centre
  const fs = Math.max(0, Math.min(1, (f.kc - FILAMENT_X) / LENS_R));
  const ex = LENS_R + LENS_R * warp(-fs, p);
  const d = `M${ex} ${LENS_R} L${LENS_R} ${LENS_R}`;
  refractionGlow.setAttribute("d", d);
  refractionCore.setAttribute("d", d);
  refractionCore.setAttribute("stroke-width", String(2 * p));

  drawTrackPixels(f.dots, f.fl);
  drawLensPixels(f.dots, f.kc, f.fl);
}

// ---- Wiring ----
// A abertura escuta só enquanto está na tela. Acender a luz com a mão (clique, Espaço, Enter, rolar ou o botão)
// leva para o site; o laço sozinho só demonstra o interruptor.
const html = document.documentElement;
const title = ROOT.querySelector(".ls-title");
const TITLE_OFF = title.textContent;
const TITLE_ON = "Luz acesa. O boletim chega antes do pico.";
const ENTER_AFTER = 1.15; // s depois de acender com a mão: a luz já passou de 90%
let active = true;
let raf = 0;
let enterTimer = 0;
let shownOn = -1;

const nowS = () => performance.now() / 1000;
function userPress() {
  if (!active) return;
  press(nowS());
  clearTimeout(enterTimer);
  if (s.on) enterTimer = setTimeout(enter, (query.matches ? 0.5 : ENTER_AFTER) * 1000);
}
function turnOn() {
  if (!active) return;
  if (s.on && s.user) return;
  if (s.on) { // o laço já acendeu: só segura a luz e entra
    s.user = true;
    s.lastUser = nowS();
    clearTimeout(enterTimer);
    enterTimer = setTimeout(enter, 450);
    return;
  }
  userPress();
}

const onPointerDown = (e) => {
  if (e.button !== 0 || e.target.closest(".ls-skip")) return;
  userPress();
};
const onPointerMove = (e) => aim(e.clientX / innerWidth, e.clientY / innerHeight);
const onKeyDown = (e) => {
  if (e.repeat || e.altKey || e.ctrlKey || e.metaKey) return;
  if (e.key === "Escape") { e.preventDefault(); enter(); return; }
  if (e.key !== " " && e.key !== "Enter") return;
  if (e.target.closest && e.target.closest(".ls-skip")) return;
  e.preventDefault();
  userPress();
};
const onWheel = (e) => { if (e.deltaY > 0) turnOn(); };
let touchY = null;
const onTouchStart = (e) => { touchY = e.touches[0].clientY; };
const onTouchMove = (e) => { if (touchY !== null && touchY - e.touches[0].clientY > 40) { touchY = null; turnOn(); } };

page.addEventListener("pointerdown", onPointerDown);
window.addEventListener("pointermove", onPointerMove);
window.addEventListener("keydown", onKeyDown);
window.addEventListener("wheel", onWheel, { passive: true });
window.addEventListener("touchstart", onTouchStart, { passive: true });
window.addEventListener("touchmove", onTouchMove, { passive: true });
ROOT.querySelector(".ls-skip").addEventListener("click", () => enter());

const loop = (now) => {
  const f = step(now / 1000, query.matches);
  draw(f);
  if (f.on !== shownOn) {
    shownOn = f.on;
    ROOT.dataset.on = f.on ? "true" : "false";
    title.textContent = f.on && s.user ? TITLE_ON : TITLE_OFF;
  }
  raf = requestAnimationFrame(loop);
};
raf = requestAnimationFrame(loop);

// A saída: a esfera de vidro voa até o mostrador do herói e vira o círculo amarelo da parada.
function enter() {
  if (!active) return;
  active = false;
  clearTimeout(enterTimer);
  page.removeEventListener("pointerdown", onPointerDown);
  window.removeEventListener("pointermove", onPointerMove);
  window.removeEventListener("keydown", onKeyDown);
  window.removeEventListener("wheel", onWheel);
  window.removeEventListener("touchstart", onTouchStart);
  window.removeEventListener("touchmove", onTouchMove);

  const finish = () => {
    cancelAnimationFrame(raf);
    html.classList.remove("abertura-on");
    ROOT.remove();
    window.dispatchEvent(new Event("abertura:fim"));
  };

  // o destino é a tela inteira: o sol aceso cobre tudo de amarelo, e então a noite do herói desce até a linha d'água
  const hero = document.querySelector(".hero");
  const reduced = query.matches;
  if (!hero || reduced || !ROOT.animate) {
    const fade = ROOT.animate ? ROOT.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 450, easing: "ease-out", fill: "forwards" }) : null;
    if (fade) fade.onfinish = finish; else finish();
    return;
  }

  const kr = ROOT.querySelector(".knob").getBoundingClientRect();
  const cover = Math.hypot(innerWidth, innerHeight) * 1.04;
  const dr = { left: innerWidth / 2 - cover / 2, top: innerHeight / 2 - cover / 2, width: cover };
  const size = dr.width;
  const k = kr.width / size;
  const fromX = kr.left + kr.width / 2 - (size * k) / 2;
  const fromY = kr.top + kr.height / 2 - (size * k) / 2;
  const orb = document.createElement("div");
  orb.className = "ls-orb";
  orb.style.width = orb.style.height = size + "px";
  document.body.appendChild(orb);

  const DURATION = 1150;
  const flight = orb.animate(
    [
      // a esfera acesa (vidro escuro na borda, luz quente no meio) clareia até o amarelo da parada
      { transform: `translate(${fromX}px, ${fromY}px) scale(${k})`, backgroundColor: "#f1c98a", boxShadow: `inset 0 0 ${size * 0.2}px ${size * 0.06}px rgba(24, 22, 20, 0.92), 0 0 ${size * 0.3}px ${size * 0.06}px rgba(255, 214, 170, 0.5)` },
      { offset: 0.5, backgroundColor: "#ffd04a", boxShadow: `inset 0 0 ${size * 0.08}px ${size * 0.01}px rgba(120, 80, 20, 0.35), 0 0 ${size * 0.12}px ${size * 0.03}px rgba(255, 198, 41, 0.35)` },
      { transform: `translate(${dr.left}px, ${dr.top}px) scale(1)`, backgroundColor: "#ffc629", boxShadow: "inset 0 0 0px 0px rgba(120, 80, 20, 0), 0 0 0px 0px rgba(255, 198, 41, 0)" },
    ],
    { duration: DURATION, easing: "cubic-bezier(0.76, 0, 0.18, 1)", fill: "forwards" }
  );
  ROOT.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 700, delay: 200, easing: "ease-out", fill: "forwards" });
  flight.onfinish = () => {
    finish();
    const out = orb.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 380, delay: 60, easing: "ease-out", fill: "forwards" });
    out.onfinish = () => orb.remove();
  };
}
})();
