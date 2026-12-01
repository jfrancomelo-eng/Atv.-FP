# Conde Avisa — Documento de requisitos e rastreabilidade

> 🌐 **Site:** [jfrancomelo-eng.github.io/Atv.-FP](https://jfrancomelo-eng.github.io/Atv.-FP/) · 📘 **Visão geral do projeto:** [README](README.md) · 📄 **Entrega 1 da AV2:** [docs/AV2_Entrega_1_Conde_Avisa.docx](docs/AV2_Entrega_1_Conde_Avisa.docx)

**Disciplina:** AdmTech · **Docente:** José Adeilmo Nunes Barbosa Junior · **Lente 7**, Última Milha do Trabalho e do Estudo · **Squad:** Juan, Luiz Barreto, Arthur, Rafael e Berto · **Versão:** v0.2, com o site v4 (versão de produto), 01/12/2026.

Este documento reúne os **requisitos funcionais**, os **requisitos não funcionais**, as **regras de negócio**, os **critérios de acessibilidade** e os **critérios de aceitação** do Conde Avisa. Para cada um, a **matriz de rastreabilidade** mostra onde ele está implementado no programa do plantonista (Python), **onde e como ele aparece no site** e como conferir.

## Sumário

1. [Como ler este documento](#1-como-ler-este-documento)
2. [Requisitos funcionais](#2-requisitos-funcionais)
3. [Requisitos não funcionais](#3-requisitos-não-funcionais)
4. [Regras de negócio](#4-regras-de-negócio)
5. [Critérios de acessibilidade](#5-critérios-de-acessibilidade)
6. [Critérios de aceitação](#6-critérios-de-aceitação)
7. [Mapa do site: seção por seção](#7-mapa-do-site-seção-por-seção)
8. [Como conferir tudo](#8-como-conferir-tudo)
9. [Pendências](#9-pendências)

---

## 1. Como ler este documento

O Conde Avisa tem duas partes:

| Parte | Para quem | Onde está |
|---|---|---|
| **Programa do plantonista** (v0.1) | O plantonista da curadoria, que registra, checa e publica os avisos. | [`main.py`](main.py) e a pasta [`conde_avisa/`](conde_avisa/) |
| **Site** | Quem pega ônibus na Conde da Boa Vista (painel ao vivo, "Vai dar tempo?" e perguntas frequentes) e o próprio plantonista, que monta o boletim no navegador na área **Para plantonistas**. | [`docs/`](docs/), publicado no GitHub Pages |

**Numeração.** Os IDs do programa (RF01–RF09, RNF01–RNF07, RN01–RN11, AC01–AC06, CA01–CA14) são os mesmos do README e da entrega 1. Os requisitos que existem só por causa do site continuam a numeração: **RF10–RF18**, **RNF08–RNF14** e **CA15–CA24**.

**Site v4: versão de produto.** Na v0.2 o site passou a falar com quem usa o serviço, não com quem avalia o projeto. Saíram do site as tabelas de requisitos, de critérios de aceitação e de tarefas da equipe (o antigo RF18); elas ficam só neste documento e no README. No lugar entraram as **Perguntas frequentes** (o novo RF18). A calculadora virou **"Vai dar tempo?"**, com exemplos em linguagem de passageiro, e o gerador virou a área **Para plantonistas**. As regras e os testes não mudaram.

**A mesma regra nos dois lugares.** O site não reescreve as regras do seu jeito. O arquivo [`docs/js/regras.js`](docs/js/regras.js) é uma porta fiel de [`regras.py`](conde_avisa/regras.py), [`boletim.py`](conde_avisa/boletim.py) e [`dados.py`](conde_avisa/dados.py): as mesmas listas, os mesmos cálculos e as mesmas mensagens de erro. Dois testes automáticos (CA15 e CA16) comparam o site com o Python e falham se os dois divergirem em um caractere.

**Testes automáticos.**

| Suíte | O que confere | Comando | Resultado em 01/12/2026 |
|---|---|---|---|
| [`tests/test_conde_avisa.py`](tests/test_conde_avisa.py) | CA01–CA14 no programa Python | `python -m unittest -v` | 16 testes, todos passam |
| [`tests/test_site_regras.mjs`](tests/test_site_regras.mjs) | CA01–CA14 no código do site, CA15–CA16 (site igual ao Python), CA17 (painel ao vivo) e CA24 (importar planilha) | `node --test tests/test_site_regras.mjs` | 24 testes, todos passam |

---

## 2. Requisitos funcionais

Requisitos funcionais dizem **o que a solução deve fazer**.

### 2.1 Requisitos do programa e onde aparecem no site

| ID | O que a solução deve fazer | No programa (Python) | No site | Como conferir |
|---|---|---|---|---|
| RF01 | Registrar um aviso com tipo, fonte, o quê, linhas, onde, início, até quando, link e horário na fonte. | Menu 1, `registrar()` em [`main.py`](main.py) → `novo_aviso()` em [`regras.py`](conde_avisa/regras.py) | **Para plantonistas** ([#gerador](https://jfrancomelo-eng.github.io/Atv.-FP/#gerador)): formulário com os mesmos campos e o botão "Registrar aviso". Validação em `novoAviso()` de [`regras.js`](docs/js/regras.js); tela em [`boletim.js`](docs/js/boletim.js). Também explicado em **Como funciona → Registrar**. | CA01, CA04–CA06 (Python e site) |
| RF02 | Recusar fonte, tipo ou parada fora das listas, mostrando as opções aceitas. | `escolher()` em [`regras.py`](conde_avisa/regras.py); o menu repete a pergunta (`perguntar_opcao()`) | **Para plantonistas:** tipo, fonte e onde são listas fechadas. Ao importar uma planilha, cada linha passa por `importar()` de [`regras.js`](docs/js/regras.js): fonte, tipo ou parada fora da lista recusam só aquela linha, com a mesma mensagem do Python. | CA02, CA03, CA24 |
| RF03 | Fazer a dupla checagem por um integrante diferente do autor. | Menu 2, `fazer_checagem()` → `checar()` | **Para plantonistas:** campo "Conferido por outra pessoa" no formulário e botão "Checar" em cada aviso pendente da lista. Mesma regra em `checar()` de [`regras.js`](docs/js/regras.js). Explicado em **Como funciona → Checar**. | CA07 |
| RF04 | Listar os avisos com situação, horário na fonte, horário no canal e antecedência útil. | Menu 3, `listar()` | **Para plantonistas:** lista de avisos com etiquetas "aguardando checagem", "checado por…", "entra no boletim" ou o motivo de ficar fora, "fonte a tempo/tarde · prazo" e "canal a tempo/tarde · atraso". | CA19 (manual) |
| RF05 | Gerar o boletim das 6h30 ou das 16h30 no formato fixo, ou "Sem mudanças hoje". | Menu 4, `gerar_boletim()` → `montar_boletim()` em [`boletim.py`](conde_avisa/boletim.py) | **Para plantonistas:** escolha da data e do horário (6h30 ou 16h30) e prévia do boletim num celular, atualizada a cada mudança. Texto de `montarBoletim()` em [`regras.js`](docs/js/regras.js). O celular 3D de **Como funciona → Publicar** mostra o boletim do CA09. | CA08, CA09, CA15 |
| RF06 | Marcar os avisos do boletim como publicados e gravar o horário no canal. | Menu 4, pergunta "Marcar como publicado?" → `publicar()` | **Para plantonistas:** botão "Segure para publicar" (segurar 1,6 s evita clique acidental), que chama `publicar()`; o horário é gravado uma vez só. | CA12, CA19 |
| RF07 | Calcular a antecedência útil na fonte e no canal e o atraso fonte → canal. | `antecedencia_util()`, `prazo_util()`, `atraso_minutos()` | **Vai dar tempo?** ([#regra](https://jfrancomelo-eng.github.io/Atv.-FP/#regra)): veredito do órgão ("Órgão a tempo" ou "Órgão tarde") e do boletim ("Boletim a tempo" ou "Boletim tarde") e linha do tempo, em `calc()` de [`site.js`](docs/js/site.js). **Para plantonistas:** etiquetas de antecedência e atraso de cada aviso. | CA10–CA12, CA18 |
| RF08 | Gerar o relatório de antecedência com total, % útil, atraso médio, contagem por tipo e leitura. | Menu 5 → `relatorio()` em [`boletim.py`](conde_avisa/boletim.py) | **Para plantonistas:** "Relatório de antecedência" (quanto chegou a tempo), que abre abaixo do celular. Texto de `relatorio()` em [`regras.js`](docs/js/regras.js). | CA13, CA14, CA15 |
| RF09 | Guardar os avisos numa planilha CSV e carregá-los ao abrir. | `carregar()` e `salvar()` em [`dados.py`](conde_avisa/dados.py) | **Para plantonistas:** "Baixar avisos.csv" e "Importar avisos.csv", com as mesmas colunas do programa (`toCSV()` e `parseCSV()` em [`regras.js`](docs/js/regras.js)). Os avisos também ficam guardados no próprio navegador entre uma visita e outra. | CA16 |

### 2.2 Requisitos do site

| ID | O que o site deve fazer | Como foi implementado | Como conferir |
|---|---|---|---|
| RF10 | Apresentar o problema, a solução e a regra principal a quem não conhece o projeto, na ordem: promessa, solução, problema, trecho. | **Abertura** (interruptor de vidro: a lua é o boletim da véspera, o sol o da manhã), **Herói** "Avisa antes de você sair", **Portal** (a parada de vidro com o boletim das 6h30), **Filme** (6h30, pico das 17h e chuva forte), **O problema** (quatro órgãos, quatro canais) e **O corredor peça por peça**. Arquivos: [`index.html`](docs/index.html), [`abertura.js`](docs/js/abertura.js), [`portal.js`](docs/js/portal.js), [`filme.js`](docs/js/filme.js). | Abrir o site e rolar até "O problema". |
| RF11 | Deixar quem usa conferir se um aviso chega a tempo de mudar o caminho, com qualquer evento e horário de publicação. | **Vai dar tempo?** em [#regra](https://jfrancomelo-eng.github.io/Atv.-FP/#regra): tipo, início do evento, dia e hora em que o órgão avisou, com quatro exemplos prontos: "Aviso às 5h50" e "Aviso às 6h01" (CA10), "Obra avisada na véspera" (CA11) e "Chuva às 16h". `calc()` em [`site.js`](docs/js/site.js). | CA18 |
| RF12 | Mostrar ao vivo, pela hora do Recife, o próximo boletim, quanto falta, se é horário de pico e o prazo útil do próximo pico. | **Painel ao vivo** em [#painel](https://jfrancomelo-eng.github.io/Atv.-FP/#painel), que aparece quando o portal se enche de luz: letreiro de estação (split-flap) atualizado a cada segundo. Valores de `painel()` em [`regras.js`](docs/js/regras.js); tela em [`portal.js`](docs/js/portal.js). | CA17 |
| RF13 | Permitir usar o programa do plantonista no navegador: registrar, checar, gerar, publicar e ver o relatório. | Área **Para plantonistas** ("Monte o boletim de amanhã.") em [#gerador](https://jfrancomelo-eng.github.io/Atv.-FP/#gerador). Regras em [`regras.js`](docs/js/regras.js) (as do Python); tela em [`boletim.js`](docs/js/boletim.js). | CA01–CA16, CA19, CA24 |
| RF14 | Trocar a planilha com o programa: o que o site exporta abre no `python main.py`, e o que o programa grava abre no site, com as linhas conferidas pelas regras. | Botões "Baixar avisos.csv" e "Importar avisos.csv" da área Para plantonistas (colunas `CAMPOS` de [`regras.py`](conde_avisa/regras.py)); `importar()` valida cada linha. | CA16, CA24 |
| RF15 | Levar o boletim ao canal sem redigitar: copiar o texto e abrir o WhatsApp com ele. | Botão de copiar (modelo do Uiverse, redesenhado) e link "Abrir no WhatsApp" (`wa.me` com o texto do boletim), em [`boletim.js`](docs/js/boletim.js). | CA20 |
| RF16 | Mostrar o trecho do Derby à Ponte Duarte Coelho parada a parada, com os dados dos artefatos. | **Corredor 3D** (Three.js) em [`scenes.js`](docs/js/scenes.js): as sete paradas da RN03, ônibus na faixa exclusiva e quatro cartões com dados do Artefato I, que trocam com a rolagem. | Rolar pela seção "O trecho, parada a parada". |
| RF17 | Permitir ampliar as fotos do projeto, com legenda e crédito. | **Lightbox**: as miniaturas do texto, a parede de peças, a sanfona e as fotos redondas abrem em tela cheia; setas, arraste e Esc. Em [`site.js`](docs/js/site.js) e no `<dialog id="lb">` de [`index.html`](docs/index.html). | CA21 |
| RF18 | Explicar o serviço a quem usa: o que é, quando chegam os avisos, de onde vêm, se é oficial, por que uma hora antes do pico, se precisa de cadastro, que dados guarda e se funciona com leitor de tela. | **Perguntas frequentes** em [#perguntas](https://jfrancomelo-eng.github.io/Atv.-FP/#perguntas): oito perguntas em sanfona (`<details>`), que abrem pelo teclado, ao lado da foto da parada. **Mudou na v0.2:** antes o RF18 mostrava no site as regras, os critérios de aceitação e as tarefas da equipe; essas tabelas ficam agora só neste documento e no README. | Abrir [#perguntas](https://jfrancomelo-eng.github.io/Atv.-FP/#perguntas) e abrir cada pergunta. |

---

## 3. Requisitos não funcionais

Condições de qualidade e de uso, cada uma com uma forma de conferir.

### 3.1 Requisitos do programa e onde aparecem no site

| ID | Condição | No programa | No site | Como conferir |
|---|---|---|---|---|
| RNF01 | Menus, mensagens e boletim em português. | Todos os textos de [`main.py`](main.py) e [`conde_avisa/`](conde_avisa/). | Site inteiro em português (`lang="pt-BR"`), incluindo as mensagens de erro da área Para plantonistas, que são as mesmas do Python. | Percorrer o menu e o site. |
| RNF02 | Python 3.10+, sem biblioteca externa, sem internet e sem serviço pago. | Só a biblioteca padrão. | O site também não usa serviço pago nem servidor próprio: é estático no GitHub Pages (ver RNF08). | `python main.py` numa máquina só com Python. |
| RNF03 | O registro abre em planilha comum. | `avisos.csv` com uma coluna por campo. | "Baixar avisos.csv" gera o mesmo arquivo, que abre no Excel, no Google Planilhas e no programa. | CA16 |
| RNF04 | Datas e horas sempre em DD/MM/AAAA HH:MM. | `FORMATO` e `ler_data()`. | A área Para plantonistas converte o campo de data do navegador para DD/MM/AAAA HH:MM antes de validar e gravar; o boletim e o CSV usam esse formato. | CA04, CA16 |
| RNF05 | Entrada inválida não altera a planilha, e a mensagem diz o campo e o formato. | `ErroAviso` em `main()`: "Nada foi alterado." | **Para plantonistas:** a mensagem aparece acima dos botões, o campo com erro fica marcado e recebe o foco, e nada entra na lista. | CA02–CA07 |
| RNF06 | O boletim é texto puro, pronto para colar no WhatsApp. | `montar_boletim()` devolve só texto. | Prévia do boletim em texto puro, botão de copiar e link para o WhatsApp. | CA15, CA20 |
| RNF07 | Os critérios de aceitação são conferidos de forma automática. | `python -m unittest -v` (16 testes). | `node --test tests/test_site_regras.mjs` (24 testes), incluindo a comparação com o Python. | Seção 8 |

### 3.2 Requisitos do site

| ID | Condição | Como foi implementado | Como conferir |
|---|---|---|---|
| RNF08 | O site é publicado sem etapa de build e sem servidor: HTML, CSS e JavaScript puros. | Pasta [`docs/`](docs/) publicada pelo GitHub Pages a partir do ramo `main`. Bibliotecas por CDN: GSAP 3.12 + ScrollTrigger, Lenis e Three.js 0.160. | Abrir [o site](https://jfrancomelo-eng.github.io/Atv.-FP/). |
| RNF09 | Funciona no celular: sem rolagem lateral e com todos os títulos em até duas linhas. | Layout próprio abaixo de 860 px (herói, portal, painel, sanfona, parede de peças, perguntas e área dos plantonistas mudam de composição). | CA23 |
| RNF10 | Carrega leve: a primeira tela não espera o que está mais abaixo. | Fotos em WebP com tamanhos por tela (`srcset`), de cerca de 4 MB em JPG para algumas centenas de KB; Three.js (~600 KB) e os 118 quadros do filme só baixam quando a seção se aproxima; animações param fora da tela. | Ferramentas do navegador → Rede, ao abrir só a primeira tela. |
| RNF11 | É acessível: teclado, foco visível, textos alternativos, rótulos, leitura por leitor de tela e respeito a "reduzir movimento". | `:focus-visible` amarelo em todos os controles; `alt` nas fotos; `<label>` em todos os campos; `aria-live` nas mensagens da área dos plantonistas e no painel; perguntas frequentes em `<details>`; botão "Pular abertura" e tecla Esc; lightbox em `<dialog>`; com "reduzir movimento", nada se move sozinho. | CA21, CA22 |
| RNF12 | Nenhum dado pessoal sai do aparelho de quem usa o site. | Os avisos da área Para plantonistas ficam só no `localStorage` do navegador. Não há servidor, cadastro nem formulário enviado. Atende a RN11 e à LGPD. | Ferramentas do navegador → Rede: nenhum envio ao registrar um aviso. |
| RNF13 | A regra é a mesma no site e no programa. | [`regras.js`](docs/js/regras.js) é uma porta fiel das regras do Python, inclusive o arredondamento do `round()` do Python (12,5% vira 12%). | CA15, CA16 |
| RNF14 | Toda imagem de terceiros tem autor e licença citados. | Rodapé com créditos (Wikimedia Commons e Flickr, licenças CC) e a legenda de cada foto no lightbox. O filme foi gerado por IA para o projeto e está identificado assim. | Ler o rodapé do site. |

---

## 4. Regras de negócio

Regras de negócio dizem **as condições que determinam o comportamento da solução**. A origem de cada regra está no [README, seção 5](README.md#5-regras-de-negócio-e-dados).

| ID | Regra | No programa | No site | Como conferir |
|---|---|---|---|---|
| RN01 | Só as fontes Grande Recife, CTTU, CBTU e APAC. | `FONTES` e `escolher()` | `FONTES` em [`regras.js`](docs/js/regras.js); lista fechada na área dos plantonistas; peça "4 órgãos, quatro canais"; pergunta "De onde vêm as informações?"; rodapé "Fontes dos avisos". | CA01, CA02 |
| RN02 | Seis tipos de aviso. | `TIPOS` | `TIPOS` em [`regras.js`](docs/js/regras.js); lista fechada na área dos plantonistas; o "Vai dar tempo?" usa os mesmos tipos; "chuva forte" é o terceiro ato do filme. | CA06 |
| RN03 | Só as paradas do trecho ou "Todo o trecho". | `PARADAS` | `PARADAS` em [`regras.js`](docs/js/regras.js); lista fechada na área dos plantonistas; as sete paradas no corredor 3D (`STOPS` em [`scenes.js`](docs/js/scenes.js)); peça "7 paradas, do Derby à ponte". | CA03 |
| RN04 | "O quê", link e autor obrigatórios; "o quê" com até 100 caracteres; linhas obrigatórias, exceto em chuva forte ("todas"). | `novo_aviso()` | `novoAviso()`; contador "0/100" ao lado do campo, que fica laranja acima do limite; peça "100 caracteres por aviso". | CA05, CA06 |
| RN05 | Datas em DD/MM/AAAA HH:MM; o fim igual ou depois do início. | `ler_data()` | `lerData()`; a área dos plantonistas converte o campo do navegador para esse formato. | CA04 |
| RN06 | A dupla checagem é feita por outra pessoa, nunca pelo autor. | `checar()` | `checar()`; botão "Checar" em cada aviso; passo "Checar" da sanfona. | CA07 |
| RN07 | O boletim só tem avisos checados, vigentes e já publicados pela fonte; sem aviso, "Sem mudanças hoje…"; sempre com o rodapé "não oficial". | `montar_boletim()` | `montarBoletim()`; na lista, cada aviso diz se entra ou por que fica fora ("aguardando checagem", "vencido", "a fonte ainda não publicou"). | CA08, CA09, CA15 |
| RN08 | Antecedência útil: até 60 min antes do pico atingido, com o limite incluído; obra até 20h da véspera. Vale para a fonte e para o canal. | `pico_atingido()`, `prazo_util()`, `antecedencia_util()` | Mesmas funções em [`regras.js`](docs/js/regras.js); **Vai dar tempo?** (RF11); **painel ao vivo** (prazo útil do próximo pico); **herói** "uma hora antes do pico"; peças "60 minutos" e "20h"; pergunta "Por que uma hora antes do pico?". | CA10–CA12, CA17, CA18 |
| RN09 | Atraso fonte → canal em minutos; o horário no canal é gravado uma vez só. | `atraso_minutos()`, `publicar()` | `atrasoMinutos()`, `publicar()`; etiqueta "canal tarde · atraso 40 min" na área dos plantonistas; ao publicar de novo, o aviso diz que o horário já estava gravado. | CA12, CA19 |
| RN10 | Leitura do relatório: menos de 10 eventos é inconclusivo; 60% ou mais, a fonte publica a tempo; menos de 40%, sinal do Cenário 2; entre 40% e 60%, decisão do squad. | `relatorio()` | `relatorio()` no "Relatório de antecedência" da área dos plantonistas. | CA13, CA14, CA15 |
| RN11 | Nenhum dado de passageiro: só o nome de quem escreveu e de quem conferiu. | `CAMPOS` sem dado de passageiro | A área dos plantonistas só pede autor e quem conferiu; nada sai do navegador (RNF12); pergunta "Vocês guardam meus dados?". | Inspeção de `CAMPOS` e RNF12 |

---

## 5. Critérios de acessibilidade

| ID | Critério | No programa | No site | Como conferir |
|---|---|---|---|---|
| AC01 | O boletim é só texto; nada depende de imagem, cor, emoji ou negrito. | `montar_boletim()` | A prévia do boletim na área dos plantonistas é texto puro (`<pre>`); o painel ao vivo também é lido como texto pelos leitores de tela (texto oculto ao lado do letreiro); pergunta "Funciona com leitor de tela?". | Leitor de tela (TalkBack, VoiceOver ou NVDA). |
| AC02 | Um rótulo por linha (O quê, Linhas, Onde, Até quando, Fonte), e cada aviso começa com "Aviso 1 de 2". | `montar_boletim()` | `montarBoletim()`, idêntico ao Python (CA15). | CA09, CA15 |
| AC03 | "16h30", datas DD/MM/AAAA e siglas explicadas ("CTTU, trânsito do Recife"). | `hora_extenso()` e `FONTES` | Mesmo texto na área dos plantonistas; o painel escreve "16H30" e "HOJE"; o rodapé explica as siglas das fontes. | CA09 |
| AC04 | "O quê" com até 100 caracteres, em linguagem simples. | `LIMITE_OQUE` | Contador ao vivo na área dos plantonistas. | CA05 |
| AC05 | Uso só pelo teclado; opção inválida repete a pergunta sem apagar o resto. | `perguntar_opcao()` | Todo o site funciona pelo teclado (Tab, Enter, Espaço, setas e Esc); um erro na área dos plantonistas não apaga o que já foi digitado. | Percorrer a área dos plantonistas só com o teclado. |
| AC06 | Cartaz de campo legível, com o link escrito ao lado do QR code. | Fora do programa (checklist de campo). | Fora do site. | Checklist de campo (Berto). |

---

## 6. Critérios de aceitação

Cada cenário segue Dado / Quando / Então.

### 6.1 CA01–CA14: no programa e no site

Os cenários completos estão no [README, seção 7](README.md#7-critérios-de-aceitação). Cada um tem **dois** testes automáticos: um no programa e outro com o mesmo nome no código do site.

| ID | Resumo | RF e RN | Teste do programa | Teste do site | Onde ver no site |
|---|---|---|---|---|---|
| CA01 | Fonte "cttu" é salva como "CTTU", aguardando checagem. | RF01 · RN01 | `test_ca01_aviso_valido_aguarda_checagem` | `CA01 aviso válido aguarda checagem` | Para plantonistas: "Preencher exemplo" sem quem conferiu |
| CA02 | Fonte "Grupo de bairro" é recusada. | RF02 · RN01 | `test_ca02_fonte_fora_da_lista` | `CA02 fonte fora da lista` | Importar um CSV com essa fonte (CA24) |
| CA03 | Local "Boa Viagem" é recusado. | RF02 · RN03 | `test_ca03_parada_fora_do_trecho` | `CA03 parada fora do trecho` | Importar um CSV com esse local (CA24) |
| CA04 | Fim antes do início, ou data "2026-11-25", é recusado. | RF01 · RN05 | `test_ca04_*` (2 testes) | `CA04 …` (2 testes) | Para plantonistas: fim antes do início |
| CA05 | "O quê" com 101 caracteres é recusado. | RF01 · RN04 | `test_ca05_texto_longo` | `CA05 texto longo` | Para plantonistas: contador passa de 100 |
| CA06 | Chuva sem linhas vira "todas"; desvio sem linhas é recusado. | RF01 · RN04 | `test_ca06_*` (2 testes) | `CA06 …` (2 testes) | Para plantonistas |
| CA07 | "arthur" não checa o próprio aviso; Rafael checa. | RF03 · RN06 | `test_ca07_autor_nao_checa_o_proprio_aviso` | `CA07 autor não checa o próprio aviso` | Para plantonistas: autor Ana, quem conferiu "ana" |
| CA08 | Sem aviso checado: "Sem mudanças hoje" e rodapé. | RF05 · RN07 | `test_ca08_sem_avisos_publica_sem_mudancas` | `CA08 sem avisos publica "Sem mudanças"` | Para plantonistas, com a lista vazia |
| CA09 | Só entram avisos checados, vigentes e já publicados. | RF05 · RN07 · AC02 · AC03 | `test_ca09_so_entram_avisos_checados_e_vigentes` | `CA09 só entram avisos checados e vigentes` | Para plantonistas: etiquetas "entra no boletim" ou o motivo |
| CA10 | Fonte às 05:50, 06:00 e 06:01: útil, útil (limite) e não. | RF07 · RN08 | `test_ca10_limite_60_min_antes_do_pico` | `CA10 limite de 60 min antes do pico` | Vai dar tempo?, exemplos "Aviso às 5h50" e "Aviso às 6h01" |
| CA11 | Obra: fonte na véspera às 20:00 é útil; às 21:00, não. | RF07 · RN08 | `test_ca11_obra_ate_20h_da_vespera` | `CA11 obra até 20h da véspera` | Vai dar tempo?, exemplo "Obra avisada na véspera" |
| CA12 | Boletim das 6h30: atraso de 40 min, útil na fonte e tarde no canal. | RF06 · RF07 · RN08 · RN09 | `test_ca12_atraso_fonte_canal_e_boletim_das_6h30` | `CA12 atraso fonte-canal e boletim das 6h30` | Para plantonistas + "Segure para publicar" (CA19) |
| CA13 | 4 avisos: relatório "Inconclusivo". | RF08 · RN10 | `test_ca13_menos_de_10_eventos_inconclusivo` | `CA13 menos de 10 eventos é inconclusivo` | Para plantonistas → Relatório |
| CA14 | 7 de 10 a tempo: "7 (70%)" e "Fonte publica a tempo"; 3 de 10: "Cenário 2". | RF08 · RN10 | `test_ca14_percentual_e_leitura` | `CA14 percentual e leitura` | Para plantonistas → Relatório |

### 6.2 CA15–CA24: critérios do site

| ID | Dado | Quando | Então | Requisitos | Tipo e resultado |
|---|---|---|---|---|---|
| CA15 | Oito avisos variados: checado, não checado, vencido, publicado depois do boletim, obra, chuva, interdição e mudança de linha, todos publicados no boletim de 25/11/2026 às 6h30. | O site e o programa geram o boletim e o relatório com os mesmos avisos. | Os dois textos são idênticos, caractere por caractere. | RF05 · RF08 · RF13 · RNF13 | Automático (`node --test`). **Passa.** |
| CA16 | Os mesmos oito avisos, um deles com aspas, vírgulas e acento no "o quê". | O site exporta `avisos.csv` e o Python lê o arquivo com `csv.DictReader` e as colunas `CAMPOS`. | O Python lê os mesmos valores, e o site importa de volta os mesmos avisos. | RF09 · RF14 · RNF03 | Automático. **Passa.** |
| CA17 | O painel ao vivo. | É 14h00, 7h15 ou 21h00 no Recife. | Às 14h00: "HOJE 16H30", "2H 30MIN", "FORA DO PICO", prazo "HOJE 16H00". Às 7h15: "PICO DA MANHÃ". Às 21h00: "AMANHÃ 06H30", "9H 30MIN", prazo "AMANHÃ 06H00". | RF12 · RN08 | Automático. **Passa.** |
| CA18 | O "Vai dar tempo?". | O visitante toca o exemplo "Aviso às 6h01". | "Órgão tarde" (1 min depois do prazo das 6h00) e "Boletim tarde" (boletim das 6h30). | RF07 · RF11 · RN08 | Manual. **Conferido.** |
| CA19 | A área Para plantonistas com "Preencher exemplo" (autor Ana, quem conferiu Bruno, fonte às 05:50, evento às 08:00), com o boletim das 6h30 da mesma data. | O plantonista registra o aviso e segura "Segure para publicar" por 1,6 s. | O botão mostra "Publicado no canal", e o aviso ganha "fonte a tempo · prazo 06h00" e "canal tarde · atraso 40 min" (o CA12 no site). | RF04 · RF06 · RN09 | Manual (a conta é coberta pelo CA12 automático). **Conferido.** |
| CA20 | Um boletim na prévia da área dos plantonistas. | O plantonista toca o botão de copiar e depois "Abrir no WhatsApp". | O botão mostra "Copiado!" e o texto vai para a área de transferência; o WhatsApp abre com o boletim no campo de mensagem. | RF15 · RNF06 | Manual. **A conferir em celular.** |
| CA21 | Uma foto pequena do site. | O visitante toca a foto. | A foto abre grande, com legenda, crédito e "1 de 11"; as setas (ou o arraste) trocam de foto, e Esc ou "×" fecham e devolvem o foco à miniatura. | RF17 · RNF11 · RNF14 | Manual. **Conferido.** |
| CA22 | O sistema com "reduzir movimento" ligado. | O visitante abre o site. | A abertura não se mexe sozinha; o filme mostra uma foto parada com as três frases; nada fica escondido. | RNF11 | Manual. **A conferir.** |
| CA23 | O site numa tela de 390 px de largura. | O visitante rola a página inteira. | Não há rolagem lateral, e nenhum título passa de duas linhas. | RNF09 | Inspeção automática a 390, 768 e 1440 px (skill de design). **Passa.** |
| CA24 | Uma planilha com quatro avisos: um válido e checado, um com a fonte "Grupo de bairro", um em "Boa Viagem" e um que "arthur" checou sendo o autor. | O plantonista importa a planilha na área Para plantonistas. | Só o aviso válido entra. As outras três linhas ficam de fora, cada uma com a mensagem da regra (RN01, RN03, RN06), e o aviso diz quantas foram recusadas. A planilha de exemplo do repositório entra inteira. | RF02 · RF14 · RN01 · RN03 · RN06 | Automático. **Passa.** |

---

## 7. Mapa do site: seção por seção

A página, de cima para baixo, com o que cada seção entrega e os arquivos onde está.

| Seção | O que mostra ou faz | Requisitos | Arquivos |
|---|---|---|---|
| Abertura | Interruptor de vidro: a lua é o boletim da véspera, o sol o da manhã. Acender a luz abre o site; "Pular abertura" e Esc pulam. | RF10 · RNF11 | [`abertura.js`](docs/js/abertura.js), [`abertura.css`](docs/css/abertura.css) |
| Barra de navegação | Painel ao vivo, Como funciona, Perguntas, Para plantonistas e o botão "Vai dar tempo?". | RF11 · RF12 · RF13 · RF18 | [`index.html`](docs/index.html) |
| Herói | "Avisa antes de você sair" sobre a linha d'água entre a noite e o amarelo da placa; botão "Entrar no canal do WhatsApp" (aparece quando o link do canal for posto em `CANAL_URL`; até lá, "Ver o painel ao vivo") e o link "Vai dar tempo?". | RF10 · RF11 · RN08 | [`index.html`](docs/index.html), [`site.css`](docs/css/site.css), [`site.js`](docs/js/site.js) |
| Portal | A parada de vidro na foto da Conde da Boa Vista com o boletim das 6h30; a rolagem entra no vidro. | RF10 · RN07 | [`portal.js`](docs/js/portal.js) |
| Painel ao vivo | Próximo boletim, quanto falta, se é pico e o prazo útil, pela hora do Recife. | RF12 · RN08 | [`portal.js`](docs/js/portal.js), `painel()` em [`regras.js`](docs/js/regras.js) |
| Filme | Um dia no corredor, guiado pela rolagem: letreiro (6h30), ônibus (17h) e chuva forte. | RF10 · RN02 | [`filme.js`](docs/js/filme.js), [`docs/assets/filme/`](docs/assets/filme/) |
| O problema | Quatro órgãos, quatro canais; miniaturas que abrem. | RF10 · RF17 | [`index.html`](docs/index.html) |
| O trecho, parada a parada | Corredor 3D do Derby à Ponte Duarte Coelho, com os cartões do Artefato I. | RF16 · RN03 | [`scenes.js`](docs/js/scenes.js) |
| O corredor, peça por peça | Números do projeto (53 linhas, 7 paradas, 6h30, 60 min, 4 órgãos, 184 cartazes, 20h, 100 caracteres) e fotos que abrem. | RF10 · RF17 · RN01 · RN03 · RN04 · RN08 | [`index.html`](docs/index.html) |
| Como funciona | Sanfona Registrar → Checar → Publicar, com o celular 3D mostrando o boletim do CA09. | RF01 · RF03 · RF05 | [`site.js`](docs/js/site.js), [`scenes.js`](docs/js/scenes.js) |
| Vai dar tempo? | Veredito do órgão e do boletim e linha do tempo, com quatro exemplos prontos. | RF07 · RF11 · RN08 | `calc()` em [`site.js`](docs/js/site.js) |
| Para plantonistas ("Monte o boletim de amanhã.") | Formulário, conferência por outra pessoa, lista, prévia no celular, copiar, WhatsApp, publicar, relatório e planilha. | RF01–RF09 · RF13–RF15 · RN01–RN11 | [`regras.js`](docs/js/regras.js), [`boletim.js`](docs/js/boletim.js), [`kit.js`](docs/js/kit.js) |
| Perguntas frequentes | Oito perguntas em sanfona (o que é, quando chegam os avisos, de onde vêm, se é oficial, por que uma hora antes do pico, cadastro, dados, leitor de tela) e a foto da parada, que abre. | RF17 · RF18 · RN01 · RN08 · RN11 · AC01 | [`index.html`](docs/index.html), [`site.css`](docs/css/site.css) |
| Rodapé | Links para as seções, as fontes dos avisos, o trecho, o aviso de que o canal não é oficial e os créditos das fotos. | RN01 · RN07 · RNF14 | [`index.html`](docs/index.html) |

---

## 8. Como conferir tudo

Na pasta do projeto:

```bash
python -m unittest -v
```

```bash
node --test tests/test_site_regras.mjs
```

```bash
python main.py dados/exemplo.csv
```

Para ver o site no computador (as bibliotecas de animação e 3D vêm de CDN, então as animações precisam de internet):

```bash
python -m http.server 8000 --directory docs
```

E abrir `http://localhost:8000`. Para pular a abertura, use `http://localhost:8000/?sem-abertura`.

---

## 9. Pendências

| Pendência | Requisito | Responsável |
|---|---|---|
| Confirmar em campo a lista de paradas. | RN03 | Berto (T07) |
| Decidir o horário do boletim: o das 6h30 sai depois do prazo útil das 6h00 (o painel ao vivo e o CA12 mostram isso). Antecipar para 5h45 e 15h45, ou criar o boletim das 20h da véspera. | RN08 · RF05 | Squad |
| Ouvir o boletim com leitor de tela no celular. | AC01 | Rafael (T09) |
| Conferir o CA20 (copiar e WhatsApp) num celular e o CA22 (reduzir movimento). | RF15 · RNF11 | Juan (T12) |
| Criar o canal do WhatsApp e pôr o link em `CANAL_URL`, no começo de [`site.js`](docs/js/site.js). Até lá, o botão "Entrar no canal do WhatsApp" fica escondido e o herói mostra "Ver o painel ao vivo". | RF10 | Squad |
| Trocar o rodapé do boletim ("Projeto acadêmico da CESAR School, não oficial. Confira sempre a fonte.") por um texto de produto. A troca tem de ser feita junto em `RODAPE` de [`boletim.py`](conde_avisa/boletim.py) e de [`regras.js`](docs/js/regras.js), para o CA15 continuar passando. | RN07 · RNF13 | Squad |
| Registrar os commits de cada integrante. | — | Todos |
