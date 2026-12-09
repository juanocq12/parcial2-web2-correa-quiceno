import jwt from 'jsonwebtoken';
import { Server } from 'socket.io';

let io;
const rolesValidos = new Set(['SOCIO', 'BIBLIOTECARIO']);

export function configurarSocket(server) {
  io = new Server(server);
  io.use((socket, next) => {
    const token = socket.handshake.auth?.token;
    if (typeof token !== 'string' || !token) {
      return next(new Error('Token requerido'));
    }
    try {
      const payload = jwt.verify(token, process.env.JWT_SECRET);
      const id = Number(payload.sub);
      if (!Number.isSafeInteger(id) || id < 1 || !rolesValidos.has(payload.rol)) {
        return next(new Error('Token inválido o expirado'));
      }
      socket.data.usuario = { id, rol: payload.rol };
      next();
    } catch (error) {
      next(new Error('Token inválido o expirado'));
    }
  });

  io.on('connection', (socket) => {
    const { id, rol } = socket.data.usuario;
    socket.join(`socio:${id}`);
    socket.join(`rol:${rol}`);
  });
  return io;
}

export function emitirActualizacionPrestamo(evento, prestamo) {
  if (!io) throw new Error('Socket.IO no ha sido inicializado');
  io.to(`socio:${prestamo.socioId}`)
    .to('rol:BIBLIOTECARIO')
    .emit(evento, prestamo);
}
