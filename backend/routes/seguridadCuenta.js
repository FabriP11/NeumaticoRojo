const { Router } = require('express')
const { rateLimit } = require('express-rate-limit')
const { opcionesLimitesMysql } = require('../services/limitesMysql')
const requerirSesion = require('../middlewares/requerirSesion')
const ctrl = require('../controllers/seguridadCuenta')
const router = Router()
const limitarRecuperacion = rateLimit({
  ...opcionesLimitesMysql('recuperacion'),
  windowMs: 15 * 60 * 1000, limit: 5, standardHeaders: 'draft-8', legacyHeaders: false,
  message: { mensaje: 'Demasiadas solicitudes. Intentá nuevamente más tarde.' }
})
const limitarVerificacion = rateLimit({
  ...opcionesLimitesMysql('verificacion'),
  windowMs: 15 * 60 * 1000, limit: 3, standardHeaders: 'draft-8', legacyHeaders: false,
  message: { mensaje: 'Demasiadas solicitudes. Intentá nuevamente más tarde.' }
})
router.post('/api/recuperar-contrasena', limitarRecuperacion, ctrl.solicitarRecuperacion)
router.post('/api/restablecer-contrasena', limitarRecuperacion, ctrl.restablecerContrasena)
router.get('/api/correo-verificado', requerirSesion, ctrl.estadoVerificacion)
router.post('/api/solicitar-verificacion-correo', requerirSesion, limitarVerificacion, ctrl.solicitarVerificacion)
router.post('/api/verificar-correo', limitarRecuperacion, ctrl.verificarCorreo)
module.exports = router
