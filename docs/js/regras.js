/* Conde Avisa · as regras de negócio no site.
   Porta fiel de conde_avisa/regras.py, conde_avisa/boletim.py e conde_avisa/dados.py: mesmas listas, mesmas regras
   (RN01 a RN11) e as mesmas mensagens de erro. É o mesmo arquivo para o navegador (window.CondeRegras), usado pelo
   gerador de boletim e pelo painel ao vivo, e para os testes automáticos (node --test tests/), que conferem os
   critérios CA01 a CA14 e comparam o resultado com o do programa em Python. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.CondeRegras = api;
})(typeof self !== 'undefined' ? self : this, function () {
  // ---------- regras.py ----------
  // RN01 - fontes aceitas (nome curto -> nome lido no boletim)
  const FONTES = {
    'Grande Recife': 'Grande Recife Consórcio de Transporte',
    CTTU: 'CTTU, trânsito do Recife',
    CBTU: 'CBTU, metrô do Recife',
    APAC: 'APAC, alertas de chuva',
  };
  // RN02 - tipos de aviso
  const TIPOS = ['obra', 'desvio', 'interdição', 'parada desativada', 'mudança de linha', 'chuva forte'];
  // RN03 - paradas do trecho Derby - Ponte Duarte Coelho (lista inicial, a confirmar em campo)
  const PARADAS = ['Todo o trecho', 'Derby', 'Rua Dom Bosco', 'Rua do Hospício', 'Rua Gervásio Pires', 'Shopping Boa Vista', 'Rua Sete de Setembro', 'Ponte Duarte Coelho'];
  const LIMITE_OQUE = 100;      // RN04
  const PICOS = [7, 17];        // RN08 - início dos picos (7h-9h e 17h-19h)
  const ANTECEDENCIA_MIN = 60;  // RN08
  const HORA_VESPERA = 20;      // RN08 - obra programada: até 20h da véspera
  const HORARIOS = ['06:30', '16:30'];
  const CAMPOS = ['id', 'tipo', 'fonte', 'oque', 'linhas', 'onde', 'inicio', 'fim', 'link', 'hora_fonte', 'autor', 'checador', 'hora_canal'];

  class ErroAviso extends Error {}
  const pad = (n) => String(n).padStart(2, '0');
  const fmt = (d) => `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
  const horaExtenso = (d) => `${pad(d.getHours())}h${pad(d.getMinutes())}`;
  const capitalize = (s) => s.charAt(0).toUpperCase() + s.slice(1).toLowerCase();
  // round() do Python: metade vai para o par (12,5 -> 12; 13,5 -> 14)
  const pyRound = (x) => { const f = Math.floor(x), r = x - f; if (r > 0.5) return f + 1; if (r < 0.5) return f; return f % 2 === 0 ? f : f + 1; };

  function lerData(texto, campo) {
    const m = /^\s*(\d{1,2})\/(\d{1,2})\/(\d{4}) (\d{1,2}):(\d{1,2})\s*$/.exec(typeof texto === 'string' ? texto : '');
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
  // RF01, RF02 · RN01 a RN05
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
  // RF03 · RN06
  function checar(a, checador) {
    checador = String(checador || '').trim();
    if (!checador) throw new ErroAviso('Checador: informe quem conferiu o aviso.');
    if (checador.toLowerCase() === a.autor.toLowerCase()) throw new ErroAviso('Checador: a checagem deve ser feita por outra pessoa, não pelo autor.');
    a.checador = checador;
  }
  const vigente = (a, momento) => lerData(a.fim, 'Até quando') >= momento;
  // RN08 - primeiro pico (7h ou 17h) que o evento atinge
  function picoAtingido(inicio) {
    const y = inicio.getFullYear(), mo = inicio.getMonth(), d = inicio.getDate(), h = inicio.getHours();
    if (h < 9) return new Date(y, mo, d, PICOS[0]);
    if (h < 19) return new Date(y, mo, d, PICOS[1]);
    return new Date(y, mo, d + 1, PICOS[0]);
  }
  // RN08 - horário limite para o aviso ter antecedência útil
  function prazoUtil(a) {
    const inicio = lerData(a.inicio, 'Início do evento');
    if (a.tipo === 'obra') return new Date(inicio.getFullYear(), inicio.getMonth(), inicio.getDate() - 1, HORA_VESPERA, 0);
    const p = picoAtingido(inicio);
    return new Date(p.getFullYear(), p.getMonth(), p.getDate(), p.getHours(), p.getMinutes() - ANTECEDENCIA_MIN);
  }
  // RF07 · RN08 - true/false para a fonte ou o canal; null se ainda não houver horário
  function antecedenciaUtil(a, campo = 'hora_fonte') {
    if (!a[campo]) return null;
    return lerData(a[campo], campo) <= prazoUtil(a);
  }
  // RF07 · RN09 - minutos entre a publicação na fonte e no canal
  function atrasoMinutos(a) {
    if (!a.hora_canal) return null;
    return Math.floor((lerData(a.hora_canal, 'Horário no canal') - lerData(a.hora_fonte, 'Horário na fonte')) / 6e4);
  }

  // ---------- boletim.py ----------
  const RODAPE = 'Projeto acadêmico da CESAR School, não oficial. Confira sempre a fonte.';
  const SEM_MUDANCAS = 'Sem mudanças hoje no trecho Derby - Ponte Duarte Coelho.';
  // RF05 · RN07 · AC02 · AC03 - devolve [texto, avisos incluídos]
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
  // RF06 · RN09 - grava o horário no canal uma vez só; devolve quantos foram marcados agora
  function publicar(incluidos, momento) {
    let n = 0;
    incluidos.forEach((a) => { if (!a.hora_canal) { a.hora_canal = fmt(momento); n++; } });
    return n;
  }
  const percentual = (parte, total) => (total ? pyRound((100 * parte) / total) : 0);
  // RF08 · RN10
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
      const media = pyRound(pubs.reduce((s, a) => s + atrasoMinutos(a), 0) / pubs.length);
      linhas.push(`Publicados no canal: ${pubs.length}`, `Com antecedência útil no canal: ${uc} (${percentual(uc, pubs.length)}%)`, `Atraso médio fonte -> canal: ${media} min`);
    }
    linhas.push('Por tipo de aviso (útil na fonte / total):');
    [...new Set(avisos.map((a) => a.tipo))].sort().forEach((t) => {
      const doTipo = avisos.filter((a) => a.tipo === t);
      linhas.push(`  ${t}: ${doTipo.filter((a) => antecedenciaUtil(a)).length} / ${doTipo.length}`);
    });
    return linhas.join('\n');
  }

  // ---------- dados.py: a planilha avisos.csv (RF09) ----------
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

  // Importar a planilha no site: cada linha passa pelas mesmas regras do registro (RN01-RN06).
  // Linha inválida fica de fora, com a mensagem da regra; as outras entram.
  function importar(linhas) {
    const aceitos = [], recusados = [];
    linhas.forEach((l, i) => {
      try {
        const a = novoAviso(l);
        if (l.checador) checar(a, l.checador);
        if (l.hora_canal) { lerData(l.hora_canal, 'Horário no canal'); a.hora_canal = String(l.hora_canal).trim(); }
        a.id = String(l.id || '').trim() || String(i + 1);
        aceitos.push(a);
      } catch (err) {
        if (!(err instanceof ErroAviso)) throw err;
        recusados.push({ linha: i + 2, erro: err.message }); // +2: o cabeçalho é a linha 1
      }
    });
    return { aceitos, recusados };
  }

  // ---------- painel ao vivo: o que vale agora, dada a hora do Recife ----------
  // Horários do boletim (6h30 e 16h30), picos (RN08: 7h-9h e 17h-19h) e prazo útil (60 min antes do pico).
  function painel(h, m) {
    const now = h * 60 + m;
    const slots = HORARIOS.map((x) => { const [hh, mm] = x.split(':').map(Number); return hh * 60 + mm; });
    const next = slots.find((x) => x > now);
    const prox = next == null ? 'AMANHÃ 06H30' : `HOJE ${pad(Math.floor(next / 60))}H${pad(next % 60)}`;
    const ate = (next == null ? 1440 + slots[0] : next) - now;
    const faltam = ate >= 60 ? `${Math.floor(ate / 60)}H ${pad(ate % 60)}MIN` : `${ate} MIN`;
    const agora = h >= PICOS[0] && h < PICOS[0] + 2 ? 'PICO DA MANHÃ' : h >= PICOS[1] && h < PICOS[1] + 2 ? 'PICO DA TARDE' : 'FORA DO PICO';
    const prazos = PICOS.map((p) => p * 60 - ANTECEDENCIA_MIN);
    const pz = prazos.find((x) => x > now);
    const prazo = pz == null ? 'AMANHÃ 06H00' : `HOJE ${pad(Math.floor(pz / 60))}H00`;
    const nota = next === slots[0] || next == null
      ? 'O boletim das 6h30 sai 30 minutos depois do prazo útil das 6h00: quem pega o ônibus no pico das 7h já saiu de casa. É o achado da seção 11, e o motivo de testar o boletim das 20h da véspera na fase 2.'
      : 'O boletim das 16h30 sai 30 minutos depois do prazo útil das 16h00, o que vale para o pico das 17h. A calculadora da regra dos 60 minutos mostra a conta.';
    return { prox, faltam, agora, prazo, nota };
  }

  return {
    FONTES, TIPOS, PARADAS, LIMITE_OQUE, PICOS, ANTECEDENCIA_MIN, HORA_VESPERA, HORARIOS, CAMPOS, RODAPE, SEM_MUDANCAS,
    ErroAviso, pad, fmt, horaExtenso, capitalize, pyRound,
    lerData, escolher, novoAviso, checar, vigente, picoAtingido, prazoUtil, antecedenciaUtil, atrasoMinutos,
    montarBoletim, publicar, percentual, relatorio, toCSV, parseCSV, importar, painel,
  };
});
