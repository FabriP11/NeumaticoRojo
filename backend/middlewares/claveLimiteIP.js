const { isIP } = require('node:net')
const { ipKeyGenerator } = require('express-rate-limit')

function claveLimiteIP (req) {
  const ipRailway = req.get('X-Real-IP')

  const ip =
    process.env.NODE_ENV === 'production' && isIP(ipRailway || '')
      ? ipRailway
      : req.ip || req.socket.remoteAddress

  return ipKeyGenerator(ip, 56)
}

module.exports = claveLimiteIP
