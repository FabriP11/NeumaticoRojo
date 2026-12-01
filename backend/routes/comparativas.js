const { Router } = require('express')
const router = Router()
const { obtenerComparativas } = require('../controllers/comparativas')
router.get('/api/comparativas', obtenerComparativas)
module.exports = router
