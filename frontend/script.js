import {
  GETClientes,
  POSTCliente,
  PUTCliente,
  PATCHInativarCliente,
} from "./clienteApiScript.js";

// Guarda a lista que esta aparecendo na tela, pra achar o cliente quando clicar em Editar
let clientesNaTela = [];

const modal = document.querySelector("#modal-cliente");
const formCliente = document.querySelector("#form-cliente");

document.addEventListener("DOMContentLoaded", async function () {
  adicionarEventosDosBotoes();
  adicionarMascarasNosInputs();
  adicionarEventoBuscarCep();
  await carregarClientes();
});

// ======================== FUNCOES DE AJUDA ========================

// Tira tudo que nao for numero. Ex: "123.456.789-09" vira "12345678909"
function deixarSoNumeros(texto) {
  const numeros = "0123456789";
  let resultado = "";
  for (let i = 0; i < texto.length; i++) {
    if (numeros.includes(texto[i])) {
      resultado = resultado + texto[i];
    }
  }
  return resultado;
}

// 12345678909 -> 123.456.789-09
function formatarCpf(cpf) {
  cpf = deixarSoNumeros(cpf).slice(0, 11);
  let resultado = "";
  for (let i = 0; i < cpf.length; i++) {
    if (i === 3 || i === 6) {
      resultado = resultado + ".";
    }
    if (i === 9) {
      resultado = resultado + "-";
    }
    resultado = resultado + cpf[i];
  }
  return resultado;
}

// 51999998888 -> (51) 99999-8888   |   5133334444 -> (51) 3333-4444
function formatarTelefone(telefone) {
  telefone = deixarSoNumeros(telefone).slice(0, 11);

  const ddd = telefone.slice(0, 2);
  let resto = telefone.slice(2);

  // celular tem 9 digitos depois do DDD, fixo tem 8
  let posicaoTraco = 4;
  if (telefone.length === 11) {
    posicaoTraco = 5;
  }

  if (telefone.length <= 2) {
    return ddd;
  }
  if (resto.length > posicaoTraco) {
    resto = resto.slice(0, posicaoTraco) + "-" + resto.slice(posicaoTraco);
  }
  return `(${ddd}) ${resto}`;
}

// 96810000 -> 96810-000
function formatarCep(cep) {
  cep = deixarSoNumeros(cep).slice(0, 8);
  if (cep.length > 5) {
    return cep.slice(0, 5) + "-" + cep.slice(5);
  }
  return cep;
}

// Confere os 2 digitos verificadores do CPF (a conta oficial da Receita)
function cpfEhValido(cpf) {
  cpf = deixarSoNumeros(cpf);

  if (cpf.length !== 11) {
    return false;
  }

  // CPF com todos os numeros iguais (111.111.111-11) passa na conta, mas nao vale
  let todosIguais = true;
  for (let i = 1; i < 11; i++) {
    if (cpf[i] !== cpf[0]) {
      todosIguais = false;
    }
  }
  if (todosIguais) {
    return false;
  }

  // Primeiro digito: multiplica os 9 primeiros por 10, 9, 8 ... 2
  let soma = 0;
  for (let i = 0; i < 9; i++) {
    soma = soma + Number(cpf[i]) * (10 - i);
  }
  let primeiroDigito = (soma * 10) % 11;
  if (primeiroDigito === 10) {
    primeiroDigito = 0;
  }
  if (primeiroDigito !== Number(cpf[9])) {
    return false;
  }

  // Segundo digito: multiplica os 10 primeiros por 11, 10, 9 ... 2
  soma = 0;
  for (let i = 0; i < 10; i++) {
    soma = soma + Number(cpf[i]) * (11 - i);
  }
  let segundoDigito = (soma * 10) % 11;
  if (segundoDigito === 10) {
    segundoDigito = 0;
  }
  if (segundoDigito !== Number(cpf[10])) {
    return false;
  }

  return true;
}

// Evita que alguem cadastre um nome tipo <script> e quebre a tabela
function limparTextoHtml(texto) {
  if (!texto) {
    return "";
  }
  return String(texto)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

// Junta os campos do endereco numa frase so
function montarEnderecoCompleto(cliente) {
  let endereco = `${cliente.endereco}, ${cliente.numero}`;
  if (cliente.complemento) {
    endereco = endereco + `, ${cliente.complemento}`;
  }
  endereco = endereco + ` - ${cliente.bairro}, ${cliente.cidade}/${cliente.estado}`;
  return endereco;
}

// ======================== LISTAGEM ========================

// Pega os filtros da tela, busca na API e monta a tabela
async function carregarClientes() {
  const nome = document.querySelector("#filtro-nome").value.trim();
  const cpf = deixarSoNumeros(document.querySelector("#filtro-cpf").value);
  const mostrarInativos = document.querySelector("#mostrar-inativos").checked;

  try {
    clientesNaTela = await GETClientes(nome, cpf, mostrarInativos);
    montarTabelaClientes(clientesNaTela);
  } catch (error) {
    console.log(error);
    alert(error.message);
  }
}

// Coloca cada cliente como uma linha na tabela
function montarTabelaClientes(clientes = []) {
  const tbody = document.querySelector("#lista-clientes");
  const mensagemVazio = document.querySelector("#msg-vazio");

  tbody.innerHTML = "";
  mensagemVazio.hidden = clientes.length > 0;

  clientes.forEach((cliente) => {
    let classeLinha = "";
    let etiquetaInativo = "";
    let botaoInativar = `<button class="btn btn-sm" data-acao="inativar" data-id="${cliente.id}">⛔ Inativar</button>`;

    if (!cliente.ativo) {
      classeLinha = "inativo";
      etiquetaInativo = `<span class="badge">inativo</span>`;
      botaoInativar = ""; // cliente ja inativo nao precisa do botao
    }

    tbody.insertAdjacentHTML(
      "beforeend",
      `
      <tr class="${classeLinha}">
        <td data-label="Nome">${limparTextoHtml(cliente.nome)} ${etiquetaInativo}</td>
        <td data-label="CPF">${formatarCpf(cliente.cpf)}</td>
        <td data-label="Telefone">${formatarTelefone(cliente.telefone)}</td>
        <td data-label="Endereço">${limparTextoHtml(montarEnderecoCompleto(cliente))}</td>
        <td class="col-acoes">
          <button class="btn btn-sm" data-acao="editar" data-id="${cliente.id}">✏️ Editar</button>
          ${botaoInativar}
        </td>
      </tr>
      `
    );
  });
}

// Procura na lista da tela o cliente com aquele id
function acharClientePeloId(idCliente) {
  return clientesNaTela.find((cliente) => String(cliente.id) === String(idCliente));
}

async function inativarCliente(cliente) {
  const confirmou = confirm(`Inativar o cliente ${cliente.nome}?`);
  if (!confirmou) {
    return;
  }

  try {
    await PATCHInativarCliente(cliente.id);
    await carregarClientes();
  } catch (error) {
    console.log(error);
    alert(error.message);
  }
}

// ======================== MODAL ========================

// Lista dos ids dos inputs do modal (sao os mesmos nomes das colunas do banco)
const camposDoFormulario = [
  "nome",
  "cpf",
  "telefone",
  "cep",
  "cidade",
  "estado",
  "endereco",
  "bairro",
  "numero",
  "complemento",
];

// Abre o modal. Se vier um cliente, e edicao e ja preenche os campos
function abrirModalCliente(cliente = null) {
  formCliente.reset();
  esconderMensagemErro();
  tirarVermelhoDosCampos();

  if (cliente) {
    document.querySelector("#modal-titulo").textContent = "Editar cliente";
    document.querySelector("#cliente-id").value = cliente.id;

    camposDoFormulario.forEach((campo) => {
      document.querySelector(`#${campo}`).value = cliente[campo] || "";
    });

    // os que tem mascara precisam ser formatados
    document.querySelector("#cpf").value = formatarCpf(cliente.cpf);
    document.querySelector("#telefone").value = formatarTelefone(cliente.telefone);
    document.querySelector("#cep").value = formatarCep(cliente.cep);
  } else {
    document.querySelector("#modal-titulo").textContent = "Novo cliente";
    document.querySelector("#cliente-id").value = "";
  }

  modal.showModal();
  document.querySelector("#nome").focus();
}

function mostrarMensagemErro(mensagem) {
  const mensagemErro = document.querySelector("#msg-erro");
  mensagemErro.textContent = mensagem;
  mensagemErro.hidden = false;
}

function esconderMensagemErro() {
  document.querySelector("#msg-erro").hidden = true;
}

function marcarCampoVermelho(campo) {
  document.querySelector(`#${campo}`).classList.add("invalido");
}

function tirarVermelhoDosCampos() {
  camposDoFormulario.forEach((campo) => {
    document.querySelector(`#${campo}`).classList.remove("invalido");
  });
}

// Le todos os inputs do modal e monta o objeto do cliente
function pegarDadosDoFormulario() {
  const cliente = {};
  camposDoFormulario.forEach((campo) => {
    cliente[campo] = document.querySelector(`#${campo}`).value.trim();
  });

  // pro banco vai so os numeros, sem ponto, traco e parenteses
  cliente.cpf = deixarSoNumeros(cliente.cpf);
  cliente.telefone = deixarSoNumeros(cliente.telefone);
  cliente.cep = deixarSoNumeros(cliente.cep);
  cliente.estado = cliente.estado.toUpperCase();

  return cliente;
}

// Confere os campos antes de mandar pra API. Retorna a mensagem de erro, ou null se ta tudo certo
function validarCliente(cliente) {
  tirarVermelhoDosCampos();

  let temCampoVazio = false;
  camposDoFormulario.forEach((campo) => {
    if (campo !== "complemento" && cliente[campo] === "") {
      marcarCampoVermelho(campo);
      temCampoVazio = true;
    }
  });
  if (temCampoVazio) {
    return "Preencha todos os campos obrigatórios.";
  }

  if (!cpfEhValido(cliente.cpf)) {
    marcarCampoVermelho("cpf");
    return "CPF inválido.";
  }
  if (cliente.telefone.length < 10) {
    marcarCampoVermelho("telefone");
    return "Telefone inválido.";
  }
  if (cliente.cep.length !== 8) {
    marcarCampoVermelho("cep");
    return "CEP inválido.";
  }
  if (cliente.estado.length !== 2) {
    marcarCampoVermelho("estado");
    return "Use a sigla do estado (ex.: RS).";
  }

  return null;
}

async function salvarCliente(event) {
  event.preventDefault(); // nao deixa o form recarregar a pagina

  const cliente = pegarDadosDoFormulario();
  const erro = validarCliente(cliente);
  if (erro) {
    mostrarMensagemErro(erro);
    return;
  }

  const idCliente = document.querySelector("#cliente-id").value;

  try {
    if (idCliente) {
      await PUTCliente(idCliente, cliente);
    } else {
      await POSTCliente(cliente);
    }
    modal.close();
    await carregarClientes();
  } catch (error) {
    console.log(error);
    mostrarMensagemErro(error.message); // ex: "Já existe um cliente com esse CPF."
  }
}

// ======================== CEP (ViaCEP) ========================

// Quando o CEP tiver 8 numeros, busca no ViaCEP e preenche cidade, estado, rua e bairro
function adicionarEventoBuscarCep() {
  const inputCep = document.querySelector("#cep");

  inputCep.addEventListener("input", async () => {
    const cep = deixarSoNumeros(inputCep.value);
    if (cep.length !== 8) {
      return;
    }

    try {
      const response = await fetch(`https://viacep.com.br/ws/${cep}/json/`);
      const endereco = await response.json();

      if (endereco.erro) {
        mostrarMensagemErro("CEP não encontrado.");
        return;
      }

      esconderMensagemErro();
      document.querySelector("#cidade").value = endereco.localidade;
      document.querySelector("#estado").value = endereco.uf;
      if (endereco.logradouro) {
        document.querySelector("#endereco").value = endereco.logradouro;
      }
      if (endereco.bairro) {
        document.querySelector("#bairro").value = endereco.bairro;
      }
      document.querySelector("#numero").focus();
    } catch (error) {
      // se o ViaCEP cair, o usuario so preenche na mao
      console.log(error, "Erro ao buscar o CEP");
    }
  });
}

// ======================== EVENTOS ========================

// Enquanto a pessoa digita, ja vai colocando os pontos e tracos
function adicionarMascarasNosInputs() {
  const inputCpf = document.querySelector("#cpf");
  const inputTelefone = document.querySelector("#telefone");
  const inputCep = document.querySelector("#cep");
  const inputEstado = document.querySelector("#estado");
  const inputFiltroCpf = document.querySelector("#filtro-cpf");

  inputCpf.addEventListener("input", () => {
    inputCpf.value = formatarCpf(inputCpf.value);
  });
  inputTelefone.addEventListener("input", () => {
    inputTelefone.value = formatarTelefone(inputTelefone.value);
  });
  inputCep.addEventListener("input", () => {
    inputCep.value = formatarCep(inputCep.value);
  });
  inputEstado.addEventListener("input", () => {
    inputEstado.value = inputEstado.value.toUpperCase();
  });
  inputFiltroCpf.addEventListener("input", () => {
    inputFiltroCpf.value = formatarCpf(inputFiltroCpf.value);
  });
}

function adicionarEventosDosBotoes() {
  // botao + Cliente
  document.querySelector("#btn-novo").addEventListener("click", () => {
    abrirModalCliente();
  });

  // botao Cancelar do modal
  document.querySelector("#btn-cancelar").addEventListener("click", () => {
    modal.close();
  });

  // botao Salvar do modal
  formCliente.addEventListener("submit", salvarCliente);

  // botao da lupa (pesquisar)
  document.querySelector("#form-filtro").addEventListener("submit", (event) => {
    event.preventDefault();
    carregarClientes();
  });

  // checkbox de mostrar inativos
  document.querySelector("#mostrar-inativos").addEventListener("change", carregarClientes);

  // Os botoes Editar e Inativar sao criados depois, entao o clique fica na tabela
  document.querySelector("#lista-clientes").addEventListener("click", (event) => {
    const botao = event.target.closest("button");
    if (!botao) {
      return;
    }

    const cliente = acharClientePeloId(botao.dataset.id);

    if (botao.dataset.acao === "editar") {
      abrirModalCliente(cliente);
    }
    if (botao.dataset.acao === "inativar") {
      inativarCliente(cliente);
    }
  });
}
