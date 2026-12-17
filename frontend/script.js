// ================== CONFIG ==================
// Quando a API estiver pronta, troca USAR_API para true e ajusta a URL.
const USAR_API = false;
const API_URL = 'http://localhost:3000/clientes';

// ================== CAMADA DE DADOS ==================
// Todas as telas falam só com esse objeto. Assim trocar localStorage pela API
// não muda nada no resto do código.
const repo = USAR_API ? {
    async listar(filtros) {
        const params = new URLSearchParams();
        if (filtros.nome) params.set('nome', filtros.nome);
        if (filtros.cpf) params.set('cpf', filtros.cpf);
        if (filtros.inativos) params.set('inativos', 'true');
        return req(`${API_URL}?${params}`);
    },
    criar: (c) => req(API_URL, 'POST', c),
    atualizar: (id, c) => req(`${API_URL}/${id}`, 'PUT', c),
    inativar: (id) => req(`${API_URL}/${id}/inativar`, 'PATCH'),
} : {
    // versão local (localStorage) para testar o front sem backend
    _ler: () => JSON.parse(localStorage.getItem('clientes') || '[]'),
    _salvar: (lista) => localStorage.setItem('clientes', JSON.stringify(lista)),
    async listar(filtros) {
        return this._ler().filter(c =>
            (filtros.inativos || c.ativo) &&
            (!filtros.nome || c.nome.toLowerCase().includes(filtros.nome.toLowerCase())) &&
            (!filtros.cpf || c.cpf.includes(filtros.cpf))
        );
    },
    async criar(c) {
        const lista = this._ler();
        if (lista.some(x => x.cpf === c.cpf)) throw new Error('Já existe um cliente com esse CPF.');
        const novo = { ...c, id: Date.now(), ativo: true };
        lista.push(novo);
        this._salvar(lista);
        return novo;
    },
    async atualizar(id, c) {
        const lista = this._ler();
        if (lista.some(x => x.cpf === c.cpf && x.id !== id)) throw new Error('Já existe um cliente com esse CPF.');
        this._salvar(lista.map(x => x.id === id ? { ...x, ...c } : x));
    },
    async inativar(id) {
        this._salvar(this._ler().map(x => x.id === id ? { ...x, ativo: false } : x));
    },
};

async function req(url, method = 'GET', body) {
    const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: body ? JSON.stringify(body) : undefined,
    });
    if (!res.ok) {
        const erro = await res.json().catch(() => ({}));
        throw new Error(erro.message || 'Erro ao falar com o servidor.');
    }
    return res.status === 204 ? null : res.json();
}

// ================== HELPERS ==================
const $ = (sel) => document.querySelector(sel);
const soNumeros = (v) => v.replace(/\D/g, '');

const mascaras = {
    cpf: (v) => soNumeros(v).slice(0, 11)
        .replace(/(\d{3})(\d)/, '$1.$2')
        .replace(/(\d{3})(\d)/, '$1.$2')
        .replace(/(\d{3})(\d{1,2})$/, '$1-$2'),
    telefone: (v) => {
        const n = soNumeros(v).slice(0, 11);
        if (n.length <= 10) return n.replace(/(\d{2})(\d)/, '($1) $2').replace(/(\d{4})(\d)/, '$1-$2');
        return n.replace(/(\d{2})(\d)/, '($1) $2').replace(/(\d{5})(\d)/, '$1-$2');
    },
    cep: (v) => soNumeros(v).slice(0, 8).replace(/(\d{5})(\d)/, '$1-$2'),
};

function cpfValido(cpf) {
    cpf = soNumeros(cpf);
    if (cpf.length !== 11 || /^(\d)\1+$/.test(cpf)) return false;
    for (let t = 9; t < 11; t++) {
        let soma = 0;
        for (let i = 0; i < t; i++) soma += cpf[i] * (t + 1 - i);
        if (((soma * 10) % 11) % 10 !== Number(cpf[t])) return false;
    }
    return true;
}

function escapar(txt = '') {
    return String(txt).replace(/[&<>"']/g, ch =>
        ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
}

function enderecoCompleto(c) {
    const comp = c.complemento ? `, ${c.complemento}` : '';
    return `${c.endereco}, ${c.numero}${comp} - ${c.bairro}, ${c.cidade}/${c.estado}`;
}

// ================== LISTAGEM ==================
let clientesAtuais = [];

async function carregar() {
    const filtros = {
        nome: $('#filtro-nome').value.trim(),
        cpf: soNumeros($('#filtro-cpf').value),
        inativos: $('#mostrar-inativos').checked,
    };
    try {
        clientesAtuais = await repo.listar(filtros);
        renderizar();
    } catch (e) {
        alert(e.message);
    }
}

function renderizar() {
    const tbody = $('#lista-clientes');
    $('#msg-vazio').hidden = clientesAtuais.length > 0;

    tbody.innerHTML = clientesAtuais.map(c => `
        <tr class="${c.ativo ? '' : 'inativo'}">
            <td data-label="Nome">${escapar(c.nome)}${c.ativo ? '' : '<span class="badge">inativo</span>'}</td>
            <td data-label="CPF">${mascaras.cpf(c.cpf)}</td>
            <td data-label="Telefone">${mascaras.telefone(c.telefone)}</td>
            <td data-label="Endereço">${escapar(enderecoCompleto(c))}</td>
            <td class="col-acoes">
                <button class="btn btn-sm" data-acao="editar" data-id="${c.id}" aria-label="Editar">✏️ Editar</button>
                ${c.ativo ? `<button class="btn btn-sm" data-acao="inativar" data-id="${c.id}" aria-label="Inativar">⛔ Inativar</button>` : ''}
            </td>
        </tr>
    `).join('');
}

$('#lista-clientes').addEventListener('click', async (e) => {
    const botao = e.target.closest('button[data-acao]');
    if (!botao) return;
    const cliente = clientesAtuais.find(c => String(c.id) === botao.dataset.id);

    if (botao.dataset.acao === 'editar') abrirModal(cliente);

    if (botao.dataset.acao === 'inativar' && confirm(`Inativar o cliente ${cliente.nome}?`)) {
        try {
            await repo.inativar(cliente.id);
            carregar();
        } catch (err) {
            alert(err.message);
        }
    }
});

$('#form-filtro').addEventListener('submit', (e) => { e.preventDefault(); carregar(); });
$('#mostrar-inativos').addEventListener('change', carregar);

// ================== MODAL ==================
const modal = $('#modal-cliente');
const form = $('#form-cliente');
const CAMPOS = ['nome', 'cpf', 'telefone', 'cep', 'cidade', 'estado', 'endereco', 'bairro', 'numero', 'complemento'];

function abrirModal(cliente = null) {
    form.reset();
    $('#msg-erro').hidden = true;
    form.querySelectorAll('.invalido').forEach(el => el.classList.remove('invalido'));

    $('#modal-titulo').textContent = cliente ? 'Editar cliente' : 'Novo cliente';
    $('#cliente-id').value = cliente ? cliente.id : '';

    if (cliente) {
        CAMPOS.forEach(campo => {
            const valor = cliente[campo] || '';
            $(`#${campo}`).value = mascaras[campo] ? mascaras[campo](valor) : valor;
        });
    }
    modal.showModal();
    $('#nome').focus();
}

$('#btn-novo').addEventListener('click', () => abrirModal());
$('#btn-cancelar').addEventListener('click', () => modal.close());

// máscaras enquanto digita
['cpf', 'telefone', 'cep'].forEach(campo => {
    $(`#${campo}`).addEventListener('input', (e) => { e.target.value = mascaras[campo](e.target.value); });
});
$('#filtro-cpf').addEventListener('input', (e) => { e.target.value = mascaras.cpf(e.target.value); });
$('#estado').addEventListener('input', (e) => { e.target.value = e.target.value.toUpperCase().replace(/[^A-Z]/g, ''); });

// diferencial: CEP preenche endereço via ViaCEP
$('#cep').addEventListener('input', async (e) => {
    const cep = soNumeros(e.target.value);
    if (cep.length !== 8) return;
    try {
        const res = await fetch(`https://viacep.com.br/ws/${cep}/json/`);
        const dados = await res.json();
        if (dados.erro) return mostrarErro('CEP não encontrado.');
        $('#msg-erro').hidden = true;
        $('#cidade').value = dados.localidade || '';
        $('#estado').value = dados.uf || '';
        if (dados.logradouro) $('#endereco').value = dados.logradouro;
        if (dados.bairro) $('#bairro').value = dados.bairro;
        $('#numero').focus();
    } catch {
        // sem internet ou ViaCEP fora: usuário preenche na mão
    }
});

function mostrarErro(msg) {
    $('#msg-erro').textContent = msg;
    $('#msg-erro').hidden = false;
}

function validar(dados) {
    form.querySelectorAll('.invalido').forEach(el => el.classList.remove('invalido'));
    const obrigatorios = CAMPOS.filter(c => c !== 'complemento');
    const vazios = obrigatorios.filter(c => !dados[c]);
    vazios.forEach(c => $(`#${c}`).classList.add('invalido'));

    if (vazios.length) return 'Preencha todos os campos obrigatórios.';
    if (!cpfValido(dados.cpf)) { $('#cpf').classList.add('invalido'); return 'CPF inválido.'; }
    if (dados.telefone.length < 10) { $('#telefone').classList.add('invalido'); return 'Telefone inválido.'; }
    if (dados.cep.length !== 8) { $('#cep').classList.add('invalido'); return 'CEP inválido.'; }
    if (dados.estado.length !== 2) { $('#estado').classList.add('invalido'); return 'Use a sigla do estado (ex.: RS).'; }
    return null;
}

form.addEventListener('submit', async (e) => {
    e.preventDefault();

    const dados = {};
    CAMPOS.forEach(campo => { dados[campo] = $(`#${campo}`).value.trim(); });
    ['cpf', 'telefone', 'cep'].forEach(campo => { dados[campo] = soNumeros(dados[campo]); });

    const erro = validar(dados);
    if (erro) return mostrarErro(erro);

    const id = $('#cliente-id').value;
    try {
        if (id) await repo.atualizar(USAR_API ? id : Number(id), dados);
        else await repo.criar(dados);
        modal.close();
        carregar();
    } catch (err) {
        mostrarErro(err.message);
    }
});

carregar();
