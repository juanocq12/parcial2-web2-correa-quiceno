import { Router } from 'express';
import * as controlador from '../controllers/reportes.controller.js';
import { autenticar, permitirRoles } from '../middlewares/auth.js';

const router = Router();

router.get('/resumen', autenticar, permitirRoles('BIBLIOTECARIO'), controlador.resumen);

export default router;
