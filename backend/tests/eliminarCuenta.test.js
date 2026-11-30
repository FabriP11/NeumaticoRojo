const test = require('node:test')
const assert = require('node:assert/strict')
const { eliminarDatosCuenta, TABLAS_ASOCIADAS } = require('../services/eliminarCuenta')

test('eliminación de cuenta borra las asociaciones antes del usuario', async () => {
  const consultas = []
  const conexion = {
    async execute (sql, parametros) {
      consultas.push([sql, parametros])
      return [{ affectedRows: 1 }]
    }
  }
  await eliminarDatosCuenta(conexion, 12)
  assert.equal(consultas.length, TABLAS_ASOCIADAS.length + 1)
  assert.match(consultas.at(-1)[0], /^DELETE FROM usuarios/)
  assert.deepEqual(consultas.map((item) => item[1]),
    Array.from({ length: consultas.length }, () => [12]))
})

test('permite migraciones opcionales aún no instaladas', async () => {
  const conexion = {
    async execute (sql) {
      if (sql.includes('pruebas_correo')) {
        throw Object.assign(new Error('tabla no instalada'), { code: 'ER_NO_SUCH_TABLE' })
      }
      return [{ affectedRows: 1 }]
    }
  }
  await assert.doesNotReject(eliminarDatosCuenta(conexion, 7))
})

test('no silencia errores SQL ajenos a una tabla faltante', async () => {
  const conexion = {
    async execute () {
      throw Object.assign(new Error('sin permiso'), { code: 'ER_TABLEACCESS_DENIED_ERROR' })
    }
  }
  await assert.rejects(eliminarDatosCuenta(conexion, 7), /sin permiso/)
})

test('rechaza identificadores incorrectos', async () => {
  await assert.rejects(eliminarDatosCuenta({ execute () {} }, -1), TypeError)
})

test('no considera borrada una cuenta ausente', async () => {
  const conexion = { async execute () { return [{ affectedRows: 0 }] } }
  await assert.rejects(eliminarDatosCuenta(conexion, 7), { code: 'CUENTA_NO_ENCONTRADA' })
})
