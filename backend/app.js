const express = require('express')
const cors = require('cors')
const cookieParser = require('cookie-parser')
const path = require('path')
const fs = require('fs')
const { origenFrontend } = require('./config')
const verificarOrigen = require('./middlewares/verificarOrigen')
const helmet = require('helmet')

const app = express()

// Cabeceras de seguridad HTTP
app.disable('x-powered-by')

app.use(
  helmet({
    contentSecurityPolicy: false,
    crossOriginEmbedderPolicy: false,
    strictTransportSecurity:
      process.env.NODE_ENV === 'production'
        ? {
            maxAge: 86400,
            includeSubDomains: false
          }
        : false,
    referrerPolicy: {
      policy: 'strict-origin-when-cross-origin'
    },
    xFrameOptions: {
      action: 'deny'
    }
  })
)

// CSP en modo observación: informa problemas sin bloquear recursos.
app.use(
  helmet.contentSecurityPolicy({
    useDefaults: false,
    reportOnly: process.env.CSP_ENFORCE !== 'true',
    directives: {
      defaultSrc: ["'self'"],
      baseUri: ["'self'"],
      objectSrc: ["'none'"],
      scriptSrc: ["'self'", 'https://static.cloudflareinsights.com'],
      scriptSrcAttr: ["'none'"],
      styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
      fontSrc: ["'self'", 'data:', 'https://fonts.gstatic.com'],
      imgSrc: ["'self'", 'data:', 'blob:', 'https://flagcdn.com'],
      connectSrc: ["'self'"],
      mediaSrc: ["'self'", 'blob:'],
      formAction: ["'self'"],
      frameSrc: ["'none'"]
    }
  })
)

// Railway coloca un proxy delante de Express: necesario para el límite por IP.
// No utilizar 'true': aceptaría una cadena de cabeceras sin límite de saltos.
if (process.env.NODE_ENV === 'production') {
  const saltos = Number(process.env.TRUST_PROXY_HOPS ?? 1)
  if (!Number.isInteger(saltos) || saltos < 0 || saltos > 3) {
    throw new Error('TRUST_PROXY_HOPS debe estar entre 0 y 3')
  }
  app.set('trust proxy', saltos)
}

// Mismos middlewares que el proyecto original.
const origenesPermitidos = [origenFrontend, process.env.FRONTEND_URL_ADICIONAL]
  .filter(Boolean)
  .map(url => new URL(url).origin)

app.use(cors({ origin: origenesPermitidos, credentials: true }))
app.use(cookieParser())
app.use(express.json())
app.use(verificarOrigen)
app.use(require('./middlewares/noCachePrivada'))
app.use(require('./middlewares/observabilidad'))

// Los enlaces de recuperación/verificación llegan con un token en la URL.
// No compartir esa URL en Referer ni permitir su almacenamiento por cachés.
app.use((req, res, next) => {
  if (req.path === '/restablecer-contrasena' || req.path === '/verificar-correo') {
    res.setHeader('Referrer-Policy', 'no-referrer')
    res.setHeader('Cache-Control', 'no-store')
  }
  next()
})

// En produccion React y Express comparten un unico dominio.
const esProduccion = process.env.NODE_ENV === 'production'
const carpetaFrontend = path.resolve(__dirname, '../frontend/dist')
const archivoInicio = path.join(carpetaFrontend, 'index.html')

if (esProduccion) {
  if (!fs.existsSync(archivoInicio)) {
    throw new Error(
      'No se encontro frontend/dist/index.html. Ejecuta la compilacion del frontend antes de iniciar el servidor.'
    )
  }

  // Imagenes, JS, CSS y demas archivos generados por Vite.
  app.use(express.static(carpetaFrontend, { index: false }))

  // Mostrar React en / aun si existe alguna antigua ruta raiz.
  app.get('/', (req, res) => res.sendFile(archivoInicio))
}

// Endpoints originales, conservando su orden.
app.use(require('./routes/favoritos'))
app.use(require('./routes/general'))
app.use(require('./routes/calendario'))
app.use(require('./routes/buscar'))
app.use(require('./routes/comparativas'))
app.use(require('./routes/estadoDatos'))
app.use(require('./routes/administracion'))
app.use(require('./routes/clasificaciones'))
app.use(require('./routes/pilotos'))
app.use(require('./routes/resultados'))
app.use(require('./routes/escuderias'))
app.use(require('./routes/importaciones'))
app.use(require('./routes/auth'))
app.use(require('./routes/cuenta'))
app.use(require('./routes/seguridadCuenta'))
app.use(require('./routes/resumenes'))
app.use(require('./routes/notificaciones'))

if (esProduccion) {
  // Permite abrir directamente /resultados, /escuderias/..., etc.
  // No convertir un error de API en una pagina HTML.
  app.get('/{*splat}', (req, res, next) => {
    if (req.path === '/api' || req.path.startsWith('/api/')) {
      return next()
    }
    if (!req.accepts('html')) {
      return next()
    }
    return res.sendFile(archivoInicio)
  })
}

// Mantener los manejadores de errores al final.
app.use(require('./middlewares/rutaNoEncontrada'))
app.use(require('./middlewares/manejarErrores'))

module.exports = app
