import * as servicio from '../services/libros.service.js';
import { unlink } from 'node:fs/promises';

export async function listar(req, res) {
  const resultado = await servicio.listarLibros({
    buscar: req.query.buscar,
    disponibles: req.query.disponibles === 'true',
    pagina: Number(req.query.pagina ?? 1),
    porPagina: Number(req.query.porPagina ?? 10),
  });
  res.json(resultado);
}

export async function obtener(req, res) {
  const libro = await servicio.obtenerLibro(Number(req.params.id));
  res.json(libro);
}

export async function crear(req, res) {
  const libro = await servicio.crearLibro(req.body);
  res.status(201).json(libro);
}

export async function subirPortada(req, res, next) {
  if (!req.file) {
    return res.status(400).json({ error: 'Adjunta una imagen en el campo "portada"' });
  }
  try {
    const libro = await servicio.cambiarPortada(
      Number(req.params.id),
      `/portadas/${req.file.filename}`
    );
    return res.json(libro);
  } catch (error) {
    await unlink(req.file.path).catch((errorLimpieza) => {
      console.error('No se pudo limpiar una portada sin asociar:', errorLimpieza.message);
    });
    return next(error);
  }
}
