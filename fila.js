// Lógica da fila do coletor: sem DOM, testável no Node (tests/fila.test.js).
(function () {
  const CHAVE = 'fila-coletor';

  function validar(codigo, ultimo) {
    const c = String(codigo || '').trim();
    if (!c) return { ok: false, erro: 'Código vazio' };
    if (c === ultimo) return { ok: false, erro: 'Código repetido' };
    return { ok: true, codigo: c };
  }

  function criarFila(storage, enviar) {
    const ler = () => JSON.parse(storage.getItem(CHAVE) || '[]');
    const gravar = itens => storage.setItem(CHAVE, JSON.stringify(itens));
    let rodando = null;

    async function rodar() {
      let enviados = 0;
      while (ler().length) {
        const item = ler()[0];
        let r;
        try {
          r = await enviar(item);
        } catch (e) {
          return { enviados, erro: e.message || 'Falha de rede' }; // item fica na fila
        }
        if (!r.ok && r.tentarDeNovo) return { enviados, erro: r.erro }; // item fica na fila
        gravar(ler().slice(1));
        if (!r.ok) return { enviados, erro: r.erro || 'Erro na planilha', fatal: true, item };
        enviados++;
      }
      return { enviados };
    }

    return {
      adicionar(item) { gravar(ler().concat([item])); },
      tamanho() { return ler().length; },
      remover(filtro) {
        const antes = ler();
        const resto = antes.filter(it => !filtro(it));
        gravar(resto);
        return antes.length - resto.length;
      },
      // Enter e o timer podem chamar ao mesmo tempo: reaproveita a execução em curso.
      processar() {
        if (!rodando) rodando = rodar().finally(() => { rodando = null; });
        return rodando;
      },
    };
  }

  const api = { validar, criarFila };
  if (typeof module !== 'undefined') module.exports = api;
  else window.Fila = api;
})();
