/* Conde Avisa · o filme do corredor, guiado pela rolagem.
   Como nas páginas de produto da Apple: o vídeo vira uma sequência de quadros (WebP) desenhada num canvas, e a
   rolagem escolhe o quadro. Assim ele avança e volta sem engasgar. Três atos: o letreiro, o ônibus no fim de tarde
   e a chuva forte, cada um com a sua frase. Sem script, ou com movimento reduzido, fica a foto parada e as três frases. */
(function () {
  const sec = document.querySelector('.film');
  if (!sec) return;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const hasGsap = typeof window.gsap !== 'undefined' && typeof window.ScrollTrigger !== 'undefined';
  if (reduce || !hasGsap) return;

  const N = 118;                         // quadros do filme (4,9 s a 24 qps)
  const ACTS = [50, 92];                 // onde começam o 2º ato (ônibus) e o 3º (chuva)
  const HOLD = 2.6;                      // telas de rolagem com o filme preso
  // no celular em pé só o centro do quadro aparece, ampliado: telas de alta densidade usam os quadros grandes
  const dir = matchMedia('(max-width: 860px)').matches && (devicePixelRatio || 1) < 2 ? 'm' : 'd';
  const url = (i) => `assets/filme/${dir}/${String(i).padStart(3, '0')}.webp`;

  const canvas = sec.querySelector('.film-canvas');
  const ctx = canvas.getContext('2d');
  const lines = [...sec.querySelectorAll('.film-line')];
  const meter = sec.querySelector('.film-meter');
  const frames = new Array(N);
  let shown = -1, want = 0, act = 0, dpr = 1;

  function nearest(i) {
    for (let d = 0; d < N; d++) {
      if (frames[i - d] && frames[i - d].ok) return frames[i - d].img;
      if (frames[i + d] && frames[i + d].ok) return frames[i + d].img;
    }
    return null;
  }
  function draw(i) {
    const img = nearest(i);
    if (!img) return;
    const cw = canvas.width, ch = canvas.height;
    const s = Math.max(cw / img.naturalWidth, ch / img.naturalHeight);
    const w = img.naturalWidth * s, h = img.naturalHeight * s;
    ctx.drawImage(img, (cw - w) / 2, (ch - h) / 2, w, h);
    shown = i;
  }
  function size() {
    dpr = Math.min(devicePixelRatio || 1, 2);
    canvas.width = Math.round(canvas.clientWidth * dpr);
    canvas.height = Math.round(canvas.clientHeight * dpr);
    shown = -1; draw(want);
  }

  // carrega primeiro o começo, o meio e o fim, depois preenche os buracos (o filme já funciona com poucos quadros)
  function order() {
    const seen = new Set(), out = [];
    const add = (i) => { if (i >= 0 && i < N && !seen.has(i)) { seen.add(i); out.push(i); } };
    [0, ACTS[0], ACTS[1], N - 1].forEach(add);
    for (const step of [16, 8, 4, 2, 1]) for (let i = 0; i < N; i += step) add(i);
    return out;
  }
  let started = false;
  function load() {
    if (started) return;
    started = true;
    const queue = order();
    let active = 0;
    const next = () => {
      while (active < 6 && queue.length) {
        const i = queue.shift();
        const img = new Image();
        img.decoding = 'async';
        frames[i] = { img, ok: false };
        active++;
        img.onload = () => {
          frames[i].ok = true; active--;
          if (!sec.classList.contains('is-ready')) { sec.classList.add('is-ready'); size(); }
          if (Math.abs(i - want) < Math.abs(shown - want) || shown === -1) draw(want);
          next();
        };
        img.onerror = () => { active--; next(); };
        img.src = url(i);
      }
    };
    next();
  }
  new IntersectionObserver((en) => { if (en.some((e) => e.isIntersecting)) load(); }, { rootMargin: '200% 0px' }).observe(sec);
  addEventListener('resize', () => { if (started) size(); });

  function setAct(a) {
    if (a === act) return;
    act = a;
    lines.forEach((l, k) => l.classList.toggle('is-on', k === a));
  }

  gsap.registerPlugin(ScrollTrigger);
  ScrollTrigger.create({
    trigger: sec, start: 'top top', end: () => '+=' + innerHeight * HOLD, pin: true, scrub: true, anticipatePin: 1,
    onUpdate: (st) => {
      want = Math.round(st.progress * (N - 1));
      if (want !== shown) draw(want);
      setAct(want < ACTS[0] ? 0 : want < ACTS[1] ? 1 : 2);
      meter.style.setProperty('--fp', st.progress.toFixed(3));
    },
  });
})();
