import express from 'express';
import cors from 'cors';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import 'dotenv/config';
import clienteRoutes from './src/routes/clienteRoutes.js';

const app = express();
const __dirname = path.dirname(fileURLToPath(import.meta.url));

app.use(cors());
app.use(express.json());

// API
app.use('/api/clientes', clienteRoutes);

// Serve o front-end junto, assim um único endereço roda tudo
app.use(express.static(path.join(__dirname, '../frontend')));

export default app;
