import jwt from 'jsonwebtoken';
import { noAutorizado } from '../errores.js';

const rolesValidos = new Set(['SOCIO', 'BIBLIOTECARIO']);

export function autenticar(req, res, next) {
  const header = req.headers.authorization;
  if (!header?.startsWith('Bearer ')) {
    return next(noAutorizado('Token requerido'));
  }

  try {
    const payload = jwt.verify(header.slice(7), process.env.JWT_SECRET);
    const id = Number(payload.sub);
    if (
      !Number.isSafeInteger(id) ||
      id < 1 ||
      !rolesValidos.has(payload.rol)
    ) {
      return next(noAutorizado('Token inválido o expirado'));
    }
    req.usuario = { id, rol: payload.rol };
    return next();
  } catch (error) {
    if (error instanceof jwt.JsonWebTokenError || error instanceof jwt.TokenExpiredError) {
      return next(noAutorizado('Token inválido o expirado'));
    }
    return next(error);
  }
}

export function permitirRoles(...roles) {
  return (req, res, next) => {
    if (!req.usuario || !roles.includes(req.usuario.rol)) {
      return res.status(403).json({ error: 'No tienes permisos para esta operación' });
    }
    next();
  };
}
