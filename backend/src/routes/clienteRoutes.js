import express from 'express';
import { getClientes, criarCliente, editarCliente, inativarCliente } from '../controllers/clienteController.js';

const router = express.Router();

router.get('/', getClientes);                          // lista, com filtros ?nome=&cpf=&inativos=true
router.post('/', criarCliente);                        // cadastra
router.put('/:idCliente', editarCliente);              // edita
router.patch('/:idCliente/inativar', inativarCliente); // inativa (não apaga)

export default router;
