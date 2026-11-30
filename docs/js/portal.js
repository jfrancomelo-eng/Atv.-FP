/* Conde Avisa · o portal. A tela fica presa enquanto a câmera entra na foto do corredor: o painel de vidro
   da parada vira de frente, a borda acende em amarelo, ele enche de luz e cresce além da tela. O amarelo é o
   painel ao vivo, com o relógio do Recife num painel de embarque (split-flap).
   A geometria (matrix3d de quatro cantos, dolly, giro e expansão) segue a do prompt "Portale". */
(function () {
  const section = document.querySelector('.portal');
  if (!section) return;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ---- Constantes ----
  const IMAGE_W = 1920, IMAGE_H = 1440;
  // O painel de vidro na calçada da direita da foto, em pixels da imagem: topo esq., topo dir., base dir., base esq.
  const CARD_CORNERS = [[1062, 618], [1438, 650], [1438, 1282], [1062, 1312]];
  const FACE_W = 652, FACE_H = 1024;
  const DOLLY = 0.2;        // quanto a câmera entra
  const FRONT_SCALE = 1.06; // o painel de frente fica um pouco maior
  const COVER = 1.2;        // quanto ele passa da tela no fim
  const PP = { dolly: [0, 0.7], turn: [0, 0.45], faceOut: [0.15, 0.4], rim: [0.1, 0.4], fill: [0.35, 0.62], expand: [0.5, 0.82], shadow: [0, 0.3] };
  const PIN = 1.5;          // telas de rolagem com o palco preso
  const COPY_RISE = 120;
  const COPY_RANGE = [0.2, 0.8];
  const READY_IN = [0.79, 0.81];
  const REDUCED_READY_IN = [0.3, 0.6];

  const segment = (t, [a, b]) => Math.min(1, Math.max(0, (t - a) / (b - a)));
  const inOut = (t) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2);
  const lerpQuad = (a, b, t) => a.map((p, i) => ({ x: p.x + (b[i].x - p.x) * t, y: p.y + (b[i].y - p.y) * t }));
  const scaleQuad = (q, c, s) => q.map((p) => ({ x: c.x + (p.x - c.x) * s, y: c.y + (p.y - c.y) * s }));
  const rectQuad = (cx, cy, w, h) => [{ x: cx - w / 2, y: cy - h / 2 }, { x: cx + w / 2, y: cy - h / 2 }, { x: cx + w / 2, y: cy + h / 2 }, { x: cx - w / 2, y: cy + h / 2 }];
  // matrix3d que leva o retângulo (0, 0, w, h) aos quatro cantos; usar com transform-origin: 0 0
  function quadToMatrix3d(w, h, [p0, p1, p2, p3]) {
    const dx1 = p1.x - p2.x, dy1 = p1.y - p2.y, dx2 = p3.x - p2.x, dy2 = p3.y - p2.y;
    const sx = p0.x - p1.x + p2.x - p3.x, sy = p0.y - p1.y + p2.y - p3.y;
    const det = dx1 * dy2 - dx2 * dy1;
    const g = (sx * dy2 - dx2 * sy) / det, k = (dx1 * sy - sx * dy1) / det;
    const a = p1.x - p0.x + g * p1.x, b = p3.x - p0.x + k * p3.x;
    const d = p1.y - p0.y + g * p1.y, e = p3.y - p0.y + k * p3.y;
    const m = [a / w, d / w, 0, g / w, b / h, e / h, 0, k / h, 0, 0, 1, 0, p0.x, p0.y, 0, 1];
    return `matrix3d(${m.map((v) => +v.toFixed(8)).join(',')})`;
  }

  // ---- Elementos ----
  const stage = section.querySelector('.pt-stage');
  const media = section.querySelector('.pt-media');
  const photoBox = section.querySelector('.pt-image');
  const glass = section.querySelector('.pt-glass');
  const portal = section.querySelector('.pt-portal');
  const rim = portal.querySelector('.rim');
  const fill = portal.querySelector('.fill');
  const shadow = section.querySelector('.pt-shadow'); // taste-skill-ignore: é o progresso da sombra no chão sob o totem, não uma sombra de CSS
  const copy = section.querySelector('.pt-copy');
  const ready = section.querySelector('.pt-ready');
  const state = { p: 0, face: 1, flash: 0 };

  // ---- Onde a foto fica: cobre a tela e põe o painel à direita (no celular, no meio) ----
  let box = { x: 0, y: 0, s: 1 };
  function layout() {
    const W = stage.clientWidth, H = stage.clientHeight;
    const narrow = W < 860;
    const pc = { x: (CARD_CORNERS[0][0] + CARD_CORNERS[1][0]) / 2 / IMAGE_W, y: (CARD_CORNERS[0][1] + CARD_CORNERS[3][1]) / 2 / IMAGE_H };
    const target = narrow ? { x: W * 0.5, y: H * 0.5 } : { x: W * 0.68, y: H * 0.5 };
    const panelH = CARD_CORNERS[3][1] - CARD_CORNERS[0][1];
    let s = Math.max(W / IMAGE_W, H / IMAGE_H) * 1.12;
    s = Math.max(s, ((narrow ? 0.5 : 0.62) * H) / panelH);
    const bw = IMAGE_W * s, bh = IMAGE_H * s;
    const x = Math.min(0, Math.max(W - bw, target.x - pc.x * bw));
    const y = Math.min(0, Math.max(H - bh, target.y - pc.y * bh));
    box = { x, y, s };
    lastKey = '';
  }

  // ---- Um quadro: tudo sai de state.p ----
  let lastKey = '';
  function frame() {
    requestAnimationFrame(frame);
    if (!visible) return;
    const key = `${state.p.toFixed(4)}|${state.face.toFixed(3)}|${state.flash.toFixed(3)}`;
    if (key === lastKey) return;
    lastKey = key;
    const W = stage.clientWidth, H = stage.clientHeight;
    const p = reduce ? 0 : state.p;
    const base = CARD_CORNERS.map(([x, y]) => ({ x: box.x + x * box.s, y: box.y + y * box.s }));
    const c = { x: base.reduce((a, q) => a + q.x, 0) / 4, y: base.reduce((a, q) => a + q.y, 0) / 4 };
    // 1. a câmera entra: foto e painel crescem em volta do centro do painel
    const d = 1 + DOLLY * inOut(segment(p, PP.dolly));
    const ox = c.x - (c.x - box.x) * d, oy = c.y - (c.y - box.y) * d;
    photoBox.style.transform = `translate(${ox}px, ${oy}px) scale(${box.s * d})`;
    const inPhoto = scaleQuad(base, c, d);
    // 2. o painel vira de frente
    const h = ((inPhoto[3].y - inPhoto[0].y + inPhoto[2].y - inPhoto[1].y) / 2) * FRONT_SCALE;
    const turned = lerpQuad(inPhoto, rectQuad(c.x, c.y, (h * FACE_W) / FACE_H, h), inOut(segment(p, PP.turn)));
    // 3. cresce além da tela, no centro
    const coverH = Math.max(H, (W * FACE_H) / FACE_W) * COVER;
    const quad = lerpQuad(turned, rectQuad(W / 2, H / 2, (coverH * FACE_W) / FACE_H, coverH), segment(p, PP.expand) ** 3);
    glass.style.transform = portal.style.transform = quadToMatrix3d(FACE_W, FACE_H, quad);
    glass.style.opacity = String(state.face * (1 - segment(p, PP.faceOut)));
    const rimOp = Math.max(state.flash, segment(p, PP.rim)), fillOp = segment(p, PP.fill);
    rim.style.opacity = String(rimOp);
    fill.style.opacity = String(fillOp);
    // invisível, o portal sai da frente do vidro (não cobre o texto do painel)
    portal.style.visibility = rimOp > 0 || fillOp > 0 ? 'visible' : 'hidden';
    // a sombra no chão, sob a base do painel
    const bl = inPhoto[3], br = inPhoto[2];
    const sw = Math.hypot(br.x - bl.x, br.y - bl.y) * 1.5;
    shadow.style.width = sw + 'px';
    shadow.style.height = sw * 0.16 + 'px';
    shadow.style.transform = `translate(${(bl.x + br.x) / 2 - sw / 2}px, ${(bl.y + br.y) / 2 - sw * 0.08}px)`;
    shadow.style.opacity = String(1 - segment(p, PP.shadow));
  }

  let visible = true;
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) lastKey = ''; }, { rootMargin: '100px' }).observe(stage);
  addEventListener('resize', layout);
  layout();
  requestAnimationFrame(frame);

  // ---- O painel acende quando aparece (luz que pisca, como o letreiro da parada) ----
  const hasGsap = typeof window.gsap !== 'undefined' && typeof window.ScrollTrigger !== 'undefined';
  if (hasGsap && !reduce) {
    state.face = 0;
    ScrollTrigger.create({
      trigger: section, start: 'top 70%', once: true,
      onEnter: () => {
        gsap.to(state, { keyframes: { face: [0, 0.8, 0.15, 1, 0.55, 1] }, duration: 0.5, ease: 'none' });
        gsap.to(state, { keyframes: { flash: [0, 1, 0] }, duration: 0.8, ease: 'power1.out' });
        gsap.from(copy.children, { opacity: 0, y: 24, filter: 'blur(10px)', duration: 0.8, ease: 'power2.out', stagger: 0.1, clearProps: 'filter,transform' });
      },
    });
  }

  // ---- A rolagem: o palco preso e o progresso p ----
  const setReady = (o) => { ready.style.opacity = String(o); ready.style.visibility = o > 0 ? 'visible' : 'hidden'; };
  let boardShown = false;
  // declarados antes do ScrollTrigger: se a página já abrir rolada além do portal, o painel começa na hora
  const flaps = {};
  let boardTimer = 0;
  function onProgress(p) {
    state.p = p;
    if (!reduce) copy.style.transform = `translateY(${-COPY_RISE * segment(p, COPY_RANGE)}px)`;
    const o = segment(p, reduce ? REDUCED_READY_IN : READY_IN);
    setReady(o);
    if (o > 0.5 && !boardShown) { boardShown = true; startBoard(); }
  }
  if (hasGsap) {
    gsap.registerPlugin(ScrollTrigger);
    const scroll = { p: 0 };
    gsap.to(scroll, {
      p: 1, ease: 'none',
      onUpdate: () => onProgress(scroll.p),
      scrollTrigger: { trigger: section, start: 'top top', end: () => '+=' + innerHeight * PIN, pin: true, scrub: reduce ? true : 0.6, invalidateOnRefresh: true, anticipatePin: 1 },
    });
  } else {
    // sem GSAP: o painel ao vivo aparece direto, sem a transição
    setReady(1); stage.style.height = 'auto'; ready.style.position = 'relative'; startBoard();
  }

  // ---- Painel ao vivo: hora do Recife, próximo boletim, pico e prazo útil ----
  function recife() {
    const parts = new Intl.DateTimeFormat('pt-BR', { timeZone: 'America/Recife', hour12: false, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit' }).formatToParts(new Date());
    const g = (t) => Number(parts.find((x) => x.type === t).value);
    return { h: g('hour') % 24, m: g('minute'), s: g('second') };
  }
  const p2 = (n) => String(n).padStart(2, '0');
  function boardValues() {
    const { h, m, s } = recife();
    const now = h * 60 + m;
    const slots = [390, 990]; // 6h30 e 16h30
    const next = slots.find((x) => x > now);
    const prox = next == null ? 'AMANHÃ 06H30' : `HOJE ${p2(Math.floor(next / 60))}H${p2(next % 60)}`;
    const ate = (next == null ? 1440 + 390 : next) - now;
    const faltam = ate >= 60 ? `${Math.floor(ate / 60)}H ${p2(ate % 60)}MIN` : `${ate} MIN`;
    const agora = h >= 7 && h < 9 ? 'PICO DA MANHÃ' : h >= 17 && h < 19 ? 'PICO DA TARDE' : 'FORA DO PICO';
    const prazos = [360, 960]; // 60 min antes dos picos das 7h e 17h
    const pz = prazos.find((x) => x > now);
    const prazo = pz == null ? 'AMANHÃ 06H00' : `HOJE ${p2(Math.floor(pz / 60))}H00`;
    const nota = next === 390 || next == null
      ? 'O boletim das 6h30 sai 30 minutos depois do prazo útil das 6h00: quem pega o ônibus no pico das 7h já saiu de casa. É o achado da seção 11, e o motivo de testar o boletim das 20h da véspera na fase 2.'
      : 'O boletim das 16h30 sai 30 minutos depois do prazo útil das 16h00, o que vale para o pico das 17h. A calculadora da regra dos 60 minutos mostra a conta.';
    return { clock: `${p2(h)}:${p2(m)}:${p2(s)}`, prox, faltam, agora, prazo, nota };
  }
  function startBoard() {
    if (!window.CA || !window.CA.SplitFlap) return;
    section.querySelectorAll('[data-flap]').forEach((el) => { flaps[el.dataset.flap] = new window.CA.SplitFlap(el, { pad: 13 }); });
    const clock = document.getElementById('agora-relogio');
    const nota = document.getElementById('agora-nota');
    const tick = () => {
      const v = boardValues();
      clock.textContent = v.clock;
      ['prox', 'faltam', 'agora', 'prazo'].forEach((k) => flaps[k] && flaps[k].set(v[k]));
      if (nota.textContent !== v.nota) nota.textContent = v.nota;
    };
    tick();
    clearInterval(boardTimer);
    boardTimer = setInterval(tick, 1000);
  }
})();
