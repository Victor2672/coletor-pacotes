// Testes de fila.js (rodar: node --test tests/*.test.js).
// Cada test('descrição', ...) descreve uma regra; se uma regra quebrar, o nome dela aparece no erro.
// Cobrem: validar (vazio/repetido), a fila (ordem, persistência, queda de rede, PIN recusado,
// envio concorrente, erro passageiro), remover em lote, turno (15:00) e histórico (limite de 50).
// storageFalso() imita o localStorage em memória, para testar sem navegador.
const test = require('node:test');
const assert = require('node:assert/strict');
const { validar, criarFila } = require('../fila.js');

function storageFalso() {
  const d = {};
  return { getItem: k => (k in d ? d[k] : null), setItem: (k, v) => { d[k] = String(v); } };
}

test('validar: vazio, espaços, repetido', () => {
  assert.deepEqual(validar('   ', null), { ok: false, erro: 'Código vazio' });
  assert.deepEqual(validar('  ABC\n', null), { ok: true, codigo: 'ABC' });
  assert.deepEqual(validar('ABC', 'ABC'), { ok: false, erro: 'Código repetido' });
  assert.deepEqual(validar('XYZ', 'ABC'), { ok: true, codigo: 'XYZ' });
});

test('fila envia em ordem e esvazia', async () => {
  const enviados = [];
  const f = criarFila(storageFalso(), async it => { enviados.push(it.codigo); return { ok: true }; });
  f.adicionar({ codigo: 'A' }); f.adicionar({ codigo: 'B' });
  assert.deepEqual(await f.processar(), { enviados: 2 });
  assert.deepEqual(enviados, ['A', 'B']);
  assert.equal(f.tamanho(), 0);
});

test('fila persiste entre instâncias (recarregar página)', () => {
  const s = storageFalso();
  criarFila(s, async () => ({ ok: true })).adicionar({ codigo: 'A' });
  assert.equal(criarFila(s, async () => ({ ok: true })).tamanho(), 1);
});

test('rede caída mantém item e para', async () => {
  let chamadas = 0;
  const f = criarFila(storageFalso(), async () => { chamadas++; throw new Error('offline'); });
  f.adicionar({ codigo: 'A' }); f.adicionar({ codigo: 'B' });
  const r = await f.processar();
  assert.equal(r.enviados, 0);
  assert.match(r.erro, /offline/);
  assert.equal(chamadas, 1);
  assert.equal(f.tamanho(), 2);
});

test('{ok:false} remove item e marca fatal', async () => {
  const f = criarFila(storageFalso(), async () => ({ ok: false, erro: 'Login inválido' }));
  f.adicionar({ codigo: 'A' }); f.adicionar({ codigo: 'B' });
  assert.deepEqual(await f.processar(), { enviados: 0, erro: 'Login inválido', fatal: true, item: { codigo: 'A' } });
  assert.equal(f.tamanho(), 1);
});

test('processar concorrente não envia duas vezes', async () => {
  const enviados = [];
  const f = criarFila(storageFalso(), async it => { enviados.push(it.codigo); await new Promise(r => setTimeout(r, 5)); return { ok: true }; });
  f.adicionar({ codigo: 'A' });
  await Promise.all([f.processar(), f.processar()]);
  assert.deepEqual(enviados, ['A']);
});

test('erro passageiro da planilha (tentarDeNovo) mantém item', async () => {
  const f = criarFila(storageFalso(), async () => ({ ok: false, erro: 'Erro na planilha: ocupada', tentarDeNovo: true }));
  f.adicionar({ codigo: 'A' });
  const r = await f.processar();
  assert.equal(r.fatal, undefined);
  assert.equal(f.tamanho(), 1);
});

test('remover(filtro) tira de uma vez os itens com PIN antigo e devolve quantos', () => {
  const f = criarFila(storageFalso(), async () => ({ ok: true }));
  f.adicionar({ login: 'ana', pin: '1', codigo: 'A' });
  f.adicionar({ login: 'bia', pin: '2', codigo: 'B' });
  f.adicionar({ login: 'ana', pin: '1', codigo: 'C' });
  assert.equal(f.remover(it => it.login === 'ana' && it.pin === '1'), 2);
  assert.equal(f.tamanho(), 1);
});

const { turno, criarHistorico } = require('../fila.js');

test('turno: a partir das 15:00 é T2, antes é T1', () => {
  assert.equal(turno(new Date(2026, 11, 5, 14, 59)), 'T1');
  assert.equal(turno(new Date(2026, 11, 5, 15, 0)), 'T2');
  assert.equal(turno(new Date(2026, 11, 5, 23, 30)), 'T2');
  assert.equal(turno(new Date(2026, 11, 5, 6, 0)), 'T1');
});

test('histórico guarda só os 50 últimos, mais novo primeiro, e persiste', () => {
  const s = storageFalso();
  const h = criarHistorico(s);
  for (let i = 1; i <= 55; i++) h.adicionar({ codigo: 'C' + i });
  const l = criarHistorico(s).listar();
  assert.equal(l.length, 50);
  assert.equal(l[0].codigo, 'C55');
  assert.equal(l[49].codigo, 'C6');
});
