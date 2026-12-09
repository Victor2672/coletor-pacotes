# Coletor de pacotes → Google Sheets (demo) — desenho

> Este é o desenho **original** (05/12/2026). Depois dele entraram, a pedido do Victor: lista dos
> últimos 50 pacotes, turno (T2 a partir das 15:00), hora do bipe e turno como colunas da planilha
> (5 colunas), botão "Enviar tudo para a planilha", aviso verde "Código X foi bipado" e envio
> automático para leitor sem Enter. O estado atual está no `README.md`.

## Por quê
Demonstração para um analista: operador abre um link no coletor Android, faz login,
escolhe a transportadora e escaneia pacotes; cada leitura aparece numa planilha do Google.
Produção (servidor/hospedagem definitiva) fica para depois.

## Abordagens
- A) Flask em Python + service account do Google. Precisa de servidor ligado na demo.
- **B) Página estática no GitHub Pages + Google Apps Script na planilha (escolhida pelo Victor).**
  Link abre direto no coletor, sem servidor. Sem Python.

## Como funciona
1. `index.html` (GitHub Pages): tela de login (usuário + PIN) → tela de leitura.
2. Leitura: select de transportadora + campo com foco fixo. O coletor (modo teclado)
   escreve o código e manda Enter; o campo limpa e volta o foco sozinho.
3. Fila: cada leitura entra numa fila no `localStorage` do coletor e é enviada em ordem
   ao Apps Script. Se a rede cair, fica guardada e reenvia ao voltar (não perde leitura).
4. Apps Script (`Code.gs`, colado na planilha): confere usuário+PIN na aba `Usuarios`
   e grava na aba `Leituras`: data/hora, login, transportadora, código (hoje: 5 colunas, com a hora do bipe e o turno).
5. Retorno visual: **verde** "✓ enviado"; **vermelho** em erro (código vazio, repetido
   em seguida, login inválido, falha de envio — este último fica na fila e tenta de novo).

## Decisões minhas (corrija se quiser)
- Login validado pela planilha (aba `Usuarios`: login | pin), não no código da página:
  assim a lista de senhas não fica pública no GitHub.
- Transportadoras: lista editável no topo do `index.html` (Correios, Jadlog, Loggi,
  Mercado Envios, Shopee, Total Express).
- Repetido = mesmo código lido duas vezes seguidas → vermelho, não envia.

## Fora do escopo (demo)
Relatórios, edição/exclusão de leituras, vários idiomas, servidor Python.
