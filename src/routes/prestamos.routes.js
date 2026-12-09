import { Router } from 'express';
import { body, param, query } from 'express-validator';
import * as controlador from '../controllers/prestamos.controller.js';
import { validar } from '../middlewares/validar.js';
import { autenticar, permitirRoles } from '../middlewares/auth.js';

const router = Router();

const reglaId = param('id')
  .isInt({ min: 1, max: 2147483647 })
  .withMessage('El id debe ser un entero positivo');

const reglaEstado = query('estado').optional().isIn(['ACTIVO', 'DEVUELTO'])
  .withMessage('estado debe ser ACTIVO o DEVUELTO');

router.get('/mios', autenticar, reglaEstado, validar, controlador.listarMios);

router.get(
  '/',
  autenticar,
  permitirRoles('BIBLIOTECARIO'),
  reglaEstado,
  validar,
  controlador.listarTodos
);

router.get('/:id', autenticar, reglaId, validar, controlador.obtener);

router.post(
  '/',
  autenticar,
  body('libroId').isInt({ min: 1, max: 2147483647 })
    .withMessage('libroId debe ser un entero positivo').toInt(),
  validar,
  controlador.crear
);

router.patch('/:id/devolucion', autenticar, reglaId, validar, controlador.devolver);

export default router;
