import crypto from 'node:crypto';
import fs from 'node:fs';
import multer from 'multer';
import path from 'node:path';
import { ErrorHttp } from '../errores.js';

const directorio = path.resolve('uploads/portadas');
fs.mkdirSync(directorio, { recursive: true });

const extensiones = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
};

export const subirPortada = multer({
  storage: multer.diskStorage({
    destination: directorio,
    filename: (req, file, callback) => {
      callback(null, `${crypto.randomUUID()}${extensiones[file.mimetype] ?? ''}`);
    },
  }),
  limits: { fileSize: 1024 * 1024 },
  fileFilter: (req, file, callback) => {
    if (!Object.hasOwn(extensiones, file.mimetype)) {
      return callback(new ErrorHttp(415, 'Solo se permiten portadas JPEG, PNG o WebP'));
    }
    callback(null, true);
  },
});
