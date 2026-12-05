// Cole este arquivo no Apps Script da planilha (Extensões > Apps Script).
// Abas necessárias: "Usuarios" (login | pin) e "Leituras" (data/hora do bipe | login | transportadora | código | turno).

function tratar(dados, usuarios) {
  const login = String(dados.login || '').trim();
  const pin = String(dados.pin || '').trim();
  // slice(1): pula o cabeçalho; String() porque o Sheets devolve PIN numérico como número.
  const valido = login && usuarios.slice(1).some(u => String(u[0]).trim() === login && String(u[1]).trim() === pin);
  if (!valido) return { ok: false, erro: 'Login inválido' };
  if (dados.acao === 'login') return { ok: true };
  if (dados.acao !== 'leitura') return { ok: false, erro: 'Ação desconhecida' };

  const codigo = String(dados.codigo || '').trim();
  const transportadora = String(dados.transportadora || '').trim();
  if (!codigo) return { ok: false, erro: 'Código vazio' };
  if (!transportadora) return { ok: false, erro: 'Escolha a transportadora' };
  // Hora do bipe vem do coletor (leitura pode ter ficado na fila); inválida = hora de chegada.
  const bipe = new Date(dados.bipadoEm);
  const quando = isNaN(bipe.getTime()) ? new Date() : bipe;
  const turno = dados.turno === 'T1' || dados.turno === 'T2' ? dados.turno : '';
  // Apóstrofo: o Sheets guarda como texto (não perde zeros à esquerda nem vira fórmula).
  return { ok: true, linha: [quando, login, transportadora, "'" + codigo, turno] };
}

function doPost(e) {
  let resposta;
  const trava = LockService.getScriptLock();
  try {
    trava.waitLock(10000);
    const planilha = SpreadsheetApp.getActiveSpreadsheet();
    const usuarios = planilha.getSheetByName('Usuarios').getDataRange().getValues();
    resposta = tratar(JSON.parse(e.postData.contents), usuarios);
    if (resposta.linha) {
      planilha.getSheetByName('Leituras').appendRow(resposta.linha);
      delete resposta.linha;
    }
  } catch (err) {
    resposta = { ok: false, erro: 'Erro na planilha: ' + err.message, tentarDeNovo: true };
  } finally {
    trava.releaseLock();
  }
  return ContentService.createTextOutput(JSON.stringify(resposta)).setMimeType(ContentService.MimeType.JSON);
}

if (typeof module !== 'undefined') module.exports = { tratar };
