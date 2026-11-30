/* Conde Avisa · o gerador de boletim no navegador (RF01 a RF09 no site).
   A tela: formulário, lista de avisos, prévia no celular, copiar, WhatsApp, publicar e planilha.
   As regras (RN01 a RN11) e as mensagens de erro são as do Python, em js/regras.js. */
(function () {
  const form = document.getElementById('gen-form');
  if (!form) return;
  const $ = (id) => document.getElementById(id);

  // As regras vêm de js/regras.js (a mesma porta do Python que os testes automáticos conferem).
  const R = window.CondeRegras;
  if (!R) return;
  const { FONTES, TIPOS, PARADAS, LIMITE_OQUE, ErroAviso, pad, fmt, horaExtenso, capitalize,
    novoAviso, checar, vigente, lerData, prazoUtil, antecedenciaUtil, atrasoMinutos,
    montarBoletim, publicar, relatorio, toCSV, parseCSV } = R;

  // ---------- estado ----------
  const KEY = 'conde-avisa:avisos';
  let avisos = [];
  try { avisos = JSON.parse(localStorage.getItem(KEY) || '[]'); } catch (_) { avisos = []; }
  const guardar = () => { try { localStorage.setItem(KEY, JSON.stringify(avisos)); } catch (_) {} };
  const proximoId = () => String(avisos.reduce((m, a) => Math.max(m, parseInt(a.id, 10) || 0), 0) + 1);

  // ---------- formulário ----------
  const opts = (sel, list, labels) => { sel.innerHTML = list.map((v) => `<option value="${v}">${labels ? labels(v) : capitalize(v)}</option>`).join(''); };
  opts($('g-tipo'), TIPOS);
  opts($('g-fonte'), Object.keys(FONTES), (v) => v);
  opts($('g-onde'), PARADAS, (v) => v);
  $('g-tipo').value = 'desvio'; $('g-fonte').value = 'CTTU'; $('g-onde').value = 'Rua do Hospício';

  // datetime-local "2026-11-25T08:00" <-> "25/11/2026 08:00"
  const fromLocal = (v) => { const m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/.exec(v || ''); return m ? `${m[3]}/${m[2]}/${m[1]} ${m[4]}:${m[5]}` : ''; };
  const toLocalDate = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const toLocal = (d) => `${toLocalDate(d)}T${pad(d.getHours())}:${pad(d.getMinutes())}`;

  const oque = $('g-oque'), count = $('g-count'), erro = $('g-erro');
  const contar = () => { const n = [...oque.value].length; count.textContent = `${n}/${LIMITE_OQUE}`; count.classList.toggle('over', n > LIMITE_OQUE); };
  oque.addEventListener('input', contar);

  function exemplo() {
    const base = momentoBoletim();
    const dia = new Date(base.getFullYear(), base.getMonth(), base.getDate());
    $('g-tipo').value = 'desvio'; $('g-fonte').value = 'CTTU'; $('g-onde').value = 'Rua do Hospício';
    oque.value = 'Linhas desviadas pela Rua da Aurora por obra na via';
    $('g-linhas').value = '040, 043';
    $('g-link').value = 'https://exemplo.gov.br/aviso';
    $('g-inicio').value = toLocal(new Date(+dia + 8 * 36e5));
    $('g-fim').value = toLocal(new Date(+dia + 3 * 864e5 + 18 * 36e5));
    $('g-hora-fonte').value = toLocal(new Date(+dia + 5 * 36e5 + 50 * 6e4));
    $('g-autor').value = 'Arthur'; $('g-checador').value = 'Rafael';
    contar(); erro.textContent = '';
    form.querySelectorAll('[aria-invalid]').forEach((el) => el.removeAttribute('aria-invalid'));
  }
  $('g-exemplo').addEventListener('click', exemplo);

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    form.querySelectorAll('[aria-invalid]').forEach((el) => el.removeAttribute('aria-invalid'));
    const dados = {
      tipo: $('g-tipo').value, fonte: $('g-fonte').value, onde: $('g-onde').value, oque: oque.value, linhas: $('g-linhas').value,
      link: $('g-link').value, inicio: fromLocal($('g-inicio').value), fim: fromLocal($('g-fim').value),
      hora_fonte: fromLocal($('g-hora-fonte').value), autor: $('g-autor').value,
    };
    try {
      const a = novoAviso(dados);
      const ch = $('g-checador').value.trim();
      if (ch) checar(a, ch);
      a.id = proximoId();
      avisos.push(a);
      guardar();
      erro.textContent = '';
      ['g-oque', 'g-linhas', 'g-checador'].forEach((id) => { $(id).value = ''; });
      contar();
      render(true);
      status(`Aviso ${a.id} salvo${a.checador ? `, checado por ${a.checador}` : ', aguardando checagem'}.`);
    } catch (err) {
      if (!(err instanceof ErroAviso)) throw err;
      erro.textContent = err.message;
      const campo = { 'O quê': 'g-oque', Linhas: 'g-linhas', 'Link da fonte': 'g-link', Autor: 'g-autor', 'Início do evento': 'g-inicio', 'Até quando': 'g-fim', 'Horário na fonte': 'g-hora-fonte', Checador: 'g-checador' }[err.message.split(':')[0]];
      if (campo) { $(campo).setAttribute('aria-invalid', 'true'); $(campo).focus(); }
    }
  });

  // ---------- boletim: data e horário ----------
  const data = $('g-data');
  let hora = '06:30';
  const hoje = new Date();
  data.value = toLocalDate(new Date(hoje.getFullYear(), hoje.getMonth(), hoje.getDate() + (hoje.getHours() >= 17 ? 1 : 0)));
  const seg = document.querySelector('.gen .seg');
  seg.querySelectorAll('button').forEach((b, i) => b.addEventListener('click', () => {
    hora = b.dataset.h;
    seg.dataset.i = String(i);
    seg.querySelectorAll('button').forEach((x) => x.setAttribute('aria-checked', String(x === b)));
    render(true);
  }));
  data.addEventListener('input', () => render(true));
  function momentoBoletim() {
    const [y, m, d] = (data.value || toLocalDate(new Date())).split('-').map(Number);
    const [hh, mm] = hora.split(':').map(Number);
    return new Date(y, m - 1, d, hh, mm);
  }

  // ---------- desenho ----------
  const lista = $('g-lista'), texto = $('g-texto'), rel = $('g-relatorio'), statusEl = $('g-status');
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const status = (html) => { statusEl.innerHTML = html; };
  let ultimoTexto = '';

  function motivo(a, momento) {
    if (!a.checador) return ['bad', 'aguardando checagem'];
    try {
      if (!vigente(a, momento)) return ['bad', 'vencido'];
      if (lerData(a.hora_fonte, 'h') > momento) return ['bad', 'a fonte ainda não publicou'];
    } catch (_) { return ['bad', 'data inválida']; }
    return ['go', 'entra no boletim'];
  }
  function render(anima) {
    const momento = momentoBoletim();
    const [txt] = montarBoletim(avisos, momento);
    texto.textContent = txt;
    const h = `${pad(momento.getHours())}:${pad(momento.getMinutes())}`;
    $('g-hora-tela').textContent = h; $('g-bolha-hora').textContent = h;
    if (anima && txt !== ultimoTexto) { const b = texto.parentElement; b.classList.remove('is-new'); void b.offsetWidth; b.classList.add('is-new'); }
    ultimoTexto = txt;
    $('g-whats').href = 'https://wa.me/?text=' + encodeURIComponent(txt);
    rel.textContent = avisos.length ? relatorio(avisos) : 'Registre avisos para ver o relatório.';

    lista.innerHTML = avisos.map((a) => {
      const [cls, why] = motivo(a, momento);
      let fonte = '', canal = '';
      try {
        const uf = antecedenciaUtil(a);
        fonte = `<span class="tag ${uf ? 'ok' : 'bad'}">fonte ${uf ? 'a tempo' : 'tarde'} · prazo ${horaExtenso(prazoUtil(a))}</span>`;
        if (a.hora_canal) {
          const uc = antecedenciaUtil(a, 'hora_canal');
          canal = `<span class="tag ${uc ? 'ok' : 'bad'}">canal ${uc ? 'a tempo' : 'tarde'} · atraso ${atrasoMinutos(a)} min</span>`;
        }
      } catch (_) {}
      return `<li class="av" data-id="${esc(a.id)}">
        <div class="av-top"><b>${esc(a.id)}. ${esc(capitalize(a.tipo))} · ${esc(a.onde)}</b><small>${esc(a.fonte)} · fonte ${esc(a.hora_fonte)}</small></div>
        <p>${esc(a.oque)} <span style="color:var(--muted)">Linhas: ${esc(a.linhas)}</span></p>
        <div class="av-tags"><span class="tag ${cls}">${why}</span>${a.checador ? `<span class="tag">checado por ${esc(a.checador)}</span>` : ''}${fonte}${canal}</div>
        <div class="av-acts">${a.checador ? '' : `<input aria-label="Quem confere o aviso ${esc(a.id)}" placeholder="Quem confere?" data-act="nome"><button class="chip" type="button" data-act="checar">Checar</button>`}<button class="chip" type="button" data-act="remover">Remover</button></div>
      </li>`;
    }).join('');
  }
  lista.addEventListener('click', (e) => {
    const b = e.target.closest('button[data-act]');
    if (!b) return;
    const li = b.closest('.av');
    const a = avisos.find((x) => x.id === li.dataset.id);
    if (!a) return;
    if (b.dataset.act === 'remover') { avisos = avisos.filter((x) => x !== a); guardar(); render(true); status(`Aviso ${esc(a.id)} removido.`); return; }
    try { checar(a, li.querySelector('[data-act="nome"]').value); guardar(); render(true); status(`Aviso ${esc(a.id)} checado por <b>${esc(a.checador)}</b>.`); }
    catch (err) { if (!(err instanceof ErroAviso)) throw err; status(esc(err.message)); }
  });
  lista.addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target.matches('[data-act="nome"]')) { e.preventDefault(); e.target.nextElementSibling.click(); } });

  // ---------- copiar, WhatsApp, publicar, planilha ----------
  const copiar = $('g-copiar');
  copiar.addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(texto.textContent); }
    catch (_) { const r = document.createRange(); r.selectNodeContents(texto); const s = getSelection(); s.removeAllRanges(); s.addRange(r); document.execCommand('copy'); s.removeAllRanges(); }
    copiar.classList.add('is-done');
    setTimeout(() => copiar.classList.remove('is-done'), 1600);
  });
  window.CA && window.CA.hold && window.CA.hold($('g-publicar'), () => {
    const momento = momentoBoletim();
    const [, incluidos] = montarBoletim(avisos, momento);
    const n = publicar(incluidos, momento);
    guardar(); render(false);
    if (!incluidos.length) status('Boletim "Sem mudanças hoje" publicado. Nenhum aviso para marcar.');
    else status(n ? `Horário no canal marcado em <b>${n}</b> aviso${n > 1 ? 's' : ''} (RF06). Veja o atraso na lista.` : 'Esses avisos já tinham horário no canal: ele é gravado uma vez só.');
  });
  $('g-export').addEventListener('click', () => {
    const blob = new Blob([toCSV(avisos)], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = Object.assign(document.createElement('a'), { href: url, download: 'avisos.csv' });
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    status(`avisos.csv com ${avisos.length} aviso${avisos.length === 1 ? '' : 's'}. Abre no Excel e no programa (python main.py).`);
  });
  $('g-import').addEventListener('change', async (e) => {
    const f = e.target.files && e.target.files[0];
    if (!f) return;
    const { aceitos, recusados } = R.importar(parseCSV(await f.text()));
    avisos = aceitos;
    guardar(); render(true);
    const n = aceitos.length;
    let msg = `${n} aviso${n === 1 ? '' : 's'} importado${n === 1 ? '' : 's'} de ${esc(f.name)}.`;
    if (recusados.length) msg += ` ${recusados.length} linha${recusados.length === 1 ? '' : 's'} recusada${recusados.length === 1 ? '' : 's'}: linha ${recusados[0].linha}, ${esc(recusados[0].erro)}`;
    status(msg);
    e.target.value = '';
  });

  contar();
  render(false);
})();
