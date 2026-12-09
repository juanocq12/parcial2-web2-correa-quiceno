import { Router } from 'express';
import { body } from 'express-validator';
import * as controlador from '../controllers/auth.controller.js';
import { validar } from '../middlewares/validar.js';

const router = Router();

router.post(
  '/registro',
  body('nombre').isString().bail().trim().notEmpty().withMessage('El nombre es obligatorio'),
  body('email').isEmail().withMessage('El email no es válido').normalizeEmail(),
  body('password').isString().isLength({ min: 8 }).withMessage('La contraseña requiere al menos 8 caracteres'),
  validar,
  controlador.registrar
);

router.post(
  '/login',
  body('email').isEmail().withMessage('El email no es válido').normalizeEmail(),
  body('password').isString().notEmpty().withMessage('La contraseña es obligatoria'),
  validar,
  controlador.login
);

export default router;
