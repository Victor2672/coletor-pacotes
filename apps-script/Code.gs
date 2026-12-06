// =============================================================================
// Code.gs — o "servidor" do projeto, que roda dentro da própria planilha Google.
//
// Como instalar: na planilha, Extensões > Apps Script, cole este arquivo e
// publique como "App da Web" (passo a passo no README.md).
//
// Abas necessárias (nomes exatos):
//   "Usuarios" — login | pin              (quem pode usar o coletor)
//   "Leituras" — data/hora do bipe | login | transportadora | código | turno
//
// Caminho de uma leitura:
//   coletor (index.html) --POST com JSON--> doPost() --> tratar() --> nova linha em "Leituras"
// =============================================================================

// -----------------------------------------------------------------------------
// tratar(dados, usuarios): a regra de negócio, sem tocar na planilha.
//   dados:    o que o coletor mandou ({ acao, login, pin, transportadora, codigo, bipadoEm, turno })
//   usuarios: o conteúdo da aba "Usuarios" (lista de linhas)
// Devolve { ok: true } / { ok: true, linha: [...] } ou { ok: false, erro }.
// Separada do doPost para poder ser testada no computador (tests/code.test.js).
// -----------------------------------------------------------------------------
function tratar(dados, usuarios) {
  const login = String(dados.login || '').trim();
  const pin = String(dados.pin || '').trim();
  // Toda chamada (login ou leitura) confere usuário e PIN na aba "Usuarios".
  // slice(1): pula o cabeçalho; String() porque o Sheets devolve PIN numérico como número.
  const valido = login && usuarios.slice(1).some(u => String(u[0]).trim() === login && String(u[1]).trim() === pin);
  if (!valido) return { ok: false, erro: 'Login inválido' };
  // Tela de login: só queria saber se o usuário/PIN existem.
  if (dados.acao === 'login') return { ok: true };
  if (dados.acao !== 'leitura') return { ok: false, erro: 'Ação desconhecida' };

  // Leitura de pacote: confere os campos obrigatórios.
  const codigo = String(dados.codigo || '').trim();
  const transportadora = String(dados.transportadora || '').trim();
  if (!codigo) return { ok: false, erro: 'Código vazio' };
  if (!transportadora) return { ok: false, erro: 'Escolha a transportadora' };
  // Hora do bipe vem do coletor (leitura pode ter ficado na fila); inválida = hora de chegada.
  const bipe = new Date(dados.bipadoEm);
  const quando = isNaN(bipe.getTime()) ? new Date() : bipe;
  // Só aceita T1 ou T2; qualquer outra coisa vira célula vazia.
  const turno = dados.turno === 'T1' || dados.turno === 'T2' ? dados.turno : '';
  // Apóstrofo: o Sheets guarda como texto (não perde zeros à esquerda nem vira fórmula).
  // A ordem abaixo é a ordem das colunas A, B, C, D, E da aba "Leituras".
  return { ok: true, linha: [quando, login, transportadora, "'" + codigo, turno] };
}

// -----------------------------------------------------------------------------
// doPost(e): o Google chama esta função toda vez que o coletor faz um POST
// na URL do App da Web (a URL que termina em /exec).
// -----------------------------------------------------------------------------
function doPost(e) {
  let resposta;
  // Trava: com vários coletores enviando juntos, deixa UMA gravação por vez,
  // para nenhuma linha se perder ou sobrescrever outra.
  const trava = LockService.getScriptLock();
  try {
    // Espera até 10 s pela vez; se não conseguir, cai no catch abaixo.
    trava.waitLock(10000);
    const planilha = SpreadsheetApp.getActiveSpreadsheet();
    const usuarios = planilha.getSheetByName('Usuarios').getDataRange().getValues();
    // e.postData.contents é o texto JSON que o coletor mandou.
    resposta = tratar(JSON.parse(e.postData.contents), usuarios);
    if (resposta.linha) {
      // Acrescenta a leitura como nova linha no fim da aba "Leituras".
      planilha.getSheetByName('Leituras').appendRow(resposta.linha);
      delete resposta.linha; // o coletor não precisa receber a linha de volta
    }
  } catch (err) {
    // Qualquer falha aqui (trava demorou, Google instável...) é tratada como
    // passageira: tentarDeNovo faz o coletor manter a leitura na fila.
    resposta = { ok: false, erro: 'Erro na planilha: ' + err.message, tentarDeNovo: true };
  } finally {
    trava.releaseLock(); // libera a vez para o próximo coletor
  }
  // Responde em JSON para o coletor saber se deu certo.
  return ContentService.createTextOutput(JSON.stringify(resposta)).setMimeType(ContentService.MimeType.JSON);
}

// Só existe para os testes no Node; dentro do Google esta linha não faz nada.
if (typeof module !== 'undefined') module.exports = { tratar };
