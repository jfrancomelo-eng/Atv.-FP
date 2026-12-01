/* Conde Avisa · rolagem, entradas, herói da linha d'água, sanfona, lightbox e a calculadora dos 60 minutos */
(function () {
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const hasGsap = typeof window.gsap !== 'undefined' && typeof window.ScrollTrigger !== 'undefined';
  window.__corr = 0;

  /* ---------- canal do WhatsApp: cole aqui o link do canal e o botão "Entrar no canal" aparece no herói ---------- */
  const CANAL_URL = '';
  if (CANAL_URL) {
    document.querySelectorAll('[data-canal]').forEach((a) => { a.href = CANAL_URL; a.target = '_blank'; a.rel = 'noopener'; a.hidden = false; });
    document.querySelectorAll('[data-sem-canal]').forEach((a) => { a.className = 'more'; });
  }
  const $ = (id) => document.getElementById(id);
  const html = document.documentElement;

  /* ---------- calculadora (mesma regra do RN08 em conde_avisa/regras.py) ---------- */
  const toMin = (v) => { const [h, m] = v.split(':').map(Number); return h * 60 + m; };
  const hhmm = (min) => {
    const d = Math.floor(min / 1440), r = ((min % 1440) + 1440) % 1440;
    const t = String(Math.floor(r / 60)).padStart(2, '0') + 'h' + String(r % 60).padStart(2, '0');
    return d < 0 ? 'véspera ' + t : d > 0 ? 'dia seguinte ' + t : t;
  };
  const dur = (m) => { m = Math.abs(m); const h = Math.floor(m / 60), r = m % 60; return h ? `${h} h${r ? ' ' + r + ' min' : ''}` : `${r} min`; };

  function calc() {
    const tipo = $('c-tipo').value;
    const inicio = toMin($('c-inicio').value || '08:00');
    const fonte = Number($('c-dia').value) * 1440 + toMin($('c-fonte').value || '05:50');
    let pico, prazo;
    if (tipo === 'obra') { pico = null; prazo = -1440 + 20 * 60; }
    else {
      pico = inicio < 540 ? 420 : inicio < 1140 ? 1020 : 1440 + 420;
      prazo = pico - 60;
    }
    const slots = [];
    for (let d = -1; d <= 1; d++) slots.push(d * 1440 + 390, d * 1440 + 990);
    const bol = slots.find((s) => s >= fonte);
    const okF = fonte <= prazo, okC = bol <= prazo;

    const vf = $('v-fonte'), vc = $('v-canal');
    vf.className = 'verdict ' + (okF ? 'ok' : 'late');
    vf.querySelector('.v').textContent = okF ? 'Órgão a tempo' : 'Órgão tarde';
    vf.querySelector('.d').textContent = `Avisou ${hhmm(fonte)}, ${okF ? dur(prazo - fonte) + ' antes' : dur(fonte - prazo) + ' depois'} do prazo.`;
    vc.className = 'verdict ' + (okC ? 'ok' : 'late');
    vc.querySelector('.v').textContent = okC ? 'Boletim a tempo' : 'Boletim tarde';
    vc.querySelector('.d').textContent = `Boletim das ${hhmm(bol)}, ${okC ? dur(prazo - bol) + ' antes' : dur(bol - prazo) + ' depois'} do prazo.`;

    const alvo = tipo === 'obra'
      ? `Obra programada que começa às ${hhmm(inicio)}: o prazo é <b>20h00 da véspera</b>.`
      : `O evento das ${hhmm(inicio)} atinge o pico das ${hhmm(pico)}. O prazo é <b>${hhmm(prazo)}</b>, 60 minutos antes.`;
    const fim = okF && !okC
      ? ' O órgão avisou a tempo, mas o próximo boletim só sai depois do prazo.'
      : !okF ? ' O órgão avisou tarde: nenhum canal consegue avisar antes dele.' : ' Órgão e boletim a tempo: dá para mudar o caminho antes de sair.';
    $('c-explain').innerHTML = alvo + fim;

    const pts = [fonte, prazo, bol, pico == null ? inicio : pico];
    const a = Math.min(...pts) - 60, b = Math.max(...pts) + (pico == null ? 60 : 180);
    const pos = (m) => ((m - a) / (b - a)) * 100 + '%';
    const peak = $('tl-peak');
    if (pico == null) { peak.style.left = pos(inicio); peak.style.width = 'calc(' + pos(b) + ' - ' + pos(inicio) + ')'; }
    else { peak.style.left = pos(pico); peak.style.width = 'calc(' + pos(Math.min(pico + 120, b)) + ' - ' + pos(pico) + ')'; }
    let win = $('tl').querySelector('.win');
    if (!win) { win = document.createElement('div'); win.className = 'win'; $('tl').insertBefore(win, peak); }
    win.style.left = '0'; win.style.width = pos(prazo);
    $('tl-src').style.left = pos(fonte);
    $('tl-bol').style.left = pos(bol);
    $('tl-a').textContent = hhmm(a);
    $('tl-b').textContent = hhmm(b);
  }
  ['c-tipo', 'c-inicio', 'c-dia', 'c-fonte'].forEach((id) => $(id).addEventListener('input', calc));
  document.querySelectorAll('.chip[data-p]').forEach((c) => c.addEventListener('click', () => {
    const [t, i, d, f] = c.dataset.p.split('|');
    $('c-tipo').value = t; $('c-inicio').value = i; $('c-dia').value = d; $('c-fonte').value = f;
    calc();
  }));
  calc();

  /* ---------- navegação some ao descer, volta ao subir ---------- */
  const nav = $('nav');
  let lastY = 0;
  window.addEventListener('scroll', () => {
    const y = window.scrollY;
    nav.classList.toggle('is-solid', y > 40);
    nav.classList.toggle('is-hidden', y > lastY && y > 400);
    lastY = y;
  }, { passive: true });

  /* ---------- 3D sob demanda: o Three.js (~600 KB) só baixa quando o corredor ou o celular chegam perto ---------- */
  const scenesUrl = new URL('js/scenes.js', document.baseURI).href;
  let scenesLoaded = false;
  const scenesIo = new IntersectionObserver((entries) => {
    if (scenesLoaded || !entries.some((e) => e.isIntersecting)) return;
    scenesLoaded = true; scenesIo.disconnect();
    import(scenesUrl).catch(() => {});
  }, { rootMargin: '150% 0px' });
  ['corredor', 'phone-box'].forEach((id) => { const el = $(id); if (el) scenesIo.observe(el); });

  /* ---------- sanfona do "como funciona": um painel aberto por vez ---------- */
  const panels = [...document.querySelectorAll('.acc-panel')];
  panels.forEach((p) => p.querySelector('.acc-head').addEventListener('click', () => {
    panels.forEach((x) => {
      const open = x === p;
      x.classList.toggle('is-open', open);
      x.querySelector('.acc-head').setAttribute('aria-expanded', String(open));
    });
    // o celular 3D e as posições da rolagem dependem do tamanho dos painéis
    setTimeout(() => window.dispatchEvent(new Event('resize')), 620);
  }));

  /* ---------- lightbox: as fotos pequenas abrem em tela cheia ---------- */
  const lb = $('lb');
  const shots = [...document.querySelectorAll('[data-lb]')];
  if (lb && shots.length) {
    const img = lb.querySelector('.lb-img'), cap = lb.querySelector('.lb-cap'), count = lb.querySelector('.lb-count');
    let idx = 0, back = null;
    const show = (i) => {
      idx = (i + shots.length) % shots.length;
      const el = shots[idx];
      img.style.animation = 'none'; void img.offsetWidth; img.style.animation = '';
      img.src = el.dataset.lb;
      img.alt = (el.querySelector('img') && el.querySelector('img').alt) || el.getAttribute('aria-label') || '';
      cap.textContent = el.dataset.lbCaption || '';
      count.textContent = `${idx + 1} de ${shots.length}`;
    };
    const open = (i, from) => {
      back = from; show(i);
      if (lb.showModal) lb.showModal(); else lb.setAttribute('open', '');
      if (window.__lenis) window.__lenis.stop();
    };
    const close = () => { if (lb.close) lb.close(); else lb.removeAttribute('open'); };
    lb.addEventListener('close', () => { if (window.__lenis) window.__lenis.start(); if (back) back.focus(); });
    shots.forEach((el, i) => el.addEventListener('click', () => open(i, el)));
    lb.querySelector('.lb-prev').addEventListener('click', () => show(idx - 1));
    lb.querySelector('.lb-next').addEventListener('click', () => show(idx + 1));
    lb.querySelector('.lb-close').addEventListener('click', close);
    lb.addEventListener('click', (e) => { if (e.target === lb) close(); });
    lb.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowLeft') { e.preventDefault(); show(idx - 1); }
      if (e.key === 'ArrowRight') { e.preventDefault(); show(idx + 1); }
    });
    let tx = null;
    lb.addEventListener('touchstart', (e) => { tx = e.touches[0].clientX; }, { passive: true });
    lb.addEventListener('touchend', (e) => {
      if (tx === null) return;
      const dx = e.changedTouches[0].clientX - tx; tx = null;
      if (Math.abs(dx) > 50) show(idx + (dx < 0 ? 1 : -1));
    });
  }

  /* ---------- corredor: progresso da rolagem vira posição da câmera ---------- */
  const cards = [...document.querySelectorAll('.ccard')];
  const dots = [...document.querySelectorAll('.corridor-progress span')];
  const setCard = (p) => {
    const i = Math.min(cards.length - 1, Math.floor(p * cards.length));
    cards.forEach((c, k) => c.classList.toggle('is-on', k === i));
    dots.forEach((d, k) => d.classList.toggle('is-on', k <= i));
  };

  /* ---------- a abertura: o site espera a luz acender ---------- */
  const whenOpen = (fn) => {
    if (!html.classList.contains('abertura-on')) { fn(); return; }
    window.addEventListener('abertura:fim', () => fn(), { once: true });
  };

  if (!hasGsap || reduce) {
    document.querySelectorAll('.rv').forEach((el) => { el.style.opacity = 1; el.style.transform = 'none'; });
    if (!reduce) {
      const corr = $('corredor');
      window.addEventListener('scroll', () => {
        const r = corr.getBoundingClientRect();
        const p = Math.min(1, Math.max(0, -r.top / (r.height - innerHeight)));
        window.__corr = p; setCard(p);
      }, { passive: true });
    }
    return;
  }

  gsap.registerPlugin(ScrollTrigger);

  /* rolagem suave */
  if (window.Lenis) {
    const lenis = new Lenis({ lerp: 0.1 });
    window.__lenis = lenis;
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add((t) => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
    if (html.classList.contains('abertura-on')) { lenis.stop(); whenOpen(() => { lenis.start(); }); }
    document.querySelectorAll('a[href^="#"]').forEach((a) => a.addEventListener('click', (e) => {
      const t = document.querySelector(a.getAttribute('href'));
      if (t) { e.preventDefault(); lenis.scrollTo(t, { offset: -10 }); }
    }));
  }

  /* herói, o movimento-assinatura: a noite desce até a linha d'água e cada linha do título sobe de trás da sua base */
  const hero = document.querySelector('.hero');
  const lines = hero.querySelectorAll('.hl > span');
  const foot = hero.querySelector('.hero-foot');
  const fromIntro = html.classList.contains('abertura-on');
  const seam = parseFloat(getComputedStyle(hero).getPropertyValue('--seam')) || 50;
  gsap.set(foot, { opacity: 0, y: 20 });
  if (fromIntro) hero.style.setProperty('--cut', '100%');
  whenOpen(() => {
    const tl = gsap.timeline({ onComplete: () => hero.style.removeProperty('--cut') });
    if (fromIntro) tl.fromTo(hero, { '--cut': '100%' }, { '--cut': 100 - seam + '%', duration: 1.15, ease: 'expo.inOut' }, 0);
    tl.fromTo(lines, { yPercent: 110 }, { yPercent: 0, duration: 0.95, ease: 'expo.out', stagger: 0.11 }, fromIntro ? 0.4 : 0.15);
    tl.to(foot, { opacity: 1, y: 0, duration: 0.8, ease: 'power3.out' }, '-=0.45');
    ScrollTrigger.refresh();
  });
  // ao rolar, o título sobe devagar e a base escurece um pouco: o herói sai de cena
  gsap.to('.hero-title', { yPercent: -18, ease: 'none', scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom top', scrub: true } });

  /* entradas: título, texto e figura de cada seção, escalonados */
  // (IntersectionObserver: funciona com qualquer jeito de rolar, inclusive pular direto para uma seção)
  const onSeen = (el, fn, margin = '0px 0px -12% 0px') => {
    const io = new IntersectionObserver((en) => { if (en.some((e) => e.isIntersecting)) { io.disconnect(); fn(); } }, { rootMargin: margin });
    io.observe(el);
  };
  document.querySelectorAll('main section:not(.hero), footer, .chapter--asphalt').forEach((sec) => {
    const els = sec.querySelectorAll(':scope .rv');
    if (!els.length) return;
    onSeen(sec, () => gsap.to(els, { opacity: 1, y: 0, duration: 0.8, ease: 'power3.out', stagger: 0.08 }));
  });

  /* a foto do problema abre como uma persiana */
  const shutter = document.querySelector('.shutter');
  if (shutter) {
    gsap.set(shutter, { clipPath: 'inset(100% 0% 0% 0% round 22px)' });
    gsap.set('.shutter img', { scale: 1.12 });
    onSeen(shutter, () => {
      gsap.to(shutter, { clipPath: 'inset(0% 0% 0% 0% round 22px)', duration: 1.1, ease: 'power4.inOut', clearProps: 'clipPath' });
      gsap.to('.shutter img', { scale: 1, duration: 1.4, ease: 'power3.out', clearProps: 'transform' });
    });
  }

  /* corredor 3D */
  ScrollTrigger.create({
    trigger: '#corredor', start: 'top top', end: 'bottom bottom', scrub: true,
    onUpdate: (s) => { window.__corr = s.progress; setCard(s.progress); },
  });

  /* a parede de peças entra em onda; as fotos redondas giram de leve com a rolagem */
  const wall = document.querySelector('.wall');
  if (wall) {
    gsap.set('.wall .tile', { scale: 0.92, opacity: 0 });
    onSeen(wall, () => gsap.to('.wall .tile', { scale: 1, opacity: 1, ease: 'power3.out', duration: 0.8, stagger: 0.05, clearProps: 'transform' }));
  }
  gsap.set('.blocks span:not(.gap)', { scaleY: 0, transformOrigin: '50% 100%' });
  onSeen(document.querySelector('.footer'), () => gsap.to('.blocks span:not(.gap)', { scaleY: 1, ease: 'expo.out', duration: 1.2, stagger: 0.05 }));
})();
