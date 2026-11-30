/* Conde Avisa · kit de interface. Componentes do "Arsenal UI" (React Bits e Uiverse) reescritos em JS puro,
   sem React: SplitFlapText, HoldButton, SpotlightCard, ClickSpark, Magnet, CountUp e BlurText. */
(function () {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const CA = (window.CA = window.CA || {});

  /* ---------- SplitFlapText: o painel de embarque ---------- */
  const FLAP_CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789ÃÇÉÓ';
  class SplitFlap {
    constructor(el, { pad = 13, flipMs = 105, staggerMs = 45, flips = 6 } = {}) {
      this.el = el; this.w = pad; this.flipMs = flipMs; this.staggerMs = staggerMs; this.flips = flips;
      this.shown = ' '.repeat(pad); this.raf = 0;
      const root = document.createElement('div');
      root.className = 'split-flap-text';
      root.style.setProperty('--sf-dur', flipMs / 1000 + 's');
      this.sr = document.createElement('span'); this.sr.className = 'sr';
      root.appendChild(this.sr);
      this.tiles = Array.from({ length: pad }, () => {
        const t = document.createElement('span');
        t.className = 'sf-tile'; t.setAttribute('aria-hidden', 'true');
        t.innerHTML = '<span class="sf-half sf-top"><span class="sf-char"></span></span><span class="sf-half sf-bottom"><span class="sf-char"></span></span>';
        root.appendChild(t);
        return { t, top: t.firstChild.firstChild, bottom: t.lastChild.firstChild, flaps: null };
      });
      el.replaceChildren(root);
    }
    paint(i, current, next) {
      const tile = this.tiles[i];
      if (tile.flaps) { tile.flaps.forEach((f) => f.remove()); tile.flaps = null; }
      tile.top.textContent = next ?? current;
      tile.bottom.textContent = current;
      if (next == null) return;
      const front = document.createElement('span');
      front.className = 'sf-flap sf-front'; front.innerHTML = '<span class="sf-char"></span>'; front.firstChild.textContent = current;
      const back = document.createElement('span');
      back.className = 'sf-flap sf-back'; back.innerHTML = '<span class="sf-char"></span>'; back.firstChild.textContent = next;
      tile.t.append(front, back);
      tile.flaps = [front, back];
    }
    set(text) {
      const target = String(text).toUpperCase().slice(0, this.w).padEnd(this.w, ' ');
      this.sr.textContent = String(text);
      if (target === this.shown) return;
      const from = this.shown;
      this.shown = target;
      cancelAnimationFrame(this.raf);
      if (reduce) { [...target].forEach((c, i) => this.paint(i, c)); return; }
      const plans = [];
      for (let i = 0; i < this.w; i++) {
        if (from[i] === target[i]) { this.paint(i, target[i]); continue; }
        const seq = Array.from({ length: this.flips }, () => FLAP_CHARS[Math.floor(Math.random() * FLAP_CHARS.length)]);
        seq.push(target[i]);
        plans.push({ i, from: from[i], seq, start: i * this.staggerMs, step: -1, done: false });
      }
      const t0 = performance.now();
      const tick = (now) => {
        let running = false;
        for (const p of plans) {
          const local = now - t0 - p.start;
          if (local < 0) { running = true; continue; }
          const step = Math.floor(local / this.flipMs);
          if (step < p.seq.length) {
            running = true;
            if (step !== p.step) { p.step = step; this.paint(p.i, step === 0 ? p.from : p.seq[step - 1], p.seq[step]); }
          } else if (!p.done) { p.done = true; this.paint(p.i, p.seq[p.seq.length - 1]); }
        }
        if (running) this.raf = requestAnimationFrame(tick);
      };
      this.raf = requestAnimationFrame(tick);
    }
  }
  CA.SplitFlap = SplitFlap;

  /* ---------- HoldButton: segure para confirmar ---------- */
  CA.hold = function (btn, onDone) {
    const holdMs = Number(btn.dataset.hold) || 1600;
    const label = btn.querySelector('.hold-label');
    const fill = btn.querySelector('.hold-fill');
    fill.appendChild(label.cloneNode(true));
    let phase = 'idle', raf = 0, p = 0, t0 = 0, resetT = 0;
    const setP = (v) => { p = v; btn.style.setProperty('--p', v.toFixed(4)); };
    const drive = (to, ms, done) => {
      cancelAnimationFrame(raf);
      const from = p, start = performance.now();
      const step = (now) => {
        const k = ms ? Math.min(1, (now - start) / ms) : 1;
        setP(from + (to - from) * (to === 1 ? k : 1 - Math.pow(1 - k, 3)));
        if (k < 1) raf = requestAnimationFrame(step); else if (done) done();
      };
      raf = requestAnimationFrame(step);
    };
    const begin = () => {
      if (phase !== 'idle') return;
      phase = 'holding'; btn.dataset.phase = phase; t0 = performance.now();
      drive(1, reduce ? 0 : holdMs * (1 - p), () => {
        if (phase !== 'holding') return;
        phase = 'done'; btn.dataset.phase = phase;
        onDone && onDone();
        clearTimeout(resetT);
        resetT = setTimeout(() => { phase = 'idle'; btn.dataset.phase = phase; drive(0, 260); }, 2200);
      });
    };
    const release = () => {
      if (phase !== 'holding') return;
      phase = 'idle'; btn.dataset.phase = phase; drive(0, 220);
    };
    btn.addEventListener('pointerdown', (e) => { if (e.button === 0) { try { btn.setPointerCapture(e.pointerId); } catch (_) {} begin(); } });
    btn.addEventListener('pointerup', release);
    btn.addEventListener('pointercancel', release);
    btn.addEventListener('lostpointercapture', release);
    btn.addEventListener('contextmenu', (e) => e.preventDefault());
    btn.addEventListener('keydown', (e) => { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) { e.preventDefault(); begin(); } });
    btn.addEventListener('keyup', (e) => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); release(); } });
    window.addEventListener('blur', release);
  };

  /* ---------- SpotlightCard: a luz segue o ponteiro ---------- */
  if (fine) {
    document.querySelectorAll('.spot').forEach((el) => {
      el.addEventListener('pointerenter', () => el.style.setProperty('--spot', '1'));
      el.addEventListener('pointerleave', () => el.style.setProperty('--spot', '0'));
      el.addEventListener('pointermove', (e) => {
        const r = el.getBoundingClientRect();
        el.style.setProperty('--mx', e.clientX - r.left + 'px');
        el.style.setProperty('--my', e.clientY - r.top + 'px');
      });
    });
  }

  /* ---------- Magnet: os botões puxam o ponteiro ---------- */
  if (fine && !reduce) {
    const mags = [...document.querySelectorAll('.magnet')];
    mags.forEach((m) => { m.style.transition = (getComputedStyle(m).transition ? getComputedStyle(m).transition + ', ' : '') + 'translate 0.45s cubic-bezier(0.22, 1, 0.36, 1)'; });
    let px = -1e4, py = -1e4, queued = false;
    const run = () => {
      queued = false;
      for (const m of mags) {
        const r = m.getBoundingClientRect();
        const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
        const pad = 50;
        const inside = px > r.left - pad && px < r.right + pad && py > r.top - pad && py < r.bottom + pad;
        m.style.translate = inside ? `${((px - cx) * 0.18).toFixed(1)}px ${((py - cy) * 0.3).toFixed(1)}px` : '0px 0px';
      }
    };
    addEventListener('pointermove', (e) => { px = e.clientX; py = e.clientY; if (!queued) { queued = true; requestAnimationFrame(run); } }, { passive: true });
  }

  /* ---------- ClickSpark: faíscas amarelas onde se clica ---------- */
  if (!reduce) {
    // o canvas só existe enquanto há faíscas: assim nada fica por cima do texto da página
    let cv = null, ctx = null;
    let sparks = [], raf = 0, dpr = 1;
    const size = () => { if (!cv) return; dpr = Math.min(devicePixelRatio || 1, 2); cv.width = innerWidth * dpr; cv.height = innerHeight * dpr; };
    addEventListener('resize', size);
    const ensure = () => {
      if (cv) return;
      cv = document.createElement('canvas');
      cv.className = 'sparks'; cv.setAttribute('aria-hidden', 'true');
      document.body.appendChild(cv);
      ctx = cv.getContext('2d');
      size();
    };
    const draw = (now) => {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, innerWidth, innerHeight);
      sparks = sparks.filter((s) => now - s.t < 420);
      for (const s of sparks) {
        const k = (now - s.t) / 420, e = 1 - Math.pow(1 - k, 3);
        const r1 = 6 + 22 * e, r2 = r1 + 12 * (1 - k);
        ctx.strokeStyle = `rgba(255, 198, 41, ${1 - k})`; ctx.lineWidth = 2; ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(s.x + Math.cos(s.a) * r1, s.y + Math.sin(s.a) * r1);
        ctx.lineTo(s.x + Math.cos(s.a) * r2, s.y + Math.sin(s.a) * r2);
        ctx.stroke();
      }
      raf = sparks.length ? requestAnimationFrame(draw) : 0;
      if (!raf && cv) { cv.remove(); cv = null; ctx = null; }
    };
    addEventListener('pointerdown', (e) => {
      if (document.documentElement.classList.contains('abertura-on')) return;
      if (!e.target.closest || !e.target.closest('a, button, .chip, .btn, label.chip')) return;
      ensure();
      const t = performance.now();
      for (let i = 0; i < 8; i++) sparks.push({ x: e.clientX, y: e.clientY, a: (i / 8) * Math.PI * 2, t });
      if (!raf) raf = requestAnimationFrame(draw);
    }, { passive: true });
  }

  /* ---------- CountUp: números que contam ao aparecer ---------- */
  CA.countUp = function (el) {
    const to = Number(el.dataset.count);
    if (reduce || !Number.isFinite(to)) return;
    el.textContent = '0';
    const io = new IntersectionObserver(([en]) => {
      if (!en.isIntersecting) return;
      io.disconnect();
      const t0 = performance.now(), ms = 1500;
      const tick = (now) => {
        const k = Math.min(1, (now - t0) / ms);
        el.textContent = String(Math.round(to * (1 - Math.pow(2, -10 * k))));
        if (k < 1) requestAnimationFrame(tick); else el.textContent = String(to);
      };
      requestAnimationFrame(tick);
    }, { threshold: 0.4 });
    io.observe(el);
  };
  document.querySelectorAll('[data-count]').forEach(CA.countUp);

  /* ---------- BlurText: separa um título em palavras para entrarem do desfoque ---------- */
  CA.blurWords = function (el) {
    const words = el.textContent.trim().split(/\s+/);
    el.setAttribute('aria-label', el.textContent.trim());
    el.innerHTML = words.map((w) => `<span class="bw" aria-hidden="true">${w}</span>`).join(' ');
    return el.querySelectorAll('.bw');
  };

  /* ---------- barra de leitura ---------- */
  const bar = document.querySelector('.progress');
  if (bar) {
    let q = false;
    const upd = () => { q = false; const h = document.documentElement.scrollHeight - innerHeight; bar.style.setProperty('--p', h > 0 ? (scrollY / h).toFixed(4) : 0); };
    addEventListener('scroll', () => { if (!q) { q = true; requestAnimationFrame(upd); } }, { passive: true });
    upd();
  }

  /* ---------- o celular do gerador inclina com o ponteiro ---------- */
  const dev = document.querySelector('.device-frame');
  if (dev && fine && !reduce) {
    addEventListener('pointermove', (e) => {
      const r = dev.getBoundingClientRect();
      if (r.bottom < 0 || r.top > innerHeight) return;
      const dx = Math.max(-1, Math.min(1, (e.clientX - (r.left + r.width / 2)) / 600));
      const dy = Math.max(-1, Math.min(1, (e.clientY - (r.top + r.height / 2)) / 600));
      dev.style.setProperty('--ry', (-10 + dx * 12).toFixed(2) + 'deg');
      dev.style.setProperty('--rx', (4 - dy * 8).toFixed(2) + 'deg');
    }, { passive: true });
  }
})();
