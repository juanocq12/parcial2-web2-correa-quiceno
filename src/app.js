import express from 'express';
import path from 'node:path';
import authRouter from './routes/auth.routes.js';
import librosRouter from './routes/libros.routes.js';
import prestamosRouter from './routes/prestamos.routes.js';
import reportesRouter from './routes/reportes.routes.js';
import sociosRouter from './routes/socios.routes.js';
import { prisma } from './db.js';
import { redis } from './cache.js';
import { manejadorErrores } from './middlewares/errores.js';

const app = express();

app.use(express.json());
app.use('/portadas', express.static(path.resolve('uploads/portadas')));
app.get('/', (req, res) => res.json({ nombre: 'Biblioteca API', version: '2.0' }));
app.get('/salud', async (req, res) => {
  try {
    await prisma.$queryRaw`SELECT 1`;
    await redis.ping();
    return res.json({ servicio: 'core', ok: true });
  } catch (error) {
    console.error('Comprobación de salud del core fallida:', error.message);
    return res.status(503).json({ servicio: 'core', ok: false });
  }
});
app.use('/api/auth', authRouter);
app.use('/api/libros', librosRouter);
app.use('/api/prestamos', prestamosRouter);
app.use('/api/socios', sociosRouter);
app.use('/api/reportes', reportesRouter);

app.use((req, res) => res.status(404).json({ error: 'Ruta no encontrada' }));
app.use(manejadorErrores);

export default app;
