const path = require('path')

require('dotenv').config({
  path: path.join(__dirname, '../.env')
})

const { puerto, origenFrontend } = require('../config')

const url = `http://localhost:${puerto}/api/login`

async function main () {
  for (let intento = 1; intento <= 11; intento++) {
    const respuesta = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Origin: new URL(origenFrontend).origin
      },
      body: JSON.stringify({
        correo: 'usuario-inexistente-para-prueba@example.invalid',
        contrasena: 'clave-invalida-de-prueba'
      })
    })

    const cuerpo = await respuesta.json().catch(() => ({}))

    console.log(
      `Intento ${intento}: HTTP ${respuesta.status} - ${cuerpo.mensaje || ''}`
    )
  }
}

main().catch(error => {
  console.error('Error:', error.message)
  process.exitCode = 1
})
