import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { Prisma } from '../generated/prisma/client.ts';
import { prisma } from '../db.js';
import { conflicto, noAutorizado } from '../errores.js';

const usuarioPublico = {
  id: true,
  nombre: true,
  email: true,
  rol: true,
};

function obtenerSecreto() {
  const secreto = process.env.JWT_SECRET;
  if (!secreto) throw new Error('Falta configurar JWT_SECRET');
  return secreto;
}

export async function registrar({ nombre, email, password }) {
  try {
    const usuario = await prisma.socio.create({
      data: {
        nombre,
        email: email.toLowerCase(),
        passwordHash: await bcrypt.hash(password, 10),
      },
      select: usuarioPublico,
    });
    return usuario;
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
      throw conflicto('Ya existe una cuenta con ese email');
    }
    throw error;
  }
}

export async function login({ email, password }) {
  const usuario = await prisma.socio.findUnique({
    where: { email: email.toLowerCase() },
  });
  if (
    !usuario?.passwordHash.startsWith('$2') ||
    !(await bcrypt.compare(password, usuario.passwordHash))
  ) {
    throw noAutorizado('Credenciales inválidas');
  }

  const token = jwt.sign(
    { rol: usuario.rol },
    obtenerSecreto(),
    { subject: String(usuario.id), expiresIn: process.env.JWT_EXPIRA ?? '4h' }
  );
  return {
    token,
    usuario: {
      id: usuario.id,
      nombre: usuario.nombre,
      email: usuario.email,
      rol: usuario.rol,
    },
  };
}
