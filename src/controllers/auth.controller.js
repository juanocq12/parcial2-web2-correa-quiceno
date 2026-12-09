import * as servicio from '../services/auth.service.js';

export async function registrar(req, res) {
  const usuario = await servicio.registrar(req.body);
  res.status(201).json(usuario);
}

export async function login(req, res) {
  res.json(await servicio.login(req.body));
}
