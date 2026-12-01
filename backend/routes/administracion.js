const { Router } = require('express')
const router = Router()
const requerirSesion = require('../middlewares/requerirSesion')
const requerirAdministrador = require('../middlewares/requerirAdministrador')
const { resumen } = require('../controllers/administracion')

router.get('/api/admin/resumen', requerirSesion, requerirAdministrador, resumen)
module.exports = router
