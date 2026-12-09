import { prisma } from '../db.js';
import { redis } from '../cache.js';

const claveReporte = 'biblioteca:reportes:resumen';

export async function obtenerResumen() {
  if (redis.isReady) {
    try {
      const almacenado = await redis.get(claveReporte);
      if (almacenado) return JSON.parse(almacenado);
    } catch (error) {
      console.error('No se pudo leer el reporte de Redis:', error.message);
    }
  } else {
    console.warn('Redis no está disponible; el reporte se consultará desde PostgreSQL');
  }

  const [libros, socios, prestamosActivos, prestamosDevueltos] = await prisma.$transaction([
    prisma.libro.count(),
    prisma.socio.count(),
    prisma.prestamo.count({ where: { estado: 'ACTIVO' } }),
    prisma.prestamo.count({ where: { estado: 'DEVUELTO' } }),
  ]);
  const reporte = {
    libros,
    socios,
    prestamosActivos,
    prestamosDevueltos,
    generadoEn: new Date().toISOString(),
  };

  if (redis.isReady) {
    try {
      await redis.set(claveReporte, JSON.stringify(reporte), { EX: 60 });
    } catch (error) {
      console.error('No se pudo guardar el reporte en Redis:', error.message);
    }
  }
  return reporte;
}

export async function invalidarResumen() {
  if (!redis.isReady) {
    console.error('No se pudo invalidar el reporte de Redis: el cliente no está conectado');
    return;
  }
  try {
    await redis.del(claveReporte);
  } catch (error) {
    console.error('No se pudo invalidar el reporte de Redis:', error.message);
  }
}
