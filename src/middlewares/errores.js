import { ErrorHttp } from '../errores.js';
import multer from 'multer';

export function manejadorErrores(error, req, res, next) {
  if (error instanceof ErrorHttp) {
    return res.status(error.codigo).json({ error: error.message });
  }
  if (error instanceof multer.MulterError) {
    const codigo = error.code === 'LIMIT_FILE_SIZE' ? 413 : 400;
    const mensaje = error.code === 'LIMIT_FILE_SIZE'
      ? 'La portada no puede superar 1 MB'
      : 'La carga del archivo no es válida';
    return res.status(codigo).json({ error: mensaje });
  }
  if (error.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'El cuerpo JSON no es válido' });
  }
  if (error.type === 'entity.too.large') {
    return res.status(413).json({ error: 'El cuerpo de la solicitud es demasiado grande' });
  }
  console.error('Error no controlado:', error);
  return res.status(500).json({ error: 'Error interno del servidor' });
}
