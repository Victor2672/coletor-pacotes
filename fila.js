// =============================================================================
// fila.js — a "inteligência" do coletor, separada da tela.
//
// Aqui ficam as regras que não dependem de botões nem de HTML:
//   - validar(): confere o código bipado (vazio? repetido?)
//   - criarFila(): guarda as leituras no aparelho e envia uma por vez para a planilha
//   - turno(): diz se a hora é T1 ou T2
//   - criarHistorico(): guarda os últimos 50 pacotes para a lista da tela
//
// Por que separado do index.html? Porque assim dá para testar tudo no computador
// com `node --test tests/*.test.js`, sem abrir navegador nem coletor.
// =============================================================================

// A função "embrulhada" (function () { ... })() evita que as variáveis daqui
// se misturem com as do index.html. Só o que está em `api`, no fim, fica visível.
(function () {
  // Nome da "gaveta" no localStorage do navegador onde a fila fica guardada.
  // localStorage sobrevive a fechar a página e a reiniciar o coletor.
  const CHAVE = 'fila-coletor';

  // ---------------------------------------------------------------------------
  // validar(codigo, ultimo)
  // Recebe o texto que o leitor escreveu e o último código aceito.
  // Devolve { ok: true, codigo } quando pode enviar, ou { ok: false, erro }.
  // ---------------------------------------------------------------------------
  function validar(codigo, ultimo) {
    // trim() tira espaços e quebras de linha que alguns leitores mandam junto.
    const c = String(codigo || '').trim();
    if (!c) return { ok: false, erro: 'Código vazio' };
    // Mesmo código duas vezes seguidas = provavelmente o operador bipou de novo sem querer.
    if (c === ultimo) return { ok: false, erro: 'Código repetido' };
    return { ok: true, codigo: c };
  }

  // ---------------------------------------------------------------------------
  // criarFila(storage, enviar)
  //   storage: onde guardar (no navegador é o localStorage; nos testes, um falso)
  //   enviar:  função que manda UM item para a planilha e devolve a resposta
  //
  // Como funciona:
  //   1. adicionar() coloca a leitura no fim da fila (já salva no aparelho).
  //   2. processar() manda o PRIMEIRO item; só tira da fila quando a planilha
  //      confirma. Repete até a fila esvaziar ou dar erro.
  //   3. Se a internet falhar, o item continua na fila e é reenviado depois.
  // ---------------------------------------------------------------------------
  function criarFila(storage, enviar) {
    // A fila é guardada como texto JSON: lemos e gravamos a lista inteira.
    const ler = () => JSON.parse(storage.getItem(CHAVE) || '[]');
    const gravar = itens => storage.setItem(CHAVE, JSON.stringify(itens));
    // Guarda o envio em andamento, para não rodar dois ao mesmo tempo.
    let rodando = null;

    async function rodar() {
      let enviados = 0;
      while (ler().length) {
        const item = ler()[0]; // sempre o mais antigo primeiro (ordem do bipe)
        let r;
        try {
          r = await enviar(item);
        } catch (e) {
          // Sem internet ou planilha não respondeu em 15 s: para aqui e
          // deixa o item na fila para a próxima tentativa.
          return { enviados, erro: e.message || 'Falha de rede' }; // item fica na fila
        }
        // A planilha respondeu, mas com erro passageiro (ocupada, falha do Google):
        // também deixa o item na fila.
        if (!r.ok && r.tentarDeNovo) return { enviados, erro: r.erro }; // item fica na fila
        // Daqui para baixo a planilha deu a resposta final sobre este item,
        // então ele sai da fila (gravado com sucesso ou recusado de vez).
        gravar(ler().slice(1));
        // Recusado de vez (ex.: PIN trocado): avisa a tela qual item foi.
        if (!r.ok) return { enviados, erro: r.erro || 'Erro na planilha', fatal: true, item };
        enviados++;
      }
      return { enviados };
    }

    return {
      // Coloca uma leitura no fim da fila.
      adicionar(item) { gravar(ler().concat([item])); },
      // Quantas leituras ainda não foram para a planilha ("na fila: N" na tela).
      tamanho() { return ler().length; },
      // Tira da fila todos os itens que o filtro aprovar; devolve quantos saíram.
      // Usado quando um PIN é recusado: some com todas as leituras daquele PIN.
      remover(filtro) {
        const antes = ler();
        const resto = antes.filter(it => !filtro(it));
        gravar(resto);
        return antes.length - resto.length;
      },
      // Enter e o timer podem chamar ao mesmo tempo: reaproveita a execução em curso.
      // Assim a mesma leitura nunca é enviada duas vezes por este aparelho.
      processar() {
        if (!rodando) rodando = rodar().finally(() => { rodando = null; });
        return rodando;
      },
    };
  }

  // ---------------------------------------------------------------------------
  // turno(data): turno pela hora do coletor. 15:00 em diante = T2, antes = T1.
  // ---------------------------------------------------------------------------
  function turno(data) { return data.getHours() >= 15 ? 'T2' : 'T1'; }

  // ---------------------------------------------------------------------------
  // criarHistorico(storage, max): lista dos últimos `max` (50) pacotes bipados,
  // o mais novo primeiro. Fica salva no aparelho (sobrevive a recarregar).
  // É só para mostrar na tela; não tem nada a ver com o envio à planilha.
  // ---------------------------------------------------------------------------
  function criarHistorico(storage, max = 50) {
    const listar = () => JSON.parse(storage.getItem('historico-coletor') || '[]');
    return {
      listar,
      // Coloca o novo no topo e corta o que passar de `max`.
      adicionar(item) { storage.setItem('historico-coletor', JSON.stringify([item].concat(listar()).slice(0, max))); },
    };
  }

  // O que este arquivo "exporta":
  //   - no Node (testes): via module.exports
  //   - no navegador: como window.Fila (o index.html usa Fila.validar etc.)
  const api = { validar, criarFila, turno, criarHistorico };
  if (typeof module !== 'undefined') module.exports = api;
  else window.Fila = api;
})();
