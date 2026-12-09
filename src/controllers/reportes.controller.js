import * as servicio from '../services/reportes.service.js';

export async function resumen(req, res) {
  res.json(await servicio.obtenerResumen());
}
