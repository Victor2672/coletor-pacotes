# Coletor de pacotes → Google Sheets

Página para coletor de dados Android: o operador entra com usuário e PIN, escolhe a
transportadora e escaneia os pacotes. Cada leitura vai para uma planilha do Google
(data/hora do bipe, login, transportadora, código, turno).

- **Verde** "✓ enviado": gravado na planilha.
- **Vermelho**: código vazio, código repetido em seguida, transportadora não escolhida,
  login inválido ou sem conexão.
- **Últimos 50 pacotes** aparecem numa lista na tela (código, transportadora, hora,
  turno). Turno pela hora do coletor: antes das 15:00 = **T1**, a partir das 15:00 = **T2**.
- **Sem internet?** As leituras ficam guardadas no coletor ("na fila: N") e são
  enviadas sozinhas quando a rede voltar, mesmo se a página for recarregada.

Versão de demonstração: página estática no GitHub Pages + Apps Script na planilha.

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
   - Executar como: **Eu**
   - Quem pode acessar: **Qualquer pessoa**
4. Autorize o acesso e copie a **URL do app da Web** (termina em `/exec`).

### 3. Página
1. Em `index.html`, troque `COLE_A_URL_DO_APPS_SCRIPT_AQUI` pela URL copiada.
2. Transportadoras: edite a lista `TRANSPORTADORAS` logo abaixo, se quiser.
3. Faça o commit. No GitHub: **Settings → Pages → Branch `main` / root → Save**.
4. Abra no coletor: `https://<seu-usuario>.github.io/coletor-pacotes/`.

### 4. Coletor
O leitor precisa estar em modo **teclado / "keyboard wedge"** com **sufixo Enter**
(padrão na maioria dos coletores). O campo não abre o teclado da tela de propósito.

## Testes
```bash
node --test tests/*.test.js
```

## Limites desta demo
- O PIN viaja junto com cada leitura e fica guardado no coletor enquanto está na fila.
  Para produção: servidor próprio com sessão/token.
- Se o PIN de um operador mudar com leituras ainda na fila, essas leituras são
  descartadas (aparece em vermelho) e precisam ser escaneadas de novo.
