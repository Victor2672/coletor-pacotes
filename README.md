# Coletor de pacotes → Google Sheets

Página para coletor de dados Android: o operador entra com usuário e PIN, escolhe a
transportadora e escaneia os pacotes. Cada leitura vai para uma planilha do Google
(data/hora do bipe, login, transportadora, código, turno).

- **Verde** "✓ Código X foi bipado e enviado para a planilha": gravado na planilha.
- **Vermelho**: código vazio, código repetido em seguida, transportadora não escolhida,
  login inválido ou sem conexão.
- **Últimos 50 pacotes** aparecem numa lista na tela (código, transportadora, hora,
  turno). Turno pela hora do coletor: antes das 15:00 = **T1**, a partir das 15:00 = **T2**.
- **Sem internet?** As leituras ficam guardadas no coletor ("na fila: N") e são
  enviadas sozinhas quando a rede voltar, mesmo se a página for recarregada.
- **Botão "Enviar tudo para a planilha (N)"**: força o envio da fila na hora (ex.: fim do
  turno). Fila vazia → "Nada pendente"; sem internet → vermelho, tente de novo.

Versão de demonstração: página estática no GitHub Pages + Apps Script na planilha.
Página no ar: https://victor2672.github.io/coletor-pacotes/ (o usuário e o PIN são os da aba
`Usuarios` da planilha; eles **não** ficam neste repositório).

## Como o código está organizado

| Arquivo | O que faz |
|---|---|
| `index.html` | A tela do coletor: login, transportadora, campo de leitura, mensagens e lista dos últimos 50. |
| `fila.js` | As regras: valida o código, guarda as leituras numa fila no aparelho e envia uma por vez; calcula o turno; guarda o histórico. |
| `apps-script/Code.gs` | Roda dentro da planilha Google: confere usuário/PIN e grava cada leitura como uma linha. |
| `tests/` | Testes automáticos de `fila.js` e `Code.gs` (`node --test tests/*.test.js`). |
| `docs/` | Desenho do projeto e plano de implementação. |

Caminho de um bipe:

```
leitor escreve o código + Enter (ou o campo fica 0,3 s parado)
  → index.html: validar() (vazio? repetido? transportadora escolhida?)
  → fila.js: entra na fila salva no aparelho
  → envio para a URL do Apps Script (um item por vez, na ordem)
  → Code.gs: confere usuário/PIN → grava linha na aba "Leituras"
  → resposta ok → sai da fila → mensagem verde
     (sem internet → fica na fila e reenvia sozinho → mensagem vermelha)
```

Cada arquivo tem comentários explicando cada parte.

**Quer entender e mexer sozinho?** Veja [`docs/GUIA-PARA-ENTENDER-E-MEXER.md`](docs/GUIA-PARA-ENTENDER-E-MEXER.md):
onde está cada coisa, o que mudar para cada necessidade, como testar, publicar e o que significa cada erro.

## Como montar (uma vez)

### 1. Planilha
1. Crie uma planilha no Google Sheets com duas abas (nomes exatos):
   - `Usuarios` — linha 1: `login | pin`; depois um operador por linha (ex.: `ana | 1234`).
   - `Leituras` — linha 1: `data/hora do bipe | login | transportadora | código | turno`.
   - **Arquivo → Configurações → Fuso horário: (GMT-03:00) São Paulo**, para a hora sair certa.
2. Os PINs ficam só na planilha, nunca neste repositório.

### 2. Apps Script
1. Na planilha: **Extensões → Apps Script**.
2. Apague o conteúdo e cole o arquivo [`apps-script/Code.gs`](apps-script/Code.gs). Salve.
3. **Implantar → Nova implantação → tipo "App da Web"**:
   - Executar como: **Eu** (escolha **primeiro**; com "Usuário com acesso ao app da Web" a opção
     "Qualquer pessoa" nem aparece)
   - Quem pode acessar: **Qualquer pessoa**
4. Autorize o acesso (se o Google avisar que o app não foi verificado: **Avançado → Acessar o
   projeto**, pois o script é seu) e copie a **URL do app da Web** (termina em `/exec`).
5. Não use o botão **Executar** do editor com a função `tratar`: ela precisa receber dados do
   coletor e dá `TypeError` se rodar sozinha (não afeta o funcionamento).

### 3. Página
1. Em `index.html`, coloque a URL copiada na constante `URL_SCRIPT` (no começo do `<script>`).
2. Transportadoras: edite a lista `TRANSPORTADORAS` logo abaixo, se quiser.
3. Faça o commit. No GitHub: **Settings → Pages → Branch `main` / root → Save**.
4. Abra no coletor: `https://<seu-usuario>.github.io/coletor-pacotes/`.

### 4. Coletor
O leitor precisa estar em modo **teclado / "keyboard wedge"** (o código aparece no campo).
O campo não abre o teclado da tela de propósito.
Em coletores Honeywell o ajuste costuma ficar em *Honeywell Settings → Scanning → Internal scanner →
Default profile → Data processing settings* (os nomes variam conforme o modelo; o Enter só é
necessário se você quiser o envio imediato).

**Sufixo Enter é opcional:** se o leitor manda Enter, o envio é imediato; se não manda, a
página envia sozinha quando o campo fica 0,3 s sem receber caracteres (códigos com 6 ou mais
caracteres). Ajustável em `AUTO_ENVIO_MS` e `MIN_CHARS` no `index.html`.

## Rodar no seu computador
É só uma página, sem instalação nem build:
```bash
git clone https://github.com/Victor2672/coletor-pacotes
cd coletor-pacotes
python3 -m http.server 8000      # no Windows: python -m http.server 8000
```
Abra http://localhost:8000. **Atenção:** a página usa a `URL_SCRIPT` real, então um bipe de teste
grava uma linha na planilha de verdade (use um código como `TESTE-001` e apague depois).
O `Code.gs` não roda no computador, só dentro do Google.

## Testes
```bash
node --test tests/*.test.js
```
Para testar como o coletor vai ver (sem nenhuma conta Google logada), abra a página numa
**janela anônima** (`Ctrl+Shift+N`), entre, bipe um código e confira a linha na planilha.

## Atualizar depois de mudar algo
| Mudou | Como publicar |
|---|---|
| `index.html` ou `fila.js` | `git add -A && git commit -m "..." && git push` (ou editar no site do GitHub com o lápis). O GitHub Pages atualiza em 1 a 2 min. No aparelho: `Ctrl+Shift+R`, ou abra o link com `?v=2` no fim. |
| `Code.gs` | Colar no Apps Script **e** criar **Implantar → Gerenciar implantações → lápis → Versão: Nova versão → Implantar**. Só salvar não atualiza. A URL `/exec` não muda. |
| Usuários/PINs | Editar a aba `Usuarios`: vale na hora. |

Mais detalhes, tabela "quero mudar X → onde mexer" e significado de cada mensagem de erro:
[`docs/GUIA-PARA-ENTENDER-E-MEXER.md`](docs/GUIA-PARA-ENTENDER-E-MEXER.md).

## Limites desta demo
- O PIN viaja junto com cada leitura e fica guardado no coletor enquanto está na fila.
  Para produção: servidor próprio com sessão/token.
- A URL do script é pública (está no `index.html`): quem tiver o PIN de um usuário consegue gravar
  linhas, e não há limite de tentativas de PIN. Use PINs fortes e apague o usuário de teste depois
  da demonstração.
- Código repetido só é barrado em sequência, no mesmo coletor; dois coletores podem gravar o mesmo
  pacote. A hora do bipe e o turno vêm do relógio do coletor.
- Se o PIN de um operador mudar com leituras ainda na fila, essas leituras são
  descartadas (aparece em vermelho) e precisam ser escaneadas de novo.
