function normalizarBusqueda (entrada) {
  if (typeof entrada !== 'string') return null
  const texto = entrada.trim().replace(/\s+/g, ' ')
  if (texto.length < 2 || texto.length > 60 || !/^[\p{L}\p{N} .'-]+$/u.test(texto)) return null
  return texto
}
module.exports = { normalizarBusqueda }
