-- Script de criação da tabela de clientes (PostgreSQL / Supabase)

CREATE TABLE IF NOT EXISTS clientes (
    id           SERIAL PRIMARY KEY,
    nome         VARCHAR(120) NOT NULL,
    cpf          CHAR(11)     NOT NULL UNIQUE,   -- só números
    telefone     VARCHAR(11)  NOT NULL,          -- só números, com DDD
    cep          CHAR(8)      NOT NULL,          -- só números
    cidade       VARCHAR(100) NOT NULL,
    estado       CHAR(2)      NOT NULL,          -- sigla, ex.: RS
    endereco     VARCHAR(150) NOT NULL,
    bairro       VARCHAR(100) NOT NULL,
    numero       VARCHAR(10)  NOT NULL,
    complemento  VARCHAR(100),
    ativo        BOOLEAN      NOT NULL DEFAULT TRUE,
    criado_em    TIMESTAMP    NOT NULL DEFAULT NOW(),
    atualizado_em TIMESTAMP   NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_clientes_nome ON clientes (LOWER(nome));
