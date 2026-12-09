import { prisma } from '../db.js';
import { conflicto, noEncontrado } from '../errores.js';
import { calcularMulta } from '../clientes/multas.cliente.js';
import { invalidarResumen } from './reportes.service.js';

const seleccionPrestamo = {
  id: true,
  socioId: true,
  libroId: true,
  estado: true,
  fechaPrestamo: true,
  fechaLimite: true,
  fechaDevolucion: true,
  libro: { select: { id: true, titulo: true } },
};

export async function crearPrestamo(socioId, libroId) {
  const prestamo = await prisma.$transaction(async (tx) => {
    const socio = await tx.socio.findUnique({ where: { id: socioId }, select: { id: true } });
    if (!socio) throw noEncontrado('Socio no encontrado');

    await tx.$queryRaw`SELECT "id" FROM "Socio" WHERE "id" = ${socioId} FOR UPDATE`;

    const libro = await tx.libro.findUnique({ where: { id: libroId }, select: { id: true } });
    if (!libro) throw noEncontrado('Libro no encontrado');

    const prestamosActivos = await tx.prestamo.count({
      where: { socioId, estado: 'ACTIVO' },
    });
    if (prestamosActivos >= 3) {
      throw conflicto('El socio ya tiene 3 préstamos activos');
    }

    const inventario = await tx.libro.updateMany({
      where: { id: libroId, ejemplaresDisponibles: { gt: 0 } },
      data: { ejemplaresDisponibles: { decrement: 1 } },
    });
    if (inventario.count === 0) {
      throw conflicto('El libro no tiene ejemplares disponibles');
    }

    const fechaLimite = new Date();
    fechaLimite.setUTCDate(fechaLimite.getUTCDate() + 14);

    return tx.prestamo.create({
      data: { socioId, libroId, fechaLimite },
      select: seleccionPrestamo,
    });
  });
  await invalidarResumen();
  return prestamo;
}

export async function devolverPrestamo(id, usuario) {
  const prestamo = await prisma.$transaction(async (tx) => {
    const prestamo = await tx.prestamo.findUnique({
      where: { id },
      select: { id: true, socioId: true, estado: true, libroId: true },
    });
    if (!prestamo) throw noEncontrado('Préstamo no encontrado');
    if (usuario.rol !== 'BIBLIOTECARIO' && prestamo.socioId !== usuario.id) {
      throw noEncontrado('Préstamo no encontrado');
    }
    if (prestamo.estado === 'DEVUELTO') {
      throw conflicto('El préstamo ya fue devuelto');
    }

    const fechaDevolucion = new Date();
    const actualizado = await tx.prestamo.updateMany({
      where: { id, estado: 'ACTIVO' },
      data: { estado: 'DEVUELTO', fechaDevolucion },
    });
    if (actualizado.count === 0) {
      throw conflicto('El préstamo ya no está activo');
    }

    await tx.libro.update({
      where: { id: prestamo.libroId },
      data: { ejemplaresDisponibles: { increment: 1 } },
    });

    const prestamoDevuelto = await tx.prestamo.findUnique({
      where: { id },
      select: seleccionPrestamo,
    });
    if (!prestamoDevuelto) throw noEncontrado('Préstamo no encontrado');
    return prestamoDevuelto;
  });
  await invalidarResumen();

  try {
    const multa = await calcularMulta({
      prestamoId: prestamo.id,
      fechaLimite: prestamo.fechaLimite,
      fechaDevolucion: prestamo.fechaDevolucion,
    });
    return { ...prestamo, multa: multa.valor, diasMora: multa.diasMora };
  } catch (error) {
    console.error('Devolución registrada, pero no se pudo calcular la multa:', error.message);
    return {
      ...prestamo,
      multa: null,
      aviso: 'La devolución quedó registrada; el cálculo de la multa no está disponible.',
    };
  }
}

export async function listarPrestamosSocio(socioId, estado) {
  const socio = await prisma.socio.findUnique({
    where: { id: socioId },
    select: { id: true },
  });
  if (!socio) throw noEncontrado('Socio no encontrado');
  return prisma.prestamo.findMany({
    where: { socioId, ...(estado ? { estado } : {}) },
    orderBy: [{ fechaPrestamo: 'desc' }, { id: 'desc' }],
    select: {
      id: true,
      socioId: true,
      libroId: true,
      estado: true,
      fechaPrestamo: true,
      fechaLimite: true,
      fechaDevolucion: true,
      libro: { select: { id: true, titulo: true, autor: true } },
    },
  });
}

export async function listarPrestamos(estado) {
  return prisma.prestamo.findMany({
    where: estado ? { estado } : undefined,
    orderBy: [{ fechaPrestamo: 'desc' }, { id: 'desc' }],
    select: seleccionPrestamo,
  });
}

export async function obtenerPrestamo(id, usuario) {
  const prestamo = await prisma.prestamo.findUnique({
    where: { id },
    select: seleccionPrestamo,
  });
  if (!prestamo) throw noEncontrado('Préstamo no encontrado');
  if (usuario.rol !== 'BIBLIOTECARIO' && prestamo.socioId !== usuario.id) {
    throw noEncontrado('Préstamo no encontrado');
  }
  return prestamo;
}
