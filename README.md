# CRUD de Clientes | Desafio bah!tech

Cadastro, edição, filtro e inativação de clientes em uma única tela.

## Tecnologias
- **Front-end:** HTML, CSS e JavaScript puro (sem framework)
- **Back-end:** Node.js + Express
- **Banco:** PostgreSQL (hospedado no Supabase)

## Funcionalidades
- Cadastro e edição de clientes em modal, com validação de campos obrigatórios e de CPF
- Filtro por nome e CPF
- Inativação de clientes (não apaga do banco) e opção de mostrar inativos
- CEP preenche cidade, estado, endereço e bairro automaticamente (ViaCEP)
- Tela responsiva: no celular a tabela vira cartões

## Estrutura
```
├── database/schema.sql   # script de criação da tabela
├── backend/              # API REST (Express)
│   ├── app.js
│   └── src/
│       ├── server.js
│       ├── config/db.js
│       ├── routes/clienteRoutes.js
│       └── controllers/clienteController.js
└── frontend/             # index.html, style.css, script.js, clienteApiScript.js
```

## Como rodar
1. Crie um banco PostgreSQL (local ou Supabase) e rode `database/schema.sql`.
2. No `backend`, copie `.env.example` para `.env` e preencha os dados do banco.
3. Rode:
   ```bash
   cd backend
   npm install
   npm start
   ```
4. Acesse `http://localhost:3001`. O próprio back-end serve o front-end.

## Rotas da API
| Método | Rota | Descrição |
|---|---|---|
| GET | `/api/clientes?nome=&cpf=&inativos=true` | Lista clientes com filtros |
| POST | `/api/clientes` | Cadastra cliente |
| PUT | `/api/clientes/:id` | Edita cliente |
| PATCH | `/api/clientes/:id/inativar` | Inativa cliente |
