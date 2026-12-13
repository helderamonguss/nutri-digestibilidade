# NUTRI — Caderno de Bancada

Sistema de estudos de **Nutrição Animal / Digestibilidade Aparente**, criado a partir do exercício de digestibilidade da UniAnchieta (Prof. Dr. Ronaldo Gomes Gargano).

## Online

**https://helderamonguss.github.io/nutri-digestibilidade/**

Resumo para impressão: **https://helderamonguss.github.io/nutri-digestibilidade/resumo.html**

## Como abrir

1. Abra o arquivo `index.html` no Edge, Chrome ou Firefox — ou use a versão online acima.
2. Navegue pelo índice da esquerda (ou pela barra horizontal, no celular).
3. O progresso, as anotações, os flashcards e o simulado ficam salvos no `localStorage` do navegador. Não precisa de login nem de servidor.
4. Para imprimir ou salvar o resumo em PDF, abra `resumo.html` e clique em **Imprimir / salvar PDF**. O layout foi ajustado para 2 páginas A4.

> Se o navegador bloquear o armazenamento local em `file://`, abra a pasta com um servidor simples (`python -m http.server`) e acesse `http://localhost:8000`.

## O que tem dentro

| Módulo | Conteúdo |
|---|---|
| Painel | Visão geral, progresso, próximo passo, anotações e roteiro de 7 dias. |
| Fundamentos | Matéria natural x matéria seca, análise de Weende, composição interativa e fórmulas de conversão. |
| Método | Fórmula do CDA, aparente x verdadeira, protocolo do ensaio e erros comuns. |
| Ensaio 01 | Caso São Bernardo, tabelas, conferência de respostas e resolução em 3 passos. |
| Ensaio 02 | Cinco beagles, médias MN/MS, ENN por diferença e CDA dos nutrientes orgânicos. |
| Calculadora | CDA em tempo real, com base MS ou MN, umidade, linhas editáveis e exemplos carregáveis. |
| Revisão | 16 flashcards com recuperação ativa + folha de cola. |
| Simulado | 10 questões com correção imediata, explicação e histórico. |

## Dados extraídos do PDF

### Ensaio 01 — ração São Bernardo

Consumo: **400 g MS/dia** · Fezes: **86 g MS/dia**

| Fração | Alimento (% MS) | Fezes (% MS) |
|---|---:|---:|
| PB | 26,0 | 18,6 |
| FB | 3,5 | 12,0 |
| ENN | 52,5 | 31,3 |
| EE | 18,0 | 5,2 |

**Resultados**

| Fração | Ingerido (g/dia) | Excretado (g/dia) | CDA (%) |
|---|---:|---:|---:|
| MS | 400,00 | 86,00 | **78,50** |
| PB | 104,00 | 16,00 | **84,62** |
| FB | 14,00 | 10,32 | **26,29** |
| ENN | 210,00 | 26,92 | **87,18** |
| EE | 72,00 | 4,47 | **93,79** |

### Ensaio 02 — cinco beagles

Consumo e excreção individuais, na matéria natural:

| Animal | Alimento (g MN/dia) | Fezes (g MN/dia) |
|---|---:|---:|
| 1 | 325 | 95 |
| 2 | 345 | 89 |
| 3 | 310 | 82 |
| 4 | 307 | 90 |
| 5 | 326 | 93 |
| **Média** | **322,6** | **89,8** |

Composição do produto (% MN): umidade 10,0; PB 26,0; FB 2,8; EE 14,0; MM 13,4; **ENN = 33,8 (por diferença)**.

Composição das fezes (% MN): umidade 30,0; PB 10,15; FB 3,15; EE 4,13; MM 6,09; **ENN = 46,48 (por diferença)**.

**Respostas**

- **a)** MN: 322,6 g alimento/dia e 89,8 g fezes/dia. MS: 290,34 g alimento/dia e 62,86 g fezes/dia.
- **b)** ENN da ração: 33,80% MN = 37,56% MS = 109,04 g/dia. ENN das fezes: 46,48% MN = 66,40% MS = 41,74 g/dia.
- **c)** CDA: MS **78,35%**; PB **89,13%**; FB **68,68%**; EE **91,79%**; ENN **61,72%**.

> Observação: as tabelas do Ensaio 02 estavam como imagem no PDF original. Os valores foram recuperados por OCR e conferidos com os cálculos do enunciado.

## Estrutura de arquivos

```
index.html              aplicativo principal
resumo.html             resumo imprimível (A4)
app.js                  navegação, progresso, calculadora, flashcards e simulado
assets/css/base.css     fontes, tokens e tipografia
assets/css/layout.css   casca, sidebar, hero e responsivo
assets/css/components.css fichas, tabelas, fórmulas e régua
assets/css/widgets.css  painel, medidores, flashcards, quiz e calculadora
assets/fonts/           Bricolage Grotesque, Newsreader e IBM Plex Mono (locais)
```

Sem frameworks, sem build e sem dependências externas. As fontes são carregadas localmente, então o caderno funciona offline.

## Créditos

Conteúdo baseado no exercício **“Digestibilidade aparente”** — UniAnchieta, Jundiaí. Disciplina: Alimentos e Nutrição Animal. Docente: Prof. Dr. Ronaldo Gomes Gargano.

Feito como material de estudo para Emilly.
