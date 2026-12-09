import 'dotenv/config';
import { createClient } from 'redis';

const url = process.env.REDIS_URL;
if (!url) throw new Error('Falta configurar REDIS_URL');

export const redis = createClient({ url });
redis.on('error', (error) => console.error('Error de Redis:', error.message));

export async function conectarRedis() {
  if (!redis.isOpen) await redis.connect();
}
