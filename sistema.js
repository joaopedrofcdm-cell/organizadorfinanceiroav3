// ORGANIZADOR FINANCEIRO PESSOAL - AV3
// Para executar: node sistema.js

let readline = require("readline");
let rl = readline.createInterface(process.stdin, process.stdout);

function perguntar(texto) {
  return new Promise(function (resolve) {
    rl.question(texto, function (resposta) {
      resolve(resposta.trim());
    });
  });
}

// ===== DADOS =====

// Categorias: [id, nome, tipo, limite mensal]
let categorias = [
  [1, "Salário", "receita", 0],
  [2, "Outras receitas", "receita", 0],
  [3, "Alimentação", "despesa", 800],
  [4, "Moradia", "despesa", 1500],
  [5, "Transporte", "despesa", 400],
  [6, "Lazer", "despesa", 300]
];

// Lançamentos: [id, descrição, valor, tipo, id da categoria, status, mês]
let transacoes = [];

let proximoIdCategoria = 7;
let proximoIdTransacao = 1;

// ===== BUSCA E ORDENAÇÃO =====

// Retorna a posição do ID na matriz, ou -1
function buscarIndice(matriz, id) {
  for (let i = 0; i < matriz.length; i++) {
    if (matriz[i][0] === id) {
      return i;
    }
  }
  return -1;
}

// Retorna uma nova matriz sem a linha informada
function removerLinha(matriz, indiceRemover) {
  let novaMatriz = [];
  for (let i = 0; i < matriz.length; i++) {
    if (i !== indiceRemover) {
      novaMatriz[novaMatriz.length] = matriz[i];
    }
  }
  return novaMatriz;
}

// Ordena do maior para o menor valor (Selection Sort)
function ordenarPorValor(matriz) {
  let copia = [];
  for (let i = 0; i < matriz.length; i++) {
    copia[i] = matriz[i];
  }

  for (let i = 0; i < copia.length - 1; i++) {
    let maior = i;
    for (let j = i + 1; j < copia.length; j++) {
      if (copia[j][2] > copia[maior][2]) {
        maior = j;
      }
    }
    let temporario = copia[i];
    copia[i] = copia[maior];
    copia[maior] = temporario;
  }

  return copia;
}

// Retorna o mês atual (AAAA-MM)
function mesAtual() {
  let hoje = new Date();
  let mes = hoje.getMonth() + 1;
  if (mes < 10) {
    return hoje.getFullYear() + "-0" + mes;
  }
  return hoje.getFullYear() + "-" + mes;
}

// ===== VALIDAÇÕES E REGRAS =====
// Retornam "" se estiver tudo certo, ou a mensagem de erro

// Valida uma nova categoria
function validarCategoria(nome, tipo, limite) {
  if (nome === "" || (tipo !== "receita" && tipo !== "despesa")) {
    return "Nome vazio ou tipo inválido (use 'receita' ou 'despesa').";
  } else if (isNaN(limite) || limite < 0) {
    return "O limite mensal precisa ser um número maior ou igual a zero.";
  } else if (tipo === "despesa" && limite === 0) {
    return "Categorias de despesa exigem um limite mensal maior que zero.";
  }

  // Não permite nome repetido
  for (let i = 0; i < categorias.length; i++) {
    if (categorias[i][1].toLowerCase() === nome.toLowerCase()) {
      return "Já existe uma categoria chamada '" + nome + "'.";
    }
  }
  return "";
}

// Valida um novo lançamento
function validarTransacao(descricao, valor, tipo, status, mes, indiceCategoria) {
  if (descricao === "" || isNaN(valor) || valor <= 0) {
    return "Descrição vazia ou valor inválido (informe um número maior que zero).";
  } else if (status !== "pago" && status !== "pendente") {
    return "Status inválido (use 'pago' ou 'pendente').";
  } else if (mes.length !== 7 || mes[4] !== "-") {
    return "Mês inválido (use o formato AAAA-MM, ex.: 2026-12).";
  } else if (indiceCategoria === -1) {
    return "A categoria informada não existe.";
  } else if (categorias[indiceCategoria][2] !== tipo) {
    return "Incompatibilidade: a categoria '" + categorias[indiceCategoria][1] +
           "' aceita apenas '" + categorias[indiceCategoria][2] + "'.";
  } else {
    return "";
  }
}

// Situação do orçamento da categoria
function avaliarOrcamento(totalGasto, limite) {
  if (limite <= 0) {
    return "SEM LIMITE";
  } else if (totalGasto > limite) {
    return "ORÇAMENTO EXCEDIDO";
  } else if (totalGasto >= limite * 0.8) {
    return "ALERTA (80% ou mais do limite)";
  } else {
    return "DENTRO DO LIMITE";
  }
}

// Diagnóstico da saúde financeira
function diagnosticar(receitasPagas, despesasPagas, despesasPendentes) {
  let saldo = receitasPagas - despesasPagas;

  if (receitasPagas === 0 && despesasPagas === 0) {
    return "NEUTRO (sem movimentações pagas)";
  } else if (saldo < 0) {
    return "CRÍTICO (gastos pagos maiores que o saldo recebido)";
  } else if (despesasPendentes > saldo || saldo < receitasPagas * 0.1) {
    return "ATENÇÃO (gastos pendentes maiores que o caixa ou sobra menor que 10%)";
  } else {
    return "SAUDÁVEL (caixa positivo e suficiente para os gastos pendentes)";
  }
}

// ===== CÁLCULOS =====

// Soma os lançamentos de um tipo ("todos" = sem filtro)
function somarTransacoes(tipo, status, mes) {
  let soma = 0;
  for (let i = 0; i < transacoes.length; i++) {
    let statusOk = status === "todos" || transacoes[i][5] === status;
    let mesOk = mes === "todos" || transacoes[i][6] === mes;
    if (transacoes[i][3] === tipo && statusOk && mesOk) {
      soma = soma + transacoes[i][2];
    }
  }
  return soma;
}

// Retorna [quantidade, total] de uma categoria
function resumirCategoria(idCategoria, mes) {
  let quantidade = 0;
  let total = 0;
  for (let i = 0; i < transacoes.length; i++) {
    let mesOk = mes === "todos" || transacoes[i][6] === mes;
    if (transacoes[i][4] === idCategoria && mesOk) {
      quantidade = quantidade + 1;
      total = total + transacoes[i][2];
    }
  }
  return [quantidade, total];
}

// Retorna a posição do maior ou menor lançamento, ou -1
function encontrarExtremo(tipo, mes, buscarMaior) {
  let posicao = -1;
  for (let i = 0; i < transacoes.length; i++) {
    let mesOk = mes === "todos" || transacoes[i][6] === mes;
    if (transacoes[i][3] === tipo && mesOk) {
      if (posicao === -1) {
        posicao = i;
      } else if (buscarMaior && transacoes[i][2] > transacoes[posicao][2]) {
        posicao = i;
      } else if (!buscarMaior && transacoes[i][2] < transacoes[posicao][2]) {
        posicao = i;
      }
    }
  }
  return posicao;
}

// ===== EXIBIÇÃO =====

function formatarMoeda(valor) {
  return "R$ " + valor.toFixed(2).replace(".", ",");
}

// Barra de progresso com 20 blocos
function gerarBarra(percentual) {
  let barra = "[";
  for (let i = 1; i <= 20; i++) {
    if (i * 5 <= percentual) {
      barra = barra + "█";
    } else {
      barra = barra + "░";
    }
  }
  return barra + "]";
}

function mostrarTransacao(linha) {
  let indiceCategoria = buscarIndice(categorias, linha[4]);
  let nomeCategoria = "?";
  if (indiceCategoria !== -1) {
    nomeCategoria = categorias[indiceCategoria][1];
  }
  let rotulo = "GASTO ";
  if (linha[3] === "receita") {
    rotulo = "SALDO ";
  }
  console.log("#" + linha[0] + " | " + rotulo + "| " + linha[6] + " | " + linha[1] + " | " +
              formatarMoeda(linha[2]) + " | " + nomeCategoria + " | " + linha[5]);
}

function listarCategorias() {
  console.log("\n--- CATEGORIAS ---");
  for (let i = 0; i < categorias.length; i++) {
    let limite = "sem limite";
    if (categorias[i][3] > 0) {
      limite = "limite: " + formatarMoeda(categorias[i][3]);
    }
    console.log("#" + categorias[i][0] + " | " + categorias[i][1] + " | " + categorias[i][2] + " | " + limite);
  }
}

// ===== OPÇÕES DO MENU =====

// tipo: "receita" (saldo) ou "despesa" (gasto)
async function adicionarLancamento(tipo) {
  let quantidade = 0;
  console.log("\nCategorias de " + tipo + ":");
  for (let i = 0; i < categorias.length; i++) {
    if (categorias[i][2] === tipo) {
      console.log("#" + categorias[i][0] + " | " + categorias[i][1]);
      quantidade = quantidade + 1;
    }
  }
  if (quantidade === 0) {
    console.log("Nenhuma categoria de " + tipo + ". Cadastre uma na opção 3 do menu.");
    return;
  }

  let idCategoria = Number(await perguntar("ID da categoria: "));
  let descricao = await perguntar("Descrição: ");
  let valor = Number((await perguntar("Valor (ex.: 45,90): ")).replace(",", "."));
  let status = (await perguntar("Já foi pago/recebido? (pago/pendente): ")).toLowerCase();
  let mes = await perguntar("Mês (AAAA-MM, ENTER = " + mesAtual() + "): ");
  if (mes === "") {
    mes = mesAtual();
  }

  let indiceCategoria = buscarIndice(categorias, idCategoria);
  let erro = validarTransacao(descricao, valor, tipo, status, mes, indiceCategoria);
  if (erro !== "") {
    console.log("Erro: " + erro);
    return;
  }

  transacoes[transacoes.length] = [proximoIdTransacao, descricao, valor, tipo, idCategoria, status, mes];
  if (tipo === "receita") {
    console.log("Saldo adicionado com sucesso (ID " + proximoIdTransacao + ").");
  } else {
    console.log("Gasto adicionado com sucesso (ID " + proximoIdTransacao + ").");
  }
  proximoIdTransacao = proximoIdTransacao + 1;
}

async function adicionarCategoria() {
  let nome = await perguntar("Nome da categoria: ");
  let tipo = (await perguntar("Tipo (receita/despesa): ")).toLowerCase();
  let limite = 0;
  if (tipo === "despesa") {
    limite = Number((await perguntar("Limite mensal de gasto (ex.: 500): ")).replace(",", "."));
  }

  let erro = validarCategoria(nome, tipo, limite);
  if (erro !== "") {
    console.log("Erro: " + erro);
    return;
  }

  categorias[categorias.length] = [proximoIdCategoria, nome, tipo, limite];
  console.log("Categoria cadastrada com sucesso (ID " + proximoIdCategoria + ").");
  proximoIdCategoria = proximoIdCategoria + 1;
}

async function verExtrato() {
  if (transacoes.length === 0) {
    console.log("\nNenhum lançamento ainda. Use as opções 1 e 2 para começar.");
    return;
  }

  console.log("Filtros (deixe em branco para mostrar todos):");
  let tipo = (await perguntar("Tipo (receita/despesa): ")).toLowerCase();
  let status = (await perguntar("Status (pago/pendente): ")).toLowerCase();
  let mes = await perguntar("Mês (AAAA-MM): ");

  let encontrados = 0;
  console.log("");
  for (let i = 0; i < transacoes.length; i++) {
    let tipoOk = tipo === "" || transacoes[i][3] === tipo;
    let statusOk = status === "" || transacoes[i][5] === status;
    let mesOk = mes === "" || transacoes[i][6] === mes;
    if (tipoOk && statusOk && mesOk) {
      mostrarTransacao(transacoes[i]);
      encontrados = encontrados + 1;
    }
  }
  console.log("Total encontrado: " + encontrados + " lançamento(s).");
}

async function marcarComoPago() {
  let pendentes = 0;
  console.log("\n--- LANÇAMENTOS PENDENTES ---");
  for (let i = 0; i < transacoes.length; i++) {
    if (transacoes[i][5] === "pendente") {
      mostrarTransacao(transacoes[i]);
      pendentes = pendentes + 1;
    }
  }
  if (pendentes === 0) {
    console.log("Nenhum lançamento pendente.");
    return;
  }

  let id = Number(await perguntar("ID do lançamento a marcar como pago/recebido: "));
  let indice = buscarIndice(transacoes, id);

  // Só lançamentos pendentes podem ser pagos
  if (indice === -1) {
    console.log("Erro: Lançamento não encontrado.");
  } else if (transacoes[indice][5] === "pago") {
    console.log("Erro: Esse lançamento já está pago.");
  } else {
    transacoes[indice][5] = "pago";
    console.log("Lançamento #" + id + " marcado como pago.");
  }
}

async function excluirLancamento() {
  if (transacoes.length === 0) {
    console.log("\nNenhum lançamento para excluir.");
    return;
  }
  for (let i = 0; i < transacoes.length; i++) {
    mostrarTransacao(transacoes[i]);
  }

  let id = Number(await perguntar("ID do lançamento a excluir: "));
  let indice = buscarIndice(transacoes, id);
  if (indice === -1) {
    console.log("Erro: Lançamento não encontrado.");
  } else {
    console.log("Lançamento '" + transacoes[indice][1] + "' excluído.");
    transacoes = removerLinha(transacoes, indice);
  }
}

async function excluirCategoria() {
  listarCategorias();
  let id = Number(await perguntar("ID da categoria a excluir: "));
  let indice = buscarIndice(categorias, id);
  let vinculados = resumirCategoria(id, "todos")[0];

  // Não exclui categoria com lançamentos
  if (indice === -1) {
    console.log("Erro: Categoria não encontrada.");
  } else if (vinculados > 0) {
    console.log("Erro: Exclusão bloqueada, existem " + vinculados + " lançamento(s) nessa categoria.");
  } else {
    console.log("Categoria '" + categorias[indice][1] + "' excluída.");
    categorias = removerLinha(categorias, indice);
  }
}

async function gerarRelatorio() {
  let mes = await perguntar("Mês do relatório (AAAA-MM, ENTER = todos os meses): ");
  if (mes === "") {
    mes = "todos";
  }

  let receitasPagas = somarTransacoes("receita", "pago", mes);
  let receitasPendentes = somarTransacoes("receita", "pendente", mes);
  let despesasPagas = somarTransacoes("despesa", "pago", mes);
  let despesasPendentes = somarTransacoes("despesa", "pendente", mes);
  let totalDespesas = despesasPagas + despesasPendentes;

  console.log("\n========== RELATÓRIO (" + mes + ") ==========");
  console.log("Saldo recebido:     " + formatarMoeda(receitasPagas));
  console.log("Saldo a receber:    " + formatarMoeda(receitasPendentes));
  console.log("Gastos pagos:       " + formatarMoeda(despesasPagas));
  console.log("Gastos pendentes:   " + formatarMoeda(despesasPendentes));
  console.log("Saldo em caixa:     " + formatarMoeda(receitasPagas - despesasPagas));

  // Maior e menor valores
  let maiorGasto = encontrarExtremo("despesa", mes, true);
  let menorGasto = encontrarExtremo("despesa", mes, false);
  let maiorReceita = encontrarExtremo("receita", mes, true);
  if (maiorGasto !== -1) {
    console.log("\nMaior gasto: " + transacoes[maiorGasto][1] + " (" + formatarMoeda(transacoes[maiorGasto][2]) + ")");
    console.log("Menor gasto: " + transacoes[menorGasto][1] + " (" + formatarMoeda(transacoes[menorGasto][2]) + ")");
  }
  if (maiorReceita !== -1) {
    console.log("Maior entrada: " + transacoes[maiorReceita][1] + " (" + formatarMoeda(transacoes[maiorReceita][2]) + ")");
  }

  // Orçamento por categoria
  console.log("\n--- ORÇAMENTO POR CATEGORIA ---");
  for (let i = 0; i < categorias.length; i++) {
    if (categorias[i][2] === "despesa") {
      let resumo = resumirCategoria(categorias[i][0], mes);
      let usoDoLimite = (resumo[1] / categorias[i][3]) * 100;
      let participacao = 0;
      if (totalDespesas > 0) {
        participacao = (resumo[1] / totalDespesas) * 100;
      }
      console.log(categorias[i][1] + " (" + resumo[0] + " lançamento(s))");
      console.log("  " + gerarBarra(usoDoLimite) + " " + usoDoLimite.toFixed(0) + "% de " +
                  formatarMoeda(categorias[i][3]) + " | gasto: " + formatarMoeda(resumo[1]));
      console.log("  Situação: " + avaliarOrcamento(resumo[1], categorias[i][3]) +
                  " | " + participacao.toFixed(1).replace(".", ",") + "% dos gastos");
    }
  }

  console.log("\nDiagnóstico: " + diagnosticar(receitasPagas, despesasPagas, despesasPendentes));
}

// ===== MENU PRINCIPAL =====

async function main() {
  let opcao = "";
  console.log("Bem-vindo ao Organizador Financeiro!");

  while (opcao !== "0") {
    let saldoAtual = somarTransacoes("receita", "pago", "todos") - somarTransacoes("despesa", "pago", "todos");

    console.log("\n========== ORGANIZADOR FINANCEIRO ==========");
    console.log("Saldo atual: " + formatarMoeda(saldoAtual));
    console.log("--------------------------------------------");
    console.log(" 1. Adicionar saldo (receita)");
    console.log(" 2. Adicionar gasto (despesa)");
    console.log(" 3. Adicionar categoria");
    console.log(" 4. Ver categorias");
    console.log(" 5. Ver extrato (com filtros)");
    console.log(" 6. Marcar lançamento como pago/recebido");
    console.log(" 7. Excluir lançamento");
    console.log(" 8. Excluir categoria");
    console.log(" 9. Ver lançamentos do maior para o menor valor");
    console.log("10. Relatório e diagnóstico");
    console.log(" 0. Sair");
    opcao = await perguntar("Escolha uma opção: ");

    if (opcao === "1") {
      await adicionarLancamento("receita");
    } else if (opcao === "2") {
      await adicionarLancamento("despesa");
    } else if (opcao === "3") {
      await adicionarCategoria();
    } else if (opcao === "4") {
      listarCategorias();
    } else if (opcao === "5") {
      await verExtrato();
    } else if (opcao === "6") {
      await marcarComoPago();
    } else if (opcao === "7") {
      await excluirLancamento();
    } else if (opcao === "8") {
      await excluirCategoria();
    } else if (opcao === "9") {
      let ordenados = ordenarPorValor(transacoes);
      if (ordenados.length === 0) {
        console.log("\nNenhum lançamento ainda.");
      }
      for (let i = 0; i < ordenados.length; i++) {
        mostrarTransacao(ordenados[i]);
      }
    } else if (opcao === "10") {
      await gerarRelatorio();
    } else if (opcao !== "0") {
      console.log("Opção inválida. Digite um número de 0 a 10.");
    }
  }

  console.log("Até logo!");
  rl.close();
}

main();
