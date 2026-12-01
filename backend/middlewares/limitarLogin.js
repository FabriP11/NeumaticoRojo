// NeumaticoRojo — limita intentos fallidos de inicio de sesión por IP.
const { rateLimit } = require('express-rate-limit')
const { opcionesLimitesMysql } = require('../services/limitesMysql')
const claveLimiteIP = require('./claveLimiteIP')

const limitarLogin = rateLimit({
  ...opcionesLimitesMysql('login'),
  windowMs: 15 * 60 * 1000,
  keyGenerator: claveLimiteIP,
  limit: 10,
  // Los inicios de sesión correctos no consumen el cupo.
  skipSuccessfulRequests: true,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: {
    mensaje:
      'Demasiados intentos de inicio de sesión. Intentá nuevamente más tarde.'
  }
})

module.exports = limitarLogin
