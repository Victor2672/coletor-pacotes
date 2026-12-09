// Testes de apps-script/Code.gs: só a função tratar(), que decide o que vira linha na planilha.
// `usuarios` imita a aba "Usuarios" como o Google a entrega (cabeçalho + linhas, PIN pode ser número).
// Cobrem: login certo/errado, campos obrigatórios, linha de 5 colunas (hora do bipe + turno) e
// proteção contra hora/turno inválidos.
const test = require('node:test');
const assert = require('node:assert/strict');
const { tratar } = require('../apps-script/Code.gs');

// Como a aba Usuarios chega do getValues(): cabeçalho + linhas; PIN pode vir número.
const usuarios = [['login', 'pin'], ['ana', 1234], ['bruno', '0007']];

test('login certo e errado; PIN comparado como texto', () => {
  assert.deepEqual(tratar({ acao: 'login', login: 'ana', pin: '1234' }, usuarios), { ok: true });
  assert.deepEqual(tratar({ acao: 'login', login: 'bruno', pin: '0007' }, usuarios), { ok: true });
  assert.deepEqual(tratar({ acao: 'login', login: 'ana', pin: '9999' }, usuarios), { ok: false, erro: 'Login inválido' });
  assert.deepEqual(tratar({ acao: 'login', login: 'login', pin: 'pin' }, usuarios), { ok: false, erro: 'Login inválido' });
});

test('leitura sem código ou transportadora dá erro', () => {
  const base = { acao: 'leitura', login: 'ana', pin: '1234', transportadora: 'Jadlog' };
  assert.equal(tratar({ ...base, codigo: ' ' }, usuarios).ok, false);
  assert.equal(tratar({ ...base, transportadora: '', codigo: 'X1' }, usuarios).ok, false);
});

test('leitura válida devolve linha de 5 colunas com hora do bipe e turno', () => {
  const r = tratar({ acao: 'leitura', login: 'ana', pin: '1234', transportadora: 'Jadlog', codigo: ' BR123 ', bipadoEm: '2026-12-05T18:30:00.000Z', turno: 'T2' }, usuarios);
  assert.equal(r.ok, true);
  assert.equal(r.linha[0].toISOString(), '2026-12-05T18:30:00.000Z');
  assert.deepEqual(r.linha.slice(1), ['ana', 'Jadlog', "'BR123", 'T2']);
});

test('hora do bipe inválida ou ausente usa a hora do servidor; turno fora de T1/T2 fica vazio', () => {
  const base = { acao: 'leitura', login: 'ana', pin: '1234', transportadora: 'Jadlog', codigo: 'X' };
  const antes = Date.now();
  for (const extra of [{}, { bipadoEm: 'lixo', turno: '=HACK()' }]) {
    const r = tratar({ ...base, ...extra }, usuarios);
    assert.ok(r.linha[0].getTime() >= antes);
    assert.equal(r.linha[4], '');
  }
});

test('ação desconhecida dá erro', () => {
  assert.equal(tratar({ acao: 'x', login: 'ana', pin: '1234' }, usuarios).ok, false);
});
