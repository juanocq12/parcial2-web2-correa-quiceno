import 'dotenv/config';
import { createServer } from 'node:http';
import express from 'express';
import { createProxyMiddleware } from 'http-proxy-middleware';

const app = express();
const puerto = Number(process.env.PORT ?? 4000);
const coreUrl = process.env.CORE_URL;
const multasUrl = process.env.MULTAS_URL;

if (!coreUrl || !multasUrl) {
  throw new Error('CORE_URL y MULTAS_URL son obligatorias en el gateway');
}

app.get('/salud', async (req, res) => {
  const servicios = await Promise.allSettled([
    fetch(`${coreUrl}/salud`, { signal: AbortSignal.timeout(2000) }),
    fetch(`${multasUrl}/salud`, { signal: AbortSignal.timeout(2000) }),
  ]);
  const nombres = ['core', 'multas'];
  const estado = Object.fromEntries(servicios.map((resultado, indice) => [
    nombres[indice],
    resultado.status === 'fulfilled' && resultado.value.ok ? 'ok' : 'caido',
  ]));
  const sano = Object.values(estado).every((valor) => valor === 'ok');
  res.status(sano ? 200 : 503).json({ gateway: 'ok', servicios: estado });
});

const proxy = createProxyMiddleware({
  target: coreUrl,
  changeOrigin: true,
  ws: true,
  pathFilter: (ruta) => ['/api', '/portadas', '/socket.io'].some(
    (prefijo) => ruta === prefijo || ruta.startsWith(`${prefijo}/`)
  ),
});
app.use(proxy);

app.get('/', (req, res) => res.json({ gateway: 'Biblioteca API', core: coreUrl }));
app.use((req, res) => res.status(404).json({ error: 'Ruta no encontrada en el gateway' }));

const servidor = createServer(app);
servidor.on('upgrade', proxy.upgrade);
servidor.listen(puerto, () => {
  console.log(`Gateway en http://localhost:${puerto} → core en ${coreUrl}`);
});
