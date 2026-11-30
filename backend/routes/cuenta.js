const { Router } = require('express')
const { rateLimit } = require('express-rate-limit')
const requerirSesion = require('../middlewares/requerirSesion')
const { eliminarCuenta } = require('../controllers/cuenta')

const router = Router()
const limitarEliminacion = rateLimit({
  windowMs: 30 * 60 * 1000,
  limit: 5,
  keyGenerator: (req) => `cuenta:${req.idUsuario}`,
  skipSuccessfulRequests: true,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: { mensaje: 'Demasiados intentos. Intentá de nuevo más tarde.' }
})

// La protección global verificarOrigen comprueba Origin/Referer para DELETE.
router.delete('/api/mi-cuenta', requerirSesion, limitarEliminacion, eliminarCuenta)

module.exports = router
