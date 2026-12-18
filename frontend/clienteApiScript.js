// Endereço da nossa API (o próprio servidor Node serve o front, por isso é só /api/clientes)
const urlApi = "/api/clientes";

const header = {
  Accept: "application/json",
  "Content-Type": "application/json",
};

// Se a API devolver erro, pega a mensagem que ela mandou ({ error: "..." }) e joga pra frente
async function verificarErroResposta(response) {
  if (!response.ok) {
    let mensagem = "Erro ao falar com o servidor.";
    try {
      const resultado = await response.json();
      if (resultado.error) {
        mensagem = resultado.error;
      }
    } catch (error) {
      console.log(error);
    }
    throw new Error(mensagem);
  }
}

// Busca os clientes, ja mandando os filtros de nome, cpf e se mostra os inativos
async function GETClientes(nome, cpf, mostrarInativos) {
  let url = `${urlApi}?nome=${encodeURIComponent(nome)}&cpf=${cpf}`;
  if (mostrarInativos) {
    url = url + "&inativos=true";
  }

  const response = await fetch(url, {
    method: "GET",
    headers: header,
  });
  await verificarErroResposta(response);

  const result = await response.json();
  return result;
}

// Cadastra um cliente novo
async function POSTCliente(cliente) {
  const response = await fetch(urlApi, {
    method: "POST",
    headers: header,
    body: JSON.stringify(cliente),
  });
  await verificarErroResposta(response);
}

// Edita um cliente que ja existe
async function PUTCliente(idCliente, cliente) {
  const response = await fetch(`${urlApi}/${idCliente}`, {
    method: "PUT",
    headers: header,
    body: JSON.stringify(cliente),
  });
  await verificarErroResposta(response);
}

// Inativa o cliente (nao apaga do banco, so marca como inativo)
async function PATCHInativarCliente(idCliente) {
  const response = await fetch(`${urlApi}/${idCliente}/inativar`, {
    method: "PATCH",
    headers: header,
  });
  await verificarErroResposta(response);
}

export { GETClientes, POSTCliente, PUTCliente, PATCHInativarCliente };
