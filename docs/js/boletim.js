/* Conde Avisa · o gerador de boletim no navegador.
   Porta fiel de conde_avisa/regras.py e conde_avisa/boletim.py: mesmas listas, mesmas regras (RN01 a RN10)
   e as mesmas mensagens de erro. A planilha usa as colunas do programa (avisos.csv), então abre nele. */
(function () {
  const form = document.getElementById('gen-form');
  if (!form) return;
  const $ = (id) => document.getElementById(id);

  // ---------- regras.py ----------
  const FONTES = {
    'Grande Recife': 'Grande Recife Consórcio de Transporte',
    CTTU: 'CTTU, trânsito do Recife',
    CBTU: 'CBTU, metrô do Recife',
    APAC: 'APAC, alertas de chuva',
  };
  const TIPOS = ['obra', 'desvio', 'interdição', 'parada desativada', 'mudança de linha', 'chuva forte'];
  const PARADAS = ['Todo o trecho', 'Derby', 'Rua Dom Bosco', 'Rua do Hospício', 'Rua Gervásio Pires', 'Shopping Boa Vista', 'Rua Sete de Setembro', 'Ponte Duarte Coelho'];
  const LIMITE_OQUE = 100;
  const PICOS = [7, 17];
  const ANTECEDENCIA_MIN = 60;
  const HORA_VESPERA = 20;
  const CAMPOS = ['id', 'tipo', 'fonte', 'oque', 'linhas', 'onde', 'inicio', 'fim', 'link', 'hora_fonte', 'autor', 'checador', 'hora_canal'];

  class ErroAviso extends Error {}
  const pad = (n) => String(n).padStart(2, '0');
  const fmt = (d) => `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
  const horaExtenso = (d) => `${pad(d.getHours())}h${pad(d.getMinutes())}`;

  function lerData(texto, campo) {
    const m = /^\s*(\d{1,2})\/(\d{1,2})\/(\d{4}) (\d{1,2}):(\d{1,2})\s*$/.exec(texto || '');
    const d = m && new Date(+m[3], +m[2] - 1, +m[1], +m[4], +m[5]);
    if (!d || d.getDate() !== +m[1] || d.getMonth() !== +m[2] - 1 || +m[4] > 23 || +m[5] > 59) {
      throw new ErroAviso(`${campo}: use o formato DD/MM/AAAA HH:MM (ex.: 25/11/2026 07:30).`);
    }
    return d;
  }
  function escolher(valor, opcoes, campo) {
    const v = String(valor || '').trim().toLowerCase();
    const achou = opcoes.find((o) => o.toLowerCase() === v);
    if (achou) return achou;
    throw new ErroAviso(`${campo}: valor não aceito. Opções: ${opcoes.join(', ')}.`);
  }
  function novoAviso(dados) {
    const a = {};
    CAMPOS.forEach((c) => { a[c] = String(dados[c] ?? '').trim(); });
    a.tipo = escolher(a.tipo, TIPOS, 'Tipo');
    a.fonte = escolher(a.fonte, Object.keys(FONTES), 'Fonte');
    a.onde = escolher(a.onde, PARADAS, 'Onde (parada do trecho)');
    for (const [campo, nome] of [['oque', 'O quê'], ['link', 'Link da fonte'], ['autor', 'Autor']]) {
      if (!a[campo]) throw new ErroAviso(`${nome}: campo obrigatório.`);
    }
    if ([...a.oque].length > LIMITE_OQUE) throw new ErroAviso(`O quê: use no máximo ${LIMITE_OQUE} caracteres.`);
    if (!a.linhas) {
      if (a.tipo !== 'chuva forte') throw new ErroAviso('Linhas: informe as linhas afetadas (ex.: 040, 043).');
      a.linhas = 'todas';
    }
    const inicio = lerData(a.inicio, 'Início do evento');
    const fim = lerData(a.fim, 'Até quando');
    lerData(a.hora_fonte, 'Horário na fonte');
    if (fim < inicio) throw new ErroAviso('Até quando: deve ser igual ou depois do início do evento.');
    a.checador = '';
    a.hora_canal = '';
    return a;
  }
  function checar(a, checador) {
    checador = String(checador || '').trim();
    if (!checador) throw new ErroAviso('Checador: informe quem conferiu o aviso.');
    if (checador.toLowerCase() === a.autor.toLowerCase()) throw new ErroAviso('Checador: a checagem deve ser feita por outra pessoa, não pelo autor.');
    a.checador = checador;
  }
  const vigente = (a, momento) => lerData(a.fim, 'Até quando') >= momento;
  function picoAtingido(inicio) {
    const base = new Date(inicio.getFullYear(), inicio.getMonth(), inicio.getDate());
    if (inicio.getHours() < 9) return new Date(+base + PICOS[0] * 36e5);
    if (inicio.getHours() < 19) return new Date(+base + PICOS[1] * 36e5);
    return new Date(base.getFullYear(), base.getMonth(), base.getDate() + 1, PICOS[0]);
  }
  function prazoUtil(a) {
    const inicio = lerData(a.inicio, 'Início do evento');
    if (a.tipo === 'obra') return new Date(inicio.getFullYear(), inicio.getMonth(), inicio.getDate() - 1, HORA_VESPERA, 0);
    return new Date(+picoAtingido(inicio) - ANTECEDENCIA_MIN * 6e4);
  }
  function antecedenciaUtil(a, campo = 'hora_fonte') {
    if (!a[campo]) return null;
    return lerData(a[campo], campo) <= prazoUtil(a);
  }
  function atrasoMinutos(a) {
    if (!a.hora_canal) return null;
    return Math.floor((lerData(a.hora_canal, 'Horário no canal') - lerData(a.hora_fonte, 'Horário na fonte')) / 6e4);
  }

  // ---------- boletim.py ----------
  const RODAPE = 'Projeto acadêmico da CESAR School, não oficial. Confira sempre a fonte.';
  const SEM_MUDANCAS = 'Sem mudanças hoje no trecho Derby - Ponte Duarte Coelho.';
  const capitalize = (s) => s.charAt(0).toUpperCase() + s.slice(1).toLowerCase();
  function montarBoletim(avisos, momento) {
    const incluidos = avisos.filter((a) => a.checador && vigente(a, momento) && lerData(a.hora_fonte, 'Horário na fonte') <= momento);
    const d = momento;
    const linhas = [`Conde Avisa. Boletim de ${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()} às ${horaExtenso(d)}.`, ''];
    if (!incluidos.length) linhas.push(SEM_MUDANCAS, '');
    incluidos.forEach((a, i) => {
      const fim = lerData(a.fim, 'Até quando');
      linhas.push(
        `Aviso ${i + 1} de ${incluidos.length}: ${capitalize(a.tipo)}`,
        `O quê: ${a.oque}`,
        `Linhas: ${a.linhas}`,
        `Onde: ${a.onde}`,
        `Até quando: ${pad(fim.getDate())}/${pad(fim.getMonth() + 1)}/${fim.getFullYear()} às ${horaExtenso(fim)}`,
        `Fonte: ${FONTES[a.fonte]}. ${a.link}`,
        ''
      );
    });
    linhas.push(RODAPE);
    return [linhas.join('\n'), incluidos];
  }
  function publicar(incluidos, momento) {
    let n = 0;
    incluidos.forEach((a) => { if (!a.hora_canal) { a.hora_canal = fmt(momento); n++; } });
    return n;
  }
  const percentual = (parte, total) => (total ? Math.round((100 * parte) / total) : 0);
  function relatorio(avisos) {
    const total = avisos.length;
    const uteis = avisos.filter((a) => antecedenciaUtil(a)).length;
    const pct = percentual(uteis, total);
    let leitura;
    if (total < 10) leitura = 'Inconclusivo: menos de 10 eventos registrados.';
    else if (pct >= 60) leitura = 'Fonte publica a tempo (60% ou mais).';
    else if (pct < 40) leitura = 'Sinal do Cenário 2: o dado público nasce tarde (menos de 40%).';
    else leitura = 'Entre 40% e 60%: decisão escrita do squad.';
    const linhas = [`Eventos registrados: ${total}`, `Com antecedência útil na fonte: ${uteis} (${pct}%)`, `Leitura: ${leitura}`];
    const pubs = avisos.filter((a) => a.hora_canal);
    if (pubs.length) {
      const uc = pubs.filter((a) => antecedenciaUtil(a, 'hora_canal')).length;
      const media = Math.round(pubs.reduce((s, a) => s + atrasoMinutos(a), 0) / pubs.length);
      linhas.push(`Publicados no canal: ${pubs.length}`, `Com antecedência útil no canal: ${uc} (${percentual(uc, pubs.length)}%)`, `Atraso médio fonte -> canal: ${media} min`);
    }
    linhas.push('Por tipo de aviso (útil na fonte / total):');
    [...new Set(avisos.map((a) => a.tipo))].sort().forEach((t) => {
      const doTipo = avisos.filter((a) => a.tipo === t);
      linhas.push(`  ${t}: ${doTipo.filter((a) => antecedenciaUtil(a)).length} / ${doTipo.length}`);
    });
    return linhas.join('\n');
  }

  // ---------- planilha (dados.py): CSV com as colunas do programa ----------
  const csvCell = (v) => (/[",\r\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v);
  const toCSV = (avisos) => [CAMPOS.join(','), ...avisos.map((a) => CAMPOS.map((c) => csvCell(a[c] || '')).join(','))].join('\r\n') + '\r\n';
  function parseCSV(text) {
    const rows = []; let row = [], cell = '', q = false;
    text = text.replace(/^﻿/, '');
    for (let i = 0; i < text.length; i++) {
      const ch = text[i];
      if (q) {
        if (ch === '"' && text[i + 1] === '"') { cell += '"'; i++; }
        else if (ch === '"') q = false;
        else cell += ch;
      } else if (ch === '"') q = true;
      else if (ch === ',') { row.push(cell); cell = ''; }
      else if (ch === '\n' || ch === '\r') { if (ch === '\r' && text[i + 1] === '\n') i++; row.push(cell); rows.push(row); row = []; cell = ''; }
      else cell += ch;
    }
    if (cell || row.length) { row.push(cell); rows.push(row); }
    const head = rows.shift() || [];
    return rows.filter((r) => r.some((c) => c.trim())).map((r) => {
      const o = {}; CAMPOS.forEach((c) => { const k = head.indexOf(c); o[c] = k >= 0 ? r[k] || '' : ''; }); return o;
    });
  }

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
    const novos = parseCSV(await f.text());
    avisos = novos.map((o, i) => ({ ...o, id: o.id || String(i + 1) }));
    guardar(); render(true);
    status(`${novos.length} aviso${novos.length === 1 ? '' : 's'} importado${novos.length === 1 ? '' : 's'} de ${esc(f.name)}.`);
    e.target.value = '';
  });

  contar();
  render(false);
})();
