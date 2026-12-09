# Guia: entender o projeto e mexer nele sem ajuda

Este guia é para quem quer **ler o código, achar onde está cada coisa e alterar sozinho**.

## 1. O mapa em 1 minuto

São só 3 arquivos de código. Cada um tem um papel:

| Arquivo | Onde roda | Papel |
|---|---|---|
| `index.html` | No navegador do coletor | A tela (HTML + CSS) e a "cola" que liga tudo (JavaScript no fim do arquivo). |
| `fila.js` | No navegador do coletor | As regras: validar código, guardar a fila, calcular turno, histórico. |
| `apps-script/Code.gs` | Dentro da planilha Google | Recebe cada leitura, confere login/PIN e grava a linha. |

`tests/` tem os testes automáticos. `docs/` tem o desenho e o plano do projeto.

**Ordem sugerida de leitura:** `README.md` → o começo do `index.html` (HTML) → `fila.js` → o final do `index.html` (JavaScript) → `Code.gs`. Todos os arquivos têm comentários em português.

## 2. O caminho de um bipe

```
leitor escreve o código no campo
  → (Enter OU 0,3 s parado)           index.html  (eventos 'submit' e 'input')
  → validar()                         fila.js     (vazio? repetido?)
  → fila.adicionar() + historico      fila.js     (guarda no aparelho)
  → chamar() → POST para o Apps Script index.html (função chamar)
  → doPost() → tratar()               Code.gs     (confere PIN, monta a linha)
  → appendRow()                       Code.gs     (grava na aba "Leituras")
  → resposta {ok:true} → sai da fila → faixa verde
```

## 3. "Quero mudar X" — onde mexer

| Quero... | Arquivo e ponto | Depois de mudar |
|---|---|---|
| Trocar a lista de transportadoras | `index.html`, constante `TRANSPORTADORAS` (linha ~87) | Publicar a página (seção 5). |
| Mudar a hora do turno T2 | `fila.js`, função `turno` (linha ~103): o número `15` | Rodar os testes: um deles confere o 15. Publicar. |
| Mostrar mais/menos de 50 na lista | `fila.js`, `criarHistorico(storage, max = 50)` | Publicar. |
| Mudar o texto da faixa verde | `index.html`, procure `foi bipado e enviado` (linha ~175) | Publicar. |
| Mudar as cores | `index.html`, bloco `<style>` no topo: `#msg.ok` (verde) e `#msg.erro` (vermelho) | Publicar. |
| Mudar a URL da planilha | `index.html`, constante `URL_SCRIPT` (linha ~86) | Publicar. |
| Ajustar o envio automático sem Enter | `index.html`: `AUTO_ENVIO_MS` (espera, em ms) e `MIN_CHARS` (tamanho mínimo) (linhas ~231-232) | Publicar. |
| Ajustar a frequência do reenvio da fila | `index.html`: `setInterval(... , 10000)` = 10 s (linha ~265) | Publicar. |
| Ajustar o tempo-limite de cada envio | `index.html`: `15000` = 15 s, dentro de `chamar` (linha ~102) | Publicar. |
| Adicionar uma coluna na planilha | `Code.gs`: a linha `return { ok: true, linha: [...] }` em `tratar`; `index.html`: o item enviado em `fila.adicionar({...})`; e o cabeçalho na planilha | **Reimplantar o Apps Script** (seção 4) e publicar a página. |
| Mudar usuários e PINs | Direto na aba `Usuarios` da planilha | Nada: vale na hora. |

Regra para lembrar: **o que roda no coletor** (`index.html`, `fila.js`) muda ao **publicar no GitHub**. **O que roda na planilha** (`Code.gs`) muda ao **reimplantar no Apps Script**.

## 4. Mudou o `Code.gs`? Reimplante

Colar o código novo no editor do Apps Script **não basta**. É preciso:
1. **Implantar → Gerenciar implantações → lápis (editar)**.
2. **Versão: Nova versão → Implantar**.

A URL `/exec` continua a mesma. Se pular isso, a planilha continua rodando o código antigo.

## 5. Como testar e publicar

**Testar no computador** (precisa do Node instalado):
```bash
node --test tests/*.test.js
```
Tem que terminar com `fail 0`. Se um teste falhar depois da sua mudança, ele mostra qual regra você quebrou.

**Publicar a página** (GitHub Pages atualiza sozinho em ~1 minuto):
```bash
git add -A
git commit -m "descreva o que mudou"
git push
```

**Conferir:** abra a página numa janela anônima (`Ctrl+Shift+N`), entre com `teste` / `1234` e bipe um código.

## 6. Quando algo dá errado: mensagem → causa

| O que aparece | Causa provável | O que fazer |
|---|---|---|
| "✗ Sem conexão com a planilha" ao entrar | `URL_SCRIPT` errada, rede bloqueada, ou implantação sem acesso **Qualquer pessoa** | Conferir a URL; conferir "Executar como: Eu" e "Quem pode acessar: Qualquer pessoa". |
| "✗ Login inválido" | Usuário ou PIN não está na aba `Usuarios` (ou tem espaço sobrando) | Conferir a aba `Usuarios`: login na coluna A, PIN na B, a partir da linha 2. |
| "✗ Erro na planilha: Cannot read properties of null..." | Nome de aba errado | As abas precisam se chamar exatamente `Usuarios` e `Leituras`. |
| Faixa vermelha "guardado na fila" | Sem internet ou planilha lenta | Normal: reenvia sozinho; ou use o botão "Enviar tudo". |
| Código aparece no campo mas não envia | O leitor não manda Enter e o código tem menos de 6 caracteres | Apertar Enter, ou reduzir `MIN_CHARS`. |
| Mudou o `Code.gs` e nada mudou | Faltou criar **Nova versão** na implantação | Seção 4. |
| Mudou o `index.html` e nada mudou | O navegador guardou a versão antiga, ou o Pages ainda não atualizou | Esperar 1-2 min e recarregar com `Ctrl+Shift+R`. |
| Horas 3 h adiantadas na planilha | Fuso da planilha não é São Paulo | Planilha: Arquivo → Configurações → Fuso horário. |

## 7. Como achar um erro sozinho

1. **No navegador:** aperte `F12` → aba **Console**. Erros de JavaScript aparecem em vermelho, com o arquivo e a linha.
2. **No Apps Script:** menu **Execuções** (lado esquerdo) mostra cada chamada que a planilha recebeu e o erro, se houve.
3. **Procure o texto da mensagem no código** (`Ctrl+F` ou `grep -n "texto" index.html`): ele leva direto ao trecho que a gerou.
4. **Mexa em uma coisa por vez** e rode os testes entre uma mudança e outra.

## 8. Conceitos que aparecem no código

| Termo | Em uma frase |
|---|---|
| `localStorage` | Gaveta do navegador onde a fila e a lista dos 50 ficam salvas, mesmo com a página fechada. |
| `sessionStorage` | Parecido, mas some ao fechar a aba (guarda o login). |
| `fetch` | Como a página faz o pedido (POST) para a planilha. |
| `async` / `await` | "Espere a resposta antes de continuar": usado no envio. |
| `addEventListener` | "Quando acontecer X (Enter, clique, digitar), rode esta função." |
| `doPost` | Função do Google que roda quando o coletor envia algo. |
| `LockService` | A trava que deixa uma gravação por vez na planilha. |

## 9. Limites que você precisa conhecer

- O PIN viaja a cada envio e fica guardado no coletor enquanto há leituras na fila. Serve para demonstração; produção pede login com sessão.
- Código repetido só é barrado se for o **mesmo código em sequência** no mesmo coletor.
- A hora do bipe usa o relógio do coletor.
