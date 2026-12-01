const { Router } = require('express')
const { buscar } = require('../controllers/buscar')
const { rateLimit } = require('express-rate-limit')
const { opcionesLimitesMysql } = require('../services/limitesMysql')
const limitarBusqueda = rateLimit({
  ...opcionesLimitesMysql('busqueda'),
  windowMs: 60 * 1000, limit: 60, standardHeaders: 'draft-8', legacyHeaders: false,
  message: { mensaje: 'Demasiadas búsquedas. Intentá nuevamente en un minuto.' }
})
const router = Router()
router.get('/api/buscar', limitarBusqueda, buscar)
module.exports = router
