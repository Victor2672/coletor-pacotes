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

test('leitura válida devolve linha de 4 colunas', () => {
  const r = tratar({ acao: 'leitura', login: 'ana', pin: '1234', transportadora: 'Jadlog', codigo: ' BR123 ' }, usuarios);
  assert.equal(r.ok, true);
  assert.ok(r.linha[0] instanceof Date);
  assert.deepEqual(r.linha.slice(1), ['ana', 'Jadlog', "'BR123"]);
});

test('ação desconhecida dá erro', () => {
  assert.equal(tratar({ acao: 'x', login: 'ana', pin: '1234' }, usuarios).ok, false);
});
