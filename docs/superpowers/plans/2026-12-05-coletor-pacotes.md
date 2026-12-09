# Coletor de pacotes → Google Sheets — Implementation Plan

> Plano **histórico** da primeira versão (4 colunas, sem lista, turno nem botão). O estado atual está no `README.md`.

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Página estática (GitHub Pages) para coletor Android: login, transportadora, leitura de código de barras, fila local e gravação no Google Sheets via Apps Script.

**Architecture:** `fila.js` (lógica pura: validar leitura, fila em `localStorage`, envio em ordem com retentativa) usado por `index.html` (UI). `Code.gs` roda dentro da planilha como Web App: confere login na aba `Usuarios` e grava na aba `Leituras`. Sem servidor próprio.

**Tech Stack:** HTML/CSS/JS puro, Google Apps Script, testes com `node --test` (Node 24, sem dependências).

**Spec:** `docs/design.md`

## Global Constraints
- Sem dependências npm, sem build. Abre direto no navegador Android.
- Colunas de `Leituras`: `data/hora | login | transportadora | código`. Aba `Usuarios`: `login | pin`.
- Transportadoras: Correios, Jadlog, Loggi, Mercado Envios, Shopee, Total Express (constante no topo do `index.html`).
- Verde "✓ enviado"; vermelho para vazio, repetido em seguida, login inválido, falha de envio.
- PINs nunca no repositório.

## Review Focus
- Rede cai no meio do turno → leituras ficam na fila (sobrevivem a recarregar a página) e saem em ordem quando volta.
- Coletor manda Enter com espaço/quebra de linha junto → código é aparado antes de validar.
- Mesmo código lido duas vezes seguidas → vermelho, não enfileira; código diferente depois dele passa.
- Apps Script responde `{ok:false}` (PIN trocado na planilha) → item não é reenviado em loop; erro vermelho e operador volta ao login.
- Foco sai do campo (toque na tela) → volta sozinho para o campo de leitura.

---

### Task 1: Lógica da fila (`fila.js`)

**Files:** Create `fila.js`, `tests/fila.test.js`

**Interfaces — Produces:**
- `validar(codigo: string, ultimo: string|null) -> {ok: true, codigo} | {ok: false, erro: string}` (apara espaços; erros `"Código vazio"`, `"Código repetido"`)
- `criarFila(storage, enviar: (item) => Promise<{ok:boolean, erro?:string}>) -> {adicionar(item), processar(): Promise<{enviados:number, erro?:string, fatal?:boolean}>, tamanho(): number}`; persiste em `storage` chave `"fila-coletor"`; falha de rede (rejeição) para o processamento e mantém o item; `{ok:false}` remove o item e retorna `fatal: true`.
- Exporta via `module.exports` quando existir, e `window.Fila` no navegador.

- [ ] Step 1: testes `validar` (vazio, `"  ABC\n"` → `"ABC"`, repetido, diferente após repetido) e `criarFila` com storage falso em memória (ordem de envio, persiste entre instâncias, rede falha mantém item, `{ok:false}` → fatal e remove).
- [ ] Step 2: `node --test tests/` → FAIL.
- [ ] Step 3: implementar.
- [ ] Step 4: `node --test tests/` → PASS.
- [ ] Step 5: commit.

### Task 2: Apps Script (`Code.gs`)

**Files:** Create `apps-script/Code.gs`, `tests/code.test.js`

**Interfaces — Produces:**
- `tratar(dados: {acao:"login"|"leitura", login, pin, transportadora?, codigo?}, usuarios: string[][]) -> {ok:boolean, erro?:string, linha?: [Date, login, transportadora, codigo]}`
- `doPost(e)`: lê JSON de `e.postData.contents`, chama `tratar` com a aba `Usuarios`, faz `appendRow(linha)` em `Leituras`, responde JSON via `ContentService`. Usa `LockService` para não perder linha em leituras simultâneas.

- [ ] Step 1: testes de `tratar`: login certo/errado, PIN comparado como texto (`1234` vs `"1234"`), leitura sem código → erro, leitura válida → `linha` com 4 colunas.
- [ ] Step 2: FAIL. Step 3: implementar. Step 4: PASS. Step 5: commit.

### Task 3: Tela (`index.html`) + README + publicação

**Files:** Create `index.html`, `README.md`, `.gitignore`

**Interfaces — Consumes:** `Fila.validar`, `Fila.criarFila`; `URL_SCRIPT` constante no topo do `index.html`.

- [ ] Step 1: login (usuário + PIN, `acao:"login"`) → tela de leitura com select + campo grande com foco fixo; Enter → validar → enfileirar → processar; mensagem verde/vermelha grande; contador "na fila: N"; tenta de novo a cada 10 s e no evento `online`. `fetch` com `Content-Type: text/plain` (evita preflight no Apps Script).
- [ ] Step 2: verificação no navegador (agent-browser, tela de celular) com `URL_SCRIPT` apontando para um servidor falso local: login, 3 leituras verdes, 1 repetida vermelha, rede caída → fila cresce e esvazia ao voltar.
- [ ] Step 3: README em português: criar planilha com abas, colar `Code.gs`, implantar Web App ("Qualquer pessoa"), colar URL, ativar GitHub Pages.
- [ ] Step 4: commit; criar repositório no GitHub e ativar Pages **somente após confirmação do Victor** (público/privado, nome).
