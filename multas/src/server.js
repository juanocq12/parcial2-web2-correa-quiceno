import 'dotenv/config';
import express from 'express';
import { calcularMulta } from './calcular.js';

const app = express();
const puerto = Number(process.env.PORT ?? 4002);
const tokenInterno = process.env.TOKEN_INTERNO;

if (!tokenInterno) throw new Error('Falta configurar TOKEN_INTERNO');

app.use(express.json({ limit: '16kb' }));
app.get('/salud', (req, res) => res.json({ servicio: 'multas', ok: true }));

app.use((req, res, next) => {
  if (req.headers['x-token-interno'] !== tokenInterno) {
    return res.status(401).json({ error: 'Servicio no autorizado' });
  }
  next();
});

app.post('/multas/calcular', (req, res) => {
  const { prestamoId, fechaLimite, fechaDevolucion } = req.body ?? {};
  const limite = new Date(fechaLimite);
  const devolucion = new Date(fechaDevolucion);
  if (
    !Number.isSafeInteger(prestamoId) ||
    prestamoId < 1 ||
    Number.isNaN(limite.getTime()) ||
    Number.isNaN(devolucion.getTime())
  ) {
    return res.status(400).json({ error: 'prestamoId y fechas válidas son obligatorios' });
  }

  res.json(calcularMulta(prestamoId, limite, devolucion));
});

app.use((req, res) => res.status(404).json({ error: 'Ruta no encontrada' }));

app.listen(puerto, () => {
  console.log(`Servicio interno de multas en el puerto ${puerto}`);
});
