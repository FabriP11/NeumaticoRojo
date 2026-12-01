const { Router } = require('express')
const router = Router()
const { estadoDatos } = require('../controllers/estadoDatos')
router.get('/api/estado-datos', estadoDatos)
module.exports = router
