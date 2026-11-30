// Critérios de aceitação no SITE: as regras de docs/js/regras.js (usadas pelo gerador de boletim e pelo painel ao vivo).
// CA01-CA14 repetem os testes do Python (tests/test_conde_avisa.py) sobre o código do site.
// CA15 e CA16 comparam o site com o programa em Python: mesmo boletim, mesmo relatório e a mesma planilha.
// CA17 confere o painel ao vivo. Rodar na pasta do projeto:  node --test tests/
import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const require = createRequire(import.meta.url);
const R = require('../docs/js/regras.js');
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const MANHA = new Date(2026, 10, 25, 6, 30); // 25/11/2026 06:30

const entrada = (muda = {}) => ({
  tipo: 'desvio', fonte: 'CTTU',
  oque: 'Linhas desviadas pela Rua da Aurora por obra na via',
  linhas: '040, 043', onde: 'Rua do Hospício',
  inicio: '25/11/2026 08:00', fim: '28/11/2026 18:00',
  link: 'https://exemplo.gov.br/aviso', hora_fonte: '25/11/2026 05:50',
  autor: 'Arthur', ...muda,
});
const checado = (muda) => { const a = R.novoAviso(entrada(muda)); R.checar(a, 'Rafael'); return a; };
const erro = (fn, trecho) => assert.throws(fn, (e) => e instanceof R.ErroAviso && e.message.includes(trecho));

describe('Registro (RF01, RF02)', () => {
  test('CA01 aviso válido aguarda checagem', () => {
    const a = R.novoAviso(entrada({ fonte: 'cttu' }));
    assert.equal(a.fonte, 'CTTU');
    assert.equal(a.checador, '');
  });
  test('CA02 fonte fora da lista', () => erro(() => R.novoAviso(entrada({ fonte: 'Grupo de bairro' })), 'Fonte'));
  test('CA03 parada fora do trecho', () => erro(() => R.novoAviso(entrada({ onde: 'Boa Viagem' })), 'Onde'));
  test('CA04 fim antes do início', () => erro(() => R.novoAviso(entrada({ fim: '24/11/2026 18:00' })), 'Até quando'));
  test('CA04 data em formato errado', () => erro(() => R.novoAviso(entrada({ inicio: '2026-11-25' })), 'DD/MM/AAAA'));
  test('CA05 texto longo', () => erro(() => R.novoAviso(entrada({ oque: 'x'.repeat(101) })), '100 caracteres'));
  test('CA06 chuva sem linhas vale para todas', () => {
    const a = R.novoAviso(entrada({ tipo: 'chuva forte', fonte: 'APAC', linhas: '', onde: 'Todo o trecho' }));
    assert.equal(a.linhas, 'todas');
  });
  test('CA06 desvio sem linhas recusado', () => erro(() => R.novoAviso(entrada({ linhas: '' })), 'Linhas'));
});

describe('Checagem (RF03)', () => {
  test('CA07 autor não checa o próprio aviso', () => {
    const a = R.novoAviso(entrada());
    erro(() => R.checar(a, 'arthur'), 'outra pessoa');
    assert.equal(a.checador, '');
    R.checar(a, 'Rafael');
    assert.equal(a.checador, 'Rafael');
  });
});

describe('Boletim (RF05)', () => {
  test('CA08 sem avisos publica "Sem mudanças"', () => {
    const [texto, incluidos] = R.montarBoletim([R.novoAviso(entrada())], MANHA);
    assert.ok(texto.includes(R.SEM_MUDANCAS));
    assert.ok(texto.includes(R.RODAPE));
    assert.deepEqual(incluidos, []);
  });
  test('CA09 só entram avisos checados e vigentes', () => {
    const ok = checado();
    const vencido = checado({ inicio: '20/11/2026 08:00', fim: '24/11/2026 18:00' });
    const [texto, incluidos] = R.montarBoletim([ok, R.novoAviso(entrada()), vencido], MANHA);
    assert.deepEqual(incluidos, [ok]);
    assert.deepEqual(R.montarBoletim([checado({ hora_fonte: '25/11/2026 07:00' })], MANHA)[1], []);
    for (const rotulo of ['Aviso 1 de 1: Desvio', 'O quê:', 'Linhas: 040, 043', 'Onde: Rua do Hospício', 'Até quando: 28/11/2026 às 18h00', 'Fonte: CTTU, trânsito do Recife.']) {
      assert.ok(texto.includes(rotulo), rotulo);
    }
  });
});

describe('Antecedência (RF06, RF07)', () => {
  test('CA10 limite de 60 min antes do pico', () => {
    assert.equal(R.antecedenciaUtil(R.novoAviso(entrada({ hora_fonte: '25/11/2026 05:50' }))), true);
    assert.equal(R.antecedenciaUtil(R.novoAviso(entrada({ hora_fonte: '25/11/2026 06:00' }))), true);
    assert.equal(R.antecedenciaUtil(R.novoAviso(entrada({ hora_fonte: '25/11/2026 06:01' }))), false);
  });
  test('CA11 obra até 20h da véspera', () => {
    const obra = { tipo: 'obra', inicio: '26/11/2026 07:00', fim: '30/11/2026 18:00' };
    assert.equal(R.antecedenciaUtil(R.novoAviso(entrada({ hora_fonte: '25/11/2026 20:00', ...obra }))), true);
    assert.equal(R.antecedenciaUtil(R.novoAviso(entrada({ hora_fonte: '25/11/2026 21:00', ...obra }))), false);
  });
  test('CA12 atraso fonte-canal e boletim das 6h30', () => {
    const a = checado();
    R.publicar([a], MANHA);
    assert.equal(a.hora_canal, '25/11/2026 06:30');
    assert.equal(R.atrasoMinutos(a), 40);
    assert.equal(R.antecedenciaUtil(a), true);
    assert.equal(R.antecedenciaUtil(a, 'hora_canal'), false);
  });
});

describe('Relatório (RF08)', () => {
  test('CA13 menos de 10 eventos é inconclusivo', () => {
    assert.ok(R.relatorio(Array.from({ length: 4 }, () => R.novoAviso(entrada()))).includes('Inconclusivo'));
  });
  test('CA14 percentual e leitura', () => {
    const aTempo = Array.from({ length: 7 }, () => R.novoAviso(entrada()));
    const tarde = () => R.novoAviso(entrada({ hora_fonte: '25/11/2026 07:30' }));
    let texto = R.relatorio([...aTempo, tarde(), tarde(), tarde()]);
    assert.ok(texto.includes('7 (70%)'));
    assert.ok(texto.includes('Fonte publica a tempo'));
    texto = R.relatorio([...aTempo.slice(0, 3), ...Array.from({ length: 7 }, tarde)]);
    assert.ok(texto.includes('Cenário 2'));
  });
});

// ---------- site x Python ----------
function python(code, input) {
  for (const exe of ['python', 'python3', 'py']) {
    const r = spawnSync(exe, ['-c', code], { cwd: ROOT, input, encoding: 'utf-8', env: { ...process.env, PYTHONIOENCODING: 'utf-8' } });
    if (!r.error && r.status === 0) return r.stdout;
    if (!r.error) throw new Error(r.stderr);
  }
  return null;
}
// um conjunto variado: checado, não checado, vencido, futuro, obra, chuva, publicados e um caso de 12,5% (arredondamento)
function conjunto() {
  const avisos = [
    checado(),
    R.novoAviso(entrada({ oque: 'Não checado ainda' })),
    checado({ inicio: '20/11/2026 08:00', fim: '24/11/2026 18:00' }),
    checado({ hora_fonte: '25/11/2026 07:00' }),
    checado({ tipo: 'obra', fonte: 'Grande Recife', inicio: '26/11/2026 07:00', fim: '30/11/2026 18:00', hora_fonte: '24/11/2026 19:00', oque: 'Obra, com "aspas", vírgulas e acento' }),
    checado({ tipo: 'chuva forte', fonte: 'APAC', linhas: '', onde: 'Todo o trecho', inicio: '25/11/2026 16:00', fim: '25/11/2026 22:00', hora_fonte: '25/11/2026 06:10' }),
    checado({ tipo: 'interdição', fonte: 'CBTU', inicio: '25/11/2026 19:30', fim: '26/11/2026 10:00', hora_fonte: '25/11/2026 05:00' }),
    checado({ tipo: 'mudança de linha', inicio: '25/11/2026 10:00', fim: '27/11/2026 10:00', hora_fonte: '25/11/2026 05:40' }),
  ];
  avisos.forEach((a, i) => { a.id = String(i + 1); });
  R.publicar(R.montarBoletim(avisos, MANHA)[1], MANHA);
  return avisos;
}

describe('Site igual ao programa em Python', () => {
  const PY_BOLETIM = `
import json, sys
from datetime import datetime
from conde_avisa.boletim import montar_boletim, relatorio
avisos = json.loads(sys.stdin.read())
texto, _ = montar_boletim(avisos, datetime(2026, 11, 25, 6, 30))
print(json.dumps({"boletim": texto, "relatorio": relatorio(avisos)}))
`;
  test('CA15 o gerador do site produz o mesmo boletim e o mesmo relatório que o Python', (t) => {
    const avisos = conjunto();
    const out = python(PY_BOLETIM, JSON.stringify(avisos));
    if (out === null) return t.skip('Python não encontrado');
    const py = JSON.parse(out);
    assert.equal(R.montarBoletim(avisos, MANHA)[0], py.boletim);
    assert.equal(R.relatorio(avisos), py.relatorio);
  });
  test('CA16 a planilha exportada pelo site abre no programa com os mesmos dados', (t) => {
    const avisos = conjunto();
    const csv = R.toCSV(avisos);
    const out = python(`
import csv, io, json, sys
from conde_avisa.regras import CAMPOS
linhas = list(csv.DictReader(io.StringIO(sys.stdin.read(), newline="")))
print(json.dumps([{c: l.get(c, "") or "" for c in CAMPOS} for l in linhas]))
`, csv);
    if (out === null) return t.skip('Python não encontrado');
    assert.deepEqual(JSON.parse(out), avisos.map((a) => Object.fromEntries(R.CAMPOS.map((c) => [c, a[c]]))));
    assert.deepEqual(R.parseCSV(csv), JSON.parse(out));
  });
  test('CA24 importar planilha: linha inválida fica de fora com a mensagem da regra', () => {
    const csv = R.toCSV([
      { ...checado(), id: '1' },
      { ...entrada({ fonte: 'Grupo de bairro' }), id: '2', checador: '', hora_canal: '' },
      { ...entrada({ onde: 'Boa Viagem' }), id: '3', checador: '', hora_canal: '' },
      { ...entrada(), id: '4', checador: 'arthur', hora_canal: '' },
    ]);
    const { aceitos, recusados } = R.importar(R.parseCSV(csv));
    assert.deepEqual(aceitos.map((a) => a.id), ['1']);
    assert.equal(aceitos[0].checador, 'Rafael');
    assert.deepEqual(recusados.map((r) => r.linha), [3, 4, 5]);
    assert.ok(recusados[0].erro.startsWith('Fonte:'));
    assert.ok(recusados[1].erro.startsWith('Onde'));
    assert.ok(recusados[2].erro.includes('outra pessoa'));
  });
  test('o exemplo do repositório (dados/exemplo.csv) é importado inteiro', async () => {
    const { readFile } = await import('node:fs/promises');
    const { aceitos, recusados } = R.importar(R.parseCSV(await readFile(join(ROOT, 'dados', 'exemplo.csv'), 'utf-8')));
    assert.equal(recusados.length, 0);
    assert.ok(aceitos.length >= 3);
  });
  test('arredondamento igual ao round() do Python (12,5% vira 12%)', () => {
    assert.equal(R.percentual(1, 8), 12);
    assert.equal(R.percentual(3, 8), 38);
    assert.equal(R.percentual(7, 10), 70);
  });
});

describe('Painel ao vivo (horários do boletim, picos e RN08)', () => {
  test('CA17 às 14h00 o próximo boletim é o das 16h30 e o prazo útil é 16h00', () => {
    const v = R.painel(14, 0);
    assert.equal(v.prox, 'HOJE 16H30');
    assert.equal(v.faltam, '2H 30MIN');
    assert.equal(v.agora, 'FORA DO PICO');
    assert.equal(v.prazo, 'HOJE 16H00');
  });
  test('CA17 às 7h15 é pico da manhã e o prazo útil já passou para o das 16h00', () => {
    const v = R.painel(7, 15);
    assert.equal(v.agora, 'PICO DA MANHÃ');
    assert.equal(v.prox, 'HOJE 16H30');
    assert.equal(v.prazo, 'HOJE 16H00');
  });
  test('CA17 às 21h o próximo boletim é amanhã às 6h30', () => {
    const v = R.painel(21, 0);
    assert.equal(v.prox, 'AMANHÃ 06H30');
    assert.equal(v.faltam, '9H 30MIN');
    assert.equal(v.prazo, 'AMANHÃ 06H00');
  });
});
