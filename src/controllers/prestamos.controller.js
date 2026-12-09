import * as servicio from '../services/prestamos.service.js';
import { emitirActualizacionPrestamo } from '../tiempo-real.js';
import { noEncontrado } from '../errores.js';

export async function crear(req, res) {
  const prestamo = await servicio.crearPrestamo(req.usuario.id, Number(req.body.libroId));
  emitirActualizacionPrestamo('prestamo:creado', prestamo);
  res.status(201).json(prestamo);
}

export async function devolver(req, res) {
  const prestamo = await servicio.devolverPrestamo(Number(req.params.id), req.usuario);
  emitirActualizacionPrestamo('prestamo:actualizado', prestamo);
  res.json(prestamo);
}

export async function listarPorSocio(req, res) {
  if (req.usuario.rol !== 'BIBLIOTECARIO' && Number(req.params.id) !== req.usuario.id) {
    throw noEncontrado('Socio no encontrado');
  }
  const prestamos = await servicio.listarPrestamosSocio(
    Number(req.params.id),
    req.query.estado
  );
  res.json(prestamos);
}

export async function listarMios(req, res) {
  res.json(await servicio.listarPrestamosSocio(req.usuario.id, req.query.estado));
}

export async function listarTodos(req, res) {
  res.json(await servicio.listarPrestamos(req.query.estado));
}

export async function obtener(req, res) {
  const prestamo = await servicio.obtenerPrestamo(Number(req.params.id), req.usuario);
  res.json(prestamo);
}
