# Conde Avisa — Histórico do site

> 🌐 **Site atual:** [jfrancomelo-eng.github.io/Atv.-FP](https://jfrancomelo-eng.github.io/Atv.-FP/) · 🧭 **Requisitos e rastreabilidade:** [REQUISITOS.md](REQUISITOS.md) · 📘 [README](README.md)

Este arquivo registra **o que mudou no site do Conde Avisa, da primeira versão até a atual (v4)**: o que entrou, o que saiu, por quê, e quais requisitos cada mudança atende. O site fica na pasta [`docs/`](docs/) e é publicado pelo GitHub Pages a partir do ramo `main`.

## Resumo

| Versão | Data | Commit | Em uma frase | Arquivos em `docs/` | Testes do site |
|---|---|---|---|---|---|
| v0 | 16/11/2026 | [`511d407`](https://github.com/jfrancomelo-eng/Atv.-FP/commit/511d407) | Ainda não havia site: `docs/` guardava só o documento da entrega e o guia de contribuição. | 2 | — |
| **v1** | 17/11/2026 | [`3ffed17`](https://github.com/jfrancomelo-eng/Atv.-FP/commit/3ffed17) | Primeiro site: o círculo amarelo da parada como mostrador dos 60 minutos, corredor 3D, celular 3D e calculadora. | 13 (4,1 MB) | — |
| **v2** | 30/11/2026 | entrou no [`7429fee`](https://github.com/jfrancomelo-eng/Atv.-FP/commit/7429fee) | Funções novas: abertura com o interruptor de vidro, portal, painel ao vivo, gerador de boletim e componentes do Arsenal. | — | — |
| **v3** | 30/11/2026 | [`7429fee`](https://github.com/jfrancomelo-eng/Atv.-FP/commit/7429fee) | Redesign "capítulos de cor": nova fonte, cores das horas do dia, novos botões, filme guiado pela rolagem, galeria e sanfona. | 281 (10,6 MB*) | — |
| **v3.1** | 30/11/2026 | [`04b6529`](https://github.com/jfrancomelo-eng/Atv.-FP/commit/04b6529) | Requisitos: as regras do site num arquivo só, igual ao Python, com 24 testes automáticos e o documento de rastreabilidade. | 283 (10,7 MB*) | 24, todos passam |
| **v4** | 01/12/2026 | [`e2deb26`](https://github.com/jfrancomelo-eng/Atv.-FP/commit/e2deb26) | Versão de produto: sem os critérios de faculdade, com perguntas frequentes e textos para quem usa o canal. | 283 (10,7 MB*) | 24, todos passam |

\* Dos 10,6 MB, 4,5 MB são os 236 quadros do filme (duas resoluções), que só baixam quando o filme se aproxima da tela. A primeira tela da v3 pesa bem menos que a da v1, porque as fotos viraram WebP no tamanho de cada tela.

A v2 foi construída e testada, mas não teve commit próprio: ela foi publicada junto com o redesign da v3, no mesmo commit. As capturas abaixo mostram como ela era.

---

## v1 — o primeiro site (17/11/2026)

**Direção visual "Um motivo".** Uma forma só conduz o site inteiro: o **círculo amarelo da placa de parada**, que também é o **mostrador do relógio**. A cunha preta são os 60 minutos antes do pico; o ponteiro gira até as 6h quando a página abre, e a rolagem o leva até as 7h.

| Item | Como era |
|---|---|
| Fonte | Archivo, peso 800, largura variável |
| Cores | Asfalto `#111110`, amarelo de placa `#FFC629` e papel `#ECEBE7` |
| Botões | Pílula amarela com um círculo preto à esquerda (o círculo da parada esticado) |
| Bibliotecas | GSAP 3.12 + ScrollTrigger, Lenis (rolagem suave) e Three.js 0.160 |
| Fotos | 6 fotos em JPG (4 MB no total). As grandes carregavam sob demanda, mas as três miniaturas de 40 px do texto baixavam a foto inteira (cerca de 1,9 MB) logo ao abrir |

**Seções, em ordem:** herói com o mostrador · O problema (foto que abre como persiana) · O trecho, parada a parada (corredor 3D com quatro cartões) · Como funciona (três blocos que crescem: Registrar, Checar e Publicar, este com um celular 3D) · A regra dos 60 minutos (calculadora com os atalhos CA10–CA12) · Números (60 min, 184 cartazes, 4 órgãos) · O que a v0.1 faz · Regras, acessibilidade e limites · Como conferir (tabela CA01–CA14) · Quem faz o quê · rodapé com "CONDE AVISA" em blocos.

**Requisitos atendidos:** apresentava os RF, RN, AC e CA do programa, e a calculadora já fazia a conta da RN08 (RF07).

| Primeira tela | A página rolando | Celular |
|---|---|---|
| ![v1, primeira tela](historico/img/v1-inicio.jpg) | ![v1, telas seguintes](historico/img/v1-paginas.jpg) | ![v1 no celular](historico/img/v1-celular.jpg) |

---

## v2 — funções novas (30/11/2026)

Pedido do squad: uma abertura, uma versão "de vídeo" com interação na rolagem, mais funções e modelos mais realistas, usando os modelos do Arsenal UI (React Bits e Uiverse), e um site mais otimizado.

| O que entrou | Como funciona | Requisitos |
|---|---|---|
| **Abertura com o interruptor de vidro** | Um interruptor de vidro com uma esfera que funciona como lente. Gravado nela, a **lua** é o boletim da véspera e o **sol** o da manhã. Acender a luz (clique, Espaço, rolar) abre o site; a esfera voa e vira o mostrador amarelo do herói. "Pular abertura" e Esc pulam. | RF10 |
| **Portal** | Um painel de vidro desenhado sobre a foto real da Conde da Boa Vista mostra o boletim das 6h30. A tela fica presa enquanto a câmera entra no vidro, que vira de frente, acende em amarelo e cresce além da tela. | RF10 |
| **Painel ao vivo** | Um letreiro de estação (*split-flap*) com a hora do Recife: próximo boletim, quanto falta, se é pico e o prazo útil, mais a nota sobre o boletim das 6h30. | RF12 · RN08 |
| **Gerador de boletim** | O programa do plantonista no navegador: registrar, checar, ver o boletim num celular, copiar, abrir no WhatsApp, "segure para publicar", relatório e planilha `avisos.csv`. | RF01–RF09 · RF13–RF15 |
| **Componentes do Arsenal UI** | React Bits: SplitFlapText (letreiro), HoldButton (segurar para publicar), SpotlightCard (luz que segue o ponteiro), ClickSpark (faíscas no clique), Magnet (botões que puxam o ponteiro), CountUp (números que contam) e BlurText (título que sai do desfoque). Uiverse: botão de copiar. Todos reescritos em JavaScript puro. | — |
| **3D mais realista** | Corredor com céu de fim de tarde, reflexos de ambiente, árvores, postes com halo e ônibus com rodas, vidros, faróis e letreiro. Celular com vidro que reflete e botões laterais. | RF16 |
| **Otimização** | Fotos em WebP em dois tamanhos (`srcset`), com miniaturas de 160 px no lugar das fotos inteiras: só as miniaturas do texto caíram de cerca de 1,9 MB para 15 KB. O Three.js (~600 KB) passou a baixar só quando o corredor ou o celular se aproximam. | RNF10 |

| Abertura | Portal e painel ao vivo | Gerador |
|---|---|---|
| ![v2, abertura](historico/img/v2-abertura.jpg) | ![v2, portal e painel](historico/img/v2-paginas.jpg) | ![v2, gerador](historico/img/v2-gerador.jpg) |

---

## v3 — redesign "capítulos de cor" (30/11/2026)

Pedido do squad: um site mais bonito, inspirado nas páginas da Apple e no site da Vayron, com outras fontes, variações de cor, todos os botões novos, fotos pequenas que abrem e o vídeo do corredor usado de forma interativa.

**Direção visual "Capítulos de cor"** (sorteada pela skill de design, seed 1381670389). Cada seção é um capítulo com a cor da luz de uma hora do dia na Conde da Boa Vista. As cores vêm do próprio assunto.

| Capítulo | Cor | Onde aparece |
|---|---|---|
| Noite do plantão (5h30) | `#0B1020` | Herói (em cima), Como funciona, Gerador, rodapé |
| Amanhecer do boletim (6h30) | `#F3F5F9` | O problema, O corredor peça por peça, O que a v0.1 faz |
| Amarelo da placa | `#FFC629` | Herói (embaixo), painel ao vivo, A regra dos 60 minutos |
| Âmbar do pico das 17h | `#F2913A` | Quem faz o quê, sanfona |
| Ardósia da chuva | `#34506E` | Regras, acessibilidade e limites |

### O que mudou

| Antes (v2) | Depois (v3) | Por quê |
|---|---|---|
| Fonte Archivo, peso 800 | **Hanken Grotesk**, pesos 400 e 500, títulos grandes e justos | Mais limpa, no espírito da Apple |
| Fundo asfalto com amarelo | **Cinco cores**, uma por capítulo | Pedido de variações de cor; cada cor é uma hora do dia |
| Herói com o mostrador à direita | **Herói "linha d'água"**: a noite em cima, o amarelo embaixo, e "AVISA ANTES / DE VOCÊ SAIR" cortado pela linha | Uma imagem só, mais forte. Ao acender a abertura, a esfera cobre a tela de amarelo e a noite desce até a linha |
| Botões com um círculo preto dentro | **Pílulas lisas**: o preenchimento desliza e a seta anda no hover; links secundários com "›" | Todos os botões novos, sem gradiente nem sombra |
| Sem vídeo | **Filme do corredor**: o vídeo (letreiro → ônibus no fim de tarde → chuva forte) virou 118 quadros num *canvas* que avança e volta com a rolagem, com uma frase por ato | Vídeo interativo, como nas páginas de produto da Apple |
| Seção "Números" (3 blocos) | **"O corredor, peça por peça"**: 12 peças com números (53 linhas, 7 paradas, 6h30, 60 min, 4 órgãos, 184 cartazes, 20h, 100 caracteres) e fotos | Mais conteúdo, e as fotos entram como peças |
| Fotos só para ver | **Fotos que abrem** em tela cheia, com legenda, crédito, setas, arraste e Esc (12 fotos) | Pedido de "fotos pequenas que dá para abrir" |
| "Como funciona" em três blocos | **Sanfona** de três painéis, do escuro ao claro; o celular 3D fica no painel "Publicar" | Um passo de cada vez |
| Rodapé amarelo | Rodapé na noite, com "CONDE AVISA" em blocos amarelos | Fecha a página com a cor da abertura |
| Etiquetas acima dos títulos ("Parada da Rua do Hospício · 06h30", "Novo · …") | Informação dentro do título ou do texto | Regra da skill de design: nada de etiquetas soltas |

**Correções feitas no caminho:** o *canvas* das faíscas ficava sempre por cima do título (agora só existe durante as faíscas); o quadrado do logo herdava o estilo da linha do tempo da calculadora; o celular 3D ficava esticado quando a sanfona abria (agora observa o próprio tamanho); o painel ao vivo quebrava quando a página já abria rolada além do portal; as entradas das seções passaram a usar `IntersectionObserver`, que funciona com qualquer jeito de rolar.

| Primeira tela | Portal e painel ao vivo | Filme guiado pela rolagem |
|---|---|---|
| ![v3, primeira tela](historico/img/v3-inicio.jpg) | ![v3, portal e painel](historico/img/v3-paginas.jpg) | ![v3, filme](historico/img/v3-filme.jpg) |

| O corredor, peça por peça | Celular |
|---|---|
| ![v3, peça por peça](historico/img/v3-pecas.jpg) | ![v3 no celular](historico/img/v3-celular.jpg) |

---

## v3.1 — requisitos e rastreabilidade (30/11/2026)

Pedido do professor: um documento de requisitos (funcionais, não funcionais, regras de negócio e critérios de aceitação) que ligue cada requisito ao que foi implementado no site.

| O que mudou | Por quê |
|---|---|
| As regras do site saíram do gerador e foram para um arquivo só, [`docs/js/regras.js`](docs/js/regras.js), usado pelo gerador e pelo painel ao vivo. | Uma regra, um lugar; e dá para testar. |
| O arredondamento passou a seguir o `round()` do Python (12,5% vira 12%). | Antes o site dava 13% e o programa 12%. |
| "Importar avisos.csv" passou a conferir cada linha pelas regras (RN01–RN06) e recusar só a linha inválida, com a mensagem do Python. | Antes uma fonte como "Grupo de bairro" entrava e virava "Fonte: undefined" no boletim. |
| 24 testes automáticos do site em [`tests/test_site_regras.mjs`](tests/test_site_regras.mjs): CA01–CA14 no código do site, o boletim, o relatório e a planilha comparados com os do Python (CA15, CA16), o painel ao vivo (CA17) e a importação (CA24). | Provar que o site faz o mesmo que o programa. |
| [REQUISITOS.md](REQUISITOS.md) e [a versão .docx](docs/Requisitos_Conde_Avisa.docx), com a matriz requisito → programa → site → teste; links no README e no rodapé do site. | O que o professor pediu. |

---

## v4 — versão de produto (01/12/2026)

Pedido do squad: o site como um produto de verdade, pensado para quem pega ônibus na Conde da Boa Vista e para quem faz o plantão, sem os critérios de faculdade.

| O que saiu | O que entrou no lugar |
|---|---|
| Os códigos RF, RN, AC e CA espalhados pelo site | Textos em linguagem de quem usa |
| "O que a v0.1 faz", "Regras, acessibilidade e limites", "Como conferir" (tabela CA01–CA14) e "Quem faz o quê" (equipe e tarefas) | **Perguntas frequentes**: oito perguntas que explicam as mesmas regras (fontes oficiais, horários do boletim, não oficial, uma hora antes do pico, sem app e sem cadastro, dados, leitor de tela) |
| "A regra dos 60 minutos" com atalhos "CA10", "CA11" | **"Vai dar tempo?"**, com exemplos do dia a dia e vereditos "Órgão a tempo/tarde" e "Boletim a tempo/tarde" |
| "Gerador" e "Repositório" no menu | Menu de produto: Painel ao vivo, Como funciona, Perguntas, Para plantonistas e o botão "Vai dar tempo?" |
| Rodapé com requisitos, histórico, testes e código | Rodapé com as fontes oficiais, o trecho e o aviso de canal não oficial |
| "AdmTech · Lente 7 · CESAR School" e citações aos artefatos | Só o trecho e a cidade |

Entrou também o botão **"Entrar no canal do WhatsApp"**, pronto no herói, mas escondido até o canal existir: basta colar o link em `CANAL_URL`, no [`docs/js/site.js`](docs/js/site.js).

Ficou igual, de propósito: o texto do boletim gerado, inclusive o rodapé "Projeto acadêmico da CESAR School, não oficial", porque ele é o mesmo do programa em Python e os testes comparam os dois. O documento de requisitos e o programa continuam no repositório.

---

## Seções do site em cada versão

| Seção | v1 | v2 | v3 |
|---|---|---|---|
| Abertura (interruptor de vidro) | — | entrou | mantida; a saída passou a cobrir a tela de amarelo |
| Herói | mostrador amarelo | mostrador + título que sai do desfoque | **linha d'água** |
| Portal + painel ao vivo | — | entrou | mantido, nas cores novas |
| Filme do corredor | — | — | **entrou** |
| O problema | foto em persiana | igual | fotos que abrem |
| O trecho, parada a parada (3D) | entrou | mais realista | igual |
| O corredor, peça por peça | — | — | **entrou** (no lugar de "Números") |
| Como funciona | três blocos | igual | **sanfona** |
| A regra dos 60 minutos | entrou | igual | nas cores novas |
| Gerador de boletim | — | entrou | nas cores novas; regras em `regras.js` (v3.1) |
| Números | entrou | contadores | **saiu** (virou peças) |
| O que a v0.1 faz | entrou | luz que segue o ponteiro | foto que abre |
| Regras, acessibilidade e limites | entrou | igual | capítulo ardósia |
| Como conferir (CA01–CA14) | entrou | igual | igual |
| Quem faz o quê | entrou | igual | capítulo âmbar; foto que abre |
| Rodapé | amarelo, blocos pretos | igual | noite, blocos amarelos; links para os requisitos (v3.1) |

Na **v4**, saíram "O que a v0.1 faz", "Regras, acessibilidade e limites", "Como conferir" e "Quem faz o quê"; entrou "Perguntas frequentes"; "A regra dos 60 minutos" virou "Vai dar tempo?", e o rodapé passou a mostrar as fontes oficiais no lugar dos links de requisitos.

## Números de cada versão

| | v1 | v3.1 (atual) |
|---|---|---|
| Arquivos JavaScript do site | 2 (`site.js`, `scenes.js`) | 8 (`site.js`, `scenes.js`, `abertura.js`, `portal.js`, `filme.js`, `kit.js`, `regras.js`, `boletim.js`) |
| Linhas de `index.html` / `site.css` / `site.js` | 358 / 373 / 159 | 611 / 622 / 244 |
| Fotos | 6 JPG (4 MB); as miniaturas baixavam a foto inteira | WebP em até 4 tamanhos (160, 480, 960 px e grande); a página baixa só o tamanho da tela |
| Vídeo | nenhum | 118 quadros WebP (2,7 MB no computador, 1,3 MB no celular), sob demanda |
| Testes automáticos | 16 (programa) | 16 (programa) + 24 (site) |

## Como ver uma versão antiga

No GitHub, cada versão pode ser aberta pelo commit: [v1](https://github.com/jfrancomelo-eng/Atv.-FP/tree/3ffed17/docs) · [v3](https://github.com/jfrancomelo-eng/Atv.-FP/tree/7429fee/docs) · [v3.1](https://github.com/jfrancomelo-eng/Atv.-FP/tree/04b6529/docs).

Para rodar a v1 no computador, sem mexer na pasta atual:

```bash
git worktree add ../conde-avisa-v1 3ffed17
```

```bash
python -m http.server 8000 --directory ../conde-avisa-v1/docs
```

E abrir `http://localhost:8000`. Para apagar a cópia depois:

```bash
git worktree remove ../conde-avisa-v1
```
