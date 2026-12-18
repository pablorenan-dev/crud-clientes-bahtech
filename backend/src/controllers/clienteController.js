import pool from '../config/db.js';

const COLUNAS = `id, nome, cpf, telefone, cep, cidade, estado, endereco, bairro, numero, complemento, ativo`;

const soNumeros = (valor) => String(valor ?? '').replace(/\D/g, '');

// Limpa e valida os dados vindos do front. Devolve { dados } ou { erro }.
function validarCliente(body = {}) {
    const dados = {
        nome: String(body.nome ?? '').trim(),
        cpf: soNumeros(body.cpf),
        telefone: soNumeros(body.telefone),
        cep: soNumeros(body.cep),
        cidade: String(body.cidade ?? '').trim(),
        estado: String(body.estado ?? '').trim().toUpperCase(),
        endereco: String(body.endereco ?? '').trim(),
        bairro: String(body.bairro ?? '').trim(),
        numero: String(body.numero ?? '').trim(),
        complemento: String(body.complemento ?? '').trim() || null,
    };

    const obrigatorios = ['nome', 'cpf', 'telefone', 'cep', 'cidade', 'estado', 'endereco', 'bairro', 'numero'];
    const faltando = obrigatorios.filter((campo) => !dados[campo]);
    if (faltando.length) return { erro: `Campos obrigatórios: ${faltando.join(', ')}.` };

    if (dados.cpf.length !== 11) return { erro: 'CPF deve ter 11 dígitos.' };
    if (dados.telefone.length < 10 || dados.telefone.length > 11) return { erro: 'Telefone inválido.' };
    if (dados.cep.length !== 8) return { erro: 'CEP deve ter 8 dígitos.' };
    if (dados.estado.length !== 2) return { erro: 'Estado deve ser a sigla (ex.: RS).' };

    return { dados };
}

// Erro 23505 do Postgres = violou o UNIQUE (CPF repetido)
function tratarErro(error, res) {
    if (error.code === '23505') {
        return res.status(409).json({ error: 'Já existe um cliente com esse CPF.' });
    }
    console.error(error);
    return res.status(500).json({ error: 'Erro interno do servidor.' });
}

export const getClientes = async (req, res) => {
    const { nome, cpf, inativos } = req.query;

    const condicoes = [];
    const valores = [];

    if (inativos !== 'true') condicoes.push('ativo = TRUE');

    if (nome) {
        valores.push(`%${nome}%`);
        condicoes.push(`nome ILIKE $${valores.length}`);
    }

    if (cpf) {
        valores.push(`%${soNumeros(cpf)}%`);
        condicoes.push(`cpf LIKE $${valores.length}`);
    }

    const where = condicoes.length ? `WHERE ${condicoes.join(' AND ')}` : '';

    try {
        const result = await pool.query(
            `SELECT ${COLUNAS} FROM clientes ${where} ORDER BY nome ASC`,
            valores
        );
        return res.status(200).json(result.rows);
    } catch (error) {
        return tratarErro(error, res);
    }
};

export const criarCliente = async (req, res) => {
    const { dados, erro } = validarCliente(req.body);
    if (erro) return res.status(400).json({ error: erro });

    try {
        const result = await pool.query(
            `INSERT INTO clientes (nome, cpf, telefone, cep, cidade, estado, endereco, bairro, numero, complemento)
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
             RETURNING ${COLUNAS}`,
            [dados.nome, dados.cpf, dados.telefone, dados.cep, dados.cidade, dados.estado,
             dados.endereco, dados.bairro, dados.numero, dados.complemento]
        );
        return res.status(201).json(result.rows[0]);
    } catch (error) {
        return tratarErro(error, res);
    }
};

export const editarCliente = async (req, res) => {
    const { idCliente } = req.params;
    const { dados, erro } = validarCliente(req.body);
    if (erro) return res.status(400).json({ error: erro });

    try {
        const result = await pool.query(
            `UPDATE clientes
             SET nome = $1, cpf = $2, telefone = $3, cep = $4, cidade = $5, estado = $6,
                 endereco = $7, bairro = $8, numero = $9, complemento = $10, atualizado_em = NOW()
             WHERE id = $11
             RETURNING ${COLUNAS}`,
            [dados.nome, dados.cpf, dados.telefone, dados.cep, dados.cidade, dados.estado,
             dados.endereco, dados.bairro, dados.numero, dados.complemento, idCliente]
        );

        if (result.rowCount === 0) return res.status(404).json({ error: 'Cliente não encontrado.' });
        return res.status(200).json(result.rows[0]);
    } catch (error) {
        return tratarErro(error, res);
    }
};

export const inativarCliente = async (req, res) => {
    const { idCliente } = req.params;

    try {
        const result = await pool.query(
            `UPDATE clientes SET ativo = FALSE, atualizado_em = NOW()
             WHERE id = $1
             RETURNING ${COLUNAS}`,
            [idCliente]
        );

        if (result.rowCount === 0) return res.status(404).json({ error: 'Cliente não encontrado.' });
        return res.status(200).json(result.rows[0]);
    } catch (error) {
        return tratarErro(error, res);
    }
};
