import 'dotenv/config';
import { createServer } from 'node:http';
import app from './app.js';
import { conectarRedis } from './cache.js';
import { configurarSocket } from './tiempo-real.js';

const puerto = Number(process.env.PORT ?? 4000);
if (!Number.isInteger(puerto) || puerto < 1 || puerto > 65535) {
  throw new Error('PORT debe ser un puerto válido entre 1 y 65535');
}

if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
  throw new Error('JWT_SECRET debe tener al menos 32 caracteres');
}
if (!process.env.TOKEN_INTERNO) {
  throw new Error('Falta configurar TOKEN_INTERNO');
}

await conectarRedis();

const servidor = createServer(app);
configurarSocket(servidor);
servidor.listen(puerto, () => {
  console.log(`Biblioteca core + Socket.IO en http://localhost:${puerto}`);
});
